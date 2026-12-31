import { lanePoint, wenLength } from '../streets/wenhua-path.mjs';
import { clamp, PI } from '../engine/kit.js';

// Steady look-ahead and a gentle turn to face the entrance, stopping at
// the hotel rather than leading the visitor beyond the model.
const end = 48;
function path(s) {
  const [x0, z0] = lanePoint(s - 2.8),
    [x, z] = lanePoint(s),
    [x1, z1] = lanePoint(s + 2.8);
  return [(x0 + 2 * x + x1) / 4, (z0 + 2 * z + z1) / 4];
}
function windowAt(s, at, width) {
  const f = clamp(1 - Math.abs(s - at) / width, 0, 1);
  return f * f * (3 - 2 * f);
}
export const wenhuaWalk = {
  end,
  pose(t) {
    const s = 3.44 + (wenLength - 20.53) * clamp(t / end, 0, 1);
    const [x, z] = path(s);
    const [px, pz] = path(s - 2.6),
      [nx, nz] = path(s + 5.8);
    let yaw = Math.atan2(nx - px, pz - nz);
    if (yaw > 0) yaw -= 2 * PI;
    yaw -= 0.32 * windowAt(s, 49, 10) + 1.18 * windowAt(s, 116, 18);
    return [x, z, Math.atan2(Math.sin(yaw), Math.cos(yaw)), 0.046 + 0.107 * windowAt(s, 115, 16), 0];
  },
  phase(t) {
    if (t < 9) return ['天桥南端 · 文化巷口', 'Wenhua Alley · South landing'];
    if (t < 33) return ['沿文化巷向南', 'South down Wenhua'];
    return ['云大宾馆旁', 'By the university hotel'];
  },
};
