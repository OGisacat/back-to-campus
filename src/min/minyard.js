import { splitParking } from './parking.js';
import { northernEntry } from './min-entry.js';
import { northTerraces } from './north-grounds.js';
import * as T from 'three';
import { LOW, NORTH } from '../grounds/terrain.js';
import { PI, half, rand, pick, TAU, labelTexture, surface, paintMat, layoutSeed } from '../engine/kit.js';
const dark = 0x242e30,
  aluminum = 0xa8b1ad,
  rust = 0x874333;
export function cycleMaker(k) {
  const { stick, pole, box, put, local, contact, mat, shapes } = k;
  shapes.tyre = new T.TorusGeometry(1, 0.125, 5, 16);
  shapes.thinTyre = new T.TorusGeometry(1, 0.061, 5, 18);
  shapes.spokes = new T.CylinderGeometry(0.5, 0.5, 1, 12);
  const spokes = paintMat(
    surface(128, 128, (c) => {
      c.strokeStyle = '#dcded5';
      c.lineWidth = 1.3;
      c.beginPath();
      for (let i = 0; i < 14; i++) {
        let t = (i * PI) / 14;
        c.moveTo(64 + 62 * Math.cos(t), 64 + 62 * Math.sin(t));
        c.lineTo(64 - 62 * Math.cos(t), 64 - 62 * Math.sin(t));
      }
      c.stroke();
      c.beginPath();
      c.arc(64, 64, 60, 0, TAU);
      c.lineWidth = 4;
      c.stroke();
    }),
    { alphaTest: 0.27, side: T.DoubleSide },
  );
  const colors = [0x185674, 0xb9312a, 0xb9c5c7, 0x246261, 0xc3a934, 0x743b43, 0x275388, 0x405156, 0xe8e7d6];
  return function bike(x, z, a, base, motor = false) {
    const col = pick(colors),
      tx = motor ? 0.558 : 0.551,
      R = motor ? 0.251 : 0.344;
    local(x, base + 0.015, z, a, () => {
      const rod = (a, b, r, c = col) => stick(a, b, r, c, false, mat.base, false);
      contact(0, 0, 2.13, 0.66, 0.026);
      for (const s of [-1, 1]) {
        const u = tx * s,
          y = R * (motor ? 1.123 : 1.06);
        put(motor ? 'tyre' : 'thinTyre', u, y, 0, R, R, R, dark, mat.base, 0, false);
        put('plane', u, y, 0, R * 2, R * 2, 1, 0xffffff, spokes, 0, false);
        put(
          'pole',
          u,
          y,
          0,
          motor ? 0.198 : 0.071,
          0.141,
          motor ? 0.198 : 0.071,
          aluminum,
          mat.base,
          [half, 0, 0],
          false,
        );
      }
      rod([tx, R, 0], [0.354, 1.081, 0], 0.031);
      rod([0.364, 1.073, -0.284], [0.364, 1.073, 0.284], 0.022, aluminum);
      for (const s of [-1, 1]) {
        box(0.304, 1.068, s * 0.26, 0.172, 0.052, 0.06, dark, mat.base, false);
        if (motor) {
          rod([0.358, 1.076, 0.219 * s], [0.416, 1.244, 0.323 * s], 0.012, dark);
          put('ball', 0.408, 1.262, 0.326 * s, 0.032, 0.056, 0.083, 0x4d666b, mat.base, 0, false);
        }
      }
      if (motor) {
        put('ball2', -0.357, 0.55, 0, 0.516, 0.193, 0.233, col);
        put('box', -0.132, 0.512, 0, 0.498, 0.352, 0.378, col, mat.base, [0, 0, -0.085]);
        put('box', 0.355, 0.61, 0, 0.171, 0.766, 0.351, col, mat.base, [0, 0, 0.175]);
        box(0.115, 0.323, 0, 0.476, 0.121, 0.368, 0x383838);
        put('ball2', -0.334, 0.744, 0, 0.413, 0.093, 0.199, 0x302c2a);
        box(-0.77, 0.684, 0, 0.111, 0.079, 0.229, 0xf13421);
        box(-0.83, 0.553, 0, 0.031, 0.131, 0.204, 0xc3be95);
        put('ball2', 0.482, 0.929, 0, 0.114, 0.11, 0.164, 0xece4cf, mat.base, 0, false);
        box(-0.68, 0.813, 0, 0.296, 0.209, 0.344, pick([col, dark]), mat.base, false);
        put('ball2', -0.68, 0.94, 0, 0.174, 0.063, 0.193, 0x34363b, mat.base, 0, false);
        box(-0.839, 0.823, 0, 0.036, 0.059, 0.294, 0xab3021, mat.base, false);
        rod([0.06, 0.316, 0], [-0.05, 0.035, 0.18], 0.018, dark);
      } else {
        rod([-tx, R, 0], [0.021, 0.32, 0], 0.017);
        rod([-tx, R, 0], [-0.17, 0.897, 0], 0.021);
        rod([-0.202, 1.028, 0], [0.015, 0.317, 0], 0.026);
        rod([0.015, 0.317, 0], [0.414, 0.837, 0], 0.026);
        rod([-0.16, 0.821, 0], [0.418, 0.863, 0], 0.022);
        put('ball', -0.22, 1.011, 0, 0.211, 0.065, 0.123, dark, mat.base, 0, false);
        box(-0.581, 0.776, 0, 0.424, 0.026, 0.18, aluminum, mat.base, false);
        rod([-0.686, 0.754, 0], [-tx, R, 0], 0.012, aluminum);
        rod([0.018, 0.326, 0], [-0.089, 0.012, 0.16], 0.014, aluminum);
        put('thinTyre', 0.01, 0.328, 0.064, 0.104, 0.104, 0.11, aluminum, mat.base, 0, false);
      }
      if (rand() > 0.23) {
        const y = motor ? 0.8 : 0.907;
        box(0.626, y - 0.11, 0, 0.27, 0.029, 0.31, 0x3e4140, mat.base, false);
        for (let i of [-1, 1]) {
          box(0.626, y + 0.12, 0.173 * i, 0.325, 0.017, 0.018, dark, mat.base, false);
          box(0.626 + 0.16 * i, y + 0.12, 0, 0.017, 0.017, 0.349, dark, mat.base, false);
          for (let n = -1; n <= 1; n++)
            box(0.626 + n * 0.131, y, 0.153 * i, 0.012, 0.245, 0.013, dark, mat.base, false);
        }
      }
    });
  };
}
export function northGround(k, plants) {
  const { box, board, pole, wall, stick, put, ground, mat, local, contact } = k;
  const { bush, planter, tree } = plants;
  northTerraces(k, plants);
  northernEntry(k, plants);
  // Short paved connection to the public street beyond the western lane.
  function slab(x1, x2, z1, z2, lower, higher) {
    let a = Math.atan2(higher - lower, z2 - z1);
    put(
      'box',
      (x1 + x2) / 2,
      (higher + lower) / 2 - 0.08,
      (z1 + z2) / 2,
      x2 - x1,
      0.16,
      Math.hypot(z2 - z1, higher - lower),
      0xc4bcae,
      mat.paving,
      [-a, 0, 0],
      false,
    );
  }
  const bike = cycleMaker(k);
  splitParking(k, bike);
  layoutSeed(2272344554);
  // Keep the footway between the arches and the court clear.
  for (let j = 0; j < 13; j++) {
    const z = -68.78 + 1.828 * j;
    ground(-43.069, z, 4.842, 1.804, j % 2 ? 0xd1cbbc : 0xd4d0c3, LOW + 0.018, mat.granite);
    box(-40.638, LOW + 0.017, z, 0.045, 0.021, 1.838, 0xb3ad9e, mat.base, false);
  }
  // Gate to the lane beside Min Yuan. Its exact historical position is interpretive.
  // Continuous paving between the north end and the approach ramp.
  // Do not draw a second pavement at the same height at either end.
  ground(-66, 9.95, 10, 154.1, 0xbdb5a6, LOW, mat.paving);
  ground(-66, -82.8, 10, 31.4, 0xb8b4a6, LOW, mat.paving);
  slab(-71, -61, 87, 90, LOW, -1.05);
  ground(-66, 88.75, 10, 3.5, 0xbcb6a6, LOW, mat.paving);
  // At the end of the tree walk a small white-and-blue booth is visible
  // beside a red barred gate. Leave a clear pedestrian opening into the lane.
  const cream = 0xf4efdf,
    ink = 0x334958,
    blue = 0x2c4b75,
    paint = 0x8f4033;
  const gate = NORTH.axis, lodge = NORTH.lodge;
  local(lodge.x, LOW, lodge.z, 0, () => {
    const periwinkle = 0x627889;
    box(0, 1.483, 0, 4.916, 2.989, 2.702, 0xefeede, mat.facade);
    wall(0, 0, 4.96, 2.724, -0.05, 3.204);
    box(0, 0.424, 0, 4.981, 0.882, 2.768, blue, mat.facade);
    box(0, 0.128, 0, 5.046, 0.254, 2.817, 0x5b626b, mat.granite);
    box(0, 0.864, 0, 5.024, 0.092, 2.792, periwinkle);
    for (let [h, w, d, c] of [
      [2.814, 5.381, 3.254, cream],
      [2.987, 5.357, 3.241, 0xa4a59f],
      [3.128, lodge.roofW, lodge.roofD, cream],
    ]) {
      box(0, h, 0, w, 0.179, d, c, mat.facade);
    }
    const windows = (w, n) => {
      box(0, 1.766, 0.033, w + 0.107, 1.286, 0.046, 0x3a444f);
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * w;
        box(x, 1.739, 0.063, w / n - 0.026, 1.178, 0.052, 0xa9b9c1, mat.glass, false);
      }
      for (let i = 0; i <= n; i++)
        box((i / n - 0.5) * w, 1.79, 0.118, 0.051, 1.374, 0.081, cream, mat.base, false);
      for (let y of [1.113, 2.047, 2.421]) box(0, y, 0.098, w + 0.128, 0.064, 0.088, cream, mat.base, false);
      box(0, 1.093, 0.083, w + 0.267, 0.111, 0.253, 0xdbcdb9, mat.granite);
    };
    local(2.476, 0, 0, half, () => windows(2.083, 3));
    local(0.561, 0, -1.361, PI, () => windows(2.967, 4));
    local(-1.706, 0, -1.394, PI, () => {
      box(0, 1.213, 0, 0.958, 2.354, 0.077, ink);
      box(0, 1.174, 0.062, 0.847, 2.206, 0.085, 0x9da5a0);
      box(0, 1.681, 0.13, 0.736, 0.817, 0.058, 0x738592, mat.glass);
      box(0.298, 1.072, 0.139, 0.047, 0.144, 0.11, 0xd5ced0);
      wall(0, 0, 0.968, 0.174, 0.03, 2.409);
    });
    // Short hanging panel next to the blue base, kept to the side of the lane.
    box(2.536, 2.616, 0, 0.087, 0.277, 1.161, blue);
    board(
      2.593,
      2.62,
      0,
      1.126,
      0.257,
      labelTexture('西　门', { bg: '#284968', ink: '#f5efd8', brush: false, size: 86, w: 451, h: 103 }),
      half,
    );
    for (let sign of [-1, 1]) {
      pole(sign * 2.303, 1.493, -1.476, 0.033, 2.882, 0xc4c4be, 8);
      box(sign * 2.303, 1.017, -1.48, 0.126, 0.073, 0.157, 0xbfc2c2);
    }
  });
  for (let side of [-1, 1]) {
    const z = gate + side * 2.17;
    box(-60, LOW + 1.358, z, 0.793, 2.716, 0.735, 0x9d7664, mat.brick);
    box(-60, LOW + 2.733, z, 0.931, 0.162, 0.852, 0xdbc5aa, mat.granite);
    box(-60, LOW + 0.231, z, 0.892, 0.461, 0.817, 0x877560, mat.granite);
    wall(-60, z, 0.86, 0.822, LOW, LOW + 2.821);
    for (let j = 0; j < 4; j++)
      box(-59.583, LOW + 0.828 + j * 0.441, z, 0.044, 0.112, 0.712, 0xb89577, mat.granite, false);
    // The red folding panels are parked to either side of the clear path.
    local(-59.908, LOW, z - side * 0.396, PI / 2, () => {
      for (let j = 0; j < 2; j++) {
        const x = side * (0.213 + 0.461 * j);
        for (let q of [-1, 1]) box(x + 0.221 * q, 1.135, 0.021 * j, 0.047, 2.21, 0.064, paint);
        for (let m = -1; m <= 1; m++)
          box(x + 0.12 * m, 1.126, 0.021 * j, 0.028, 2.108, 0.032, paint, mat.base, false);
        for (let h of [0.109, 0.427, 1.819, 2.222]) box(x, h, 0.021 * j, 0.467, 0.055, 0.053, paint);
        box(x, 0.258, 0.021 * j, 0.458, 0.276, 0.022, 0x83392c);
        box(x, 1.733, 0.046, 0.427, 0.144, 0.044, 0xe0ac6d, mat.granite, false);
      }
      wall(0.427 * side, 0.02, 0.886, 0.131, 0.03, 2.285);
    });
    for (let j = 0; j < 3; j++) bush(-60.73 - j * 0.864, LOW, gate + side * 2.736, 0.619, 0x426132);
  }
  box(-60.04, LOW + 0.018, gate, 0.136, 0.036, 4.044, 0x80786b, mat.granite);
  for (let i = 0; i < 7; i++)
    box(-60.255, LOW + 0.022, gate + (i - 3) * 0.436, 0.352, 0.032, 0.163, 0xe1d3b0, mat.granite);
  board(
    -59.562,
    LOW + 1.671,
    gate - 2.178,
    0.488,
    0.633,
    labelTexture('慢行', { bg: '#35575c', ink: '#eee8d4', size: 97, w: 341, h: 278, brush: false }),
    half,
  );
  wall(-66.82, -41.869, 1.857, 3.477, LOW - 0.04, LOW + 1.217);
  for (let j = 0; j < 4; j++) bike(-66.82, -40.51 - j * 0.907, 0.19, LOW, j % 2 === 0);
  for (let z of [-48, -60, -77, -28, -20, -9, 7, 20, 34, 45, 56, 77]) {
    tree(-68.8, z, 0.85, 'green', LOW, 0);
  }
  for (let z of [-30, -45.25, -56.3]) {
    const x = -65;
    box(x, LOW + 0.065, z, 1.4, 0.12, 0.69, 0x938e83, mat.tile);
  }
}
