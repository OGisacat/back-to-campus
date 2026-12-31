import * as T from 'three';

// Model each fixture once. Local +Z faces the user, +Y is up. A series of
// ceramic profiles turns inwards over the rim to form an actual cavity.
const porcelain = 0xfffef4,
  cool = 0xd6e1dc,
  glaze = 0xf1f4ed;
const steel = 0xaab9ba,
  inset = 0x738788,
  dark = 0x465b5e;
function profile(rows, sides = 32) {
  const pos = [],
    colors = [],
    faces = [],
    c = new T.Color();
  const power = (v, p) => Math.sign(v) * Math.abs(v) ** p;
  for (let i = 0; i < rows.length; i++) {
    const [y, w, d, center, tone, p = 0.64, crest = 0, curve = 0] = rows[i];
    c.setHex(tone);
    for (let j = 0; j < sides; j++) {
      const a = (j * Math.PI * 2) / sides,
        t = Math.cos(a);
      pos.push(
        (power(Math.sin(a), p) * w) / 2,
        y + crest * Math.max(0, -t) ** 3,
        center + (power(t, p) * d) / 2 - curve * Math.max(0, t) ** 1.4,
      );
      colors.push(c.r, c.g, c.b);
      if (i > 0) {
        const prev = (i - 1) * sides,
          u = prev + j,
          v = prev + ((j + 1) % sides);
        faces.push(u, v, u + sides, v, v + sides, u + sides);
      }
    }
  }
  for (let j = 1; j < sides - 1; j++) {
    const f = (rows.length - 1) * sides;
    faces.push(0, j + 1, j, f, f + j, f + j + 1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function assembly(build) {
  const positions = [],
    normals = [],
    colours = [],
    indices = [],
    rgb = new T.Color();
  function add(shape, color, x = 0, y = 0, z = 0, axis) {
    if (axis === 'z') shape.rotateX(Math.PI / 2);
    if (axis === 'x') shape.rotateZ(-Math.PI / 2);
    const q = positions.length / 3,
      { position, normal, color: shades } = shape.attributes;
    rgb.setHex(color);
    for (let i = 0; i < position.count; i++) {
      positions.push(x + position.getX(i), y + position.getY(i), z + position.getZ(i));
      normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      if (shades) colours.push(shades.getX(i), shades.getY(i), shades.getZ(i));
      else colours.push(rgb.r, rgb.g, rgb.b);
    }
    for (const i of shape.index.array) indices.push(q + i);
    shape.dispose();
  }
  const box = (x, y, z, w, h, d, tone) => add(new T.BoxGeometry(w, h, d), tone, x, y, z);
  const tube = (x, y, z, r, h, tone, axis, n = 10) =>
    add(new T.CylinderGeometry(r, r, h, n), tone, x, y, z, axis);
  const form = (rows, sides) => add(profile(rows, sides), porcelain);
  function grate(x, y, z, r) {
    tube(x, y, z, r, 0.006, steel, 'y', 18);
    tube(x, y + 0.004, z, r * 0.78, 0.003, dark, 'y', 16);
    for (let i = -2; i <= 2; i++)
      box(x + i * r * 0.27, y + 0.006, z, r * 0.078, 0.003, r * (1.55 - 0.16 * Math.abs(i)), steel);
  }
  build({ box, tube, form, grate });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  g.setIndex(indices);
  g.computeBoundingSphere();
  return g;
}

function squatPan({ form, box, grate }) {
  // A rounded footplate sits on the floor tile, with a raised splash
  // guard to the rear and two bands of non-slip ceramic ridges.
  form(
    [
      [0.0265, 0.614, 0.904, 0, 0x788685, 0.32],
      [0.034, 0.615, 0.906, 0, 0xa2b0ab, 0.32],
      [0.046, 0.595, 0.886, 0, cool, 0.32],
      [0.061, 0.577, 0.868, 0, porcelain, 0.3],
      [0.066, 0.563, 0.854, 0, glaze, 0.3],
      [0.067, 0.383, 0.806, 0, glaze, 0.52],
      [0.074, 0.351, 0.793, -0.002, porcelain, 0.59, 0.117],
      [0.083, 0.324, 0.766, -0.004, porcelain, 0.65, 0.137],
      [0.08, 0.291, 0.733, -0.002, 0xe8ede5, 0.66, 0.136],
      [0.064, 0.266, 0.706, 0.005, 0xc1d1ca, 0.67, 0.068],
      [0.045, 0.205, 0.598, 0.034, 0xa2b6b2, 0.72],
      [0.039, 0.147, 0.434, 0.084, 0x849d9a, 0.74],
      [0.034, 0.088, 0.119, 0.198, 0x405451, 0.91],
    ],
    40,
  );
  for (const s of [-1, 1]) {
    box(s * 0.226, 0.068, 0, 0.102, 0.005, 0.592, 0xb3c8c1);
    for (let j = -8; j <= 8; j++) box(s * 0.226, 0.073, j * 0.034, 0.099, 0.009, 0.022, 0xfaf9ef);
  }
  grate(0, 0.036, 0.198, 0.038);
}

function urinal({ form, tube, grate }) {
  // A wall-hung vitreous china bowl. The curved back projects beyond the
  // wall tile and the trap and flush valve connect to the wall separately.
  tube(0, 0.274, 0.053, 0.046, 0.106, inset, 'z', 14);
  tube(0, 0.274, 0.013, 0.062, 0.021, steel, 'z', 14);
  form([
    [0.215, 0.134, 0.169, 0.115, 0xb1c5c4],
    [0.237, 0.171, 0.188, 0.117, cool],
    [0.338, 0.194, 0.207, 0.122, 0xe2ebe6],
    [0.41, 0.254, 0.242, 0.142, cool],
    [0.509, 0.366, 0.336, 0.178, 0xe8efe9, 0.76],
    [0.565, 0.407, 0.372, 0.198, porcelain, 0.79],
    [0.595, 0.418, 0.386, 0.202, glaze, 0.78],
    [0.615, 0.414, 0.381, 0.202, porcelain, 0.76],
    [0.621, 0.389, 0.356, 0.201, porcelain, 0.77],
    [0.604, 0.352, 0.331, 0.198, cool, 0.79],
    [0.556, 0.311, 0.29, 0.191, 0xbbcdca, 0.8],
    [0.513, 0.19, 0.162, 0.156, 0x9fb3ae],
    [0.502, 0.095, 0.091, 0.149, 0x849897],
  ]);
  // Wing the two outer lips forwards while the back curves towards the
  // tile. Leave the drain and the inner edge of the bowl unobstructed.
  form(
    [
      [0.552, 0.331, 0.154, 0.079, 0xc1d3d0, 0.44, 0, 0.072],
      [0.622, 0.422, 0.249, 0.125, 0xf6f7f0, 0.36, 0, 0.145],
      [0.717, 0.418, 0.233, 0.118, 0xe6eeea, 0.37, 0, 0.144],
      [0.921, 0.407, 0.198, 0.1, 0xe9f1ee, 0.4, 0, 0.106],
      [1.038, 0.401, 0.176, 0.089, glaze, 0.42, 0, 0.071],
      [1.097, 0.368, 0.16, 0.082, porcelain, 0.46, 0, 0.026],
      [1.128, 0.335, 0.151, 0.078, porcelain, 0.47, 0, 0.008],
      [1.144, 0.278, 0.117, 0.065, cool, 0.48],
    ],
    40,
  );
  tube(0, 1.068, 0.137, 0.021, 0.031, inset, 'z', 12);
  tube(0, 1.068, 0.154, 0.014, 0.012, steel, 'z', 12);
  grate(0, 0.509, 0.167, 0.036);
  tube(0, 1.177, 0.067, 0.011, 0.115, steel);
  tube(0, 1.14, 0.067, 0.026, 0.02, inset);
  tube(0, 1.227, 0.047, 0.024, 0.087, steel, 'z');
  tube(0, 1.228, 0.011, 0.047, 0.012, inset, 'z', 12);
  tube(0, 1.227, 0.092, 0.018, 0.011, dark, 'z', 12);
  tube(0, 1.257, 0.067, 0.015, 0.028, steel);
  tube(0, 1.277, 0.067, 0.021, 0.012, 0xcbd4cf);
}

function privacyScreen({ form, box }) {
  form(
    [
      [0.296, 0.025, 0.333, 0.174, 0xc2d1ce, 0.25],
      [0.341, 0.037, 0.405, 0.212, 0xf0f3ec, 0.22],
      [0.403, 0.039, 0.431, 0.224, 0xd6e4e1, 0.22],
      [1.352, 0.039, 0.431, 0.224, 0xc8dada, 0.22],
      [1.431, 0.037, 0.406, 0.214, 0xeaf2ed, 0.22],
      [1.464, 0.029, 0.342, 0.181, porcelain, 0.22],
    ],
    16,
  );
  for (const sign of [-1, 1])
    for (const h of [0.456, 1.287]) {
      box(sign * 0.025, h, 0.057, 0.017, 0.069, 0.112, steel);
      box(sign * 0.044, h, 0.011, 0.05, 0.08, 0.018, inset);
    }
}

// Each half is one local unit long. The complete pair fits either room
// orientation. Real handles and hinges on both faces are visible inside too.
function doorLeaf(moving) {
  return assembly(({ box, tube }) => {
    box(0.5, 1.076, 0, 0.978, 1.841, 0.031, 0x8eaca2);
    for (const x of [0.023, 0.978]) box(x, 1.076, 0, 0.035, 1.847, 0.04, 0x506d6d);
    for (const y of [0.164, 1.99]) box(0.5, y, 0, 1, 0.027, 0.04, 0x617676);
    for (const dir of [-1, 1]) {
      box(0.5, 1.937, dir * 0.016, 0.91, 0.018, 0.003, 0xb7cbc2);
      if (moving) {
        box(0.786, 1.099, dir * 0.024, 0.128, 0.293, 0.019, 0x587071);
        box(0.786, 1.099, dir * 0.036, 0.101, 0.272, 0.009, 0xb4bfb8);
        for (const y of [1.008, 1.171]) box(0.784, y, dir * 0.059, 0.054, 0.019, 0.055, steel);
        box(0.784, 1.09, dir * 0.083, 0.059, 0.191, 0.024, 0xe0d9bd);
        box(0.786, 1.21, dir * 0.042, 0.054, 0.014, 0.005, 0x375252);
      }
    }
    if (!moving)
      for (const x of [0.013, 1])
        for (const y of [0.371, 1.804]) {
          tube(x, y, 0, 0.024, 0.143, steel);
          tube(x, y, 0, 0.026, 0.021, dark);
        }
  });
}

export function fixtureModels() {
  return {
    pan: assembly(squatPan),
    urinal: assembly(urinal),
    screen: assembly(privacyScreen),
    fixedLeaf: doorLeaf(false),
    movingLeaf: doorLeaf(true),
  };
}
