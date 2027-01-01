// Keep ambient motion on a regular beat. Adding a fixed delay to the
// last draw loses a whole vsync whenever the timestamp is slightly early.
// A long pause drops missed frames instead of rendering a catch-up burst.
export function framePacing(limit) {
  const interval = 1000 / limit;
  let due = null;
  return function shouldDraw(now, immediate) {
    if (immediate || due === null || now >= due + interval) {
      due = now + interval;
      return true;
    }
    if (now + 1.5 < due) return false;
    due += interval;
    return true;
  };
}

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
  return function choose({ time, delta, elapsed, moving, shifting, reduced, revealedAt }) {
    if(opening) {
      // An actual WebGL frame has already been presented under the
      // eyelids. Include that time in warm-up; a direct link still uses
      // the conservative startup budget. Never resize under the mask.
      started ??= revealedAt ?? time;
      const warmup = revealedAt == null ? 1600 : 760;
      if (time-started<warmup || shifting || !(delta>0) || elapsed>650) return initial;
      opening=false;
      index=moving ? (delta>44 ? 2 : 1) : 0;
      cooldown=time+1600;
    }
    const scale = scales[index];
    if ((!mobile && time < 3400) || shifting || !(delta > 0) || elapsed > 650 || time < cooldown) {
      slow = stable = 0;
      return scale;
    }
    if (wasMoving !== moving) slow = stable = 0;
    wasMoving = moving;
    if (!moving && !reduced && delta > 45) {
      // A busy court can remain expensive while the camera is still.
      // Only sustained slow rAF callbacks justify easing the pixel load.
      // Cap that change at one step to keep the stationary view sharp.
      stable = 0;
      if (++slow >= 32 && index === 0) {
        index = 1;
        slow = 0;
        cooldown = time + 3200;
      }
      return scales[index];
    }
    if (mobile && !moving) {
      // A stationary phone should regain detail even on a 30 Hz display.
      slow = Math.max(0, slow - 2);
      stable += Math.min(elapsed,180);
      if (index && stable >= 1300) {
        index = 0;
        stable = 0;
        cooldown = time + 1700;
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
