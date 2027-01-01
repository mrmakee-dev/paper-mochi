# PaperMochi — Claude Code Instructions

This repository is **PaperMochi**, a Cozy Paper 9:16 vertical mascot video engine built on **HyperFrames**, **GSAP**, **FFmpeg**, and **Whisper**.

Read `.claude/skills/mochi-shorts/SKILL.md` (or `.agents/skills/mochi-shorts/SKILL.md`) first for the full brand bible, Mochi Rig API, and HyperFrames render contract.

## Fastest Workflow (Plug-and-Make)

When a user asks to create a new Mochi Short, Reel, TikTok, tutorial, or 2-character dialogue skit:

1. **Never overwrite `engine/` or `templates/episode/`.** Create a new folder `episodes/<slug>/episode.json`.
2. Choose the template:
   - `"template": "tutorial"` *(default)* — Hook + up to 3 numbered Cozy Paper step cards + Outro CTA (see `examples/tutorial-sample.json`).
   - `"template": "story"` — **Storytime Mode** with unlimited cozy story-panel scenes (`scenes[]`) and Mochi reacting to each chapter (see `examples/storytime-sample.json`).
   - `"template": "dialogue"` — **2-Mochi Dialogue Skit** with two characters (`characters.left` & `characters.right`), directional speech bubbles, reactions, and distinct voice tones (see `examples/dialogue-skit-sample.json`).
3. Customize Mochi & Audio:
   - **Skins**: `classic`, `matcha`, `strawberry`, `taro`, `mango`, `espresso`
   - **Accessories**: `none`, `glasses`, `headphones`, `cap`, `crown`, `bowtie`
   - **Moods**: `happy`, `excited`, `thinking`, `shocked`, `sad`, `smug`, `angry`, `proud`
   - **Emotes**: `idea`, `sparkle`, `exclaim`, `question`, `sweat`
   - **Backgrounds (`background`)**: `paper` (default), `city`, `mountain`, `falls`, `cafe`, `night`, OR any custom image path/URL (supported per episode and per scene in `"template": "story"`!)
   - **Languages (`language`)**: 50+ languages (`taglish`, `tl`, `en-us`, `en-ph`, `en-uk`, `ja`, `ko`, `es`, `id`, `zh`, `vi`, `th`, `hi`, `fr`, `de`, `pt`, `it`, `ar`, or any ISO code)
   - **Voice Tones (`tone`)**: `normal`, `cute`, `chibi`, `deep`
4. Run the one-command builder (generates synced voiceover, captions, cozy BGM/SFX, HTML scenes, and final 9:16 MP4):
   ```bash
   npm run make -- episodes/<slug>/episode.json
   ```

## Useful Commands

```bash
npm run make -- episodes/<slug>/episode.json                  # Full 1-command JSON -> MP4 build
npm run make -- episodes/<slug>/episode.json --no-render      # Generate files & audio without rendering
npm run new-episode <slug> -- --duration 15                   # Scaffold a custom-coded episode
npm run gen-voice -- --list-langs                             # List built-in voiceover language presets
npm run gen-sound -- episodes/<slug> --duration 15            # Regenerate royalty-free BGM + SFX
npm run sync-audio -- voice.mp3 --episode episodes/<slug>     # Sync custom recording via FFmpeg + Whisper
npm run dev -- episodes/<slug>                                # Live browser preview
npm run check -- episodes/<slug> --json                       # Lint + layout + contrast + safe-zone check
npm run render -- episodes/<slug> --output episodes/<slug>/output/<slug>.mp4
```

## HyperFrames Render Contract (for Custom HTML Edits)

- Scene files in `compositions/*.html` wrap `<style>`, markup, and `<script>` inside `<template>` with `#root { position: absolute; inset: 0; }`.
- Host `id`, scene `data-composition-id`, and `window.__timelines["<id>"]` must match identically.
- Use `tl.fromTo(...)` inside scenes (never `tl.from(...)`). No `repeat: -1`, `Date.now()`, or `Math.random()`.
- Keep key visuals inside `y: 300–1260` and captions at `bottom: 480px` for TikTok/Reels/Shorts safe zones.
- Always run `npm run check -- episodes/<slug> --json` before rendering custom HTML edits.
