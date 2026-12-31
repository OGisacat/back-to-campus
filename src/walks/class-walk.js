import { level } from '../grounds/terrain.js';
// Single continuous route. Coordinates follow the same treads and landing as
// Cheng stair 1. Check every sample against movement.limits in indoor-test.
import { clamp, PI } from '../engine/kit.js';
export const walkSeconds = 26;
const keys = [
  [0, 6.65, 32.08, 1.45, 0.151],
  [1.7, 10.03, 32.08, 1.568, 0.03],
  [5.6, 20.87, 32.08, 1.571, 0.067],
  [6.34, 22.64, 32.08, 1.571, 0.118],
  [8.84, 26.88, 32.08, 1.651, 0.034],
  [9.42, 27.71, 32.08, 2.36, -0.034],
  [10.13, 27.81, 32.73, 3.083, -0.127],
  [10.72, 27.81, 33.69, 3.54, -0.059],
  [11.3, 27.65, 34.26, 4.361, 0.048],
  [11.83, 26.88, 34.26, 4.711, 0.092],
  [14.26, 22.64, 34.26, 4.829, 0.018],
  [15.1, 21.02, 34.26, 5.295, -0.015],
  [15.88, 20.94, 33.21, 6.15, -0.006],
  [17.33, 21.03, 31.13, 6.22, 0.025],
  [19.3, 21.59, 29.26, 5.32, 0.078],
  [20.52, 21.59, 28.67, 4.71, 0.174],
  [21.35, 21.55, 28.67, 4.71, 0.161],
  [22.74, 19.36, 28.67, 4.719, 0.01],
  [23.54, 18.25, 28.67, 5.156, -0.071],
  [24.86, 17.19, 28.67, 6.061, -0.074],
  [26, 17.04, 28.67, 6.143, -0.083],
];
function slope(a, b, j) {
  return (b[j] - a[j]) / (b[0] - a[0]);
}
function tangent(keys, i, j) {
  if (i === 0 || i === keys.length - 1) return 0;
  const l = slope(keys[i - 1], keys[i], j),
    r = slope(keys[i], keys[i + 1], j);
  return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
}
export function smoothRoute(keys, time) {
  const t = clamp(time, 0, keys[keys.length - 1][0]);
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1][0] < t) i++;
  const a = keys[i],
    b = keys[i + 1],
    d = b[0] - a[0],
    s = (t - a[0]) / d;
  const at = (j) =>
    (1 - s) ** 2 * ((1 + 2 * s) * a[j] + s * d * tangent(keys, i, j)) +
    s * s * ((3 - 2 * s) * b[j] + (s - 1) * d * tangent(keys, i + 1, j));
  return [at(1), at(2), at(3), at(4)];
}
export function walkPose(t) {
  const [x, z, yaw, pitch] = smoothRoute(keys, t);
  const base = t < 10.45 ? 2 * clamp((x - 22.64) / 4.24, 0, 1) : 4 - 2 * clamp((x - 22.64) / 4.24, 0, 1);
  return [x, z, yaw, pitch, Math.max(base, x > 13 ? 0.026 : 0) + 0.004];
}
export function walkView(t) {
  const [x, z, yaw, pitch, floor] = walkPose(t);
  return {
    x,
    z,
    yaw,
    pitch,
    y: level(x, z) + 1.69 + floor + 0.013 * Math.sin(t * PI * 3.56) * clamp((walkSeconds - t) / 2, 0, 1),
  };
}
