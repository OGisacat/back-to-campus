// Uninterrupted walk from the north bend of the track, round the white wall and
// down the broad steps, past the old photograph viewpoint, across the Yi arcade, and up to
// the staff dining hall. Position is sampled on the actual terrain at each step.
import { smoothRoute } from './class-walk.js';
import { level } from '../grounds/terrain.js';
export const courtView = [-18.362, -55.434, -0.5205, 0.334, 0.012];
export const approachView = [35.01, -46.04, 0.859, 0.089, 0.014];
export const northSeconds = 39;
const keyframes = [
  [0, -8.726, -27.416, 1.548, 0.066],
  [1.36, -5.317, -27.698, 1.484, -0.026],
  [2.508, -1.357, -27.921, 1.398, 0.023],
  [3.143, 0.674, -28.485, 0.676, -0.021],
  [3.759, 1.387, -30.517, 0.148, 0.024],
  [4.7, 1.711, -33.745, -0.066, -0.091],
  [5.687, 1.621, -36.564, -0.892, -0.114],
  [6.749, 0.472, -38.086, -1.491, -0.093],
  [7.733, -0.897, -39.256, -0.224, -0.157],
  [8.735, -1.062, -41.958, -0.06, -0.296],
  [10.019, -1.151, -44.712, -0.372, -0.191],
  [11.105, -2.803, -47.267, -0.916, -0.014],
  [12.95, -8.682, -49.756, -0.968, 0.12],
  [15.28, -16.331, -53.985, -0.595, 0.291],
  [16.15, ...courtView.slice(0, 4)],
  [18.14, ...courtView.slice(0, 4)],
  [19.84, -16.022, -55.526, 1.004, 0.129],
  [21.05, -12.378, -55.339, 1.578, 0.025],
  [25.82, 3.654, -54.364, 1.56, 0.062],
  [28.62, 12.2, -54.373, 1.573, -0.047],
  [31.15, 20.93, -54.323, 1.602, 0.018],
  [33.49, 27.26, -53.959, 1.71, 0.024],
  [36.05, 32.69, -50.19, 1.145, 0.106],
  [37.52, ...approachView.slice(0, 4)],
  [39, 38.33, -45.683, 0.808, 0.088],
];
export function northPose(t) {
  const [x, z, yaw, pitch] = smoothRoute(keyframes, t);
  return [x, z, yaw, pitch, 0.012];
}
export function northView(t) {
  const [x, z, yaw, pitch, lift] = northPose(t);
  const stationary = t >= 16.15 && t <= 18.14;
  return {
    x,
    z,
    yaw,
    pitch,
    y: level(x, z) + 1.69 + lift + (stationary ? 0 : 0.011 * Math.sin(t * Math.PI * 3.35)),
  };
}
export function northPhase(t) {
  if (t < 3.45) return ['主操场北弯道', 'North bend'];
  if (t < 7.1) return ['绕过白墙，右转', 'Right past the white wall'];
  if (t < 10.45) return ['下宽台阶去初三', 'Steps to the court'];
  if (t < 14.56) return ['水泥篮球场', 'Concrete court'];
  if (t < 19.48) return ['初三 · 旧照机位', 'Photo viewpoint'];
  if (t < 25.79) return ['朝毅苑走', 'Across the court'];
  if (t < 31.23) return ['毅苑 · 架空层', 'Yi arcade'];
  if (t < 35.6) return ['走上石坡', 'Up the slope'];
  return ['毅苑东侧 · 教工食堂', 'Staff dining hall'];
}
