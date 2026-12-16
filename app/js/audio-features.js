// Turns an audio spectrum into firing rates for the fly's hearing neurons
// (Johnston's organ, JO-A / JO-B). Pure module: no Web Audio, testable in Node.
//
// "real":       only 100–400 Hz, the range a fly's antenna is most sensitive to.
// "translated": the whole music spectrum (30 Hz – 16 kHz) squeezed onto the
//               same 8 bands, so the fly "hears" everything.

export const BANDS = 8;
export const FEATURE_PARAMS = Object.freeze({
  realLo: 100, realHi: 400,
  trLo: 30, trHi: 16000,
  floorDb: -80, ceilDb: -20,
  maxRate: 150, // Hz, as for sensory input in Shiu et al. 2024
  onsetMix: 0.3,
  onsetTau: 0.15, // s
});

export function bandEdges(mode, params = FEATURE_PARAMS) {
  const lo = mode === "real" ? params.realLo : params.trLo;
  const hi = mode === "real" ? params.realHi : params.trHi;
  const e = new Float64Array(BANDS + 1);
  for (let k = 0; k <= BANDS; k++) e[k] = lo * Math.pow(hi / lo, k / BANDS);
  return e;
}

export class FeatureExtractor {
  constructor(sampleRate, fftSize, params = FEATURE_PARAMS) {
    this.p = { ...FEATURE_PARAMS, ...params };
    this.binHz = sampleRate / fftSize;
    this.nBins = fftSize / 2;
    this.ranges = {};
    for (const mode of ["real", "translated"]) {
      const e = bandEdges(mode, this.p);
      const r = new Int32Array(2 * BANDS);
      for (let b = 0; b < BANDS; b++) {
        let a = Math.ceil(e[b] / this.binHz), z = Math.floor(e[b + 1] / this.binHz);
        a = Math.min(Math.max(a, 1), this.nBins - 1);
        z = Math.min(Math.max(z, a), this.nBins - 1); // at least one bin
        r[2 * b] = a; r[2 * b + 1] = z;
      }
      this.ranges[mode] = r;
    }
    this.smooth = new Float32Array(BANDS);
    this.level = new Float32Array(BANDS);
    this.out = new Float32Array(BANDS);
  }

  /** dbSpectrum: AnalyserNode.getFloatFrequencyData output. dtSec: time since last call. */
  rates(dbSpectrum, mode, dtSec = 1 / 60) {
    const { floorDb, ceilDb, maxRate, onsetMix, onsetTau } = this.p;
    const r = this.ranges[mode === "real" ? "real" : "translated"];
    const alpha = 1 - Math.exp(-dtSec / onsetTau);
    for (let b = 0; b < BANDS; b++) {
      let sum = 0;
      const a = r[2 * b], z = r[2 * b + 1];
      for (let k = a; k <= z; k++) {
        const db = dbSpectrum[k];
        if (db > -200) sum += Math.pow(10, db / 10);
      }
      // total energy in the band (not the per-bin mean), so squeezing a wide
      // range of music into one band delivers all of its energy to the fly
      const db = sum > 0 ? 10 * Math.log10(sum) : -Infinity;
      const level = Math.min(1, Math.max(0, (db - floorDb) / (ceilDb - floorDb)));
      const onset = Math.min(1, Math.max(0, level - this.smooth[b]));
      this.smooth[b] += alpha * (level - this.smooth[b]);
      this.level[b] = level;
      const x = (1 - onsetMix) * level + onsetMix * onset * 4;
      this.out[b] = Math.min(maxRate, Math.max(0, maxRate * x));
    }
    return this.out;
  }
}

/** JO-B neurons get the low bands 0–3, JO-A neurons the high bands 4–7, round-robin. */
export function joBandAssignment(joA, joB) {
  const idx = new Uint32Array(joA.length + joB.length);
  const band = new Uint8Array(idx.length);
  let k = 0;
  joB.forEach((i, j) => { idx[k] = i; band[k++] = j % 4; });
  joA.forEach((i, j) => { idx[k] = i; band[k++] = 4 + (j % 4); });
  return { idx, band };
}
