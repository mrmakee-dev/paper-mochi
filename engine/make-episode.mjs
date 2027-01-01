#!/usr/bin/env node
/**
 * PaperMochi One-Command Episode Builder (`episode.json` -> Synced Voice + Scenes + MP4!)
 *
 * Usage:
 *   npm run make -- episodes/ep02-vscode-shortcuts/episode.json
 *   npm run make -- episodes/ep02-vscode-shortcuts/episode.json --no-render
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const LANGUAGE_CODES = {
  taglish: "tl", tl: "tl", "tl-male": "tl",
  "en-us": "en", "en-ph": "en", "en-uk": "en-GB", "en-au": "en-AU",
  ja: "ja", ko: "ko", id: "id", zh: "zh-CN", vi: "vi", th: "th", hi: "hi",
  es: "es", fr: "fr", de: "de", pt: "pt-BR", it: "it", ar: "ar",
};

const TONE_FILTERS = {
  normal: "",
  cute: "asetrate=44100*1.16,aresample=44100,atempo=0.862,",
  deep: "asetrate=44100*0.86,aresample=44100,atempo=1.163,",
  chibi: "asetrate=44100*1.25,aresample=44100,atempo=0.8,",
};

const args = process.argv.slice(2);
if (!args.length || args.includes("--help") || args.includes("-h")) {
  console.log(`
PaperMochi One-Command Episode Builder
Usage:
  npm run make -- <path/to/episode.json> [--no-render]
`);
  process.exit(0);
}

const configPath = path.resolve(args[0]);
const skipRender = args.includes("--no-render");

if (!fs.existsSync(configPath)) {
  console.error(`Error: Config file not found: ${configPath}`);
  process.exit(1);
}

const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
const repoRoot = process.cwd();
const slug = cfg.slug || path.basename(path.dirname(configPath));
const episodeDir = path.join(repoRoot, "episodes", slug);
const assetsDir = path.join(episodeDir, "assets");
const audioDir = path.join(assetsDir, "audio");
const compDir = path.join(episodeDir, "compositions");
const outDir = path.join(episodeDir, "output");

fs.mkdirSync(audioDir, { recursive: true });
fs.mkdirSync(compDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

// Copy latest Mochi rig, backgrounds module, hyperframes.json, and captions composition
fs.copyFileSync(path.join(repoRoot, "engine", "mochi-rig.js"), path.join(assetsDir, "mochi-rig.js"));
fs.copyFileSync(path.join(repoRoot, "engine", "backgrounds.js"), path.join(assetsDir, "backgrounds.js"));
fs.copyFileSync(path.join(repoRoot, "templates", "episode", "hyperframes.json"), path.join(episodeDir, "hyperframes.json"));
fs.copyFileSync(
  path.join(repoRoot, "templates", "episode", "compositions", "captions.html"),
  path.join(compDir, "captions.html")
);

const BG_PRESETS = new Set(["paper", "city", "mountain", "falls", "cafe", "night"]);
function resolveBg(spec, tag) {
  if (!spec) return "paper";
  const s = String(spec).trim();
  if (BG_PRESETS.has(s.toLowerCase())) return s.toLowerCase();
  if (/^https?:\/\//i.test(s) || s.startsWith("assets/")) return s;
  const candidate = path.isAbsolute(s) ? s : path.resolve(path.dirname(configPath), s);
  if (fs.existsSync(candidate)) {
    const ext = path.extname(candidate) || ".png";
    const destName = `bg-${tag}${ext}`;
    fs.copyFileSync(candidate, path.join(assetsDir, destName));
    return `assets/${destName}`;
  }
  return "paper";
}
const rootBg = resolveBg(cfg.background || "paper", "root");

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function probeDuration(filePath) {
  const out = execFileSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
    { encoding: "utf8" }
  ).trim();
  return Number(parseFloat(out).toFixed(3));
}

async function synthBeat(beatText, langCode, speed, toneFilter, idx) {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(langCode)}&q=${encodeURIComponent(beatText)}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`TTS failed (HTTP ${res.status}) for beat ${idx + 1}`);

  const rawFile = path.join(audioDir, `_beat_raw_${idx}.mp3`);
  const cleanFile = path.join(audioDir, `_beat_${idx}.mp3`);
  fs.writeFileSync(rawFile, Buffer.from(await res.arrayBuffer()));

  const atempo = Math.min(2.0, Math.max(0.5, speed));
  execFileSync(
    "ffmpeg",
    [
      "-y", "-loglevel", "error",
      "-i", rawFile,
      "-af", `aresample=44100,${toneFilter}atempo=${atempo},silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,areverse,silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,areverse,apad=pad_dur=0.22`,
      "-ar", "44100", "-ac", "1", "-b:a", "192k",
      cleanFile,
    ],
    { stdio: "inherit" }
  );
  fs.unlinkSync(rawFile);
  return { file: cleanFile, duration: probeDuration(cleanFile), text: beatText };
}

// 1. Synthesize each beat cleanly so we know exact timestamps of every scene & step!
const langKey = (cfg.language || "taglish").toLowerCase();
const langCode = LANGUAGE_CODES[langKey] || langKey;
const speed = Number(cfg.speed || 1.1);
const tone = (cfg.tone || "cute").toLowerCase();
const toneFilter = TONE_FILTERS[tone] ?? "";
const templateMode = (cfg.template || "tutorial").toLowerCase();
const isDialogue = templateMode === "dialogue";
const isStory = templateMode === "story";

if (isStory) {
  const storyScenes = cfg.scenes || [];
  if (!storyScenes.length) {
    console.error("Error: story template requires a non-empty `scenes` array in episode.json");
    process.exit(1);
  }

  const mochiOpts = {
    skin: cfg.mochi?.skin || "classic",
    accessory: cfg.mochi?.accessory || "none",
  };
  const palette = ["#FFD166", "#7EC8E3", "#FF8A65", "#A8E6CF"];

  console.log(`1/4 Generating ${storyScenes.length} Storytime voice scenes (${langKey}, tone=${tone})...`);
  const beats = [];
  const allWords = [];
  let cursor = 0.2;

  const leadSil = path.join(audioDir, "_lead.mp3");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", "0.2", "-b:a", "192k", leadSil], { stdio: "inherit" });

  for (let i = 0; i < storyScenes.length; i++) {
    const sc = storyScenes[i];
    const scTone = TONE_FILTERS[(sc.tone || tone).toLowerCase()] ?? toneFilter;
    const scLang = LANGUAGE_CODES[(sc.language || langKey).toLowerCase()] || langCode;
    const b = await synthBeat(sc.text, scLang, Number(sc.speed || speed), scTone, i);
    const start = Number(cursor.toFixed(2));
    const end = Number((cursor + b.duration).toFixed(2));
    beats.push({ ...b, sc, start, end });

    const spokenDur = Math.max(0.2, b.duration - 0.18);
    const tokens = b.text.split(/\s+/).filter(Boolean);
    const totalChars = tokens.reduce((acc, t) => acc + Math.max(2, t.length), 0);
    let wc = start;
    for (const tok of tokens) {
      const wDur = spokenDur * (Math.max(2, tok.length) / totalChars);
      allWords.push({
        w: tok,
        s: Number(wc.toFixed(2)),
        e: Number((wc + wDur).toFixed(2)),
        accent: tok.length >= 7 || /[!?]$/.test(tok) || /^[0-9]/.test(tok),
      });
      wc += wDur;
    }
    cursor += b.duration;
  }

  const listFile = path.join(audioDir, "_concat.txt");
  const allAudioParts = [leadSil, ...beats.map((b) => b.file)];
  fs.writeFileSync(listFile, allAudioParts.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"), "utf8");
  const voiceOut = path.join(audioDir, "voice.mp3");
  execFileSync(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listFile, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "44100", "-b:a", "192k", voiceOut],
    { stdio: "inherit" }
  );
  fs.unlinkSync(listFile);
  allAudioParts.forEach((f) => fs.unlinkSync(f));

  const voiceDuration = probeDuration(voiceOut);
  const totalDuration = Number((voiceDuration + 0.75).toFixed(2));

  const cues = [];
  for (let i = 0; i < allWords.length; i += 4) {
    const group = allWords.slice(i, i + 4);
    cues.push({ start: group[0].s, end: Number((group[group.length - 1].e + 0.1).toFixed(2)), words: group });
  }
  fs.writeFileSync(
    path.join(assetsDir, "captions-data.js"),
    `/** Auto-generated by engine/make-episode.mjs (story) */\nwindow.MOCHI_CAPTIONS = ${JSON.stringify(cues, null, 2)};\n`,
    "utf8"
  );

  console.log(`2/4 Generating cozy BGM & SFX (${totalDuration}s)...`);
  execFileSync(process.execPath, [path.join(repoRoot, "engine", "sound-gen.mjs"), episodeDir, "--duration", String(Math.ceil(totalDuration))], { stdio: "inherit" });

  console.log(`3/4 Building Storytime Mode (${storyScenes.length} scenes, skin=${mochiOpts.skin}, accessory=${mochiOpts.accessory})...`);
  const sceneBgs = beats.map((b, i) => resolveBg(b.sc.background || cfg.background || "paper", `story-${i}`));
  const bgLayersHtml = sceneBgs
    .map((_, i) => `<div id="story-bg-${i}" class="story-bg-layer" style="opacity:${i === 0 ? 1 : 0};"></div>`)
    .join("\n    ");
  const bgMountJs = sceneBgs
    .map((bgSpec, i) => {
      const b = beats[i];
      const dur = Number(Math.max(1, (i === beats.length - 1 ? totalDuration : b.end) - b.start).toFixed(2));
      return `
    const bg${i} = window.MochiBG.mount("#story-bg-${i}", ${JSON.stringify(bgSpec)}, "sbg-${i}");
    bg${i}.animate(tl, ${b.start}, ${dur});
    ${i > 0 ? `tl.fromTo("#story-bg-${i}", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power2.out" }, ${b.start});` : ""}`;
    })
    .join("\n");

  const cardsHtml = beats
    .map((b, i) => {
      const accent = b.sc.accent || palette[i % palette.length];
      const label = b.sc.label || `SCENE ${i + 1}`;
      return `
      <div id="story-card-${i}" class="story-card">
        <div class="story-tape" style="background:${accent};"></div>
        <div class="story-pill" style="background:${accent};">${esc(label)}</div>
        <div class="story-headline">${esc(b.sc.headline || cfg.title || "Storytime")}</div>
        ${b.sc.sub ? `<div class="story-sub">${esc(b.sc.sub)}</div>` : ""}
      </div>`;
    })
    .join("\n");

  const sceneTweens = beats
    .map((b, i) => {
      const mood = JSON.stringify(b.sc.mood || "happy");
      const emote = b.sc.emote ? JSON.stringify(b.sc.emote) : null;
      const tilt = i % 2 === 0 ? -1.2 : 1.2;
      const isLast = i === beats.length - 1;
      const exitAt = Number(Math.max(b.start + 0.25, b.end - 0.16).toFixed(2));
      return `
      // Scene ${i + 1} (${b.start}s - ${b.end}s)
      tl.set("#story-card-${i}", { visibility: "visible" }, ${b.start});
      tl.fromTo("#story-card-${i}", { opacity: 0, y: 36, scale: 0.9, rotation: ${tilt * 2} }, { opacity: 1, y: 0, scale: 1, rotation: ${tilt}, duration: 0.28, ease: "back.out(1.6)" }, ${b.start});
      ${i === 0 ? `mochi.enter(tl, ${b.start}, ${mood});` : `mochi.setMood(tl, ${mood}, ${b.start});`}
      ${emote ? `mochi.showEmote(tl, ${emote}, ${Number((b.start + 0.2).toFixed(2))}, ${Number(Math.min(1.8, Math.max(0.7, b.duration - 0.35)).toFixed(2))});` : ""}
      ${b.sc.jump || (isLast && b.sc.mood === "excited") ? `mochi.jump(tl, ${Number((b.start + 0.35).toFixed(2))});` : `mochi.talkBounce(tl, ${Number((b.start + 0.28).toFixed(2))}, ${Number(Math.max(b.start + 0.4, b.end - 0.2).toFixed(2))}, 0.44);`}
      ${isLast ? "" : `tl.to("#story-card-${i}", { opacity: 0, y: -24, scale: 0.94, duration: 0.16, ease: "power2.in" }, ${exitAt});\n      tl.set("#story-card-${i}", { opacity: 0, visibility: "hidden" }, ${b.end});`}`;
    })
    .join("\n");

  fs.writeFileSync(
    path.join(compDir, "scene-story.html"),
    `<template>
  <style>
    #root { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; font-family: "Nunito", sans-serif; color: #1F1D1A; }
    .story-bg-layer { position: absolute; inset: 0; z-index: 0; }
    .story-badge { position: absolute; top: 295px; z-index: 2; background: #FFD166; border: 5px solid #1F1D1A; border-radius: 999px; padding: 10px 32px; font-family: "JetBrains Mono", monospace; font-weight: 700; font-size: 26px; box-shadow: 6px 6px 0 #1F1D1A; }
    .story-stage { position: absolute; top: 395px; z-index: 2; width: 840px; height: 340px; display: flex; align-items: center; justify-content: center; }
    .story-card { position: absolute; width: 810px; background: #FFFDF8; border: 6px solid #1F1D1A; border-radius: 36px; padding: 42px 44px; text-align: center; box-shadow: 12px 12px 0 #1F1D1A; opacity: 0; visibility: hidden; }
    .story-tape { position: absolute; top: -20px; left: 50%; margin-left: -85px; width: 170px; height: 38px; border: 4px solid #1F1D1A; border-radius: 6px; opacity: 0.92; }
    .story-pill { display: inline-block; border: 4px solid #1F1D1A; border-radius: 14px; padding: 4px 20px; font-family: "JetBrains Mono", monospace; font-size: 24px; font-weight: 700; margin-bottom: 14px; }
    .story-headline { font-size: 56px; font-weight: 900; line-height: 1.12; letter-spacing: -0.02em; color: #1F1D1A; }
    .story-sub { margin-top: 14px; font-family: "Outfit", sans-serif; font-size: 32px; font-weight: 600; color: #57524A; }
    #story-mochi-stage { position: absolute; top: 775px; z-index: 2; width: 460px; height: 460px; display: flex; align-items: center; justify-content: center; }
    #story-mochi-stage .mochi-svg { width: 440px; height: 440px; }
  </style>
  <div id="root" data-composition-id="scene-story" data-width="1080" data-height="1920">
    ${bgLayersHtml}
    <div id="story-badge" class="story-badge">${esc(cfg.badge || "STORYTIME")}</div>
    <div class="story-stage">${cardsHtml}</div>
    <div id="story-mochi-stage"></div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${bgMountJs}
    const mochi = window.MochiRig.mount("#story-mochi-stage", "story-mochi", ${JSON.stringify(mochiOpts)});
    gsap.set("#story-badge", { rotation: -1.5 });
    tl.fromTo("#story-badge", { opacity: 0, y: -35, scale: 0.88 }, { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: "back.out(1.8)" }, 0.04);
    ${sceneTweens}
    window.__timelines["scene-story"] = tl;
  </script>
</template>`,
    "utf8"
  );

  const sfxTags = beats
    .map((b, i) => {
      const isLast = i === beats.length - 1;
      const file = isLast ? "sfx-jump.mp3" : i % 2 === 1 ? "sfx-ding.mp3" : "sfx-pop.mp3";
      const dur = isLast ? "0.25" : i % 2 === 1 ? "0.45" : "0.2";
      return `<audio id="sfx-story-${i}" class="clip" src="assets/audio/${file}" data-start="${b.start}" data-duration="${dur}" data-volume="0.42" data-track-index="3"></audio>`;
    })
    .join("\n      ");

  const handleBadge = cfg.handle
    ? `<div id="creator-handle" style="position:absolute;top:155px;right:96px;z-index:4;font-family:'JetBrains Mono',monospace;font-size:24px;font-weight:700;color:rgba(31,29,26,0.55);">${esc(cfg.handle)}</div>`
    : "";

  fs.writeFileSync(
    path.join(episodeDir, "index.html"),
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <script src="assets/mochi-rig.js"></script>
    <script src="assets/backgrounds.js"></script>
    <script src="assets/captions-data.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #FBF7EE; font-family: "Nunito", sans-serif; color: #1F1D1A; }
      #root { position: relative; width: 1080px; height: 1920px; overflow: hidden; }
      #paper-canvas { position: absolute; inset: 0; background-color: #FBF7EE; background-image: radial-gradient(rgba(31, 29, 26, 0.14) 2.2px, transparent 2.2px); background-size: 38px 38px; z-index: 0; }
      .scene-host { position: absolute; inset: 0; z-index: 1; }
      #captions-host { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${totalDuration}" data-width="1080" data-height="1920">
      <div id="paper-canvas"></div>
      ${handleBadge}
      <div id="scene-story" class="clip scene-host" data-composition-id="scene-story" data-composition-src="compositions/scene-story.html" data-start="0" data-duration="${totalDuration}" data-track-index="0" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions-host" class="clip" data-composition-id="captions-host" data-composition-src="compositions/captions.html" data-start="0" data-duration="${totalDuration}" data-track-index="1" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <audio id="bgm" class="clip" src="assets/audio/bgm.mp3" data-start="0" data-duration="${totalDuration}" data-volume="0.16" data-fade-in="0.5" data-fade-out="0.9" data-track-index="2"></audio>
      ${sfxTags}
      <audio id="voice" class="clip" src="assets/audio/voice.mp3" data-start="0" data-duration="${voiceDuration}" data-volume="1" data-track-index="4"></audio>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      const bg = window.MochiBG.mount("#paper-canvas", ${JSON.stringify(rootBg)}, "root-bg");
      bg.animate(tl, 0, ${totalDuration});
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>`,
    "utf8"
  );

  if (skipRender) {
    console.log(`\n4/4 Built storytime episodes/${slug} (--no-render).`);
    process.exit(0);
  }

  const mp4Out = path.join(outDir, `${slug}.mp4`);
  console.log(`4/4 Rendering final 9:16 MP4 -> ${mp4Out}...`);
  execFileSync("npx", ["--yes", "hyperframes@0.10.85", "render", `"${episodeDir}"`, "--output", `"${mp4Out}"`], {
    stdio: "inherit",
    shell: true,
  });
  console.log(`\nDone! Storytime video ready at: ${mp4Out}`);
  process.exit(0);
}

if (isDialogue) {
  const leftChar = {
    name: cfg.characters?.left?.name || "Mochi A",
    skin: cfg.characters?.left?.skin || "classic",
    accessory: cfg.characters?.left?.accessory || "cap",
    tone: (cfg.characters?.left?.tone || "cute").toLowerCase(),
    color: cfg.characters?.left?.color || "#FFD166",
  };
  const rightChar = {
    name: cfg.characters?.right?.name || "Mochi B",
    skin: cfg.characters?.right?.skin || "matcha",
    accessory: cfg.characters?.right?.accessory || "glasses",
    tone: (cfg.characters?.right?.tone || "deep").toLowerCase(),
    color: cfg.characters?.right?.color || "#7EC8E3",
  };

  const lines = cfg.dialogue || [];
  if (!lines.length) {
    console.error("Error: dialogue template requires a non-empty `dialogue` array in episode.json");
    process.exit(1);
  }

  console.log(`1/4 Generating ${lines.length} dialogue voice lines (${leftChar.name}=${leftChar.tone}, ${rightChar.name}=${rightChar.tone})...`);
  const beats = [];
  const allWords = [];
  let cursor = 0.25; // slight intro beat before first line

  // Optional 0.25s silence lead-in
  const leadSil = path.join(audioDir, "_lead.mp3");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", "0.25", "-b:a", "192k", leadSil], { stdio: "inherit" });

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const side = line.speaker === "right" ? "right" : "left";
    const speaker = side === "right" ? rightChar : leftChar;
    const lineTone = TONE_FILTERS[(line.tone || speaker.tone).toLowerCase()] ?? "";
    const lineLang = LANGUAGE_CODES[(line.language || langKey).toLowerCase()] || langCode;
    const b = await synthBeat(line.text, lineLang, Number(line.speed || speed), lineTone, i);
    const start = Number(cursor.toFixed(2));
    const end = Number((cursor + b.duration).toFixed(2));
    beats.push({ ...b, line, side, speaker, start, end });

    const spokenDur = Math.max(0.2, b.duration - 0.18);
    const tokens = b.text.split(/\s+/).filter(Boolean);
    const totalChars = tokens.reduce((acc, t) => acc + Math.max(2, t.length), 0);
    let wc = start;
    for (const tok of tokens) {
      const wDur = spokenDur * (Math.max(2, tok.length) / totalChars);
      allWords.push({
        w: tok,
        s: Number(wc.toFixed(2)),
        e: Number((wc + wDur).toFixed(2)),
        accent: tok.length >= 7 || /[!?]$/.test(tok) || /^[0-9]/.test(tok),
      });
      wc += wDur;
    }
    cursor += b.duration;
  }

  const listFile = path.join(audioDir, "_concat.txt");
  const allAudioParts = [leadSil, ...beats.map((b) => b.file)];
  fs.writeFileSync(listFile, allAudioParts.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"), "utf8");
  const voiceOut = path.join(audioDir, "voice.mp3");
  execFileSync(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listFile, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "44100", "-b:a", "192k", voiceOut],
    { stdio: "inherit" }
  );
  fs.unlinkSync(listFile);
  allAudioParts.forEach((f) => fs.unlinkSync(f));

  const voiceDuration = probeDuration(voiceOut);
  const totalDuration = Number((voiceDuration + 0.8).toFixed(2));

  const cues = [];
  for (let i = 0; i < allWords.length; i += 4) {
    const group = allWords.slice(i, i + 4);
    cues.push({ start: group[0].s, end: Number((group[group.length - 1].e + 0.1).toFixed(2)), words: group });
  }
  fs.writeFileSync(
    path.join(assetsDir, "captions-data.js"),
    `/** Auto-generated by engine/make-episode.mjs (dialogue) */\nwindow.MOCHI_CAPTIONS = ${JSON.stringify(cues, null, 2)};\n`,
    "utf8"
  );

  console.log(`2/4 Generating cozy BGM & SFX (${totalDuration}s)...`);
  execFileSync(process.execPath, [path.join(repoRoot, "engine", "sound-gen.mjs"), episodeDir, "--duration", String(Math.ceil(totalDuration))], { stdio: "inherit" });

  console.log(`3/4 Building 2-Mochi Dialogue Skit (${leftChar.name} vs ${rightChar.name})...`);
  const bubblesHtml = beats
    .map(
      (b, i) => `
      <div id="dlg-bubble-${i}" class="bubble ${b.side}">
        <div class="bubble-who" style="background:${b.speaker.color};">${esc(b.speaker.name)}</div>
        <div class="bubble-text">${esc(b.line.bubble || b.line.text)}</div>
      </div>`
    )
    .join("\n");

  const lineTweens = beats
    .map((b, i) => {
      const activeVar = b.side === "left" ? "mochiL" : "mochiR";
      const otherVar = b.side === "left" ? "mochiR" : "mochiL";
      const activeStage = b.side === "left" ? "#stage-left" : "#stage-right";
      const otherStage = b.side === "left" ? "#stage-right" : "#stage-left";
      const mood = JSON.stringify(b.line.mood || "happy");
      const otherMood = b.line.otherMood ? JSON.stringify(b.line.otherMood) : null;
      const emote = b.line.emote ? JSON.stringify(b.line.emote) : null;
      return `
      // Line ${i + 1}: ${b.speaker.name} (${b.start}s - ${b.end}s)
      tl.set("#dlg-bubble-${i}", { visibility: "visible" }, ${b.start});
      tl.fromTo("#dlg-bubble-${i}", { opacity: 0, y: 26, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.22, ease: "back.out(1.7)" }, ${b.start});
      tl.to("${activeStage}", { scale: 1.07, opacity: 1, duration: 0.2, ease: "power2.out" }, ${b.start});
      tl.to("${otherStage}", { scale: 0.94, opacity: 0.85, duration: 0.2, ease: "power2.out" }, ${b.start});
      ${activeVar}.setMood(tl, ${mood}, ${b.start});
      ${otherMood ? `${otherVar}.setMood(tl, ${otherMood}, ${Number((b.start + 0.15).toFixed(2))});` : ""}
      ${emote ? `${activeVar}.showEmote(tl, ${emote}, ${Number((b.start + 0.18).toFixed(2))}, ${Number(Math.min(1.6, Math.max(0.7, b.duration - 0.3)).toFixed(2))});` : ""}
      ${activeVar}.talkBounce(tl, ${Number((b.start + 0.25).toFixed(2))}, ${Number(Math.max(b.start + 0.35, b.end - 0.18).toFixed(2))}, 0.42);
      tl.to("#dlg-bubble-${i}", { opacity: 0, y: -16, scale: 0.95, duration: 0.16, ease: "power2.in" }, ${Number(Math.max(b.start + 0.2, b.end - 0.16).toFixed(2))});
      tl.set("#dlg-bubble-${i}", { opacity: 0, visibility: "hidden" }, ${b.end});`;
    })
    .join("\n");

  fs.writeFileSync(
    path.join(compDir, "scene-dialogue.html"),
    `<template>
  <style>
    #root { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; font-family: "Nunito", sans-serif; color: #1F1D1A; }
    .skit-header { position: absolute; top: 295px; text-align: center; }
    .skit-badge { display: inline-block; background: #FFD166; border: 5px solid #1F1D1A; border-radius: 999px; padding: 10px 30px; font-family: "JetBrains Mono", monospace; font-weight: 700; font-size: 26px; box-shadow: 6px 6px 0 #1F1D1A; }
    .skit-title { margin-top: 18px; font-size: 56px; font-weight: 900; line-height: 1.08; background: #FFFDF8; border: 5px solid #1F1D1A; border-radius: 26px; padding: 16px 36px; box-shadow: 9px 9px 0 #1F1D1A; }
    .bubble-stage { position: absolute; top: 525px; width: 840px; height: 260px; display: flex; align-items: center; justify-content: center; }
    .bubble { position: absolute; width: 800px; background: #FFFDF8; border: 6px solid #1F1D1A; border-radius: 34px; padding: 30px 38px; box-shadow: 10px 10px 0 #1F1D1A; opacity: 0; visibility: hidden; }
    .bubble.left::after { content: ""; position: absolute; bottom: -26px; left: 140px; width: 34px; height: 34px; background: #FFFDF8; border-right: 6px solid #1F1D1A; border-bottom: 6px solid #1F1D1A; transform: rotate(45deg); }
    .bubble.right::after { content: ""; position: absolute; bottom: -26px; right: 140px; width: 34px; height: 34px; background: #FFFDF8; border-right: 6px solid #1F1D1A; border-bottom: 6px solid #1F1D1A; transform: rotate(45deg); }
    .bubble-who { display: inline-block; border: 4px solid #1F1D1A; border-radius: 14px; padding: 4px 18px; font-family: "JetBrains Mono", monospace; font-size: 24px; font-weight: 700; margin-bottom: 12px; }
    .bubble-text { font-size: 40px; font-weight: 900; line-height: 1.2; color: #1F1D1A; }
    .duet-stage { position: absolute; top: 830px; width: 920px; height: 420px; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; }
    .char-slot { width: 410px; height: 410px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .char-slot .mochi-svg { width: 360px; height: 360px; }
    .char-tag { margin-top: -12px; background: #FFFDF8; border: 4px solid #1F1D1A; border-radius: 999px; padding: 6px 24px; font-family: "JetBrains Mono", monospace; font-size: 24px; font-weight: 700; box-shadow: 5px 5px 0 #1F1D1A; }
  </style>
  <div id="root" data-composition-id="scene-dialogue" data-width="1080" data-height="1920">
    <div id="skit-header" class="skit-header">
      <div class="skit-badge">${esc(cfg.badge || "MOCHI SKIT")}</div>
      <div class="skit-title">${esc(cfg.title || `${leftChar.name} vs ${rightChar.name}`)}</div>
    </div>
    <div class="bubble-stage">${bubblesHtml}</div>
    <div class="duet-stage">
      <div id="stage-left" class="char-slot">
        <div id="mochi-left"></div>
        <div class="char-tag" style="background:${leftChar.color};">${esc(leftChar.name)}</div>
      </div>
      <div id="stage-right" class="char-slot">
        <div id="mochi-right"></div>
        <div class="char-tag" style="background:${rightChar.color};">${esc(rightChar.name)}</div>
      </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const mochiL = window.MochiRig.mount("#mochi-left", "mochi-l", ${JSON.stringify({ skin: leftChar.skin, accessory: leftChar.accessory })});
    const mochiR = window.MochiRig.mount("#mochi-right", "mochi-r", ${JSON.stringify({ skin: rightChar.skin, accessory: rightChar.accessory })});
    tl.fromTo("#skit-header", { opacity: 0, y: -35, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: "back.out(1.7)" }, 0.04);
    mochiL.enter(tl, 0.06, "happy");
    mochiR.enter(tl, 0.14, "happy");
    ${lineTweens}
    window.__timelines["scene-dialogue"] = tl;
  </script>
</template>`,
    "utf8"
  );

  const sfxTags = beats
    .map(
      (b, i) =>
        `<audio id="sfx-line-${i}" class="clip" src="assets/audio/${i === beats.length - 1 ? "sfx-ding.mp3" : "sfx-pop.mp3"}" data-start="${b.start}" data-duration="${i === beats.length - 1 ? "0.45" : "0.2"}" data-volume="0.4" data-track-index="3"></audio>`
    )
    .join("\n      ");

  const handleBadge = cfg.handle
    ? `<div id="creator-handle" style="position:absolute;top:155px;right:96px;z-index:4;font-family:'JetBrains Mono',monospace;font-size:24px;font-weight:700;color:rgba(31,29,26,0.55);">${esc(cfg.handle)}</div>`
    : "";

  fs.writeFileSync(
    path.join(episodeDir, "index.html"),
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <script src="assets/mochi-rig.js"></script>
    <script src="assets/backgrounds.js"></script>
    <script src="assets/captions-data.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #FBF7EE; font-family: "Nunito", sans-serif; color: #1F1D1A; }
      #root { position: relative; width: 1080px; height: 1920px; overflow: hidden; }
      #paper-canvas { position: absolute; inset: 0; background-color: #FBF7EE; background-image: radial-gradient(rgba(31, 29, 26, 0.14) 2.2px, transparent 2.2px); background-size: 38px 38px; z-index: 0; }
      .scene-host { position: absolute; inset: 0; z-index: 1; }
      #captions-host { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${totalDuration}" data-width="1080" data-height="1920">
      <div id="paper-canvas"></div>
      ${handleBadge}
      <div id="scene-dialogue" class="clip scene-host" data-composition-id="scene-dialogue" data-composition-src="compositions/scene-dialogue.html" data-start="0" data-duration="${totalDuration}" data-track-index="0" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions-host" class="clip" data-composition-id="captions-host" data-composition-src="compositions/captions.html" data-start="0" data-duration="${totalDuration}" data-track-index="1" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <audio id="bgm" class="clip" src="assets/audio/bgm.mp3" data-start="0" data-duration="${totalDuration}" data-volume="0.15" data-fade-in="0.5" data-fade-out="0.9" data-track-index="2"></audio>
      ${sfxTags}
      <audio id="voice" class="clip" src="assets/audio/voice.mp3" data-start="0" data-duration="${voiceDuration}" data-volume="1" data-track-index="4"></audio>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      const bg = window.MochiBG.mount("#paper-canvas", ${JSON.stringify(rootBg)}, "root-bg");
      bg.animate(tl, 0, ${totalDuration});
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>`,
    "utf8"
  );

  if (skipRender) {
    console.log(`\n4/4 Built dialogue skit episodes/${slug} (--no-render).`);
    process.exit(0);
  }

  const mp4Out = path.join(outDir, `${slug}.mp4`);
  console.log(`4/4 Rendering final 9:16 MP4 -> ${mp4Out}...`);
  execFileSync("npx", ["--yes", "hyperframes@0.10.85", "render", `"${episodeDir}"`, "--output", `"${mp4Out}"`], {
    stdio: "inherit",
    shell: true,
  });
  console.log(`\nDone! Dialogue skit ready at: ${mp4Out}`);
  process.exit(0);
}
const mochiOpts = {
  skin: cfg.mochi?.skin || "classic",
  accessory: cfg.mochi?.accessory || "none",
};

const steps = (cfg.steps || []).slice(0, 3);
const beatInputs = [
  { key: "hook", text: cfg.hook?.text || `${cfg.title || "PaperMochi"} ${cfg.highlight || ""}` },
  ...steps.map((st, i) => ({ key: `step${i + 1}`, text: st.text || `${st.title}. ${st.desc}` })),
  { key: "outro", text: cfg.outro?.text || "Save this for later!" },
];

console.log(`1/4 Generating ${beatInputs.length} synced voice beats (${langKey}, tone=${tone})...`);
const beats = [];
const allWords = [];
let cursor = 0;

for (let i = 0; i < beatInputs.length; i++) {
  const b = await synthBeat(beatInputs[i].text, langCode, speed, toneFilter, i);
  const start = Number(cursor.toFixed(2));
  const end = Number((cursor + b.duration).toFixed(2));
  beats.push({ key: beatInputs[i].key, ...b, start, end });

  const spokenDur = Math.max(0.2, b.duration - 0.18);
  const tokens = b.text.split(/\s+/).filter(Boolean);
  const totalChars = tokens.reduce((acc, t) => acc + Math.max(2, t.length), 0);
  let wc = start;
  for (const tok of tokens) {
    const wDur = spokenDur * (Math.max(2, tok.length) / totalChars);
    allWords.push({
      w: tok,
      s: Number(wc.toFixed(2)),
      e: Number((wc + wDur).toFixed(2)),
      accent: tok.length >= 7 || /[!?]$/.test(tok) || /^[0-9]/.test(tok),
    });
    wc += wDur;
  }
  cursor += b.duration;
}

// Concatenate beats into assets/audio/voice.mp3 normalized to -16 LUFS
const listFile = path.join(audioDir, "_concat.txt");
fs.writeFileSync(listFile, beats.map((b) => `file '${b.file.replace(/\\/g, "/")}'`).join("\n"), "utf8");
const voiceOut = path.join(audioDir, "voice.mp3");
execFileSync(
  "ffmpeg",
  [
    "-y", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", listFile,
    "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
    "-ar", "44100", "-b:a", "192k",
    voiceOut,
  ],
  { stdio: "inherit" }
);
fs.unlinkSync(listFile);
beats.forEach((b) => fs.unlinkSync(b.file));

const voiceDuration = probeDuration(voiceOut);
const totalDuration = Number((voiceDuration + 0.65).toFixed(2));

// Build captions-data.js
const cues = [];
for (let i = 0; i < allWords.length; i += 4) {
  const group = allWords.slice(i, i + 4);
  cues.push({
    start: group[0].s,
    end: Number((group[group.length - 1].e + 0.1).toFixed(2)),
    words: group,
  });
}
fs.writeFileSync(
  path.join(assetsDir, "captions-data.js"),
  `/** Auto-generated by engine/make-episode.mjs */\nwindow.MOCHI_CAPTIONS = ${JSON.stringify(cues, null, 2)};\n`,
  "utf8"
);

// 2. Generate Cozy BGM + SFX for exact totalDuration
console.log(`2/4 Generating cozy BGM & SFX (${totalDuration}s)...`);
execFileSync(
  process.execPath,
  [path.join(repoRoot, "engine", "sound-gen.mjs"), episodeDir, "--duration", String(Math.ceil(totalDuration))],
  { stdio: "inherit" }
);

// 3. Generate Scene HTML files synced to exact beat timestamps!
console.log(`3/4 Building Cozy Paper scenes (skin=${mochiOpts.skin}, accessory=${mochiOpts.accessory})...`);
const hookBeat = beats[0];
const stepBeats = beats.slice(1, 1 + steps.length);
const outroBeat = beats[beats.length - 1];

const hookDur = Number(hookBeat.end.toFixed(2));
const tutStart = hookDur;
const tutDur = Number((outroBeat.start - tutStart).toFixed(2));
const outroStart = outroBeat.start;
const outroDur = Number((totalDuration - outroStart).toFixed(2));
const mochiOptsJson = JSON.stringify(mochiOpts);

// scene-hook.html
const hookWakeAt = Number(Math.max(0.9, hookDur * 0.5).toFixed(2));
fs.writeFileSync(
  path.join(compDir, "scene-hook.html"),
  `<template>
  <style>
    #root { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; font-family: "Nunito", sans-serif; color: #1F1D1A; }
    .hook-badge { position: absolute; top: 300px; background: #FFD166; border: 5px solid #1F1D1A; border-radius: 999px; padding: 14px 36px; font-family: "JetBrains Mono", monospace; font-weight: 700; font-size: 28px; letter-spacing: 0.04em; box-shadow: 7px 7px 0 #1F1D1A; }
    .hook-card { position: absolute; top: 400px; width: 820px; background: #FFFDF8; border: 6px solid #1F1D1A; border-radius: 36px; padding: 38px 44px; text-align: center; box-shadow: 12px 12px 0 #1F1D1A; }
    .hook-tape { position: absolute; top: -22px; left: 50%; margin-left: -95px; width: 190px; height: 44px; background: rgba(255, 138, 101, 0.85); border: 4px solid #1F1D1A; border-radius: 6px; }
    .hook-title { font-size: 68px; font-weight: 900; line-height: 1.08; letter-spacing: -0.02em; color: #1F1D1A; }
    .hook-highlight { display: inline-block; background: #FFD166; padding: 2px 18px; border-radius: 14px; border: 4px solid #1F1D1A; margin-top: 10px; }
    .hook-sub { margin-top: 20px; font-family: "Outfit", sans-serif; font-size: 36px; font-weight: 600; color: #57524A; }
    #hook-mochi-stage { position: absolute; top: 790px; width: 440px; height: 440px; display: flex; align-items: center; justify-content: center; }
    #hook-mochi-stage .mochi-svg { width: 420px; height: 420px; }
  </style>
  <div id="root" data-composition-id="scene-hook" data-width="1080" data-height="1920">
    <div id="hook-badge" class="hook-badge">${esc(cfg.badge || "PAPERMOCHI")}</div>
    <div id="hook-card" class="hook-card">
      <div id="hook-tape" class="hook-tape"></div>
      <div class="hook-title">${esc(cfg.title || "PaperMochi")}<br /><span class="hook-highlight">${esc(cfg.highlight || "Tips!")}</span></div>
      <div class="hook-sub">${esc(cfg.subtitle || "")}</div>
    </div>
    <div id="hook-mochi-stage"></div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const mochi = window.MochiRig.mount("#hook-mochi-stage", "hook-mochi", ${mochiOptsJson});
    gsap.set("#hook-tape", { rotation: -2.5 });
    gsap.set("#hook-badge", { rotation: -2 });
    tl.fromTo("#hook-badge", { opacity: 0, y: -40, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: "back.out(1.8)" }, 0.05);
    tl.fromTo("#hook-card", { opacity: 0, y: -60, scale: 0.9, rotation: -3 }, { opacity: 1, y: 0, scale: 1, rotation: -1, duration: 0.36, ease: "back.out(1.6)" }, 0.12);
    mochi.enter(tl, 0.15, ${JSON.stringify(cfg.hook?.mood || "shocked")});
    mochi.showEmote(tl, ${JSON.stringify(cfg.hook?.emote || "exclaim")}, 0.45, 1.3);
    mochi.setMood(tl, ${JSON.stringify(cfg.hook?.wakeMood || "excited")}, ${hookWakeAt});
    mochi.talkBounce(tl, ${Number((hookWakeAt + 0.3).toFixed(2))}, ${Number(Math.max(hookWakeAt + 0.4, hookDur - 0.35).toFixed(2))}, 0.42);
    tl.to(["#hook-badge", "#hook-card", "#hook-mochi-stage"], { opacity: 0, y: -30, duration: 0.22, ease: "power2.in" }, ${Number(Math.max(0.5, hookDur - 0.25).toFixed(2))});
    window.__timelines["scene-hook"] = tl;
  </script>
</template>`,
  "utf8"
);

// scene-tutorial.html
const stepCardsHtml = steps
  .map(
    (st, i) => `
      <div id="tut-step-${i + 1}" class="step-card">
        <div class="step-num c${i + 1}">${i + 1}</div>
        <div>
          <div class="step-text-title">${esc(st.title)}</div>
          <div class="step-text-desc">${esc(st.desc)}</div>
        </div>
      </div>`
  )
  .join("\n");

const stepTweensJs = stepBeats
  .map((sb, i) => {
    const localStart = Number(Math.max(0.08, sb.start - tutStart).toFixed(2));
    const localEnd = Number(Math.max(localStart + 0.4, sb.end - tutStart - 0.2).toFixed(2));
    const dir = i % 2 === 0 ? -70 : 70;
    const mood = JSON.stringify(steps[i].mood || (i === 0 ? "thinking" : i === 1 ? "smug" : "proud"));
    const emote = JSON.stringify(steps[i].emote || (i === 0 ? "idea" : "sparkle"));
    return `
    ${i === 0 ? `mochi.enter(tl, 0.08, ${mood});` : `mochi.setMood(tl, ${mood}, ${Math.max(0.1, localStart - 0.06).toFixed(2)});`}
    tl.fromTo("#tut-step-${i + 1}", { opacity: 0, x: ${dir}, scale: 0.94 }, { opacity: 1, x: 0, scale: 1, duration: 0.34, ease: "back.out(1.5)" }, ${localStart});
    mochi.showEmote(tl, ${emote}, ${Number((localStart + 0.35).toFixed(2))}, 1.6);
    mochi.talkBounce(tl, ${Number((localStart + 0.45).toFixed(2))}, ${localEnd}, 0.45);`;
  })
  .join("\n");

fs.writeFileSync(
  path.join(compDir, "scene-tutorial.html"),
  `<template>
  <style>
    #root { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; font-family: "Nunito", sans-serif; color: #1F1D1A; }
    .tut-header { position: absolute; top: 300px; font-size: 52px; font-weight: 900; letter-spacing: -0.02em; background: #A8E6CF; border: 5px solid #1F1D1A; border-radius: 24px; padding: 16px 42px; box-shadow: 9px 9px 0 #1F1D1A; }
    .tut-steps { position: absolute; top: 430px; width: 820px; display: flex; flex-direction: column; gap: 20px; }
    .step-card { background: #FFFDF8; border: 5px solid #1F1D1A; border-radius: 28px; padding: 22px 30px; display: flex; align-items: center; gap: 24px; box-shadow: 9px 9px 0 #1F1D1A; }
    .step-num { width: 68px; height: 68px; border-radius: 20px; border: 4.5px solid #1F1D1A; display: flex; align-items: center; justify-content: center; font-size: 38px; font-weight: 900; flex-shrink: 0; }
    .step-num.c1 { background: #FFD166; }
    .step-num.c2 { background: #7EC8E3; }
    .step-num.c3 { background: #FF8A65; }
    .step-text-title { font-size: 38px; font-weight: 900; line-height: 1.15; }
    .step-text-desc { font-family: "Outfit", sans-serif; font-size: 28px; font-weight: 500; color: #57524A; margin-top: 4px; }
    #tut-mochi-stage { position: absolute; top: 890px; width: 340px; height: 340px; display: flex; align-items: center; justify-content: center; }
    #tut-mochi-stage .mochi-svg { width: 330px; height: 330px; }
  </style>
  <div id="root" data-composition-id="scene-tutorial" data-width="1080" data-height="1920">
    <div id="tut-header" class="tut-header">${esc(cfg.stepsHeader || `${steps.length} Quick Steps`)}</div>
    <div class="tut-steps">${stepCardsHtml}</div>
    <div id="tut-mochi-stage"></div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const mochi = window.MochiRig.mount("#tut-mochi-stage", "tut-mochi", ${mochiOptsJson});
    tl.fromTo("#tut-header", { opacity: 0, y: -35, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: "back.out(1.7)" }, 0.04);
    ${stepTweensJs}
    tl.to(["#tut-header", ${steps.map((_, i) => `"#tut-step-${i + 1}"`).join(", ")}, "#tut-mochi-stage"], { opacity: 0, y: -26, duration: 0.24, ease: "power2.in" }, ${Number(Math.max(0.5, tutDur - 0.26).toFixed(2))});
    window.__timelines["scene-tutorial"] = tl;
  </script>
</template>`,
  "utf8"
);

// scene-outro.html
fs.writeFileSync(
  path.join(compDir, "scene-outro.html"),
  `<template>
  <style>
    #root { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; font-family: "Nunito", sans-serif; color: #1F1D1A; }
    .outro-card { position: absolute; top: 330px; width: 800px; background: #FFD166; border: 6px solid #1F1D1A; border-radius: 38px; padding: 40px 44px; text-align: center; box-shadow: 12px 12px 0 #1F1D1A; }
    .outro-title { font-size: 70px; font-weight: 900; line-height: 1.08; }
    .outro-pill { display: inline-block; margin-top: 24px; background: #FFFDF8; border: 5px solid #1F1D1A; border-radius: 999px; padding: 14px 36px; font-family: "JetBrains Mono", monospace; font-size: 28px; font-weight: 700; box-shadow: 6px 6px 0 #1F1D1A; }
    #outro-mochi-stage { position: absolute; top: 720px; width: 440px; height: 440px; display: flex; align-items: center; justify-content: center; }
    #outro-mochi-stage .mochi-svg { width: 420px; height: 420px; }
  </style>
  <div id="root" data-composition-id="scene-outro" data-width="1080" data-height="1920">
    <div id="outro-card" class="outro-card">
      <div class="outro-title">${esc(cfg.outro?.title || "Save & Try It!")}</div>
      <div class="outro-pill">${esc(cfg.outro?.pill || cfg.handle || "PaperMochi")}</div>
    </div>
    <div id="outro-mochi-stage"></div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const mochi = window.MochiRig.mount("#outro-mochi-stage", "outro-mochi", ${mochiOptsJson});
    tl.fromTo("#outro-card", { opacity: 0, scale: 0.82, y: -40, rotation: 2.5 }, { opacity: 1, scale: 1, y: 0, rotation: 1, duration: 0.36, ease: "back.out(1.8)" }, 0.08);
    mochi.enter(tl, 0.14, ${JSON.stringify(cfg.outro?.mood || "excited")});
    mochi.showEmote(tl, "sparkle", 0.45, 2.2);
    mochi.jump(tl, 0.9);
    if (${outroDur} > 2.6) mochi.jump(tl, 1.85);
    window.__timelines["scene-outro"] = tl;
  </script>
</template>`,
  "utf8"
);

// index.html
const sfxTags = [
  `<audio id="sfx-hook-pop" class="clip" src="assets/audio/sfx-pop.mp3" data-start="0.15" data-duration="0.2" data-volume="0.45" data-track-index="3"></audio>`,
  `<audio id="sfx-hook-wake" class="clip" src="assets/audio/sfx-ding.mp3" data-start="${hookWakeAt}" data-duration="0.45" data-volume="0.45" data-track-index="3"></audio>`,
  ...stepBeats.map(
    (sb, i) =>
      `<audio id="sfx-step-${i + 1}" class="clip" src="assets/audio/${i === stepBeats.length - 1 ? "sfx-ding.mp3" : "sfx-pop.mp3"}" data-start="${sb.start}" data-duration="${i === stepBeats.length - 1 ? "0.45" : "0.2"}" data-volume="0.45" data-track-index="3"></audio>`
  ),
  `<audio id="sfx-outro-jump" class="clip" src="assets/audio/sfx-jump.mp3" data-start="${Number((outroStart + 0.9).toFixed(2))}" data-duration="0.25" data-volume="0.45" data-track-index="3"></audio>`,
].join("\n      ");

const handleBadge = cfg.handle
  ? `<div id="creator-handle" style="position:absolute;top:155px;right:96px;z-index:4;font-family:'JetBrains Mono',monospace;font-size:24px;font-weight:700;color:rgba(31,29,26,0.55);">${esc(cfg.handle)}</div>`
  : "";

fs.writeFileSync(
  path.join(episodeDir, "index.html"),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <script src="assets/mochi-rig.js"></script>
    <script src="assets/backgrounds.js"></script>
    <script src="assets/captions-data.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #FBF7EE; font-family: "Nunito", sans-serif; color: #1F1D1A; }
      #root { position: relative; width: 1080px; height: 1920px; overflow: hidden; }
      #paper-canvas { position: absolute; inset: 0; background-color: #FBF7EE; background-image: radial-gradient(rgba(31, 29, 26, 0.14) 2.2px, transparent 2.2px); background-size: 38px 38px; z-index: 0; }
      .scene-host { position: absolute; inset: 0; z-index: 1; }
      #captions-host { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${totalDuration}" data-width="1080" data-height="1920">
      <div id="paper-canvas"></div>
      ${handleBadge}
      <div id="scene-hook" class="clip scene-host" data-composition-id="scene-hook" data-composition-src="compositions/scene-hook.html" data-start="0" data-duration="${hookDur}" data-track-index="0" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="scene-tutorial" class="clip scene-host" data-composition-id="scene-tutorial" data-composition-src="compositions/scene-tutorial.html" data-start="${tutStart}" data-duration="${tutDur}" data-track-index="0" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="scene-outro" class="clip scene-host" data-composition-id="scene-outro" data-composition-src="compositions/scene-outro.html" data-start="${outroStart}" data-duration="${outroDur}" data-track-index="0" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions-host" class="clip" data-composition-id="captions-host" data-composition-src="compositions/captions.html" data-start="0" data-duration="${totalDuration}" data-track-index="1" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <audio id="bgm" class="clip" src="assets/audio/bgm.mp3" data-start="0" data-duration="${totalDuration}" data-volume="0.16" data-fade-in="0.5" data-fade-out="0.9" data-track-index="2"></audio>
      ${sfxTags}
      <audio id="voice" class="clip" src="assets/audio/voice.mp3" data-start="0" data-duration="${voiceDuration}" data-volume="1" data-track-index="4"></audio>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      const bg = window.MochiBG.mount("#paper-canvas", ${JSON.stringify(rootBg)}, "root-bg");
      bg.animate(tl, 0, ${totalDuration});
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>`,
  "utf8"
);

if (skipRender) {
  console.log(`\n4/4 Built episodes/${slug} (--no-render). Preview with: npm run dev -- episodes/${slug}`);
  process.exit(0);
}

// 4. Render final MP4 via HyperFrames!
const mp4Out = path.join(outDir, `${slug}.mp4`);
console.log(`4/4 Rendering final 9:16 MP4 -> ${mp4Out}...`);
execFileSync("npx", ["--yes", "hyperframes@0.10.85", "render", `"${episodeDir}"`, "--output", `"${mp4Out}"`], {
  stdio: "inherit",
  shell: true,
});
console.log(`\nDone! Video ready at: ${mp4Out}`);
