import { test } from "node:test";
import assert from "node:assert/strict";
import { STRINGS, pickLang, t, numberFormat, setLang, getLang } from "../app/js/i18n.js";

const MOOD_KEYS = ["alarm", "balz", "aufgeregt", "lauschen", "entspannt", "ruhig"];
const GROUP_KEYS = ["hoeren", "balz", "flucht", "bewegung", "lernen", "navigation", "riechen", "sehen", "sonstiges"];

test("both languages have the same keys", () => {
  assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.de).sort());
  for (const lang of ["en", "de"]) {
    for (const [k, v] of Object.entries(STRINGS[lang])) assert.ok(typeof v === "string" && v.length > 0, `${lang}.${k}`);
  }
});

test("pickLang prefers a saved choice, then the browser language", () => {
  assert.equal(pickLang(null, "de-DE"), "de");
  assert.equal(pickLang(null, "en-US"), "en");
  assert.equal(pickLang("en", "de-AT"), "en");
  assert.equal(pickLang("de", "en-GB"), "de");
  assert.equal(pickLang("fr", "DE"), "de");
  assert.equal(pickLang(null, undefined), "en");
});

test("t fills placeholders and falls back to the key", () => {
  assert.equal(t("now.error", { name: "X" }, "en"), "“X” can't be played");
  assert.equal(t("no.such.key", {}, "de"), "no.such.key");
});

test("captions keep the honesty line", () => {
  assert.equal(t("caption", {}, "en"), "Interpretation of the active circuits, not measured feelings");
  assert.equal(t("caption", {}, "de"), "Interpretation der aktiven Schaltkreise – keine gemessenen Gefühle");
});

test("every mood and group key has text", () => {
  for (const lang of ["en", "de"]) {
    for (const k of MOOD_KEYS) assert.notEqual(t(`mood.${k}`, {}, lang), `mood.${k}`, `${lang} mood.${k}`);
    for (const k of GROUP_KEYS) assert.notEqual(t(`group.${k}`, {}, lang), `group.${k}`, `${lang} group.${k}`);
  }
  assert.equal(t("mood.ruhig", {}, "en"), "Barely notices anything → calm, indifferent");
  assert.equal(t("group.hoeren", {}, "en"), "Hearing");
});

test("every fatal screen has a heading and a body", () => {
  for (const lang of ["en", "de"]) {
    for (const kind of ["data", "webgl", "crash"]) {
      for (const part of ["heading", "body"]) assert.ok(STRINGS[lang][`fatal.${kind}.${part}`], `${lang} fatal.${kind}.${part}`);
    }
  }
});

test("number format follows the language", () => {
  assert.equal(numberFormat({}, "en").format(139255), "139,255");
  assert.equal(numberFormat({}, "de").format(139255), "139.255");
});

test("setLang works without a browser", () => {
  assert.doesNotThrow(() => setLang("de"));
  assert.equal(getLang(), "de");
  setLang("en");
  assert.equal(getLang(), "en");
});
