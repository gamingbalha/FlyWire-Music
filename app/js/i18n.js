// Every visible app text in English and German. No DOM or storage access at import time,
// so the module also loads in Node for the tests.

export const LANGS = ["en", "de"];

export const STRINGS = {
  en: {
    "app.title": "FlyWire-Music",
    "app.how": "How does it work?",
    "lang.aria": "Language",
    "stat.neurons": "neurons",
    "stat.steps": "steps/s",
    "stat.spikes": "spikes/s",
    "brain.aria": "Fly brain: every dot is a neuron and lights up when it fires",
    "status.loading": "Loading the brain …",
    "status.calibrating": "Measuring rest …",
    "caption": "Interpretation of the active circuits, not measured feelings",
    "songs.heading": "Songs",
    "songs.empty": "No songs found in the Music folder. Copy MP3 files into it and reload the page (F5).",
    "file.pick": "Choose another file…",
    "file.drop": "or drag a song here",
    "mic.button": "🎤 Microphone",
    "mode.heading": "How the fly hears",
    "mode.aria": "Hearing mode",
    "mode.real": "Real fly",
    "mode.translated": "Translated",
    "modehelp.real": "Only tones between 100 and 400 Hz: as much as a real fly picks up with its antennae.",
    "modehelp.translated": "The whole song is shifted into the fly's hearing range, so it “hears” everything.",
    "play.play": "▶ Play",
    "play.pause": "⏸ Pause",
    "now.none": "No song selected",
    "now.song": "{name}",
    "now.error": "“{name}” can't be played",
    "now.blocked": "Click ▶ Play to start “{name}”",
    "now.mic": "Microphone. Tip: hold a phone playing music close to the laptop",
    "now.micDenied": "Microphone not allowed",
    "now.micDeniedKeep": "Microphone not allowed, still playing “{name}”",
    "bars.heading": "Activity compared with rest",
    "bars.recalibrate": "Measure rest again",
    "explain.item1": "<b>Real wiring.</b> All 139,255 neurons of a fly brain and their roughly 2.7 million connections come from the FlyWire project. Every dot sits where the neuron lies in the real brain.",
    "explain.item2": "<b>Hearing with the antennae.</b> Flies hear with the Johnston's organ in their antennae. They are most sensitive to low tones between about 100 and 400 Hz. The music drives exactly these hearing neurons; everything else follows from the wiring.",
    "explain.item3": "<b>Two hearing modes.</b> “Real fly” passes on only what a fly could really hear. “Translated” shifts the whole song into its hearing range, so it gets everything.",
    "explain.item4": "<b>Interpretation, not feelings.</b> The mood line is our interpretation of which known circuits (hearing, escape, movement, courtship …) are more active than at rest. Feelings can't be measured this way.",
    "explain.close": "Close",
    "drop.release": "Release the song here",
    "fatal.data.heading": "Brain data missing",
    "fatal.data.body": "Run <code>prep/build_data.py</code> once (see README.md) and reload the page.",
    "fatal.webgl.heading": "This browser can't draw the brain",
    "fatal.webgl.body": "The app needs WebGL2. Open it in a current Chrome or Edge with hardware acceleration turned on, then reload the page.",
    "fatal.crash.heading": "Something went wrong",
    "fatal.crash.body": "The app stopped. Reload the page with F5. The details are in the browser console (F12).",
    "mood.alarm": "Escape circuits active → stressed, wants to get away",
    "mood.balz": "Courtship song detectors firing → interested, attentive",
    "mood.aufgeregt": "Hears something loud and wants to move → excited",
    "mood.lauschen": "Listening closely → attentive",
    "mood.entspannt": "Feels gentle vibrations → relaxed, calm",
    "mood.ruhig": "Barely notices anything → calm, indifferent",
    "group.hoeren": "Hearing",
    "group.balz": "Courtship",
    "group.flucht": "Escape/startle",
    "group.bewegung": "Movement",
    "group.lernen": "Learning/memory",
    "group.navigation": "Navigation",
    "group.riechen": "Smell",
    "group.sehen": "Vision",
    "group.sonstiges": "Other",
  },
  de: {
    "app.title": "FlyWire-Music",
    "app.how": "Wie funktioniert das?",
    "lang.aria": "Sprache",
    "stat.neurons": "Neuronen",
    "stat.steps": "Schritte/s",
    "stat.spikes": "Spikes/s",
    "brain.aria": "Fliegenhirn: jeder Punkt ist ein Neuron, es leuchtet auf, wenn es feuert",
    "status.loading": "Gehirn wird geladen …",
    "status.calibrating": "Ruhe wird gemessen …",
    "caption": "Interpretation der aktiven Schaltkreise – keine gemessenen Gefühle",
    "songs.heading": "Songs",
    "songs.empty": "Keine Songs im Ordner Music gefunden. MP3-Dateien dort hineinkopieren und die Seite neu laden (F5).",
    "file.pick": "Andere Datei wählen…",
    "file.drop": "oder Song hierher ziehen",
    "mic.button": "🎤 Mikrofon",
    "mode.heading": "So hört die Fliege",
    "mode.aria": "Hörmodus",
    "mode.real": "Echte Fliege",
    "mode.translated": "Übersetzt",
    "modehelp.real": "Nur Töne zwischen 100 und 400 Hz – so viel bekommt eine echte Fliege mit ihren Antennen mit.",
    "modehelp.translated": "Die ganze Musik wird in den Hörbereich der Fliege verschoben, damit sie alles „hört“.",
    "play.play": "▶ Abspielen",
    "play.pause": "⏸ Pause",
    "now.none": "Kein Song ausgewählt",
    "now.song": "{name}",
    "now.error": "„{name}“ lässt sich nicht abspielen",
    "now.blocked": "Auf ▶ Abspielen klicken, um „{name}“ zu starten",
    "now.mic": "Mikrofon – Tipp: Handy mit Musik nah ans Laptop halten",
    "now.micDenied": "Mikrofon nicht erlaubt",
    "now.micDeniedKeep": "Mikrofon nicht erlaubt – weiter mit „{name}“",
    "bars.heading": "Aktivität im Vergleich zur Ruhe",
    "bars.recalibrate": "Ruhe neu messen",
    "explain.item1": "<b>Echte Verschaltung.</b> Alle 139.255 Neuronen eines Fliegenhirns und ihre rund 2,7 Millionen Verbindungen stammen aus dem FlyWire-Projekt. Jeder Punkt sitzt dort, wo das Neuron im echten Gehirn liegt.",
    "explain.item2": "<b>Hören mit den Antennen.</b> Fliegen hören mit dem Johnston-Organ in ihren Antennen. Am empfindlichsten sind sie für tiefe Töne zwischen etwa 100 und 400 Hz. Die Musik steuert genau diese Hörneuronen – alles andere folgt aus der Verschaltung.",
    "explain.item3": "<b>Zwei Hörmodi.</b> „Echte Fliege“ gibt nur weiter, was eine Fliege wirklich hören könnte. „Übersetzt“ verschiebt die ganze Musik in ihren Hörbereich, damit sie alles mitbekommt.",
    "explain.item4": "<b>Deutung, keine Gefühle.</b> Die Stimmungszeile ist unsere Interpretation, welche bekannten Schaltkreise (Hören, Flucht, Bewegung, Balz …) gerade aktiver sind als in Ruhe. Gefühle kann man so nicht messen.",
    "explain.close": "Schließen",
    "drop.release": "Song hier loslassen",
    "fatal.data.heading": "Gehirndaten fehlen",
    "fatal.data.body": "Bitte einmal <code>prep/build_data.py</code> ausführen (siehe README.de.md) und die Seite neu laden.",
    "fatal.webgl.heading": "Dieser Browser kann das Gehirn nicht zeichnen",
    "fatal.webgl.body": "Die App braucht WebGL2. Bitte in einem aktuellen Chrome oder Edge mit eingeschalteter Hardwarebeschleunigung öffnen und die Seite neu laden.",
    "fatal.crash.heading": "Etwas ist schiefgelaufen",
    "fatal.crash.body": "Die App ist stehen geblieben. Bitte die Seite mit F5 neu laden. Die Details stehen in der Browserkonsole (F12).",
    "mood.alarm": "Fluchtschaltkreise aktiv → gestresst, will weg",
    "mood.balz": "Balzlied-Detektoren feuern → interessiert, aufmerksam",
    "mood.aufgeregt": "Hört etwas Lautes und will sich bewegen → aufgeregt",
    "mood.lauschen": "Hört gespannt zu → aufmerksam",
    "mood.entspannt": "Spürt sanfte Schwingungen → entspannt, ruhig",
    "mood.ruhig": "Nimmt kaum etwas wahr → ruhig, gleichgültig",
    "group.hoeren": "Hören",
    "group.balz": "Balz",
    "group.flucht": "Flucht/Schreck",
    "group.bewegung": "Bewegung",
    "group.lernen": "Lernen/Gedächtnis",
    "group.navigation": "Orientierung",
    "group.riechen": "Riechen",
    "group.sehen": "Sehen",
    "group.sonstiges": "Sonstiges",
  },
};

let current = "en";

export function pickLang(saved, browserLang) {
  if (LANGS.includes(saved)) return saved;
  return /^de/i.test(browserLang || "") ? "de" : "en";
}

export const getLang = () => current;

export function setLang(lang) {
  current = LANGS.includes(lang) ? lang : "en";
  try { globalThis.localStorage?.setItem("lang", current); } catch { /* storage blocked: the switch still works */ }
  if (typeof document !== "undefined") {
    document.documentElement.lang = current;
    apply();
  }
}

export function initLang() {
  let saved = null;
  try { saved = globalThis.localStorage?.getItem("lang") ?? null; } catch { /* storage blocked */ }
  setLang(pickLang(saved, globalThis.navigator?.language));
}

export function t(key, vars = {}, lang = current) {
  const s = STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

export const numberFormat = (opts = {}, lang = current) => new Intl.NumberFormat(lang === "de" ? "de-DE" : "en-US", opts);

// Renders every marked element; dynamic texts are marked through show(), so a switch reaches them too.
export function apply(root = document) {
  for (const el of root.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n, JSON.parse(el.dataset.i18nVars || "{}"));
  for (const el of root.querySelectorAll("[data-i18n-html]")) el.innerHTML = t(el.dataset.i18nHtml);
  for (const el of root.querySelectorAll("[data-i18n-aria]")) el.setAttribute("aria-label", t(el.dataset.i18nAria));
}

export function show(el, key, vars = {}) {
  el.dataset.i18n = key;
  el.dataset.i18nVars = JSON.stringify(vars);
  el.textContent = t(key, vars);
}
