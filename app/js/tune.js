// Developer tool (tune.html): analyses the songs in Music/ offline with the
// exact app pipeline (spectrum -> JO rates -> simulation -> region meter) and
// prints per-second relative activity as JSON.
// Decoding happens here; the heavy work runs in tune-worker.js.
import { loadBrain } from "./data-loader.js";
import { DEFAULT_PARAMS } from "./sim-core.js";
import { FEATURE_PARAMS } from "./audio-features.js";

const out = document.getElementById("out");
const log = (s) => { out.textContent += `${s}\n`; };
const q = new URLSearchParams(location.search);
const SECONDS = +(q.get("sec") || 60);
const START = +(q.get("start") || 0);
const fparams = { ...FEATURE_PARAMS };
for (const k of ["floorDb", "ceilDb"]) if (q.has(k)) fparams[k] = +q.get(k);

(async () => {
  const brain = await loadBrain();
  const worker = new Worker(new URL("./tune-worker.js", import.meta.url), { type: "module" });
  worker.postMessage({ type: "brain", brain: { meta: brain.meta, group: brain.group, net: brain.net } });
  const run = (msg) => new Promise((r) => { worker.onmessage = (e) => (e.data.progress ? (document.title = e.data.progress) : r(e.data)); worker.onerror = (e) => log("WORKER ERROR " + e.message); worker.postMessage(msg); });
  const songs = await (await fetch("/api/songs")).json();
  const ctx = new OfflineAudioContext(1, 1, 48000);
  const result = { params: { ...DEFAULT_PARAMS, ...fparams, seconds: SECONDS, start: START }, runs: [] };
  const only = q.get("only"), modes = (q.get("modes") || "real,translated").split(",");
  for (const song of songs.filter((x) => !only || x.name.includes(only))) {
    const buf = await ctx.decodeAudioData(await (await fetch(song.url)).arrayBuffer());
    const mono = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) mono[i] += d[i] / buf.numberOfChannels; }
    for (const mode of modes) {
      const r = await run({ type: "run", mono, sr: buf.sampleRate, mode, seconds: SECONDS, start: START, fparams, levelsOnly: q.has("levels") });
      result.runs.push({ song: song.name, mode, perSec: r.perSec });
      log(`${song.name} / ${mode}: ${(r.ms / 1000).toFixed(1)} s`);
    }
  }
  window.tuneResult = result;
  log("DONE");
})().catch((e) => log("ERROR " + e.stack));
