// Developer tool worker: runs the tuning analysis off the page's main thread.
import { Sim, DEFAULT_PARAMS } from "./sim-core.js";
import { FeatureExtractor, joBandAssignment, BANDS } from "./audio-features.js";
import { RegionMeter } from "./regions.js";

const FFT_SIZE = 8192;
const FPS = 60;
let brain = null, fft = null;

// --- AnalyserNode-equivalent spectrum: Blackman window, |X|/N, 20*log10
function makeFft(n) {
  const rev = new Uint32Array(n), bits = Math.log2(n);
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / n); sin[i] = -Math.sin((2 * Math.PI * i) / n); }
  const win = new Float64Array(n);
  for (let i = 0; i < n; i++) win[i] = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / n) + 0.08 * Math.cos((4 * Math.PI * i) / n);
  const re = new Float64Array(n), im = new Float64Array(n);
  return (x, off, outDb) => {
    for (let i = 0; i < n; i++) { const s = off + i >= 0 && off + i < x.length ? x[off + i] : 0; re[rev[i]] = s * win[i]; im[rev[i]] = 0; }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) for (let j = 0; j < half; j++) {
        const c = cos[j * step], s = sin[j * step];
        const tr = re[i + j + half] * c - im[i + j + half] * s, ti = re[i + j + half] * s + im[i + j + half] * c;
        re[i + j + half] = re[i + j] - tr; im[i + j + half] = im[i + j] - ti;
        re[i + j] += tr; im[i + j] += ti;
      }
    }
    for (let k = 0; k < n / 2; k++) {
      const mag = Math.hypot(re[k], im[k]) / n;
      outDb[k] = mag > 0 ? 20 * Math.log10(mag) : -Infinity;
    }
  };
}

function analyse(brain, mono, sr, mode, fft, SECONDS, START, fparams) {

  const { meta, group, net } = brain;
  const sizes = new Uint32Array(meta.groups.length); for (const g of group) sizes[g]++;
  const sim = new Sim(net, DEFAULT_PARAMS, 7);
  const jo = joBandAssignment(meta.jo.A, meta.jo.B);
  const joRates = new Float32Array(jo.idx.length);
  sim.setDrive(jo.idx, joRates);
  const meter = new RegionMeter(sizes);
  const fx = new FeatureExtractor(sr, FFT_SIZE, fparams);
  const spec = new Float32Array(FFT_SIZE / 2);
  const stepsPerFrame = 1000 / FPS / DEFAULT_PARAMS.dt;

  // 2 s silence calibration, as in the app
  meter.startCalibration();
  const stepsFor = (f) => Math.round((f + 1) * stepsPerFrame) - Math.round(f * stepsPerFrame);
  const dtSec = (k) => (k * DEFAULT_PARAMS.dt) / 1000;
  for (let f = 0; f < 2 * FPS; f++) { const k = stepsFor(f); meter.add(sim.step(k), group); meter.tick(dtSec(k)); }
  meter.endCalibration();

  const perSec = [];
  let acc = new Float64Array(meta.groups.length), lvl = new Float64Array(BANDS), n = 0;
  for (let f = 0; f < SECONDS * FPS; f++) {
    const t = START + f / FPS;
    fft(mono, Math.round((t % (mono.length / sr)) * sr) - FFT_SIZE, spec); // loops the song
    const rates = fx.rates(spec, mode, 1 / FPS);
    for (let k = 0; k < jo.idx.length; k++) joRates[k] = rates[jo.band[k]];
    sim.setDrive(jo.idx, joRates);
    const k = stepsFor(f);
    meter.add(sim.step(k), group);
    meter.tick(dtSec(k));
    const rel = meter.relative();
    for (let g = 0; g < acc.length; g++) acc[g] += rel[g];
    for (let b = 0; b < BANDS; b++) lvl[b] += fx.level[b];
    n++;
    if (n === FPS && perSec.length % 10 === 9) self.postMessage({ progress: `${mode} ${perSec.length + 1} s` });
    if (n === FPS) {
      const row = { t: Math.round(t) };
      meta.groups.forEach((g) => (row[g.key] = +(acc[g.id] / n).toFixed(2)));
      row.level = +(lvl.reduce((a, b) => a + b) / BANDS / n).toFixed(3);
      perSec.push(row);
      acc.fill(0); lvl.fill(0); n = 0;
    }
  }
  return perSec;
}


function levels(mono, sr, mode, fft, SECONDS, START, fparams) {
  const fx = new FeatureExtractor(sr, FFT_SIZE, fparams);
  const spec = new Float32Array(FFT_SIZE / 2);
  const out = [];
  let acc = new Float64Array(BANDS), rate = 0, n = 0;
  for (let f = 0; f < SECONDS * FPS; f++) {
    fft(mono, Math.round((START + f / FPS) * sr) - FFT_SIZE, spec);
    const r = fx.rates(spec, mode, 1 / FPS);
    for (let b = 0; b < BANDS; b++) { acc[b] += fx.level[b]; rate += r[b] / BANDS; }
    if (++n === FPS) { out.push({ bands: Array.from(acc, (x) => +(x / n).toFixed(2)), rate: +(rate / n).toFixed(1) }); acc.fill(0); rate = 0; n = 0; }
  }
  return out;
}

self.onmessage = (e) => {
  const m = e.data;
  if (m.type === "brain") { brain = m.brain; fft = makeFft(FFT_SIZE); return; }
  const t0 = performance.now();
  const perSec = m.levelsOnly ? levels(m.mono, m.sr, m.mode, fft, m.seconds, m.start, m.fparams)
    : analyse(brain, m.mono, m.sr, m.mode, fft, m.seconds, m.start, m.fparams);
  self.postMessage({ perSec, ms: performance.now() - t0 });
};
