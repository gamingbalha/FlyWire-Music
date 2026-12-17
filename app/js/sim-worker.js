// Runs the brain simulation off the main thread, paced to (at most) real time.
import { Sim, DEFAULT_PARAMS, Watchdog } from "./sim-core.js";
import { joBandAssignment } from "./audio-features.js";

const FRAME_MS = 33; // how often spikes are sent to the page
const WORK_MS = 12; // max continuous work per slice
const MAX_LAG_MS = 250; // if we fall further behind, stop trying to catch up

let sim = null, jo = null, joRates = null, dog = null;
let silent = true; // the page sends all zeros when nothing plays
let dt = DEFAULT_PARAMS.dt;
let simMsTotal = 0, wallRef = 0, simRef = 0;
let pending = [], pendingSteps = 0, pendingSimMs = 0, lastPost = 0;

function post() {
  let len = 0;
  for (const a of pending) len += a.length;
  const spikes = new Uint32Array(len);
  let o = 0;
  for (const a of pending) { spikes.set(a, o); o += a.length; }
  self.postMessage({ type: "frame", spikes, steps: pendingSteps, simMs: pendingSimMs }, [spikes.buffer]);
  pending = []; pendingSteps = 0; pendingSimMs = 0;
  lastPost = performance.now();
}

function loop() {
  const start = performance.now();
  // how far simulated time may advance: never ahead of the wall clock
  let dueMs = (start - wallRef) - (simMsTotal - simRef);
  if (dueMs > MAX_LAG_MS) { // fell behind: run as fast as we can, but don't try to catch up later
    wallRef = start - (simMsTotal - simRef) - MAX_LAG_MS;
    dueMs = MAX_LAG_MS;
  }
  while (dueMs >= dt && performance.now() - start < WORK_MS) {
    const k = Math.max(1, Math.min(20, Math.floor(dueMs / dt)));
    const sp = sim.step(k);
    if (sp.length) pending.push(sp);
    pendingSteps += k;
    pendingSimMs += k * dt;
    simMsTotal += k * dt;
    dueMs -= k * dt;
    if (dog.check(silent, sp.length, k * dt)) { sim.reset(); self.postMessage({ type: "reset" }); }
  }
  if (performance.now() - lastPost >= FRAME_MS) post();
  setTimeout(loop, 0);
}

self.onmessage = (e) => {
  const m = e.data;
  if (m.type === "init") {
    const params = { ...DEFAULT_PARAMS, ...(m.params || {}) };
    dt = params.dt;
    sim = new Sim(m.net, params, (Math.random() * 2 ** 31) | 0);
    jo = joBandAssignment(m.jo.A, m.jo.B);
    joRates = new Float32Array(jo.idx.length);
    dog = new Watchdog(m.net.n);
    sim.setDrive(jo.idx, joRates);
    wallRef = performance.now(); simRef = simMsTotal = 0; lastPost = wallRef;
    self.postMessage({ type: "ready" });
    loop();
  } else if (m.type === "drive" && sim) {
    for (let k = 0; k < jo.idx.length; k++) joRates[k] = m.rates[jo.band[k]];
    sim.setDrive(jo.idx, joRates);
    silent = !m.rates.some((r) => r > 0);
  }
};
