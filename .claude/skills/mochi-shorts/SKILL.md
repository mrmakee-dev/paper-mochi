---
name: mochi-shorts
description: >-
  Create 9:16 vertical storytelling and tutorial videos for TikTok, Instagram Reels,
  and YouTube Shorts starring Mochi (a minimalist squishy blob mascot) in a Cozy Paper
  aesthetic using HyperFrames, GSAP, FFmpeg, and Whisper. Use when the user asks to
  make a PaperMochi / Mochi video, mascot Short/Reel/TikTok, storytelling clip, or
  tutorial in the Cozy Paper blob style.
---

# PaperMochi Studio (HyperFrames + FFmpeg + Whisper)

Build deterministic 1080×1920 (9:16) vertical videos starring **Mochi**—an original minimalist squishy blob mascot—on a warm **Cozy Paper** dot-grid notebook aesthetic.

## Engine + Per-Episode Architecture

NEVER overwrite `engine/` or `templates/episode/` when creating a new video. Always scaffold a fresh self-contained episode folder under `episodes/<slug>/`:

```bash
npm run new-episode ep02-topic-slug -- --duration 15
```

This automatically copies `templates/episode/`, installs `assets/mochi-rig.js`, and runs `engine/sound-gen.mjs` to generate royalty-free cozy lo-fi `assets/audio/bgm.mp3` + `sfx-pop.mp3` / `sfx-ding.mp3` / `sfx-jump.mp3`.

## Brand Bible (Cozy Paper)

- **Canvas**: `1080×1920` (9:16), 30 fps.
- **Safe Zones**: Keep cards/titles inside `x: 110–970`, `y: 300–1260`; keep captions at `bottom: 480px` so TikTok/Reels/Shorts UI never covers them. Always pair caption exit tweens with a hard `tl.set(el, { opacity: 0, visibility: "hidden" }, cue.end)`.
- **Colors**:
  - Paper ground: `#FBF7EE` with subtle ink dot-grid (`rgba(31, 29, 26, 0.14)`)
  - Bold ink outline & comic shadow: `#1F1D1A` (`9px 9px 0 #1F1D1A`)
  - Mochi body: `#FFFDF8` with soft shading `#EFE7D6` and coral blush `#FF9E80`
  - Pastel accents: Butter `#FFD166`, Coral `#FF8A65`, Sky `#7EC8E3`, Mint `#A8E6CF`
- **Fonts** (bundled in HyperFrames, no `@font-face` needed):
  - Display & Captions: `Nunito` (800–900)
  - Body / Subtitles: `Outfit` (500–600)
  - Badges / Steps: `JetBrains Mono` (700)

## Fastest Workflow: One-Command `episode.json` Builder

Write a clean `episodes/<slug>/episode.json` (supports `"template": "tutorial"` default OR `"template": "dialogue"` for **2-Mochi Dialogue Skits** with `characters.left`, `characters.right`, and `dialogue[]` lines!) and run:

```bash
npm run make -- episodes/<slug>/episode.json
```

**Skins**: `classic`, `matcha`, `strawberry`, `taro`, `mango`, `espresso`.
**Accessories**: `none`, `glasses`, `headphones`, `cap`, `crown`, `bowtie`.
**Voice Tones**: `normal`, `cute`, `chibi`, `deep`.

## Mochi Rig API (`assets/mochi-rig.js`)

```js
const mochi = window.MochiRig.mount("#scene-mochi-stage", "scene-mochi");

mochi.enter(tl, 0.2, "shocked");           // Squash-and-stretch entrance
mochi.setMood(tl, "excited", 1.8);         // Anticipation -> squash -> face swap -> settle
mochi.showEmote(tl, "idea", 2.0, 1.4);     // idea | sparkle | exclaim | question | sweat
mochi.talkBounce(tl, 2.2, 4.0, 0.44);      // Rhythmic talking bounce
mochi.jump(tl, 4.2);                       // Celebratory jump
```

**Available Moods**: `happy`, `excited`, `thinking`, `shocked`, `sad`, `smug`, `angry`, `proud`.

## Sound Rules (Never Silent)

Every episode MUST include `<audio>` tracks in `episodes/<slug>/index.html`:
- **BGM** (`data-track-index="2"`): `assets/audio/bgm.mp3` (`data-volume="0.32"`, `data-fade-in="0.5"`, `data-fade-out="0.8"`).
- **SFX** (`data-track-index="3"`): `sfx-pop.mp3`, `sfx-ding.mp3`, `sfx-jump.mp3` with explicit `data-duration` (`0.2`, `0.45`, `0.25`) timed to entrances, mood swaps, card pops, and jumps.
- **Voiceover (Multi-Language AI TTS — 50+ to 100+ languages)** (`data-track-index="4"`):
  ```bash
  npm run gen-voice -- episodes/<slug> --lang taglish --text "Your script here"
  npm run gen-voice -- --list-langs
  ```
  Generates normalized `assets/audio/voice.mp3` AND synced `assets/captions-data.js`. Always duck BGM to `data-volume="0.16"` when voiceover is present, and align scene cuts & root `data-duration` to the generated voiceover duration.
- **Voiceover (Own Recording + Whisper)** (`data-track-index="4"`):
  ```bash
  npm run sync-audio -- path/to/voiceover.mp3 --episode episodes/<slug>
  ```

## HyperFrames Render Contract Checklist

Before rendering, ALWAYS verify:
- Every scene file wraps `<style>`, markup, and `<script>` inside `<template>`, with `#root { position: absolute; inset: 0; }`.
- Host `id`, scene `data-composition-id`, and `window.__timelines["<id>"]` match identically.
- Use `tl.fromTo(...)` inside scenes (never `tl.from(...)`).
- Never use `repeat: -1`, `Date.now()`, or `Math.random()`.
- Validate and render:
  ```bash
  npm run check -- episodes/<slug> --json
  npm run render -- episodes/<slug> --output episodes/<slug>/output/<slug>.mp4
  ```
