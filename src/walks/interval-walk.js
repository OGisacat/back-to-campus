// A continuous one-minute walk. The route is evaluated against floors and
// collision volumes in indoor-test, including both flights of Cheng stair 3.
import { level } from '../grounds/terrain.js';
import { smoothRoute } from './class-walk.js';
import { clamp, PI } from '../engine/kit.js';
export const intervalSeconds = 60;
// Approach from the court through the easternmost arch. The south wing
// faces north, putting its ascending lane on the east as we enter.
const east = 60.58, west = 58.4, lip = 41.68, riseEnd = 45.92, turn = 46.87;
const court = [
  [0, 16.18, 62.99, 1.433, 0.118],
  [1.49, 17.267, 62.376, 1.285, 0.046],
  [3.1, 18.549, 59.615, 0.438, 0.015],
  [4.956, 18.718, 55.68, 0.047, -0.022],
  [6.861, 18.641, 50.612, -0.041, 0.053],
  [8.696, 18.233, 45.331, -0.369, -0.045],
  [9.72, 17.728, 43.751, -1.229, -0.017],
  [11.54, 13.979, 43.758, -1.557, -0.031],
  [13.68, 9.28, 43.328, -1.033, 0.086],
  [15.34, 8.673, 39.536, -0.282, 0.12],
  [19.31, 8.632, 27.947, -0.314, 0.021],
  [21.66, 8.171, 20.831, -0.62, 0.018],
  [23.49, 8.118, 15.446, 0.135, 0.041],
  [24.703, 9.681, 14.87, 1.297, 0.081],
  [26.09, 13.844, 14.749, 1.568, 0.031],
  [30.743, 28.511, 14.716, 1.412, 0.059],
  [32.36, 32.056, 12.69, 1.099, 0.042],
  [34.21, 36.829, 11.792, 0.29, 0.072],
  [35.26, 38.319, 11.384, 0.695, 0.115],
  [36.61, 38.515, 11.406, 1.864, 0.061],
  [37.93, 38.516, 12.053, 2.937, 0.041],
  [39.03, 38.364, 14.824, 3.212, 0.022],
  [41.03, 38.364, 20.663, 3.268, -0.064],
  [43.64, 38.34, 28.216, 3.107, -0.055],
];
// Allow time for the longer route through the arcade without speeding up
// the turn or changing the duration of the one-minute recess walk.
const pace = 39 / 43.64;
const path = [
  ...court.map(([t, ...pose]) => [t * pace, ...pose]),
  [40.36, 39.531, 31.588, 2.247, 0.127],
  [41.86, 43.635, 32.436, 1.711, 0.104],
  [44.04, 50.287, 33.957, 1.996, 0.114],
  [45.77, 55.736, 34.861, 2.139, 0.079],
  [47.09, 59.458, 35.561, 2.532, 0.082],
  [48.12, east, 37.817, 3.08, 0.079],
  [49.117, east, 40.292, PI, 0.134],
  [49.769, east, lip, PI, 0.162],
  [51.797, east, riseEnd, 3.714, -0.012],
  [52.394, east, turn, 4.48, -0.179],
  [53.03, (east+west)/2, turn, 5.093, -0.139],
  [53.675, west, turn, 5.827, -0.006],
  [54.209, west, riseEnd, 6.18, 0.106],
  [56.288, west, lip, 6.074, 0.038],
  [56.854, west, 40.575, 5.685, 0.012],
  [57.613, 57.291, 39.994, 4.909, 0.028],
  [58.803, 53.888, 40.095, 4.975, 0.011],
  [60, 51.179, 39.461, 5.978, -0.244],
];
export function intervalPose(t) {
  const [x, z, yaw, pitch] = smoothRoute(path, t);
  // The court and the arcade are level. Begin rising only inside the stair.
  const q = clamp((z - lip) / (riseEnd - lip), 0, 1);
  const y = t < 49 ? 0 : t < 53.03 ? 2*q : 4 - 2*q;
  return [x, z, yaw, pitch, y + 0.015];
}
export function intervalView(t) {
  const [x, z, yaw, pitch, h] = intervalPose(t);
  return {
    x,
    z,
    yaw,
    pitch,
    y: 1.69 + level(x, z) + h + 0.014 * Math.sin(t * PI * 3.52) * clamp((intervalSeconds - t) * 0.75, 0, 1),
  };
}
export function intervalPhase(t) {
  if (t < 5.2 * pace) return ['正苑前 · 排球场', 'South courts'];
  if (t < 13.51 * pace) return ['诚苑南翼', 'Cheng arcade'];
  if (t < 24.12 * pace) return ['跑道旁的树荫', 'Plane tree walk'];
  if (t < 31.13 * pace) return ['架空层 · 球台', 'Table tennis'];
  if (t < 36.62 * pace) return ['诚苑内院 · 排球场', 'Courtyard courts'];
  if (t < 44.8 * pace) return ['高花台与羽毛球场之间', 'Beside the badminton court'];
  if (t < 48.34) return ['诚苑南翼 · 穿过拱廊', 'South wing · Through the arcade'];
  if (t < 56.531) return ['楼内 3 号楼梯', 'Inside Cheng · Stair 3'];
  return ['二楼外廊', 'Upper gallery'];
}
