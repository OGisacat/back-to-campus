// The reverse view around 01:10 in the school walk fixes the ordering:
// arcade, narrow practice court, then the long tiled edge of the garden.
// These dimensions are estimates in the model's campus-aligned coordinates.
import * as T from 'three';
import { insideHall } from './staff-hall.js';
import { rand, pick, PI, half, TAU, surface, paintMat } from '../engine/kit.js';
export const BED = { x: 48.89, z: 20.43, w: 18.73, d: 15.54, h: 1.24, cut: 0.52 };
export const benchX = 62.06;
export const benchZ = [17.64, 25.03];
function flowers(palette, leaves) {
  return paintMat(
    surface(256, 192, (g, w, h) => {
      g.lineCap = 'round';
      for (let i = 0; i < 38; i++) {
        const x = rand(10, 246),
          y = rand(21, 102),
          root = x + rand(-30, 30);
        g.strokeStyle = pick(leaves);
        g.lineWidth = rand(2, 4);
        g.beginPath();
        g.moveTo(root, h);
        g.quadraticCurveTo((x + root) / 2 - 8, (h + y) / 2, x, y);
        g.stroke();
        for (let j = 0; j < 6; j++) {
          let t = rand(0.12, 0.97),
            sx = x * t + root * (1 - t);
          g.beginPath();
          g.ellipse(sx - 4, h + t * (y - h), rand(6, 15), rand(2.8, 6.2), rand(-1.67, 1.67), 0, TAU);
          g.fillStyle = pick(leaves);
          g.fill();
        }
        if (palette) {
          const col = pick(palette),
            r = rand(3.8, 9.1);
          for (let j = 0; j < 5; j++) {
            let a = (j * TAU) / 5;
            g.beginPath();
            g.ellipse(x + Math.cos(a) * r * 0.51, y + Math.sin(a) * r * 0.51, r * 0.63, r * 0.41, a, 0, TAU);
            g.fillStyle = col;
            g.fill();
          }
          g.beginPath();
          g.arc(x, y, r * 0.28, 0, TAU);
          g.fillStyle = '#ffcc6c';
          g.fill();
        }
      }
    }),
    { side: T.DoubleSide, alphaTest: 0.46 },
  );
}

export function raisedGarden(k, plants) {
  const { box, put, local, wall, mat, contact, stick } = k;
  const { x, z, w, d, h, cut } = BED;
  const W = w / 2,
    D = d / 2;
  const greens = ['#627b30', '#416329', '#406323', '#80a53a', '#667a2f'];
  const foliage = flowers(null, greens);
  const edgeFlowers = flowers(['#e48171', '#f3e2bc', '#d96660', '#ec7762'], greens);
  const tiles = [0x8e3534, 0x8b3639, 0x893338, 0x7c3034, 0x963d3a, 0x833338, 0x963735, 0x843637];
  const ring = [
    [-W + cut, D],
    [W - cut, D],
    [W, D - cut],
    [W, -D + cut],
    [W - cut, -D],
    [-W + cut, -D],
    [-W, -D + cut],
    [-W, D - cut],
  ];
  for (let i = 0; i < ring.length; i++) {
    const [u, v] = ring[i],
      [a, b] = ring[(i + 1) % ring.length];
    const len = Math.hypot(a - u, b - v),
      yaw = -Math.atan2(b - v, a - u);
    local(x + (u + a) / 2, 0, z + (v + b) / 2, yaw, () => {
      const count = Math.max(1, Math.round(len / 0.155)),
        step = len / count;
      // Recessed squares along the lip, as visible in the reverse view.
      // Continuous courses and uprights avoid thousands of individual tiles.
      box(0, h / 2, -0.085, len + 0.029, h - 0.019, 0.17, 0x501e20, mat.granite, false);
      box(0, 0.065, 0.009, len + 0.05, 0.129, 0.095, 0x793838, mat.granite, false);
      for (let row = 0; row < 8; row++) {
        const cy = 0.119 + row * 0.145;
        box(0, cy, 0.044, len + 0.041, 0.062, 0.103, row % 3 === 0 ? 0xa6413a : 0x9f3835, mat.granite, false);
        box(0, cy + 0.027, 0.095, len, 0.007, 0.013, 0xbb6354, mat.granite, false);
      }
      for (let j = 0; j <= count; j++) {
        const xx = j * step - len / 2;
        box(xx, 0.627, 0.034, step * 0.43, 1.053, 0.105, pick(tiles), mat.granite, false);
      }
      const n = Math.max(1, Math.round(len / 0.88));
      for (let j = 0; j < n; j++)
        box(
          len * ((j + 0.5) / n - 0.5),
          h - 0.043,
          -0.024,
          len / n - 0.006,
          0.091,
          0.225,
          pick([0xa05d4e, 0x975344, 0x9a5247]),
          mat.granite,
        );
      box(0, 0.034, 0.124, len + 0.072, 0.069, 0.239, 0xc2a592, mat.granite, false);
      for (let j = 0; j < n; j++) contact(len * ((j + 0.5) / n - 0.5), 0.093, 1.83, 0.77, 0.027);
    });
  }
  const section = (delta, span, width) => {
    box(x, 0.545, z + delta, width, 1.151, span, 0x615434, mat.granite, false);
    box(x, h - 0.115, z + delta, width, 0.091, span, 0x6d803b, mat.granite, false);
    wall(x, z + delta, width + 0.194, span, 0, h);
  };
  section(0, d - 2 * cut, w - 0.099);
  for (const s of [-1, 1])
    for (let j = 0; j < 5; j++) {
      const inset = ((j + 0.5) * cut) / 5;
      section(s * (D - cut + inset), cut / 5 + 0.005, w - 0.099 - inset * 2);
    }
  // Dense small-scale planting at the lip, taller foliage behind. Preserve
  // sight lines beneath the branches, as seen from the arcade opposite.
  for (let j = 0; j < 4; j++) {
    const n = Math.round(d / 0.45);
    for (let i = 0; i < n; i++) {
      const edge = i < 2 || i >= n - 2,
        zz = z - D + 0.709 + ((d - 1.418) * (i + 0.5)) / n + rand(-0.091, 0.09);
      const xx = x - W + 0.323 + 0.411 * j + rand(-0.081, 0.081) + (edge ? 0.104 : 0);
      const height = h + 0.018 + j * 0.043 + rand(-0.014, 0.062);
      const flowers = j === 0 && (i % 17 < 3 || i % 11 === 5);
      put(
        'ball',
        xx,
        height - 0.047,
        zz,
        0.481,
        0.235,
        0.511,
        pick([0x48602d, 0x63702e, 0x39572e]),
        mat.base,
        rand(0, PI),
        false,
      );
      for (const theta of [0, half])
        put(
          'plane',
          xx,
          height + 0.164,
          zz,
          0.804,
          rand(0.384, 0.525),
          1,
          0xffffff,
          flowers ? edgeFlowers : foliage,
          [-rand(0.29, 0.59), theta + rand(-0.34, 0.34), 0, 'YXZ'],
          false,
        );
    }
  }
  for (const t of [-1, 1])
    for (let j = 0; j < Math.floor((w - 1.23) / 0.456); j++) {
      const tx = x - W + 0.914 + 0.456 * j,
        tz = z + t * (D - 0.583);
      plants.bush(tx, h - 0.073, tz, rand(0.366, 0.524), pick([0x407438, 0x739234, 0x608330]), j % 6 === 2);
    }
  // The first trunks are visible above the wall from the sports court.
  // Keep a gap beneath the crowns and a lower, legible foreground edge.
  for (const [u, v, r] of [
    [-5.11, -4.02, 0.92],
    [-7.21, 1.74, 0.866],
    [-3.41, 4.47, 0.728],
    [1.82, -3.673, 0.838],
    [6.614, 1.89, 0.871],
  ]) {
    plants.tree(x + u, z + v, r, 'green', h - 0.097, 2);
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4,
        reach = 0.28 + Math.sqrt(i) * 0.35;
      plants.bush(
        x + u + reach * Math.cos(angle),
        h - 0.087,
        z + v + reach * Math.sin(angle),
        rand(0.37, 0.568),
        pick([0x527731, 0x4a6425, 0x315133]),
        false,
      );
    }
  }
  // Fill the planting bed under the canopy rather than stretching its
  // old narrow strip. Leave the paved run beside the arched passage clear.
  for (let j = 0; j < 30; j++)
    plants.bush(x + W - 0.634, h - 0.068, z - D + 0.86 + (j * (d - 1.72)) / 29, rand(0.444, 0.648), 0x426433);
  for (let j = 0; j < 64; j++) {
    const tx = rand(x - W + 2.14, x + W - 1.72),
      tz = rand(z - D + 1.22, z + D - 1.22);
    plants.bush(
      tx,
      h - 0.101,
      tz,
      rand(0.317, 0.559),
      pick([0x59733a, 0x76913c, 0x4e7029, 0x475f30]),
      j % 19 === 2,
    );
  }
  // Leaf litter stays beside the planting, outside the white lines.
  for (let i = 0; i < 100; i++) {
    const side = i % 4;
    const xx =
      side === 0
        ? x - W - rand(0.15, 1.44)
        : side === 1
          ? x + W + rand(0.21, 1.55)
          : rand(x - W + 0.5, x + W - 0.5);
    const zz = side < 2 ? rand(z - D + 0.28, z + D - 0.32) : z + (side === 2 ? -1 : 1) * (D + rand(0.19, 1.12));
    put(
      'ball',
      xx,
      0.029,
      zz,
      rand(0.032, 0.092),
      0.008,
      0.04,
      pick([0x856026, 0xb89c4e, 0x907834]),
      mat.base,
      rand(0, PI),
      false,
    );
  }
  function seat(xx, zz, ang) {
    local(xx, 0, zz, ang, () => {
      for (let j = 0; j < 6; j++) box(0, 0.443, -0.303 + j * 0.112, 2.58, 0.071, 0.096, 0x886344, mat.base);
      for (let j = 0; j < 4; j++)
        put(
          'box',
          0,
          0.609 + j * 0.132,
          -0.323 - j * 0.014,
          2.55,
          0.104,
          0.066,
          0x775639,
          mat.base,
          [-0.11, 0, 0],
        );
      for (const s of [-1, 1]) {
        for (const z of [-0.24, 0.224]) box(s * 1.089, 0.218, z, 0.068, 0.443, 0.064, 0x37443e);
        box(s * 1.095, 0.407, -0.014, 0.088, 0.122, 0.681, 0x333f39);
        stick([s * 1.095, 0.323, -0.259], [s * 1.095, 1.043, -0.399], 0.039, 0x394639, false);
        put('ring', s * 1.112, 0.506, -0.02, 0.234, 0.164, 0.26, 0x39433e, mat.base, half);
        box(s * 1.09, 0.683, -0.014, 0.087, 0.061, 0.581, 0x39423d);
      }
      contact(0, 0, 3.48, 1.88, 0.031);
      wall(0, -0.035, 2.62, 0.675, 0, 1.11);
    });
  }

  for (const zz of benchZ) seat(benchX, zz, -half);
}

// Tree wells border the approach, with a continuous path beside the
// west side of the small building. Keep its front and gate clear.
export function eastApproach(k, plants) {
  const { ground, put, mat } = k;
  for (const [x, z, r] of [
    // Leave room for the full crown beyond the upstairs windows.
    [63.72, -69.21, 0.704],
    [37.43, -40.17, 0.927],
    [59.06, -40.724, 0.927],
    [55.66, -73.48, 0.963],
    [63.73, -62.24, 0.632],
    [40.24, -72.31, 0.816],
    [53.377, -41.772, 0.963],
  ]) {
    plants.planter(x, z, 2.718, 2.819, 0, false);
    plants.tree(x, z, r, 'green', 0.22, 1);
  }
  for (const z of [-51.29, -68.55]) {
    for (let j = 0; j < 25; j++) {
      const x = 36.15 + j * 0.968;
      if (z > -53 && Math.abs(x - 49) < 3.44) continue;
      ground(x, z, 0.946, 0.216, 0x6e6e62, 0.015, mat.granite);
      for (let i = 0; i < 9; i++) ground(x - 0.408 + i * 0.099, z, 0.045, 0.151, 0x3d413c, 0.021);
    }
  }
  for (let i = 0; i < 146; i++) {
    const xx = rand(35.3, 62.78),
      zz = rand(-72.86, -48.557);
    if (insideHall(xx, zz)) continue;
    put(
      'ball',
      xx,
      0.015,
      zz,
      rand(0.035, 0.109),
      0.007,
      0.033,
      pick([0xa06e3c, 0x826630, 0xb5984a]),
      mat.base,
      rand(0, PI),
      false,
    );
  }
}
