#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const audioDir = path.join(root, "output", "seqvio-product-hunt-zh-audio");
const sourcePath = path.join(audioDir, "audio-manifest.resolved.json");
const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
const starts = JSON.parse(
  fs.readFileSync(
    path.join(root, "output", "seqvio-product-hunt-html-anything.starts.json"),
    "utf8",
  ),
);
const targetDurations = {
  hook: 3600,
  task: 9400,
  review: 7000,
  "visual-whiteboard": 3000,
  "visual-system": 3500,
  "visual-evidence": 4400,
  sync: 7400,
  qa: 10000,
  applications: 11200,
  closing: 3900,
};
const retimedDir = path.join(audioDir, "retimed");
fs.mkdirSync(retimedDir, { recursive: true });

function durationMs(file) {
  const result = spawnSync(process.platform === "win32" ? "ffprobe.exe" : "ffprobe", [
    "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file,
  ], { encoding: "utf8", windowsHide: true });
  if (result.status !== 0) throw new Error(result.stderr || `ffprobe failed for ${file}`);
  return Number(result.stdout.trim()) * 1000;
}

const tracks = [];
const narration = [];
for (const cue of source.narration) {
  const original = path.resolve(audioDir, "narration", `${String(source.narration.indexOf(cue) + 1).padStart(3, "0")}-${cue.id}.wav`);
  const actualMs = durationMs(original);
  const targetMs = targetDurations[cue.id] ?? actualMs;
  const outputName = `${String(source.narration.indexOf(cue) + 1).padStart(3, "0")}-${cue.id}.wav`;
  const output = path.join(retimedDir, outputName);
  const tempo = actualMs > targetMs ? actualMs / targetMs : 1;
  if (!fs.existsSync(output) || tempo !== 1) {
    const filter = tempo === 1 ? "anull" : `atempo=${Math.min(tempo, 2)}`;
    const result = spawnSync("ffmpeg", ["-y", "-i", original, "-filter:a", filter, "-ar", "22050", "-ac", "1", output], { stdio: "inherit", windowsHide: true });
    if (result.status !== 0) throw new Error(`ffmpeg failed for ${cue.id}`);
  }
  const startMs = Math.round((starts[cue.id] / source.fps) * 1000);
  const endMs = startMs + Math.round(durationMs(output));
  narration.push({ ...cue, startMs, endMs, startFrame: starts[cue.id], endFrame: Math.round((endMs / 1000) * source.fps) });
  tracks.push({ id: cue.id, src: `./retimed/${outputName}`, kind: "narration", volume: 1.8, offsetMs: startMs });
  console.log(`${cue.id}: ${(actualMs / 1000).toFixed(2)}s -> ${(durationMs(output) / 1000).toFixed(2)}s`);
}

const result = { ...source, duration: 1930, narration, tracks, lockToAudio: true };
fs.writeFileSync(sourcePath, `${JSON.stringify(result, null, 2)}\n`);
