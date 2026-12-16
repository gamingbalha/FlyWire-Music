// Mood line: an interpretation of which known circuits are active, relative to rest.
// Returns only a key; the visible text (and the caption saying it is no measured
// emotion) comes from i18n.js.

// Tuned once, globally, on 4 test songs. Values are relative to the
// 0.05 Hz rest floor, because the resting brain is silent.
export const MOOD_THRESHOLDS = { flucht: 2.2, balz: 2.0, hoerenLaut: 220, bewegung: 4.0, hoerenSanft: 20 };
export const HOLD_SEC = 2.0;

export function classify(rel, T = MOOD_THRESHOLDS) {
  if (rel.flucht >= T.flucht) return "alarm";
  if (rel.balz >= T.balz) return "balz";
  if (rel.hoeren >= T.hoerenLaut && rel.bewegung >= T.bewegung) return "aufgeregt";
  if (rel.hoeren >= T.hoerenLaut) return "lauschen";
  if (rel.hoeren >= T.hoerenSanft) return "entspannt";
  return "ruhig";
}

export class MoodPicker {
  constructor(thresholds = MOOD_THRESHOLDS, holdSec = HOLD_SEC) {
    this.T = thresholds;
    this.hold = holdSec;
    this.shown = null;
    this.pending = null;
    this.since = 0;
  }

  pick(rel, nowSec) {
    const cand = classify(rel, this.T);
    if (this.shown === null) {
      this.shown = cand;
    } else if (cand === this.shown) {
      this.pending = null;
    } else if (cand !== this.pending) {
      this.pending = cand;
      this.since = nowSec;
    } else if (nowSec - this.since >= this.hold) {
      this.shown = cand;
      this.pending = null;
    }
    return { key: this.shown };
  }
}
