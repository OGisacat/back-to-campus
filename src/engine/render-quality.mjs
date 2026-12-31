// Sample only frames that were actually drawn. Camera movement and resting
// views have different frame cadences. A short hitch cannot change quality.
export function renderQuality(initial = 1) {
  const scales = [1, 0.82, 0.68, 0.58];
  let index = Math.max(0, scales.indexOf(initial)),
    slow = 0,
    stable = 0,
    cooldown = 0,
    wasMoving = null;
  return function choose({ time, delta, elapsed, moving, shifting, reduced }) {
    const scale = scales[index];
    if (time < 3400 || shifting || !(delta > 0) || elapsed > 650 || time < cooldown) {
      slow = stable = 0;
      return scale;
    }
    if (wasMoving !== moving) stable = 0;
    wasMoving = moving;
    if (moving && delta > 44) {
      stable = 0;
      if (++slow >= 14 && index < scales.length - 1) {
        index++;
        slow = 0;
        cooldown = time + 850;
      }
    } else {
      slow = moving ? Math.max(0, slow - 1) : 0;
      const enough = moving ? delta < 27 : elapsed < (reduced ? 170 : 85);
      stable = enough ? stable + Math.min(elapsed, 150) : 0;
      // Increase a single step at a time, only after sustained headroom.
      if (index && stable >= (moving ? 4600 : 2200)) {
        index--;
        stable = 0;
        cooldown = time + 1200;
      }
    }
    return scales[index];
  };
}
