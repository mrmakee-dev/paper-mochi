#!/usr/bin/env node
/**
 * PaperMochi Multi-Language Voiceover Generator
 * Supports 50+ languages out-of-the-box (Google TTS) and 100+ languages / 300+ neural voices (Edge TTS).
 * Zero API key, zero Python required — pure Node.js + FFmpeg!
 *
 * Generates:
 *   1. <episode>/assets/audio/voice.mp3  (normalized -16 LUFS)
 *   2. <episode>/assets/captions-data.js (synced caption cues)
 *
 * Usage:
 *   npm run gen-voice -- episodes/ep01-coding-tips --lang taglish --text "Your script here"
 *   npm run gen-voice -- episodes/ep01-coding-tips --lang en-us --script script.txt --speed 1.08
 *   npm run gen-voice -- --list-langs
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { UniversalCommunicate } from "edge-tts-universal";

export const LANGUAGE_PRESETS = {
  // Filipino / Taglish
  taglish: { label: "Filipino / Taglish", google: "tl", edge: "fil-PH-BlessicaNeural" },
  tl: { label: "Filipino / Tagalog (Female)", google: "tl", edge: "fil-PH-BlessicaNeural" },
  "tl-male": { label: "Filipino / Tagalog (Male)", google: "tl", edge: "fil-PH-AngeloNeural" },
  // English
  "en-us": { label: "English (US)", google: "en", edge: "en-US-AriaNeural" },
  "en-ph": { label: "English (Philippines)", google: "en", edge: "en-PH-RosaNeural" },
  "en-uk": { label: "English (UK)", google: "en-GB", edge: "en-GB-SoniaNeural" },
  "en-au": { label: "English (Australia)", google: "en-AU", edge: "en-AU-NatashaNeural" },
  // Asian
  ja: { label: "Japanese", google: "ja", edge: "ja-JP-NanamiNeural" },
  ko: { label: "Korean", google: "ko", edge: "ko-KR-SunHiNeural" },
  id: { label: "Indonesian", google: "id", edge: "id-ID-GadisNeural" },
  zh: { label: "Mandarin Chinese", google: "zh-CN", edge: "zh-CN-XiaoxiaoNeural" },
  vi: { label: "Vietnamese", google: "vi", edge: "vi-VN-HoaiMyNeural" },
  th: { label: "Thai", google: "th", edge: "th-TH-PremwadeeNeural" },
  hi: { label: "Hindi", google: "hi", edge: "hi-IN-SwaraNeural" },
  // European & Global
  es: { label: "Spanish", google: "es", edge: "es-ES-ElviraNeural" },
  fr: { label: "French", google: "fr", edge: "fr-FR-DeniseNeural" },
  de: { label: "German", google: "de", edge: "de-DE-KatjaNeural" },
  pt: { label: "Portuguese (Brazil)", google: "pt-BR", edge: "pt-BR-FranciscaNeural" },
  it: { label: "Italian", google: "it", edge: "it-IT-ElsaNeural" },
  ar: { label: "Arabic", google: "ar", edge: "ar-SA-ZariyahNeural" },
};

const args = process.argv.slice(2);
if (!args.length || args.includes("--help") || args.includes("-h")) {
  console.log(`
PaperMochi Multi-Language Voiceover Generator
Supports 50+ languages (Google TTS) & 100+ languages / 300+ neural voices (Edge TTS).

Usage:
  npm run gen-voice -- <episode-dir> --lang <preset|code> --text "<script>" [--speed 1.08]
  npm run gen-voice -- <episode-dir> --lang <preset|code> --script <file.txt> [--provider auto|google|edge]
  npm run gen-voice -- --list-langs
`);
  process.exit(0);
}

if (args.includes("--list-langs")) {
  console.log("Built-in Language Presets (plus any ISO language code like 'ms', 'nl', 'ru', 'tr'):\n");
  for (const [key, cfg] of Object.entries(LANGUAGE_PRESETS)) {
    console.log(`  ${key.padEnd(10)} ${cfg.label.padEnd(28)} (google: ${cfg.google}, edge: ${cfg.edge})`);
  }
  process.exit(0);
}

const episodeDir = path.resolve(args[0]);
const getArg = (flag) => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
};

const langArg = (getArg("--lang") || "taglish").toLowerCase();
const preset = LANGUAGE_PRESETS[langArg] || { label: langArg, google: langArg, edge: "en-US-AriaNeural" };
const customVoice = getArg("--voice");
const provider = (getArg("--provider") || "auto").toLowerCase();
const speed = Number(getArg("--speed") || "1.08");
const tone = (getArg("--tone") || "normal").toLowerCase();
const scriptFile = getArg("--script");
const text = scriptFile ? fs.readFileSync(path.resolve(scriptFile), "utf8").trim() : getArg("--text");

const TONE_FILTERS = {
  normal: "",
  cute: "asetrate=44100*1.16,aresample=44100,atempo=0.862,",
  deep: "asetrate=44100*0.86,aresample=44100,atempo=1.163,",
  chibi: "asetrate=44100*1.25,aresample=44100,atempo=0.8,",
};
const toneFilter = TONE_FILTERS[tone] ?? "";

if (!text) {
  console.error('Error: Provide --text "..." or --script path/to/script.txt');
  process.exit(1);
}

const audioDir = path.join(episodeDir, "assets", "audio");
const assetsDir = path.join(episodeDir, "assets");
fs.mkdirSync(audioDir, { recursive: true });

const finalVoicePath = path.join(audioDir, "voice.mp3");
const captionsPath = path.join(assetsDir, "captions-data.js");

function probeDuration(filePath) {
  const out = execFileSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
    { encoding: "utf8" }
  ).trim();
  return Number(parseFloat(out).toFixed(3));
}

function splitSentences(rawText) {
  // Split into natural spoken chunks (<= 160 chars each for Google TTS reliability)
  const parts = rawText
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks = [];
  for (const part of parts) {
    if (part.length <= 160) {
      chunks.push(part);
    } else {
      const sub = part.split(/(?<=,)\s+/);
      let buf = "";
      for (const s of sub) {
        if ((buf + " " + s).trim().length > 160 && buf) {
          chunks.push(buf.trim());
          buf = s;
        } else {
          buf = (buf + " " + s).trim();
        }
      }
      if (buf) chunks.push(buf.trim());
    }
  }
  return chunks;
}

async function synthesizeEdge(scriptText, voiceName) {
  const ratePct = `${speed >= 1 ? "+" : ""}${Math.round((speed - 1) * 100)}%`;
  const communicate = new UniversalCommunicate(scriptText, { voice: voiceName, rate: ratePct });
  const audioChunks = [];
  const words = [];

  for await (const chunk of communicate.stream()) {
    if (chunk.type === "audio" && chunk.data) {
      audioChunks.push(Buffer.from(chunk.data));
    } else if (chunk.type === "WordBoundary" && chunk.text) {
      const s = Number((chunk.offset / 10_000_000).toFixed(2));
      const d = Number((chunk.duration / 10_000_000).toFixed(2));
      const clean = String(chunk.text).trim();
      if (clean) {
        words.push({
          w: clean,
          s,
          e: Number((s + Math.max(0.12, d)).toFixed(2)),
          accent: clean.length >= 7 || /[!?]$/.test(clean) || /^[0-9]/.test(clean),
        });
      }
    }
  }

  if (!audioChunks.length) throw new Error("Empty Edge TTS response");
  const rawPath = path.join(audioDir, "voice-raw.mp3");
  fs.writeFileSync(rawPath, Buffer.concat(audioChunks));

  execFileSync(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-i", rawPath, "-af", `aresample=44100,${toneFilter}loudnorm=I=-16:TP=-1.5:LRA=11`, "-ar", "44100", "-b:a", "192k", finalVoicePath],
    { stdio: "inherit" }
  );
  fs.unlinkSync(rawPath);

  return { providerUsed: `edge (${voiceName})`, words, totalDuration: probeDuration(finalVoicePath) };
}

async function synthesizeGoogle(scriptText, googleLang) {
  const sentences = splitSentences(scriptText);
  const tempFiles = [];
  const words = [];
  let cursor = 0;

  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences[i];
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(googleLang)}&q=${encodeURIComponent(sentence)}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    });
    if (!res.ok) throw new Error(`Google TTS HTTP ${res.status} for sentence ${i + 1}`);

    const rawSeg = path.join(audioDir, `_seg_raw_${i}.mp3`);
    const cleanSeg = path.join(audioDir, `_seg_${i}.mp3`);
    fs.writeFileSync(rawSeg, Buffer.from(await res.arrayBuffer()));

    // Apply speed + trim trailing dead silence per sentence
    const atempo = Math.min(2.0, Math.max(0.5, speed));
    execFileSync(
      "ffmpeg",
      [
        "-y", "-loglevel", "error",
        "-i", rawSeg,
        "-af", `atempo=${atempo},silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,areverse,silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,areverse,apad=pad_dur=0.18`,
        "-ar", "44100", "-ac", "1", "-b:a", "192k",
        cleanSeg,
      ],
      { stdio: "inherit" }
    );
    fs.unlinkSync(rawSeg);

    const segDur = probeDuration(cleanSeg);
    const spokenDur = Math.max(0.2, segDur - 0.16);
    const tokens = sentence.split(/\s+/).filter(Boolean);
    const totalChars = tokens.reduce((acc, t) => acc + Math.max(2, t.length), 0);

    let localCursor = cursor;
    for (const tok of tokens) {
      const weight = Math.max(2, tok.length) / totalChars;
      const wDur = spokenDur * weight;
      words.push({
        w: tok,
        s: Number(localCursor.toFixed(2)),
        e: Number((localCursor + wDur).toFixed(2)),
        accent: tok.length >= 7 || /[!?]$/.test(tok) || /^[0-9]/.test(tok),
      });
      localCursor += wDur;
    }

    cursor += segDur;
    tempFiles.push(cleanSeg);
  }

  // Concat all sentence segments and normalize to -16 LUFS
  const listFile = path.join(audioDir, "_concat.txt");
  fs.writeFileSync(listFile, tempFiles.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"), "utf8");

  execFileSync(
    "ffmpeg",
    [
      "-y", "-loglevel", "error",
      "-f", "concat", "-safe", "0", "-i", listFile,
      "-af", `aresample=44100,${toneFilter}loudnorm=I=-16:TP=-1.5:LRA=11`,
      "-ar", "44100", "-b:a", "192k",
      finalVoicePath,
    ],
    { stdio: "inherit" }
  );

  fs.unlinkSync(listFile);
  tempFiles.forEach((f) => fs.unlinkSync(f));

  return { providerUsed: `google (${googleLang})`, words, totalDuration: probeDuration(finalVoicePath) };
}

let result;
if (provider === "google") {
  result = await synthesizeGoogle(text, preset.google);
} else if (provider === "edge") {
  result = await synthesizeEdge(text, customVoice || preset.edge);
} else {
  // Auto: try Edge Neural TTS first, fall back cleanly to Google Multilingual TTS
  try {
    console.log(`Trying Edge Neural TTS (${customVoice || preset.edge})...`);
    result = await synthesizeEdge(text, customVoice || preset.edge);
  } catch (err) {
    console.log(`Edge TTS unavailable (${err.message || "network/clock"}), using Google Multilingual TTS (${preset.google})...`);
    result = await synthesizeGoogle(text, preset.google);
  }
}

// Group words into punchy 4-word Reels/Shorts caption pills
const cues = [];
const CHUNK_SIZE = 4;
for (let i = 0; i < result.words.length; i += CHUNK_SIZE) {
  const group = result.words.slice(i, i + CHUNK_SIZE);
  cues.push({
    start: group[0].s,
    end: Number((group[group.length - 1].e + 0.1).toFixed(2)),
    words: group,
  });
}

fs.writeFileSync(
  captionsPath,
  `/**\n * Auto-generated by engine/voice-gen.mjs (${result.providerUsed})\n * Voice duration: ${result.totalDuration}s | Captions: ${cues.length} groups\n */\nwindow.MOCHI_CAPTIONS = ${JSON.stringify(cues, null, 2)};\n`,
  "utf8"
);

console.log(`
Voiceover ready!
- Provider: ${result.providerUsed}
- Tone:     ${tone}
- Audio:    ${finalVoicePath} (${result.totalDuration}s)
- Captions: ${captionsPath} (${cues.length} groups)
`);
