// Sample only frames that were actually drawn. Camera movement and resting
// views have different frame cadences. A short hitch cannot change quality.
export function renderQuality(initial = 1, mobile = false) {
  const scales = mobile ? [1, .89, .77] : [1, .82, .68, .58];
  let opening = mobile && initial<scales.at(-1);
  let started, index = Math.max(0, scales.indexOf(initial)),
    slow = 0,
    stable = 0,
    cooldown = 0,
    wasMoving = null;
  return function choose({ time, delta, elapsed, moving, shifting, reduced }) {
    if(opening) {
      // Measure from the first interactive frame, not navigationStart.
      // A slow download must not move this allocation into the reveal.
      started??=time;
      if (time-started<1600 || shifting || !(delta>0) || elapsed>650) return initial;
      opening=false;
      index=moving ? (delta>44 ? 2 : 1) : 0;
      cooldown=time+1600;
    }
    const scale = scales[index];
    if ((!mobile && time < 3400) || shifting || !(delta > 0) || elapsed > 650 || time < cooldown) {
      slow = stable = 0;
      return scale;
    }
    if (wasMoving !== moving) stable = 0;
    wasMoving = moving;
    if (mobile && !moving) {
      // The phone intentionally skips frames at rest. 30Hz rAF can
      // produce a 100ms inter-draw interval even with a fast GPU.
      slow=0;
      stable+=Math.min(elapsed,180);
      if(index && stable>=1300){
        index=0;
        stable=0;
        cooldown=time+1700;
      }
      return scales[index];
    }
    if (moving && delta > (mobile ? 48 : 44)) {
      stable = 0;
      if (++slow >= (mobile ? 20 : 14) && index < scales.length - 1) {
        index++;
        slow = 0;
        cooldown = time + 850;
      }
    } else {
      slow = moving ? Math.max(0, slow - 1) : 0;
      const enough = moving ? delta < (mobile ? 37 : 27) : elapsed < (reduced ? 170 : 85);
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
