// Short, reusable mono sneaker sounds. The first contact is rubber on a
// surface, then the weight rolls onto the forefoot and the sole releases.
// There is no bass oscillator or sub-bass hit under the shoe.
export const shoeRate = 24000;
export const defaultFootLevel = 0.4;
// Mid-band corner, decay, toe, drag, material mode, peak, upper corner,
// friction length and modal decay. Rough and polished floors differ in
// texture as well as loudness.
export const materials = {
  concrete: [395, 0.027, 0.83, 0.25, 0.023, 0.139, 2320, 0.041, 0.018],
  paving: [438, 0.023, 0.78, 0.18, 0.021, 0.133, 1950, 0.036, 0.021],
  asphalt: [346, 0.022, 0.89, 0.35, 0.007, 0.129, 1610, 0.058, 0.015],
  tile: [555, 0.018, 0.74, 0.053, 0.062, 0.127, 2920, 0.021, 0.022],
  granite: [476, 0.021, 0.77, 0.12, 0.042, 0.136, 2420, 0.031, 0.024],
  steps: [434, 0.024, 0.82, 0.092, 0.05, 0.142, 2170, 0.034, 0.03],
  garage: [363, 0.029, 0.79, 0.154, 0.033, 0.121, 1700, 0.042, 0.032],
  track: [288, 0.03, 0.63, 0.068, 0.002, 0.102, 961, 0.031, 0.014],
  court: [337, 0.023, 0.7, 0.088, 0.018, 0.111, 1350, 0.029, 0.019],
  wood: [317, 0.03, 0.72, 0.08, 0.097, 0.137, 1530, 0.028, 0.036],
  bridge: [402, 0.026, 0.81, 0.165, 0.066, 0.135, 1830, 0.029, 0.037],
  metal: [515, 0.02, 0.69, 0.073, 0.085, 0.143, 2690, 0.029, 0.041],
  carpet: [249, 0.033, 0.61, 0.112, 0, 0.087, 786, 0.04, 0.013],
};
const modes = { wood: 263, bridge: 349, garage: 275, steps: 389, metal: 616, tile: 531, granite: 417 };
export function shoePrint(surface, running, variant, direction = 0) {
  const [midHz, decay, sole, grit, ring, peak, cut, scrape, resonance] = materials[surface] || materials.paving;
  let seed = 5213 + variant * 733 + midHz * 743 + Number(running) * 19;
  function noise() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  }
  const sr = shoeRate,
    tau = Math.PI * 2,
    soft = surface === 'track' || surface === 'carpet';
  const up = direction > 0,
    down = direction < 0;
  const tone = (1 + noise() * 0.062) * (running ? 1.041 : 1) * (up ? 1.046 : down ? 0.98 : 1);
  const delay = (running ? 0.028 : up ? 0.033 : down ? 0.053 : 0.047) + 0.007 * noise();
  const heelTime = decay * (running ? 0.89 : 1) * (1 + 0.083 * noise());
  const release = delay + 0.014 + noise() * 0.006;
  const time = Math.min(0.334, Math.max(0.219, release + 4.18 * scrape, 6 * resonance));
  const data = new Float32Array(Math.ceil(sr * time));
  const corner = (f) => 1 - Math.exp((-tau * f) / sr);
  const h = corner(cut * tone),
    m = corner(midHz * tone),
    l = corner(soft ? 115 : 158);
  const frequency = tau * (modes[surface] || 385) * tone;
  const heelMix = (up ? 0.64 : down ? 1.02 : 0.86) * (0.96 + noise() * 0.13);
  const toeMix = sole * (up ? 1.25 : down ? 0.86 : 1);
  const heelAttack = (soft ? 0.0072 : 0.0046) * (running ? 0.83 : 1);
  const padDecay = (soft ? 0.032 : 0.023) * (running ? 0.9 : 1);
  const dragMix = grit * (0.89 + noise() * 0.21);
  let hi = 0,
    top = 0,
    mid = 0,
    low = 0,
    dc = 0,
    peakSample = 0.0001,
    sum = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / sr,
      u = Math.max(0, t - delay),
      r = Math.max(0, t - release);
    // Smooth both the onset and the edges of the broadband scuff. This
    // avoids the click of an impulse and a sharp hiss on phone speakers.
    hi += h * (noise() - hi);
    top += h * (hi - top);
    mid += m * (top - mid);
    low += l * (mid - low);
    const contact = (1 - Math.exp(-t / heelAttack)) ** 2 * Math.exp(-t / heelTime);
    const pad = (1 - Math.exp(-u / 0.0054)) ** 2 * Math.exp(-u / padDecay);
    const brush = (1 - Math.exp(-r / 0.012)) * Math.exp(-r / scrape);
    const body = mid - low;
    const grain = top - mid;
    const front = heelMix * contact,
      roll = toeMix * pad;
    let v = front * (1.35 * body + 0.28 * grain) + roll * (0.96 * body + 0.34 * grain);
    v += dragMix * brush * (0.93 * grain + 0.43 * body) * (0.9 + 0.37 * noise());
    if (ring) {
      const tail = (1 - Math.exp(-t / 0.0029)) ** 2 * Math.exp(-t / resonance);
      const a = frequency * t;
      v += ring * tail * (0.66 * Math.sin(a) + 0.41 * Math.sin(a * 1.62) + 0.25 * Math.sin(2.73 * a));
    }
    // A second shallow high pass removes floor rumble without making
    // track rubber and carpet sound metallic.
    dc += l * (v - dc);
    const s = (v - dc) * Math.min(1, (data.length - 1 - i) / 480);
    data[i] = s;
    sum += s * s;
    peakSample = Math.max(peakSample, Math.abs(s));
  }
  // Bound loudness using energy per footfall, independent of tail length.
  // Running and descending need a quicker contact, not a heavier thud.
  const target = peak * (running ? 1.074 : 1) * (up ? 0.93 : down ? 1.03 : 1) * (0.99 + 0.035 * noise());
  const gain = target * Math.min(1 / peakSample, 0.051 / Math.sqrt(sum / sr));
  for (let i = 0; i < data.length; i++) data[i] *= gain;
  return data;
}
