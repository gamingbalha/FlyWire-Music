import { test } from "node:test";
import assert from "node:assert/strict";
import { Sim, DEFAULT_PARAMS, Watchdog } from "../app/js/sim-core.js";
import { smallNet, randomNet, hasRealData, loadRealBrain } from "./helpers.mjs";

function firstSpikeStep(sim, steps, who) {
  for (let s = 0; s < steps; s++) {
    const sp = sim.step(1);
    if (sp.includes(who)) return s;
  }
  return -1;
}

test("single excitatory input fires target", () => {
  const sim = new Sim(smallNet([[0, 1, 40]], 2));
  sim.setDrive(Uint32Array.of(0), Float32Array.of(200));
  let first0 = -1, first1 = -1, count1 = 0;
  for (let s = 0; s < 200; s++) {
    const sp = sim.step(1);
    if (sp.includes(0) && first0 < 0) first0 = s;
    if (sp.includes(1)) { count1++; if (first1 < 0) first1 = s; }
  }
  assert.ok(count1 >= 1, "target never fired");
  assert.ok(first1 - first0 >= 4, `delay too short: ${first1 - first0}`);
});

test("inhibitory weight suppresses", () => {
  const sim = new Sim(smallNet([[0, 1, -40]], 2));
  sim.setDrive(Uint32Array.of(0), Float32Array.of(200));
  assert.equal(firstSpikeStep(sim, 200, 1), -1);
});

test("refractory limits rate", () => {
  const sim = new Sim(smallNet([], 1));
  sim.setDrive(Uint32Array.of(0), Float32Array.of(10000));
  const steps = 1000 / DEFAULT_PARAMS.dt;
  const spikes = sim.step(steps).length;
  assert.ok(spikes <= Math.floor(1000 / 2.2) + 1, `too many spikes: ${spikes}`);
  assert.ok(spikes > 100);
});

test("silent without input", () => {
  const sim = new Sim(randomNet(1000, 20), { ...DEFAULT_PARAMS, bgRate: 0, bgWeight: 0 });
  assert.equal(sim.step(2000).length, 0);
});

test("background gives low rate", () => {
  const sim = new Sim(smallNet([], 1000), { ...DEFAULT_PARAMS, bgRate: 5, bgWeight: 50 }); // unconnected: tests background alone
  const spikes = sim.step(2000).length; // 1 s
  const rate = spikes / 1000;
  assert.ok(rate > 0 && rate < 20, `mean rate ${rate}`);
});

test("drive can be cleared", () => {
  const sim = new Sim(smallNet([], 1));
  sim.setDrive(Uint32Array.of(0), Float32Array.of(200));
  assert.ok(sim.step(2000).length > 50);
  sim.setDrive(Uint32Array.of(0), Float32Array.of(0));
  assert.equal(sim.step(2000).length, 0);
});

const real = hasRealData() ? loadRealBrain() : null;
const joIdx = real ? Uint32Array.from([...real.meta.jo.A, ...real.meta.jo.B]) : null;

test("real brain saturation stays bounded", { skip: !real && "no app/data" }, () => {
  const sim = new Sim(real.net);
  sim.setDrive(joIdx, new Float32Array(joIdx.length).fill(150));
  const perSec = [];
  for (let s = 0; s < 10; s++) perSec.push(sim.step(2000).length / real.net.n);
  const last = perSec[9];
  const mid = perSec.slice(5, 9).reduce((a, b) => a + b) / 4;
  assert.ok(last < 30, `mean rate ${last} Hz`);
  assert.ok(last <= 1.2 * mid + 0.01, `still rising: ${perSec.map((x) => x.toFixed(2))}`);
});

test("real brain speed", { skip: !real && "no app/data" }, () => {
  const sim = new Sim(real.net);
  sim.setDrive(joIdx, new Float32Array(joIdx.length).fill(150));
  sim.step(200); // warm-up JIT
  const t0 = performance.now();
  sim.step(2000);
  const ms = performance.now() - t0;
  assert.ok(ms < 700, `1 simulated s took ${ms.toFixed(0)} ms`);
});

test("real brain calms down after sound stops", { skip: !real && "no app/data" }, () => {
  const sim = new Sim(real.net);
  sim.setDrive(joIdx, new Float32Array(joIdx.length).fill(150));
  sim.step(4000);
  sim.setDrive(joIdx, new Float32Array(joIdx.length));
  sim.step(1000); // 0.5 s to settle
  const after = sim.step(2000).length / real.net.n; // Hz per neuron
  assert.ok(after < 0.01, `still ${after.toFixed(3)} Hz per neuron after silence`);
});

test("rest shift brings neurons closer to threshold", () => {
  // one spike of weight 138 gives a ~6 mV bump: below the 7 mV gap at rest,
  // above the 5.5 mV gap with a 1.5 mV rest shift
  const fire = (restShift) => {
    const sim = new Sim(smallNet([[0, 1, 138]], 2), { ...DEFAULT_PARAMS, restShift });
    sim.setDrive(Uint32Array.of(0), Float32Array.of(20000)); // first step: neuron 0 fires
    sim.step(1);
    sim.setDrive(Uint32Array.of(0), Float32Array.of(0));
    return sim.step(200).includes(1);
  };
  assert.equal(fire(0), false);
  assert.equal(fire(1.5), true);
});

test("default rest shift is 0.5 mV", () => {
  assert.equal(DEFAULT_PARAMS.restShift, 0.5);
});

test("loud input for 20 s never tips the brain into runaway", { skip: !real && "no app/data" }, () => {
  // At restShift 1.5 this tipped by chance (memory circuits locked at ~0.5 Hz+).
  const LERN = real.meta.groups.find((g) => g.key === "lernen").id;
  let size = 0;
  for (const g of real.group) if (g === LERN) size++;
  for (const seed of [7, 11]) {
    const sim = new Sim(real.net, DEFAULT_PARAMS, seed);
    sim.setDrive(joIdx, new Float32Array(joIdx.length).fill(150));
    for (let s = 0; s < 20; s++) {
      let l = 0;
      for (const i of sim.step(2000)) if (real.group[i] === LERN) l++;
      assert.ok(l / size < 0.1, `seed ${seed}: memory circuits at ${(l / size).toFixed(2)} Hz after ${s} s`);
    }
  }
});

// Neuron 0 kicks neuron 1 once; then 1 and 2 keep exciting each other, like a tiny runaway.
function kickedLoop() {
  const sim = new Sim(smallNet([[0, 1, 200], [1, 2, 200], [2, 1, 200]], 3));
  sim.setDrive(Uint32Array.of(0), Float32Array.of(20000)); // first step: neuron 0 fires
  sim.step(1);
  sim.setDrive(Uint32Array.of(0), Float32Array.of(0));
  return sim;
}

test("reset puts a firing brain back to rest", () => {
  const sim = kickedLoop();
  assert.ok(sim.step(2000).length > 50, "the loop should keep itself going");
  sim.reset();
  assert.equal(sim.step(2000).length, 0);
  sim.setDrive(Uint32Array.of(0), Float32Array.of(20000)); // and it still reacts afterwards
  assert.ok(sim.step(200).length > 0);
});

test("watchdog flags firing that outlasts half a second of silence", () => {
  const dog = new Watchdog(1000);
  let firedAt = -1;
  for (let ms = 10; ms <= 2000 && firedAt < 0; ms += 10) if (dog.check(true, 10, 10)) firedAt = ms; // 1 Hz per neuron
  assert.ok(firedAt > 500 && firedAt <= 1000, `fired at ${firedAt} ms`);
});

test("watchdog leaves the brain alone while it hears something or falls quiet", () => {
  const dog = new Watchdog(1000);
  for (let ms = 0; ms < 5000; ms += 10) assert.equal(dog.check(false, 10, 10), false, "loud input");
  for (let ms = 0; ms < 5000; ms += 10) assert.equal(dog.check(true, ms < 100 ? 10 : 0, 10), false, "echo, then quiet");
});

test("watchdog catches a real runaway, and reset ends it", { skip: !real && "no app/data" }, () => {
  // At restShift 1.5 the brain tipped by chance; with seed 7 after about 4 s of loud input.
  const sim = new Sim(real.net, { ...DEFAULT_PARAMS, restShift: 1.5 }, 7);
  const dog = new Watchdog(real.net.n);
  sim.setDrive(joIdx, new Float32Array(joIdx.length).fill(150));
  sim.step(12000);
  sim.setDrive(joIdx, new Float32Array(joIdx.length));
  let fired = false;
  for (let s = 0; s < 100 && !fired; s++) fired = dog.check(true, sim.step(20).length, 10); // 1 s of silence
  assert.ok(fired, "runaway not caught within 1 s of silence");
  sim.reset();
  assert.equal(sim.step(2000).length, 0);
});

test("watchdog never resets a normal real brain after loud input", { skip: !real && "no app/data" }, () => {
  const sim = new Sim(real.net, DEFAULT_PARAMS, 7);
  const dog = new Watchdog(real.net.n);
  sim.setDrive(joIdx, new Float32Array(joIdx.length).fill(150));
  for (let s = 0; s < 400; s++) assert.equal(dog.check(false, sim.step(20).length, 10), false); // 4 s loud
  sim.setDrive(joIdx, new Float32Array(joIdx.length));
  for (let s = 0; s < 300; s++) assert.equal(dog.check(true, sim.step(20).length, 10), false); // 3 s of silence
});
