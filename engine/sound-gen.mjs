#!/usr/bin/env node
/**
 * PaperMochi Procedural Sound Generator (100% FFmpeg, zero external downloads, royalty-free)
 * Generates cozy lo-fi BGM + cute UI/mascot SFX into an episode's assets/audio/ folder.
 *
 * Usage:
 *   node engine/sound-gen.mjs <episode-dir> [--duration 15]
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
if (!args.length) {
  console.error("Usage: node engine/sound-gen.mjs <episode-dir> [--duration 15]");
  process.exit(1);
}

const episodeDir = path.resolve(args[0]);
const durIdx = args.indexOf("--duration");
const duration = durIdx !== -1 && args[durIdx + 1] ? Number(args[durIdx + 1]) : 15;
const audioDir = path.join(episodeDir, "assets", "audio");
fs.mkdirSync(audioDir, { recursive: true });

function runFFmpeg(ffArgs) {
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...ffArgs], { stdio: "inherit" });
}

// 1. Cozy Warm Lo-Fi Chord Loop BGM (C major 7 -> A minor 7 soft Rhodes-like sine/triangle blend)
console.log(`Generating cozy BGM (${duration}s)...`);
const bgmOut = path.join(audioDir, "bgm.mp3");
const chordExpr = [
  // Gentle 2-chord warm pad alternating every 4 seconds + soft rhythmic pluck
  "0.16*sin(2*PI*261.63*t)*if(lt(mod(t,8),4),1,0.3)",
  "0.12*sin(2*PI*329.63*t)",
  "0.11*sin(2*PI*392.00*t)*if(lt(mod(t,8),4),1,0.4)",
  "0.10*sin(2*PI*493.88*t)*if(lt(mod(t,8),4),1,0.2)",
  "0.14*sin(2*PI*220.00*t)*if(gte(mod(t,8),4),1,0.2)",
  "0.10*sin(2*PI*440.00*t)*if(gte(mod(t,8),4),1,0.2)",
  // Cute soft marimba-like pulse every 0.5s
  "0.14*sin(2*PI*(if(lt(mod(t,2),0.5),523.25,if(lt(mod(t,2),1),659.25,if(lt(mod(t,2),1.5),783.99,659.25))))*t)*exp(-7*mod(t,0.5))",
].join("+");

runFFmpeg([
  "-f", "lavfi",
  "-i", `aevalsrc='${chordExpr}':s=44100:d=${duration}`,
  "-af", `lowpass=f=1800,afade=t=in:st=0:d=0.6,afade=t=out:st=${Math.max(0.5, duration - 1.0)}:d=1.0`,
  "-b:a", "192k",
  bgmOut,
]);

// 2. Cute Bubble Pop SFX (for card entrances & Mochi mood swaps)
console.log("Generating SFX (pop, ding, jump)...");
runFFmpeg([
  "-f", "lavfi",
  "-i", "aevalsrc='0.7*sin(2*PI*(320+900*t)*t)*exp(-18*t)':s=44100:d=0.18",
  "-b:a", "128k",
  path.join(audioDir, "sfx-pop.mp3"),
]);

// 3. Bright Idea Ding SFX (for tips / lightbulb emote)
runFFmpeg([
  "-f", "lavfi",
  "-i", "aevalsrc='(0.5*sin(2*PI*880*t)+0.3*sin(2*PI*1318.5*t))*exp(-6*t)':s=44100:d=0.45",
  "-b:a", "128k",
  path.join(audioDir, "sfx-ding.mp3"),
]);

// 4. Bouncy Jump SFX (for Mochi celebration jump)
runFFmpeg([
  "-f", "lavfi",
  "-i", "aevalsrc='0.65*sin(2*PI*(240+1400*t)*t)*exp(-10*t)':s=44100:d=0.25",
  "-b:a", "128k",
  path.join(audioDir, "sfx-jump.mp3"),
]);

console.log(`Audio assets ready in ${audioDir}`);
