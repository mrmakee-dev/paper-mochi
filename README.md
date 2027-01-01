# PaperMochi

Cozy Paper 9:16 mascot video engine powered by **HyperFrames**, **GSAP**, **FFmpeg**, and **Whisper** — turn ideas, scripts, or voiceovers into animated storytelling and tutorial videos for **TikTok**, **Instagram Reels**, and **YouTube Shorts**.

Built with a clean **Engine + Per-Episode** architecture so anyone can create unlimited episodes without touching the core engine.

## Features

- **Mochi SVG Rig (`engine/mochi-rig.js`)**: Expressive squishy blob mascot with **6 skins** (`classic`, `matcha`, `strawberry`, `taro`, `mango`, `espresso`), **6 accessories** (`none`, `glasses`, `headphones`, `cap`, `crown`, `bowtie`), **8 moods**, and **5 floating emotes**.
- **Animated Cozy Paper Backgrounds & Custom Images (`engine/backgrounds.js`)**: Choose from 6 animated scenery presets (`paper`, `city`, `mountain`, `falls`, `cafe`, `night`) OR drop any custom image/photo/AI art — set `"background"` per episode or **per scene** in Storytime Mode!
- **3 Ready-Made Video Modes**:
  - **Tutorial (`"template": "tutorial"`)**: Hook + numbered Cozy Paper steps + Outro CTA.
  - **Storytime (`"template": "story"`)**: Unlimited cozy taped story-panel chapters with Mochi reacting to every beat.
  - **2-Mochi Dialogue Skit (`"template": "dialogue"`)**: Two customized Mochis on screen with directional comic speech bubbles, spotlight reactions, and **different voice tones per character** (`cute` vs `deep`).
- **One-Command `episode.json` Builder (`engine/make-episode.mjs`)**: Drop your script, language, voice tone, and Mochi wardrobe in one JSON file and run `npm run make` to auto-generate synced voiceover, BGM/SFX, Cozy Paper scenes, and the final MP4!
- **Built-in Multi-Language AI Voiceover (`engine/voice-gen.mjs`)**: Generate free voiceovers + auto-synced captions in **50+ languages** (Google TTS) and **100+ languages / 300+ neural voices** (Edge TTS) — including Taglish/Filipino, English (US/PH/UK/AU), Japanese, Korean, Spanish, Indonesian, Mandarin, Hindi, French, German, Portuguese, Vietnamese, Thai, Arabic, and more!
- **Built-in Cozy BGM & SFX (`engine/sound-gen.mjs`)**: Zero-dependency FFmpeg audio generator creates royalty-free warm lo-fi background music + pop/ding/jump sound effects automatically for every episode.
- **Per-Episode Scaffolder (`engine/new-episode.mjs`)**: One command spawns a fresh self-contained episode in `episodes/<name>/`.
- **Built-in AI Agent Skill (`.agents/skills/mochi-shorts/SKILL.md`)**: Auto-discovered by Antigravity, Claude Code, Cursor, and other coding agents — just clone the repo and prompt your agent to generate new episodes!
- **FFmpeg + Whisper Voiceover Sync (`scripts/pipeline.mjs`)**: Normalize voiceovers (`-16 LUFS`), extract word-level timestamps with Whisper, and auto-generate highlighted captions.

## Project Structure

```text
paper-mochi/
├── .agents/skills/mochi-shorts/
│   └── SKILL.md                  # Bundled AI agent skill (auto-discovered on clone)
├── docs/
│   └── index.html                # Interactive Cozy Paper HTML docs & Mochi Rig playground
├── engine/
│   ├── mochi-rig.js              # Core Mochi SVG character rig
│   ├── sound-gen.mjs             # Procedural FFmpeg BGM & SFX generator
│   └── new-episode.mjs           # Scaffolds a new episode folder
├── examples/
│   ├── tutorial-sample.json      # Sample 3-step Tutorial episode config
│   ├── storytime-sample.json     # Sample multi-scene Storytime config
│   └── dialogue-skit-sample.json # Sample 2-Mochi Dialogue Skit config
├── templates/
│   └── episode/                  # Clean starter template copied per episode
├── episodes/                     # Local generated episodes (gitignored)
├── scripts/
│   └── pipeline.mjs              # FFmpeg + Whisper voiceover-to-captions script
└── package.json
```

## Prerequisites

- **Node.js v22+**
- **FFmpeg** (available in `PATH`)
- **OpenAI Whisper** *(optional, for voiceover transcription)*:
  ```bash
  pip install -U openai-whisper
  ```

## Quick Start

### Fastest Way: One-Command `episode.json` -> MP4
```bash
npm install
# 3-Step Tutorial (Matcha Mochi + Glasses)
npm run make -- examples/tutorial-sample.json

# Storytime Mode (Taro Mochi + Headphones)
npm run make -- examples/storytime-sample.json

# 2-Mochi Dialogue Skit (2 characters, 2 distinct voices!)
npm run make -- examples/dialogue-skit-sample.json
```

### Or Create & Customize Manually
1. **Create a new episode** (automatically copies the template + Mochi rig + generates cozy BGM & SFX):
   ```bash
   npm run new-episode ep02-my-story -- --duration 15
   ```
2. **Preview live in the browser:**
   ```bash
   npm run dev -- episodes/ep02-my-story
   ```
3. **Validate layout, contrast, and safe zones:**
   ```bash
   npm run check -- episodes/ep02-my-story
   ```
4. **Render final 9:16 MP4 (with audio):**
   ```bash
   npm run render -- episodes/ep02-my-story --output episodes/ep02-my-story/output/ep02-my-story.mp4
   ```

### Using with an AI Coding Agent (Antigravity / Claude Code / Cursor)

Because `.agents/skills/mochi-shorts/SKILL.md` is bundled in this repo, simply open the project in your AI coding agent and prompt:

> *"Create a 15-second PaperMochi Short about 3 productivity tips for developers, then render it to MP4."*

The agent will automatically scaffold a new episode in `episodes/`, generate cozy BGM + SFX, animate Mochi's expressions and captions, validate with `hyperframes check`, and render the MP4.

### Optional: Sync Your Own Voiceover
```bash
npm run sync-audio -- path/to/voiceover.mp3 --episode episodes/ep02-my-story
```

## Mochi Rig API

```js
const mochi = window.MochiRig.mount("#scene-mochi-stage", "scene-mochi");

mochi.enter(tl, 0.2, "shocked");        // Squash-and-stretch entrance
mochi.setMood(tl, "excited", 1.8);      // Anticipation -> squash -> face swap -> settle
mochi.showEmote(tl, "idea", 2.0, 1.4);  // idea | sparkle | exclaim | question | sweat
mochi.talkBounce(tl, 2.2, 4.0, 0.44);   // Rhythmic talking bounce
mochi.jump(tl, 4.2);                    // Celebratory jump
```

## Documentation

Open [docs/index.html](docs/index.html) directly in your browser (or enable **GitHub Pages** pointing to `/docs`) for the full Cozy Paper documentation and an interactive **Mochi Rig Playground** where you can preview all 8 moods and 5 emotes live.

## License

MIT
