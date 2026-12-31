// The school gate at Min Yuan and the North Yard gate on Wenchang Alley
// are two different gates. The scenery between them is a reconstruction,
// not a survey. Do not infer historic opening hours from this scene.
import { YARD as a, yardLevel, wenchangX } from '../grounds/terrain.js';
import { half, PI, labelTexture, seededLayout } from '../engine/kit.js';

export function northYard(k, plants) {
  const { box, wall, ground, pole, board, stick, put, mat, local, contact } = k;
  const iron = 0x31534c,
    brick = 0xa3614f,
    lime = 0xdfd6bf,
    sill = 0xd4c8b3,
    gray = 0x797b76;
  const badge = (text, w, h, size, bg, ink = '#fff9e3', vertical = false) =>
    labelTexture(text, { w, h, size, brush: false, vertical, ink, bg });
  const span = (x0, x1, z, d, y, col, m) => {
    const rise = yardLevel(x1) - yardLevel(x0);
    put(
      'box',
      (x0 + x1) / 2,
      (yardLevel(x1) + yardLevel(x0)) / 2 + y - 0.082,
      z,
      Math.hypot(x1 - x0, rise),
      0.164,
      d,
      col,
      m,
      [0, 0, Math.atan2(rise, x1 - x0)],
      false,
      true,
    );
  };
  for (const [x0, x1] of [
    [-131.69, -121],
    [-121, -71],
  ]) {
    span(x0, x1, a.turnZ, 9.76, 0, 0xc0b8a5, mat.paving);
    span(x0, x1, a.turnZ, 5.52, 0.012, 0x918b7d, mat.road);
    for (const s of [-1, 1]) span(x0, x1, a.turnZ + s * 2.807, 0.148, 0.026, sill, mat.granite);
  }
  // Plaster and brick walls alongside the east-west section. Each panel
  // steps down with the slight grade. Do not close the turn to the school.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      const cx = -125.3 + j * 3.968,
        y = yardLevel(cx),
        z = a.turnZ + s * 4.562;
      const h = s === -1 ? 2.33 : 1.16;
      box(
        cx,
        y + h * 0.5 - 0.067,
        z,
        3.99,
        h + 0.14,
        0.297,
        s < 0 ? 0xd1c8b7 : 0xb67860,
        s < 0 ? mat.facade : mat.brick,
      );
      box(cx, y + 0.218, z, 4.01, 0.462, 0.356, gray, mat.gray);
      box(cx, y + h, z, 4.03, 0.136, 0.449, sill, mat.granite);
      if (s > 0) {
        for (let n = 0; n < 18; n++)
          box(cx - 1.915 + n * 0.22, y + 1.697, z, 0.034, 1.152, 0.035, iron, mat.base, false);
        for (const t of [1.33, 2.06]) box(cx, y + t, z, 4.025, 0.052, 0.064, iron);
      }
      box(cx + 1.911, y + 1.139, z, 0.361, 2.43, 0.479, brick, mat.brick);
      box(cx + 1.911, y + 2.4, z, 0.487, 0.122, 0.576, lime);
    }
    wall(-99.6, a.turnZ + s * 4.562, 55.61, 0.4, -1.45, 1.53);
  }
  // An angled, tree-lined continuation to the street below the footbridge.
  const dx = a.joinX - a.alleyX,
    dz = a.joinZ - a.turnZ;
  const rot = Math.atan2(dx, dz),
    len = Math.hypot(dx, dz);
  for (const [x, z, h, r] of [
    [(a.alleyX + a.joinX) / 2, (a.turnZ + a.joinZ) / 2, len + 1.66, rot],
    [a.alleyX, a.turnZ - 9.32, 20.72, 0],
  ]) {
    local(x, -1.05, z, r, () => {
      ground(0, 0, 17.57, h, 0xb2ac9e, 0.001, mat.paving);
      ground(0, 0, 9.36, h, 0x777875, 0.012, mat.road);
      for (const s of [-1, 1]) {
        box(s * 4.787, 0.042, 0, 0.183, 0.09, h, 0xd2c8b0, mat.granite);
        box(s * 4.394, 0.023, 0, 0.072, 0.018, h, 0xd3cbb5, mat.base, false);
      }
      for (let v = -h * 0.5 + 3.5; v < h * 0.5 - 1; v += 7.3)
        box(0, 0.024, v, 0.108, 0.016, 2.914, 0xdfc381, mat.base, false);
    });
  }
  // Clear pavement across the mouth of the drive. Along the rest of the
  // street the rear edges of the two walks are lined with walls and houses.
  ground(-131.72, a.turnZ, 2.055, 8.67, 0xbdb5a4, -1.024, mat.paving);
  for (let j = 0; j < 35; j++) {
    const z = a.turnZ + 7.13 + j * 3.43;
    for (const s of [-1, 1]) {
      const x = wenchangX(z) + s * 7.88;
      local(x, -1.05, z, rot, () => {
        box(0, 0.64, 0, 0.292, 1.426, 3.483, s > 0 ? 0xb78467 : 0xbab4a5, s > 0 ? mat.brick : mat.facade);
        box(0, 1.377, 0, 0.397, 0.126, 3.487, lime);
        box(0, 1.106, -1.64, 0.425, 2.289, 0.386, 0x9b7161, mat.brick);
        box(0, 2.266, -1.64, 0.592, 0.113, 0.554, sill);
        for (let p = 0; p < 14; p++) box(0, 1.834, -1.512 + p * 0.25, 0.041, 0.857, 0.039, iron, mat.base, false);
        box(0, 2.092, 0, 0.064, 0.067, 3.49, iron);
      });
    }
  }
  // Return walls at the bend and opposite the outer gate keep the housing
  // rows behind the street edge. All are outside the walkable corridor.
  for (const [x0, z0, angle, n] of [
    [-66, -97.4, 0, 4],
    [-70.64, -95.94, half, 2],
    [-129.33, -101.16, half, 5],
    [-145.33, -98.12, half, 9],
  ]) {
    local(x0, yardLevel(x0), z0, angle, () => {
      for (let j = 0; j < n; j++) {
        const u = (j - (n - 1) / 2) * 3.483;
        box(u, 1.038, 0, 3.496, 2.352, 0.27, 0xc5b49e, mat.facade);
        box(u, 0.28, 0, 3.499, 0.721, 0.336, gray, mat.gray);
        box(u, 2.233, 0, 3.515, 0.12, 0.395, sill, mat.granite);
        box(u + 1.707, 1.105, 0, 0.426, 2.424, 0.478, brick, mat.brick);
        box(u + 1.707, 2.35, 0, 0.521, 0.121, 0.584, lime, mat.granite);
      }
    });
  }
  function streetTree(x, z, y, phase) {
    box(x, y + 0.077, z, 0.926, 0.163, 0.948, 0x756e53, mat.granite);
    for (const s of [-1, 1]) {
      box(x + s * 0.47, y + 0.099, z, 0.1, 0.196, 1.015, sill, mat.granite);
      box(x, y + 0.099, z + s * 0.47, 1.02, 0.196, 0.1, sill, mat.granite);
    }
    const size = (x < -132 ? 0.876 : 0.828) + 0.071 * Math.sin(phase * 3.68);
    seededLayout(4321 + Math.floor((x + 390) * 3829 + z * 701), () =>
      plants.tree(x, z, size, 'green', y + 0.118, 0),
    );
    k.trees.push({ x, z, r: size * 2.18, purple: false });
    wall(x, z, 0.947, 0.973, y, y + 3.17);
  }
  for (let j = 0; j < 13; j++) {
    const z = -78 + j * 9.334;
    for (const s of [-1, 1]) streetTree(wenchangX(z) + s * 6.473, z, -1.05, j + (s > 0 ? 5 : 0));
  }
  for (const [tx, tz] of [
    [-143.98, -89.7],
    [-143.96, -96.1],
    [-129.93, -93.84],
    [-70.15, -95.93],
    [-61.85, -95.65],
  ])
    streetTree(tx, tz, yardLevel(tx), 0.54 * tx);
  // Stone access covers and curb drains in the side lane.
  for (let i = 0; i < 5; i++) {
    const z = -74.65 + i * 23.47;
    const x = wenchangX(z);
    pole(x - 2.04, -1.033, z, 0.334, 0.025, 0x484947, 24);
    pole(x - 2.04, -1.017, z, 0.286, 0.019, 0x686862, 24);
    for (const s of [-1, 1]) {
      box(x + 4.12 * s, -1.03, z, 0.364, 0.029, 0.688, 0x404139, mat.base, false);
      for (let m = -4; m <= 4; m++)
        box(x + 4.12 * s, -1.012, z + m * 0.073, 0.369, 0.009, 0.029, gray, mat.base, false);
    }
  }
  for (let j = 0; j < 7; j++) {
    const x = -119.5 + j * 7.43;
    streetTree(x, a.turnZ - 3.64, yardLevel(x), j * 2 + 1);
    if (j % 2 === 0) streetTree(x + 2.26, a.turnZ + 3.636, yardLevel(x + 2.26), j + 2);
    if (j % 2 === 1) {
      pole(x + 1.52, yardLevel(x) + 1.984, a.turnZ - 3.838, 0.055, 4.1, iron, 9);
      box(x + 1.52, yardLevel(x) + 4.055, a.turnZ - 3.838, 0.447, 0.079, 0.447, iron);
      box(x + 1.52, yardLevel(x) + 4.24, a.turnZ - 3.838, 0.354, 0.336, 0.354, 0xffecc4);
      box(x + 1.52, yardLevel(x) + 4.432, a.turnZ - 3.838, 0.552, 0.074, 0.552, iron);
      wall(x + 1.52, a.turnZ - 3.838, 0.13, 0.13, -1.399, 3.62);
    }
  }
  // Continue the shade down to the junction at the school side of 121 Street.
  for (const z of [43.3, 54.48, 65.3]) {
    for (const s of [-1, 1]) streetTree(a.joinX + s * 6.637, z, -1.05, z + s * 2);
  }
  for (const s of [-1, 1]) {
    const x = a.joinX + s * 6.427;
    ground(x, 64.61, 3.156, 54.2, 0xbbb09f, -1.018, mat.paving);
    box(a.joinX + s * 4.786, -1.024, 64.61, 0.198, 0.079, 54.3, sill, mat.granite);
    box(a.joinX + s * 4.394, -1.033, 64.19, 0.078, 0.018, 53.641, 0xe9dec9, mat.base, false);
    if (s === 1)
      for (let z = 40.6; z < 90; z += 7.3)
        box(a.joinX, -1.037, z, 0.108, 0.021, 2.914, 0xdfc381, mat.base, false);
  }
  // North Yard outer gate. In plan it is set back from Wenchang Alley.
  // The plain folding leaves, short return walls and plaque are interpretive.
  local(a.outerX, -1.05, a.turnZ, -half, () => {
    for (const s of [-1, 1]) {
      const u = s * 2.951;
      box(u, 1.564, 0, 0.808, 3.159, 0.82, 0xb7775f, mat.brick);
      box(u, 0.316, 0, 0.932, 0.685, 0.967, gray, mat.granite);
      for (const [y, width] of [
        [2.989, 0.974],
        [3.17, 1.187],
        [3.296, 1.036],
      ])
        box(u, y, 0, width, 0.14, width, 0xd5cdb9, mat.granite);
      wall(u, 0, 0.86, 0.878, 0, 3.411);
      box(s * 4.004, 0.745, 0, 1.329, 1.514, 0.409, brick, mat.brick);
      box(s * 4.004, 1.545, 0, 1.46, 0.126, 0.552, lime);
      wall(s * 4.004, 0, 1.329, 0.486, 0, 1.665);
      local(s * 2.45, 0, -1.21, half, () => {
        for (let j = 0; j <= 14; j++) {
          box(j * 0.173 - 1.211, 1.129, 0.1, 0.044, 1.993, 0.05, iron);
          if (j % 2 === 0) box(j * 0.173 - 1.211, 1.127, 0.1, 0.065, 2.089, 0.075, iron);
        }
        for (const y of [0.18, 0.61, 1.87, 2.085]) box(0, y, 0.102, 2.47, 0.071, 0.087, iron);
        box(0, 0.398, 0.106, 2.44, 0.421, 0.075, 0x496156);
        wall(0, 0.108, 2.49, 0.135, 0, 2.213);
      });
      contact(u, 0, 1.995, 1.996, 0.04);
    }
    box(-2.951, 1.773, 0.445, 0.469, 2.084, 0.074, 0x483729);
    board(-2.951, 1.776, 0.484, 0.414, 2.006, badge('云南大学北院', 178, 966, 115, '#edd9ab', '#333634', true));
    for (const v of [-0.47, -0.255]) box(0, 0.031, v, 5.273, 0.033, 0.064, gray, mat.base, false);
    box(2.95, 1.941, -0.441, 0.66, 0.87, 0.069, 0x386359);
    board(2.95, 1.95, -0.481, 0.591, 0.611, badge('文昌巷', 352, 310, 90, '#386359'), PI);
  });
  // Two-sided street name sign, visible from either end of the lane.
  const sx = wenchangX(a.turnZ + 5.75) + 5.187,
    sz = a.turnZ + 5.75;
  pole(sx, 0.409, sz, 0.053, 2.94, 0x687372, 10);
  box(sx, 1.791, sz, 2.454, 0.716, 0.1, 0xe4e3d5);
  for (const s of [-1, 1])
    board(sx, 1.792, sz + s * 0.056, 2.37, 0.638, badge('文 昌 巷', 654, 196, 125, '#257050'), s === 1 ? 0 : PI);
  wall(sx, sz, 0.12, 0.12, -1.16, 2.15);
}
