import { loadBrain, DataMissingError } from "./data-loader.js";
import { createRenderer } from "./render.js";
import { createAudio, FFT_SIZE } from "./audio.js";
import { FeatureExtractor, BANDS } from "./audio-features.js";
import { RegionMeter, displayRel } from "./regions.js";
import { MoodPicker } from "./mood.js";
import { initLang, setLang, getLang, show, apply, numberFormat } from "./i18n.js";

const $ = (id) => document.getElementById(id);
// Created at use time, so they follow the active language.
const fmt = () => numberFormat();
const fmt1 = () => numberFormat({ minimumFractionDigits: 1, maximumFractionDigits: 1 });
const CALIBRATION_SIM_SEC = 2.0;
const BAR_LOG_MAX = Math.log10(300); // bar is full at ×300 (hearing reaches about ×280)
const SHOWN_GROUPS = ["hoeren", "balz", "flucht", "bewegung", "lernen", "navigation", "riechen", "sehen"];

let mode = "real";
let audio = null, fx = null;
let current = null; // {name, url?, file?} or {mic: true}
let calibrating = false, calSimSec = 0;
let zeroSent = false;
let stopped = false; // set by showFatal: nothing keeps running behind the error screen
const stats = { neurons: null, steps: null, spikes: null };

function renderStats() {
  for (const [k, v] of Object.entries(stats)) if (v !== null) $(`st-${k}`).textContent = fmt().format(v);
}

function setupLangSwitch() {
  const btns = document.querySelectorAll(".segmented button[data-lang]");
  const mark = () => { for (const b of btns) b.setAttribute("aria-checked", String(b.dataset.lang === getLang())); };
  for (const b of btns) b.onclick = () => { setLang(b.dataset.lang); mark(); renderStats(); };
  mark();
}

// kind: "data", "webgl" or "crash". Nothing behind the screen stays reachable, so the song stops too.
function showFatal(kind, err) {
  if (err) console.error(err);
  stopped = true;
  if (audio) audio.stop();
  const f = $("fatal");
  for (const el of document.body.children) if (el !== f) el.inert = true; // keyboard and screen readers too
  f.querySelector("h2").dataset.i18n = `fatal.${kind}.heading`;
  f.querySelector("p").dataset.i18nHtml = `fatal.${kind}.body`;
  apply(f);
  f.hidden = false;
}

async function start() {
  initLang();
  setupLangSwitch();
  let brain;
  try {
    brain = await loadBrain();
  } catch (e) {
    if (e instanceof DataMissingError) { showFatal("data"); return; }
    throw e;
  }
  const { meta, pos, group, net } = brain;
  const colors = meta.groups.map((g) => g.color);
  const sizes = new Uint32Array(meta.groups.length);
  for (const g of group) sizes[g]++;

  stats.neurons = meta.n;
  renderStats();

  let renderer;
  try {
    renderer = createRenderer($("brain"), pos, group, colors);
  } catch (e) {
    showFatal("webgl", e);
    return;
  }
  const meter = new RegionMeter(sizes);
  const mood = new MoodPicker();
  const bars = buildBars(meta.groups);

  // --- simulation worker
  const worker = new Worker(new URL("./sim-worker.js", import.meta.url), { type: "module" });
  // fires when the worker file fails to load or the simulation throws
  worker.onerror = (e) => { worker.terminate(); showFatal("crash", e.message || e); };
  let stepsAcc = 0, spikesAcc = 0, simSecAcc = 0, statT = performance.now();
  worker.onmessage = (e) => {
    const m = e.data;
    if (m.type === "ready") { startCalibration(); return; }
    // the watchdog put a runaway brain back to rest; a rest measurement that saw it starts over
    if (m.type === "reset") { if (calibrating) startCalibration(); return; }
    if (m.type !== "frame") return;
    renderer.flash(m.spikes);
    meter.add(m.spikes, group);
    const simSec = m.simMs / 1000;
    meter.tick(simSec);
    stepsAcc += m.steps; spikesAcc += m.spikes.length; simSecAcc += simSec;
    if (calibrating) {
      calSimSec += simSec;
      if (calSimSec >= CALIBRATION_SIM_SEC) endCalibration();
    }
  };
  worker.postMessage({ type: "init", net, jo: meta.jo }); // structured clone keeps our copy

  function startCalibration() {
    calibrating = true; calSimSec = 0;
    meter.startCalibration();
    show($("overlay-text"), "status.calibrating");
    $("overlay").hidden = false;
    show($("mood-text"), "status.calibrating");
    shownMood = null; // so the mood line comes back after the measurement even if the mood is unchanged
  }
  function endCalibration() {
    calibrating = false;
    meter.endCalibration();
    $("overlay").hidden = true;
  }
  $("recalibrate").onclick = () => {
    if (audio && audio.playing) togglePlay();
    startCalibration();
  };

  // --- songs
  const songs = await fetch("/api/songs").then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const list = $("songs");
  $("songs-empty").hidden = songs.length > 0;
  for (const s of songs) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.textContent = s.name;
    b.onclick = () => choose({ name: s.name, url: s.url }, b);
    li.append(b);
    list.append(li);
  }
  $("file-input").onchange = (e) => {
    const f = e.target.files[0];
    if (f) choose({ name: f.name.replace(/\.[^.]+$/, ""), file: f }, null);
    e.target.value = "";
  };
  setupDrop();

  // --- mode switch
  const modeButtons = document.querySelectorAll(".segmented button[data-mode]");
  for (const b of modeButtons) {
    b.onclick = () => {
      mode = b.dataset.mode;
      for (const o of modeButtons) o.setAttribute("aria-checked", String(o === b));
      show($("mode-help"), `modehelp.${mode}`);
    };
  }
  show($("mode-help"), `modehelp.${mode}`);
  $("play").onclick = togglePlay;
  $("mic").onclick = useMic;
  $("how").onclick = () => $("explain").showModal();

  // --- per-frame loop
  const spec = new Float32Array(FFT_SIZE / 2);
  const zeros = new Float32Array(BANDS);
  let lastFrame = performance.now(), lastUi = 0;
  function frame(now) {
    if (stopped) return;
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    if (audio && audio.playing && !calibrating) {
      audio.analyser.getFloatFrequencyData(spec);
      const rates = fx.rates(spec, mode, dt);
      worker.postMessage({ type: "drive", rates: Float32Array.from(rates) });
      zeroSent = false;
    } else if (!zeroSent) {
      worker.postMessage({ type: "drive", rates: zeros });
      zeroSent = true;
    }
    renderer.draw();
    if (now - lastUi > 100) {
      lastUi = now;
      updateUi(now);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // A hidden tab gets no frames, so the fly would keep hearing the last sound level.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { worker.postMessage({ type: "drive", rates: zeros }); zeroSent = true; }
  });

  function updateUi(now) {
    const wall = (now - statT) / 1000;
    if (wall >= 1) {
      stats.steps = Math.round(stepsAcc / wall);
      stats.spikes = Math.round(simSecAcc > 0 ? spikesAcc / simSecAcc : 0);
      renderStats();
      stepsAcc = 0; spikesAcc = 0; simSecAcc = 0; statT = now;
    }
    const rel = meter.relative();
    const byKey = {};
    meta.groups.forEach((g) => (byKey[g.key] = rel[g.id]));
    for (const b of bars) {
      const r = rel[b.id];
      b.fill.style.transform = `translateX(${100 * (Math.max(0, Math.min(1, Math.log10(Math.max(r, 1)) / BAR_LOG_MAX)) - 1)}%)`;
      b.val.textContent = `×${fmt1().format(displayRel(r))}`;
    }
    if (!calibrating) setMood(mood.pick(byKey, now / 1000).key);
    show($("play"), audio && audio.playing ? "play.pause" : "play.play");
  }

  function buildBars(groups) {
    const ul = $("bars");
    return SHOWN_GROUPS.map((key) => {
      const g = groups.find((x) => x.key === key);
      const li = document.createElement("li");
      li.innerHTML = `<span></span><span class="track"><span class="fill"></span></span><span class="val"></span>`;
      show(li.children[0], `group.${key}`);
      li.querySelector(".val").textContent = `×${fmt1().format(1)}`;
      const fill = li.querySelector(".fill");
      fill.style.background = g.color;
      ul.append(li);
      return { id: g.id, fill, val: li.querySelector(".val") };
    });
  }
}

let shownMood = null;
function setMood(key) {
  if (key === shownMood) return;
  shownMood = key;
  const el = $("mood-text");
  el.classList.add("changing");
  setTimeout(() => { show(el, `mood.${key}`); el.classList.remove("changing"); }, 200);
}

function ensureAudio() {
  if (!audio) {
    audio = createAudio();
    fx = new FeatureExtractor(audio.ctx.sampleRate, FFT_SIZE);
    audio.element.addEventListener("ended", () => show($("play"), "play.play"));
  }
}

async function choose(song, button) {
  ensureAudio();
  current = song;
  $("mic").setAttribute("aria-pressed", "false");
  for (const b of document.querySelectorAll(".songs button")) b.setAttribute("aria-current", String(b === button));
  show($("now-playing"), "now.song", { name: song.name });
  $("play").disabled = false;
  try {
    if (song.url) await audio.playUrl(song.url);
    else await audio.playFile(song.file);
  } catch (e) {
    playFailed(song, e);
  }
}

// AbortError only means a newer song or a pause took over; NotAllowedError means the
// browser waits for a first click on the page before it plays sound.
function playFailed(song, e) {
  if (current !== song || e.name === "AbortError") return;
  show($("now-playing"), e.name === "NotAllowedError" ? "now.blocked" : "now.error", { name: song.name });
}

async function useMic() {
  ensureAudio();
  try {
    await audio.useMic();
    for (const b of document.querySelectorAll(".songs button")) b.setAttribute("aria-current", "false");
    current = { mic: true };
    $("play").disabled = false;
    $("mic").setAttribute("aria-pressed", "true");
    show($("now-playing"), "now.mic");
  } catch (e) {
    // the previous song (if any) keeps playing untouched
    $("mic").setAttribute("aria-pressed", String(!!current?.mic && audio.playing));
    if (current && !current.mic) show($("now-playing"), "now.micDeniedKeep", { name: current.name });
    else show($("now-playing"), "now.micDenied");
  }
}

async function togglePlay() {
  if (!current) return;
  ensureAudio();
  if (current.mic) {
    if (audio.playing) { audio.stop(); $("mic").setAttribute("aria-pressed", "false"); }
    else await useMic();
    return;
  }
  if (audio.playing) audio.pause();
  else if (audio.element.ended || audio.source === "none") await choose(current, document.querySelector('.songs button[aria-current="true"]'));
  else {
    const song = current;
    try {
      await audio.resume();
      if (current === song) show($("now-playing"), "now.song", { name: song.name });
    } catch (e) {
      playFailed(song, e);
    }
  }
}

function setupDrop() {
  const dz = $("dropzone");
  let depth = 0;
  window.addEventListener("dragenter", (e) => { e.preventDefault(); depth++; dz.hidden = false; });
  window.addEventListener("dragleave", () => { if (--depth <= 0) { depth = 0; dz.hidden = true; } });
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("drop", (e) => {
    e.preventDefault();
    depth = 0; dz.hidden = true;
    const f = [...(e.dataTransfer?.files || [])].find((x) => x.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|flac)$/i.test(x.name));
    if (f) choose({ name: f.name.replace(/\.[^.]+$/, ""), file: f }, null);
  });
}

start().catch((e) => showFatal("crash", e));
