import { test } from "node:test";
import assert from "node:assert/strict";
import { BANDS, FEATURE_PARAMS, bandEdges, FeatureExtractor, joBandAssignment } from "../app/js/audio-features.js";

const SR = 48000, FFT = 8192, BINS = FFT / 2;
const silence = () => new Float32Array(BINS).fill(-140);
function tone(hz, db = -20) {
  const s = silence();
  s[Math.round((hz * FFT) / SR)] = db;
  return s;
}
const close = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));

test("real edges are log-spaced 100..400 Hz", () => {
  const e = bandEdges("real");
  assert.equal(e.length, BANDS + 1);
  assert.ok(close(e[0], 100) && close(e[BANDS], 400));
  for (let k = 1; k < BANDS; k++) assert.ok(close(e[k] / e[k - 1], e[k + 1] / e[k]));
});

test("translated edges span 30..16000 Hz", () => {
  const e = bandEdges("translated");
  assert.ok(close(e[0], FEATURE_PARAMS.trLo) && close(e[BANDS], FEATURE_PARAMS.trHi));
});

test("silence gives zero rates", () => {
  const fx = new FeatureExtractor(SR, FFT);
  for (const mode of ["real", "translated"]) assert.deepEqual([...fx.rates(silence(), mode)], new Array(BANDS).fill(0));
});

test("5 kHz tone heard only when translated", () => {
  assert.ok(new FeatureExtractor(SR, FFT).rates(tone(5000), "real").every((r) => r === 0));
  assert.ok(Math.max(...new FeatureExtractor(SR, FFT).rates(tone(5000), "translated")) > 100);
});

test("150 Hz tone heard in real mode", () => {
  assert.ok(Math.max(...new FeatureExtractor(SR, FFT).rates(tone(150), "real")) > 100);
});

test("onset boosts the rate", () => {
  const fresh = new FeatureExtractor(SR, FFT).rates(tone(150, -50), "real");
  const fx = new FeatureExtractor(SR, FFT);
  let steady;
  for (let i = 0; i < 20; i++) steady = fx.rates(tone(150, -50), "real");
  assert.ok(Math.max(...fresh) > Math.max(...steady));
  assert.ok(Math.max(...steady) > 0);
});

test("rates never exceed maxRate", () => {
  const loud = new Float32Array(BINS).fill(0);
  for (const r of new FeatureExtractor(SR, FFT).rates(loud, "translated")) assert.ok(r <= FEATURE_PARAMS.maxRate);
});

test("band assignment: JO-B low bands, JO-A high bands, round-robin", () => {
  const { idx, band } = joBandAssignment([10, 11, 12, 13, 14, 15], [1, 2]);
  assert.deepEqual([...idx], [1, 2, 10, 11, 12, 13, 14, 15]);
  assert.deepEqual([...band], [0, 1, 4, 5, 6, 7, 4, 5]);
});

test("a tone's level does not depend on how wide its band is", () => {
  const narrow = new FeatureExtractor(SR, FFT); narrow.rates(tone(150, -40), "real");
  const wide = new FeatureExtractor(SR, FFT); wide.rates(tone(5000, -40), "translated");
  const a = Math.max(...narrow.level), b = Math.max(...wide.level);
  assert.ok(Math.abs(a - b) < 0.02, `narrow ${a.toFixed(3)} vs wide ${b.toFixed(3)}`);
});
