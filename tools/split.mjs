#!/usr/bin/env node
/* Split one batched ElevenLabs render back into per-line clips.
 *
 *   node split.mjs <render.mp3> <out-dir> <file1.mp3> <file2.mp3> ...
 *
 * The render is a single generation whose lines were joined with
 * <break time="2.5s" />, so the cut points are the N-1 longest silences.
 * Picking by rank rather than by a fixed threshold means a pause inside a
 * line never costs us a segment: we always emit exactly as many clips as
 * there were lines, or fail loudly. */

import { execFileSync } from "node:child_process";
import { mkdirSync, unlinkSync } from "node:fs";

const TRIM = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08," +
             "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse";
import { join } from "node:path";

const [src, outDir, ...names] = process.argv.slice(2);
if (!src || !outDir || !names.length) { console.error("usage: split.mjs <src> <outdir> <names...>"); process.exit(1); }

const ff = (args) => execFileSync("ffmpeg", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const probe = execFileSync("ffprobe",
  ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src], { encoding: "utf8" });
const total = parseFloat(probe);

let log = "";
try { ff(["-hide_banner", "-i", src, "-af", "silencedetect=noise=-40dB:d=0.8", "-f", "null", "-"]); }
catch (e) { log = e.stderr || ""; }
if (!log) log = execFileSync("sh", ["-c",
  `ffmpeg -hide_banner -i "${src}" -af silencedetect=noise=-40dB:d=0.8 -f null - 2>&1`], { encoding: "utf8" });

const sil = [];
let start = null;
for (const m of log.matchAll(/silence_(start|end): ([\d.]+)(?:.*?silence_duration: ([\d.]+))?/g)) {
  if (m[1] === "start") start = parseFloat(m[2]);
  else if (start !== null) { sil.push({ start, end: parseFloat(m[2]), dur: parseFloat(m[3] || "0") }); start = null; }
}

const need = names.length - 1;
const cuts = sil.sort((a, b) => b.dur - a.dur).slice(0, need).sort((a, b) => a.start - b.start);
if (cuts.length < need) {
  console.error(`FAIL ${src}: found ${cuts.length} gaps, need ${need}`);
  process.exit(2);
}

mkdirSync(outDir, { recursive: true });
const bounds = [0, ...cuts.map(c => (c.start + c.end) / 2), total];
for (let i = 0; i < names.length; i++) {
  const [a, b] = [bounds[i], bounds[i + 1]];
  /* Two passes: -ss/-to are output options and are applied after the
     filtergraph, so cutting and trimming in one command silently skips the
     trim. Cut first, then trim the padding off the piece. */
  const tmp = join(outDir, `.cut-${i}.mp3`);
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", src,
    "-ss", String(a), "-to", String(b),
    /* aresample forces a repacked frame; without it lame in ffmpeg 8 rejects
       the tail cut with "inadequate AVFrame plane padding". */
    "-af", "aresample=44100", "-c:a", "libmp3lame", "-b:a", "128k", tmp]);
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", tmp,
    "-af", TRIM, "-c:a", "libmp3lame", "-b:a", "128k", join(outDir, names[i])]);
  unlinkSync(tmp);
}
console.log(`${names.length} clips from ${src.split("/").pop()}`);
