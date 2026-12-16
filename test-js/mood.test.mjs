import { test } from "node:test";
import assert from "node:assert/strict";
import { MoodPicker, MOOD_THRESHOLDS as T, HOLD_SEC } from "../app/js/mood.js";

const calm = { hoeren: 1, balz: 1, flucht: 1, bewegung: 1 };
const lvl = (o) => ({ ...calm, ...o });
const LAUSCHEN = lvl({ hoeren: T.hoerenLaut + 0.1 });

const first = (rel) => new MoodPicker().pick(rel, 0);

test("hold time", () => {
  assert.equal(HOLD_SEC, 2.0);
});

test("mood rule order", () => {
  assert.deepEqual(first(lvl({ flucht: T.flucht, balz: T.balz, hoeren: 9, bewegung: 9 })), { key: "alarm" });
  assert.deepEqual(first(lvl({ balz: T.balz, hoeren: 9, bewegung: 9 })), { key: "balz" });
  assert.deepEqual(first(lvl({ hoeren: T.hoerenLaut, bewegung: T.bewegung })), { key: "aufgeregt" });
  assert.deepEqual(first(lvl({ hoeren: T.hoerenLaut })), { key: "lauschen" });
  assert.deepEqual(first(lvl({ hoeren: T.hoerenSanft })), { key: "entspannt" });
  assert.deepEqual(first(calm), { key: "ruhig" });
});

test("mood hold", () => {
  const m = new MoodPicker();
  assert.equal(m.pick(calm, 0).key, "ruhig");
  for (let t = 0.1; t <= 2.0 + 1e-9; t += 0.1) assert.equal(m.pick(LAUSCHEN, t).key, "ruhig", `t=${t}`);
  assert.equal(m.pick(LAUSCHEN, 2.2).key, "lauschen");
});

test("a one-frame flicker restarts the hold timer", () => {
  const m = new MoodPicker();
  m.pick(calm, 0);
  m.pick(LAUSCHEN, 0.1);
  m.pick(LAUSCHEN, 1.5);
  m.pick(calm, 1.6); // flicker back
  m.pick(LAUSCHEN, 1.7); // timer restarts here
  assert.equal(m.pick(LAUSCHEN, 3.6).key, "ruhig"); // 1.9 s since restart
  assert.equal(m.pick(LAUSCHEN, 3.8).key, "lauschen"); // 2.1 s
});

test("mood returns to calm after silence", () => {
  const m = new MoodPicker();
  m.pick(LAUSCHEN, 0);
  assert.equal(m.pick(LAUSCHEN, 1).key, "lauschen");
  m.pick(calm, 10);
  assert.equal(m.pick(calm, 12.1).key, "ruhig");
});
