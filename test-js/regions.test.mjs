import { test } from "node:test";
import assert from "node:assert/strict";
import { RegionMeter, displayRel } from "../app/js/regions.js";

// two groups of 10 neurons: ids 0-9 -> group 0, 10-19 -> group 1
const groupOf = Uint8Array.from({ length: 20 }, (_, i) => (i < 10 ? 0 : 1));
const sizes = Uint32Array.of(10, 10);
const DT = 0.1;

// feed `perTick` spikes per group per 0.1 s tick for `sec` seconds
function feed(m, perTick, sec) {
  for (let t = 0; t < sec / DT - 1e-9; t++) {
    const sp = [];
    perTick.forEach((k, g) => { for (let j = 0; j < k; j++) sp.push(g * 10 + (j % 10)); });
    m.add(Uint32Array.from(sp), groupOf);
    m.tick(DT);
  }
}

test("relative is 1 before calibration", () => {
  const m = new RegionMeter(sizes);
  feed(m, [5, 10], 2);
  assert.deepEqual([...m.relative()], [1, 1]);
});

test("rates are Hz per neuron", () => {
  const m = new RegionMeter(sizes);
  feed(m, [5, 10], 6);
  const r = m.rates();
  assert.ok(Math.abs(r[0] - 5) < 0.05 && Math.abs(r[1] - 10) < 0.05, [...r].join());
});

test("relative is 1 after calibrating on constant input", () => {
  const m = new RegionMeter(sizes);
  feed(m, [5, 10], 5);
  m.startCalibration();
  feed(m, [5, 10], 3);
  m.endCalibration();
  feed(m, [5, 10], 1);
  for (const x of m.relative()) assert.ok(Math.abs(x - 1) < 0.05, String(x));
});

test("doubling spikes doubles relative", () => {
  const m = new RegionMeter(sizes);
  feed(m, [5, 10], 5);
  m.startCalibration(); feed(m, [5, 10], 3); m.endCalibration();
  feed(m, [10, 10], 6);
  const rel = m.relative();
  assert.ok(Math.abs(rel[0] - 2) < 0.1 && Math.abs(rel[1] - 1) < 0.05, [...rel].join());
});

test("silence returns to baseline", () => {
  const m = new RegionMeter(sizes);
  feed(m, [2, 2], 5);
  m.startCalibration(); feed(m, [2, 2], 3); m.endCalibration();
  feed(m, [20, 20], 5);
  feed(m, [2, 2], 5);
  for (const x of m.relative()) assert.ok(x < 1.3, String(x));
});

test("silent baseline uses a floor instead of dividing by zero", () => {
  const m = new RegionMeter(sizes);
  m.startCalibration(); feed(m, [0, 0], 3); m.endCalibration();
  feed(m, [0, 0], 1);
  assert.deepEqual([...m.relative()].map((x) => Number.isFinite(x)), [true, true]);
});

test("display value: at or below rest reads x1, above rest unchanged", () => {
  assert.equal(displayRel(0), 1); // silent resting brain = "same as rest"
  assert.equal(displayRel(0.4), 1);
  assert.equal(displayRel(3.3), 3.3);
});
