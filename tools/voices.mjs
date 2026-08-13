#!/usr/bin/env node
/**
 * Generate one MP3 per spoken line with the ElevenLabs API.
 *
 *   ELEVENLABS_API_KEY=sk_... node tools/voices.mjs --dry     # cost estimate only
 *   ELEVENLABS_API_KEY=sk_... node tools/voices.mjs --list    # voices on the account
 *   ELEVENLABS_API_KEY=sk_... node tools/voices.mjs           # generate
 *
 * The key is read from the environment and never written anywhere. Do not put
 * it in a file in this repository: the repository is public.
 *
 * Clips land in audio/<page-id>-<line-index>.mp3, which is exactly where the
 * page looks for them. Existing files are skipped, so a failed run can be
 * resumed without paying for the same line twice.
 *
 * Requires a paid ElevenLabs plan. The free tier returns 402 for every voice:
 * "Free users cannot use library voices via the API."
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "audio");
const KEY = process.env.ELEVENLABS_API_KEY;
const API = "https://api.elevenlabs.io";
const MODEL = process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2";

/* Casting. Swap voice_id for anything from --list; the settings are what give
   each character its read, so keep them with the part rather than the voice. */
const CAST = {
  mirklert: { name: "Brian",  voice: "nPczCjzI2devNBz1zQrb",
              settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35, speed: 1.0 } },
  brynolf:  { name: "Antoni", voice: "ErXwobaYiN019PkySvjV",
              settings: { stability: 0.35, similarity_boost: 0.8, style: 0.55, speed: 1.06 } },
  gorbmunk: { name: "Clyde",  voice: "2EiwWnXFnvU5JabPnv8n",
              settings: { stability: 0.3,  similarity_boost: 0.85, style: 0.65, speed: 0.86 } },
  halvard:  { name: "Daniel", voice: "onwK4e9ZLuTAKqWW03F9",
              settings: { stability: 0.9,  similarity_boost: 0.75, style: 0.0,  speed: 1.08 } },
  narrator: { name: "Alice",  voice: "Xb7hH8MSUJpSbSDYk0k2",
              settings: { stability: 0.6,  similarity_boost: 0.75, style: 0.2,  speed: 0.98 } }
};

/* ---- pull the dialogue out of the page, the same way the checks do ---- */

function readLines() {
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  const block = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1])[0];

  let size = 17;
  globalThis.document = {
    createElement: () => ({ getContext: () => ({
      set font(v) { size = parseInt(v.match(/(\d+)px/)[1], 10); },
      measureText: s => ({ width: s.length * 0.63 * size }) }) }),
    getElementById: () => ({ set innerHTML(_) {} }),
    querySelectorAll: () => [],
    body: { insertAdjacentHTML() {} }
  };
  globalThis.location = { hash: "", origin: "", pathname: "" };
  globalThis.history = { replaceState() {} };
  globalThis.addEventListener = () => {};   // navigator already exists in node

  return new Function(block + "\nreturn PANELS;")();
}

/* ---- api ---- */

async function api(path, init = {}) {
  const res = await fetch(API + path, {
    ...init,
    headers: { "xi-api-key": KEY, ...(init.headers || {}) }
  });
  return res;
}

async function list() {
  const res = await api("/v1/voices");
  const body = await res.json();
  if (!res.ok) return console.error("voices:", JSON.stringify(body));
  for (const v of body.voices || []) {
    const l = v.labels || {};
    console.log(`${v.voice_id}  ${v.name.padEnd(18)} ${String(l.gender).padEnd(7)} ` +
                `${String(l.age).padEnd(12)} ${String(l.accent).padEnd(10)} ${l.description || ""}`);
  }
}

async function speak(text, part) {
  const c = CAST[part] || CAST.narrator;
  const res = await api(`/v1/text-to-speech/${c.voice}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: MODEL, voice_settings: c.settings })
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return Buffer.from(await res.arrayBuffer());
}

/* ---- main ---- */

const panels = readLines();
const jobs = [];
for (const p of panels)
  p.lines.forEach((ln, i) => jobs.push({ file: `${p.id}-${i}.mp3`, text: ln.text, part: ln.who }));

if (process.argv.includes("--list")) {
  if (!KEY) { console.error("set ELEVENLABS_API_KEY"); process.exit(1); }
  await list();
  process.exit(0);
}

const chars = jobs.reduce((n, j) => n + j.text.length, 0);
const perPart = {};
for (const j of jobs) perPart[j.part] = (perPart[j.part] || 0) + j.text.length;

console.log(`${panels.length} pages, ${jobs.length} lines, ${chars} characters`);
for (const [part, n] of Object.entries(perPart).sort((a, b) => b[1] - a[1]))
  console.log(`  ${part.padEnd(9)} ${String(n).padStart(6)} chars  ${CAST[part]?.name || "?"}`);

if (process.argv.includes("--dry")) process.exit(0);
if (!KEY) { console.error("set ELEVENLABS_API_KEY"); process.exit(1); }

mkdirSync(OUT, { recursive: true });
let made = 0, skipped = 0;
for (const [n, job] of jobs.entries()) {
  const path = join(OUT, job.file);
  if (existsSync(path)) { skipped++; continue; }
  try {
    writeFileSync(path, await speak(job.text, job.part));
    made++;
    if (made % 20 === 0) console.log(`  ${n + 1}/${jobs.length}...`);
  } catch (err) {
    console.error(`\nfailed on ${job.file}: ${err.message}`);
    console.error(`${made} written, ${jobs.length - made - skipped} left. Rerun to resume.`);
    process.exit(1);
  }
}
console.log(`done: ${made} written, ${skipped} already present`);
