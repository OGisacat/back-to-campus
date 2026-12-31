// Re-voiced from the public-domain "Cambridge Quarters" score, Grove,
// A Dictionary of Music and Musicians, vol. 4 (Macmillan, 1900), p. 575.
// https://en.wikisource.org/wiki/Page:A_Dictionary_of_Music_and_Musicians_vol_4.djvu/591
// The school has not confirmed these calls. No recording is sampled.
const D = 74,
  E = 76,
  Fsharp = 78,
  A = 69;
const phrases = {
  begin: [
    [D, Fsharp, E, A],
    [D, E, Fsharp, D],
  ], // Second quarter
  end: [
    [Fsharp, D, E, A],
    [A, E, Fsharp, D],
  ], // Third quarter, bars 1–2
};
const voices = new Map();
const rate = 24000;
const tau = 2 * Math.PI;
function keyTone(note, bright) {
  const id = note + Number(bright) * 128;
  if (voices.has(id)) return voices.get(id);
  const f = 440 * 2 ** ((note - 69) / 12),
    len = Math.floor(rate * 2.05);
  const out = new Float32Array(len);
  // A clear fundamental, soft strike, and a short metallic edge. Use
  // time-varying envelopes so notes can ring through one another.
  for (const [ratio, strength, seconds] of [
    [1, 0.76, 0.429],
    [1.0023, 0.146, 0.323],
    [2.001, 0.157, 0.216],
    [3.013, bright ? 0.094 : 0.061, 0.157],
    [4.078, 0.063, 0.084],
    [5.392, bright ? 0.071 : 0.03, 0.069],
    [6.848, 0.032, 0.045],
  ]) {
    const u = (f * ratio * tau) / rate;
    const fall = Math.exp(-1 / (rate * seconds));
    let gain = strength;
    for (let i = 0; i < len; i++) {
      out[i] += gain * Math.sin(i * u);
      gain *= fall;
    }
  }
  for (let i = 0; i < len; i++) {
    const attack = 1 - Math.exp(-i / (rate * 0.0048));
    out[i] *= attack * Math.min(1, (len - i) / (rate * 0.28));
  }
  voices.set(id, out);
  return out;
}
const rendered = new Map();
export function chimePCM(kind) {
  if (!Object.hasOwn(phrases, kind)) throw new Error('Unknown bell');
  if (rendered.has(kind)) return rendered.get(kind);
  const notes = phrases[kind],
    beat = kind === 'end' ? 0.465 : 0.423;
  const duration = beat * (5 * notes.length - 2) + 2.364;
  const data = new Float32Array(Math.ceil(duration * rate));
  for (const [bar, group] of notes.entries()) {
    for (const [n, pitch] of group.entries()) {
      const wave = keyTone(pitch, kind !== 'end');
      const start = Math.round((0.032 + (bar * 5 + n) * beat) * rate);
      const level = [0.94, 0.87, 0.84, 1.0][n] * 0.26;
      for (const [seconds, mix] of [
        [0, 1],
        [0.059, 0.139],
        [0.101, 0.083],
        [0.154, 0.06],
        [0.218, 0.035],
      ]) {
        const offset = start + Math.round(seconds * rate);
        for (let i = 0; i < wave.length; i++) data[i + offset] += wave[i] * level * mix;
      }
    }
  }
  const result = { rate, data };
  rendered.set(kind, result);
  return result;
}
export function classroomBell(kind, ended = () => {}, shared = null, gain = 0.72) {
  let ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('No Web Audio');
    ctx = shared || new AC();
    const { rate, data } = chimePCM(kind);
    const buffer = ctx.createBuffer(1, data.length, rate);
    buffer.getChannelData(0).set(data);
    const src = ctx.createBufferSource(),
      level = ctx.createGain();
    src.buffer = buffer;
    level.gain.value = gain;
    src.connect(level);
    level.connect(ctx.destination);
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      src.disconnect();
      level.disconnect();
      if (!shared) ctx.close().catch(() => {});
      ended();
    };
    src.onended = finish;
    ctx.resume().catch(finish);
    src.start(ctx.currentTime + 0.026);
    return () => {
      if (done) return;
      level.gain.setTargetAtTime(0, ctx.currentTime, 0.012);
      try {
        src.stop(ctx.currentTime + 0.057);
      } catch {
        finish();
      }
    };
  } catch {
    if (!shared) ctx?.close?.().catch(() => {});
    queueMicrotask(ended);
    return () => {};
  }
}
