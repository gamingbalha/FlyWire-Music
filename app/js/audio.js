// Web Audio: plays songs through the speakers and taps the signal for the fly.
// The analyser sits before the volume node, so the laptop volume does not
// change what the fly "hears".

export const FFT_SIZE = 8192;

export function createAudio() {
  const ctx = new AudioContext();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = FFT_SIZE;
  analyser.smoothingTimeConstant = 0;
  analyser.minDecibels = -140;
  analyser.maxDecibels = 0;
  const volume = ctx.createGain();
  volume.connect(ctx.destination);

  const el = new Audio();
  el.preload = "auto";
  const elSource = ctx.createMediaElementSource(el);
  let micStream = null, micSource = null, objectUrl = null;
  let source = "none"; // "file" | "mic" | "none"

  function useElement() {
    stopMic();
    elSource.disconnect();
    elSource.connect(analyser);
    elSource.connect(volume);
    source = "file";
  }

  function stopMic() {
    if (micSource) { micSource.disconnect(); micSource = null; }
    if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
  }

  async function playSrc(src) {
    useElement();
    el.src = src;
    // Not awaited: before the first click on the page this waits for one, and play() says why.
    ctx.resume();
    await el.play();
  }

  return {
    ctx,
    analyser,
    element: el,
    get source() { return source; },
    get playing() { return source === "mic" || (source === "file" && !el.paused && !el.ended); },
    async playUrl(url) {
      if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
      await playSrc(url);
    },
    async playFile(file) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(file);
      await playSrc(objectUrl);
    },
    async useMic() {
      // Ask first: if permission is denied (or there is no mic), this throws
      // and the current song keeps playing untouched.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      el.pause();
      elSource.disconnect();
      stopMic();
      micStream = stream;
      micSource = ctx.createMediaStreamSource(micStream);
      micSource.connect(analyser); // not to the speakers: no feedback
      source = "mic";
      await ctx.resume();
    },
    stop() { el.pause(); stopMic(); elSource.disconnect(); source = "none"; },
    pause() { el.pause(); },
    async resume() { await ctx.resume(); if (source === "file") await el.play(); },
  };
}
