#!/usr/bin/env node
/**
 * PaperMochi Episode Scaffolder
 * Creates a clean, self-contained episode in episodes/<slug>/ without touching the core engine.
 *
 * Usage:
 *   node engine/new-episode.mjs <episode-slug> [--duration 15]
 * Example:
 *   npm run new-episode ep02-ai-tools
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const slug = args[0];
if (!slug || slug.startsWith("-")) {
  console.error("Usage: npm run new-episode <episode-slug> [--duration 15]");
  process.exit(1);
}

const durIdx = args.indexOf("--duration");
const duration = durIdx !== -1 && args[durIdx + 1] ? Number(args[durIdx + 1]) : 12;

const root = process.cwd();
const templateDir = path.join(root, "templates", "episode");
const rigSrc = path.join(root, "engine", "mochi-rig.js");
const targetDir = path.join(root, "episodes", slug);

if (fs.existsSync(targetDir)) {
  console.error(`Episode already exists: episodes/${slug}`);
  process.exit(1);
}

fs.mkdirSync(targetDir, { recursive: true });
fs.cpSync(templateDir, targetDir, { recursive: true });
fs.mkdirSync(path.join(targetDir, "assets"), { recursive: true });
fs.copyFileSync(rigSrc, path.join(targetDir, "assets", "mochi-rig.js"));

// Generate default cozy BGM + SFX for this episode
execFileSync(
  process.execPath,
  [path.join(root, "engine", "sound-gen.mjs"), targetDir, "--duration", String(duration)],
  { stdio: "inherit" }
);

console.log(`
Created new PaperMochi episode: episodes/${slug}

Next steps:
  npm run dev -- episodes/${slug}
  npm run check -- episodes/${slug}
  npm run render -- episodes/${slug} --output episodes/${slug}/output/${slug}.mp4
`);
