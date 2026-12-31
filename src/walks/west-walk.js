import { smoothRoute } from './class-walk.js';
import { level, NORTH as lane, YARD } from '../grounds/terrain.js';

// Follow the turn at 00:41–00:43 of the tour. The coordinates are an
// interpretive walk through the model, not a measured camera trajectory.
export const westSeconds = 31;
export const wallView = [3.305, -37.099, -1.687, -0.177, 0];
export const laneView = [0.254, lane.axis, -Math.PI / 2, -0.086, 0];
const keys = [
  [0, 9.061, -25.644, 0.174, 0.043],
  [1.462, 8.584, -28.375, 0.077, 0.011],
  [3.02, 8.145, -31.768, -0.133, -0.016],
  [4.26, 7.664, -34.224, -0.746, -0.094],
  [5.451, 6.387, -36.624, -1.158, -0.126],
  [6.772, 3.305, -37.099, -1.444, -0.137],
  [7.615, 1.665, -37.637, -1.605, -0.101],
  [8.503, ...laneView.slice(0, 4)],
  [10.438, -5.476, -38.109, -1.608, -0.09],
  [13.92, -15.634, -38.217, -1.543, -0.092],
  [16.511, -23.408, -38.342, -1.598, -0.069],
  [18.843, -30.173, -38.299, -1.392, -0.052],
  [21.047, -36.283, -38.217, -1.529, -0.062],
  [22.672, -40.188, -38.174, -1.472, -0.062],
  [24.66, -44.619, -38.16, -0.985, -0.049],
  [25.989, -47.968, -38.059, -1.448, -0.066],
  [28.94, -54.862, -38.064, -1.677, -0.069],
  [31, -57.62, -38.073, -1.559, -0.094],
];
export function westPose(t) {
  const [x, z, yaw, pitch] = smoothRoute(keys, t);
  return [x, z, yaw, pitch, 0.003];
}
export function westView(t) {
  const [x, z, yaw, pitch, lift] = westPose(t);
  const bob = 0.011 * Math.sin(10.168 * t) * Math.min(1, t, westSeconds - t);
  return { x, z, yaw, pitch, y: level(x, z) + 1.69 + lift + bob };
}
export function westPhase(t) {
  if (t < 3.72) return ['毅苑 · 弧形窗', 'Yi · Curved windows'];
  if (t < 6.27) return ['在白墙边左转', 'Turn by the white wall'];
  if (t < 9.92) return ['右手台阶下到初三', 'Court steps to the right'];
  if (t < 16.92) return ['沿上操场围网下坡', 'Slope beside the track'];
  if (t < 23.68) return ['树荫下的西门路', 'West gate walk'];
  if (t < 28.31) return ['右侧是敏苑', 'Min to the right'];
  return ['西门 · 北院侧巷', 'West gate'];
}

// Continue from the same landing as the 31-second school route. Do not
// conflate the school gate with the outer gate of the university yard.
const { laneX, turnZ, outerX } = YARD;
const onward = [
  [0, ...westPose(westSeconds).slice(0, 4)],
  [1.48, -61.6, lane.axis, -1.49, -0.056],
  [2.5, -64.62, -38.41, -0.629, 0.016],
  [3.75, laneX, -41.47, -0.085, 0.021],
  [9.35, laneX, -59.54, 0.062, 0.042],
  [15.7, laneX, -80.05, -0.083, 0.039],
  [17.45, laneX, -85.37, -0.636, -0.031],
  [18.5, -66.87, -87.33, -1.307, -0.048],
  [19.55, -70.12, turnZ, -1.578, -0.019],
  [29.8, -103.05, turnZ, -1.508, 0.054],
  [35.7, -121.47, turnZ, -1.56, 0.03],
  [38.6, outerX - 2.76, turnZ, -1.661, 0.021],
  [40.51, -135.12, turnZ, -2.626, -0.042],
  [42.06, -138.4, -84.43, -4.135, 0.015],
  [44, -138.62, -84, -5.082, 0.034],
];
export const yardWalk = {
  end: 44,
  pose(t) {
    return [...smoothRoute(onward, t), 0.004];
  },
  phase(t) {
    if (t < 2.4) return ['出附中西门', 'School west gate'];
    if (t < 17.4) return ['北院巷内 · 向北', 'North Yard lane'];
    if (t < 21) return ['转向文昌巷', 'Turn towards Wenchang'];
    if (t < 38.55) return ['北院 · 文昌巷侧门', 'North Yard gate'];
    return ['文昌巷 · 回望北院', 'Wenchang Alley'];
  },
};
