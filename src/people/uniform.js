// Stylised, original figures. Dimensions in metres for a nominal 1.66 m
// walker. A few reusable mesh parts give elbows, knees and feet independent
// motion. Faces and the colour variations do not represent individuals.
import * as T from 'three';
import { cutUniforms } from './tailoring.js';
import { TAU, half, PI } from '../engine/kit.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const cloth = 0xfdfdf9,
  white = 0xfffefa,
  grey = 0xd5ddd9,
  navy = 0x1c1c20,
  ink = 0x14161b,
  skin = 0xd9a681,
  gold = 0xdeb18f,
  blush = 0xba8367,
  hair = 0x29252a;
export function build(draw, tint) {
  const all = [];
  const put = (g, c, x = 0, y = 0, z = 0, r) => {
    if (r) {
      if (r.isQuaternion) g.applyQuaternion(r);
      else g.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]);
    }
    if (g.index) g = g.toNonIndexed();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    g.deleteAttribute('uv');
    g.translate(x, y, z);
    const shade = new T.Color(!tint ? c : c === skin ? tint[0] : c === gold ? tint[1] : c),
      cols = new Float32Array(g.attributes.position.count * 3);
    for (let j = 0; j < cols.length; j += 3) shade.toArray(cols, j);
    g.setAttribute('color', new T.BufferAttribute(cols, 3));
    all.push(g);
  };
  const egg = (x, y, z, a, b, d, c, r) =>
    put(new T.SphereGeometry(1, tint ? 24 : 10, tint ? 16 : 7).scale(a, b, d), c, x, y, z, r);
  const box = (x, y, z, w, h, d, c, r) => put(new T.BoxGeometry(w, h, d), c, x, y, z, r);
  const rod = (p, q, a, b, c) => {
    const v = new T.Vector3(...q).sub(new T.Vector3(...p)),
      l = v.length();
    const orient = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
    put(
      new T.CylinderGeometry(b, a, l, 7, 1),
      c,
      (p[0] + q[0]) / 2,
      (p[1] + q[1]) / 2,
      (p[2] + q[2]) / 2,
      orient,
    );
  };
  // Sculpt tapered fabric and bodies from elliptical sections. Narrow sleeve
  // stripes follow the cloth itself and cannot detach at a joint.
  const loft = (rings, color, n = 12, arc = [0, TAU]) => {
    const p = [],
      index = [];
    for (const [i, [y, xr, zr, zz = 0, xx = 0]] of rings.entries())
      for (let j = 0; j <= n; j++) {
        const [lo, hi] = typeof arc === 'function' ? arc(i) : arc;
        const a = lo + ((hi - lo) * j) / n;
        p.push(xx + Math.sin(a) * xr, y, zz + Math.cos(a) * zr);
        const v = i * (n + 1) + j;
        if (i && j) index.push(v - n - 2, v - n - 1, v, v - n - 2, v, v - 1);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    put(geo, color);
  };
  draw({ egg, box, rod, loft, put });
  return mergeGeometries(all, false);
}
// Under the jacket the waist connects the two trouser legs. The neck,
// fingers and scarf stay separate from the cloth for the dress display.
function baseBody({ loft, rod }) {
  loft(
    [
      [-0.081, 0.035, 0.067],
      [-0.067, 0.135, 0.094],
      [-0.044, 0.162, 0.106],
      [-0.02, 0.17, 0.106],
      [0.057, 0.155, 0.094],
    ],
    navy,
    24,
  );
  rod([0, 0.47, 0], [0, 0.59, 0.003], 0.059, 0.052, skin);
}
function hand(s) {
  return ({ egg, rod }) => {
    egg(0, -0.292, 0.006, 0.025, 0.049, 0.033, skin, [-0.12, 0, 0.05 * s]);
    egg(-s * 0.022, -0.298, 0.028, 0.013, 0.034, 0.015, gold, [-0.33, 0, s * 0.18]);
    for (let j = 0; j < 4; j++) {
      const y = -0.354 + (j - 1.55) ** 2 * 0.004,
        z = 0.024 - 0.013 * j;
      rod([s * 0.004, -0.306, z], [-s * 0.006, y + 0.006, z + 0.007], 0.009, 0.0068, skin);
      egg(-s * 0.006, y + 0.006, z + 0.007, 0.007, 0.008, 0.0065, skin);
    }
  };
}
// The palm pivots at the wrist, independently from elbow flexion.
function greeting(sign) {
  return ({ egg, rod }) => {
    egg(0, 0.033, 0, 0.035, 0.049, 0.018, skin, [0.06, 0, 0]);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.0152;
      const curled = sign && i > 1;
      const top = curled ? 0.082 : [0.132, 0.14, 0.127, 0.107][i];
      const tipX = sign ? (i === 0 ? -0.043 : i === 1 ? 0.012 : x) : x * 1.54;
      const joint = [x * 0.7 + tipX * 0.3, (0.053 + top) * 0.52, 0.002];
      const tip = [tipX, top, curled ? 0.024 : 0.007];
      rod([x, 0.055, 0], joint, 0.009, 0.008, skin);
      rod(joint, tip, 0.008, 0.0064, gold);
      egg(...tip, 0.0065, 0.007, 0.0065, gold);
    }
    const s = sign ? -1 : 1;
    rod([0.021 * s, 0.019, 0.003], [0.044 * s, 0.043, 0.009], 0.013, 0.011, skin);
    rod([0.044 * s, 0.043, 0.009], [0.052 * s, 0.065, 0.012], 0.011, 0.008, gold);
  };
}
function spectacles({ rod }) {
  const color = 0x332e33;
  for (let s of [-1, 1]) {
    const frame = [
      [0.008, 0.097, 0.103],
      [0.025, 0.101, 0.101],
      [0.051, 0.099, 0.093],
      [0.061, 0.093, 0.087],
      [0.059, 0.078, 0.09],
      [0.049, 0.071, 0.096],
      [0.023, 0.07, 0.102],
      [0.011, 0.076, 0.104],
      [0.008, 0.097, 0.103],
    ];
    const points = frame.map(([x, y, z]) => [s * x, y, z]);
    for (let j = 0; j < points.length - 1; j++) rod(points[j], points[j + 1], 0.0019, 0.0019, color);
    rod([s * 0.06, 0.092, 0.089], [s * 0.082, 0.095, 0.011], 0.002, 0.002, color);
  }
  rod([-0.009, 0.091, 0.103], [0.009, 0.091, 0.103], 0.002, 0.002, color);
}
// The red neckerchief is an optional piece over the same white uniform.
function neckerchief({ egg, loft, rod }) {
  const cotton = 0xd62922;
  for (const s of [-1, 1]) {
    rod([s * 0.099, 0.505, -0.026], [s * 0.087, 0.489, 0.061], 0.023, 0.021, cotton);
    rod([s * 0.087, 0.49, 0.061], [s * 0.014, 0.431, 0.123], 0.022, 0.019, cotton);
    loft(
      [
        [0.246 + s * 0.023, 0.002, 0.003, 0.153, s * 0.054],
        [0.276 + s * 0.023, 0.017, 0.008, 0.153, s * 0.045],
        [0.352, 0.018, 0.009, 0.132, s * 0.024],
        [0.412, 0.014, 0.008, 0.13, s * 0.009],
        [0.428, 0.009, 0.011, 0.128, s * 0.006],
      ],
      s > 0 ? 0xb8201c : 0xe12e22,
      8,
    );
  }
  egg(0.001, 0.427, 0.13, 0.023, 0.023, 0.018, 0xc5201e, [0, 0, 0.27]);
  loft(
    [
      [0.327, 0.005, 0.004, -0.121],
      [0.419, 0.086, 0.013, -0.111],
      [0.494, 0.102, 0.02, -0.069],
      [0.513, 0.075, 0.016, -0.069],
    ],
    cotton,
    10,
  );
}
function head(tied, shape = null) {
  return ({ egg, loft, rod }) => {
    const jaw = shape ? shape.jaw / 100 : 0,
      eye = shape ? shape.eye / 100 : 0;
    const grin = shape ? shape.smile / 100 : 0.23;
    const space = shape ? shape.gap / 100 : 0;
    const hairdo = shape ? shape.hair : tied ? 'tail' : 'short';
    const bob = hairdo === 'bob',
      part = hairdo === 'part';
    tied = hairdo === 'tail';
    loft(
      [
        [0.004, 0.024 + jaw * 0.007, 0.029, 0.049],
        [0.016, 0.047 + jaw * 0.011, 0.057, 0.032],
        [0.035, 0.062 + jaw * 0.012, 0.071, 0.024],
        [0.057, 0.072 + jaw * 0.007, 0.08, 0.017],
        [0.087, 0.079, 0.087, 0.012],
        [0.138, 0.081, 0.09, 0.005],
        [0.178, 0.073, 0.086, 0],
        [0.212, 0.042, 0.06, -0.001],
        [0.217, 0.003, 0.005],
      ],
      gold,
      shape ? 38 : 16,
    );
    for (const s of [-1, 1]) {
      egg(s * 0.078, 0.083, 0.007, 0.014, 0.022, 0.011, skin);
      const ex = 0.031 + space * 0.0075,
        ez = 0.012 + 0.087 * Math.sqrt(1 - (ex / 0.079) ** 2);
      const r = 1 + eye * 0.28;
      const arch = shape ? shape.brow * 0.000067 : 0;
      rod(
        [s * (ex - 0.015), 0.103 - arch * 0.41, 0.098],
        [s * ex, 0.1065 + arch * 0.43, ez + 0.003],
        0.00165,
        0.0022,
        0x443330,
      );
      rod(
        [s * ex, 0.1065 + arch * 0.43, ez + 0.003],
        [s * (ex + 0.016), 0.104 + arch, ez - 0.008],
        0.0022,
        0.00094,
        0x483732,
      );
      egg(s * ex, 0.086, ez + 0.0008, 0.0115 * r, 0.00533 * r, 0.0028, 0xf5e9d7, [0, 0.4 * s, 0]);
      egg(s * ex, 0.0861, ez + 0.003, 0.00531 * r, 0.00545 * r, 0.00278, 0x3c2923, [0, 0.398 * s, 0]);
      egg(s * ex - 0.00147, 0.0881, ez + 0.00534, 0.00119 * r, 0.00119 * r, 0.0011, 0xfffbed);
      rod(
        [s * (ex - 0.007 * r), 0.089 + 0.001 * eye, ez + 0.0041],
        [s * (ex + 0.01 * r), 0.091 + 0.0018 * eye, ez - 0.00175],
        0.00079,
        0.00117,
        0x4d3832,
      );
    }
    egg(0, 0.071, 0.098, 0.0075, 0.0145, 0.008, skin);
    for (const s of [-1, 1]) {
      const rise = grin * 0.008;
      rod([0, 0.041, 0.0987], [s * 0.0103, 0.041 + 0.32 * rise, 0.0971], 0.00178, 0.00157, 0x954f43);
      rod(
        [s * 0.0103, 0.041 + 0.32 * rise, 0.0971],
        [s * 0.0177, 0.041 + rise, 0.0946],
        0.00167,
        0.00113,
        0x974c41,
      );
    }
    egg(0, 0.137, -0.03, 0.093, 0.104, 0.087, hair);
    egg(0.001, 0.165, 0.001, 0.095, 0.073, 0.102, 0x251f22);
    egg(-0.031, 0.154, 0.058, 0.062, 0.036, 0.052, hair, [0, 0, 0.354]);
    egg(0.058, 0.145, 0.046, 0.032, 0.04, 0.047, hair, [0, 0, -0.43]);
    // Small tapered tufts break the outline of the fringe in near views.
    for (let j = -4; j <= 4; j++) {
      if (part && j >= -2 && j <= 1) continue;
      const x = j * 0.0145,
        z = 0.105 - 0.025 * (j / 4) ** 2,
        h = 0.124 + 0.006 * Math.cos(j * 1.9);
      rod([x - 0.012, 0.176, z - 0.01], [x + 0.006, h, z], 0.016, 0.0026, j % 3 === 1 ? 0x2b2424 : 0x252225);
    }
    if (bob) {
      for (const s of [-1, 1]) {
        egg(s * 0.072, 0.091, -0.026, 0.028, 0.093, 0.079, hair, [-0.129, 0, -s * 0.057]);
        egg(s * 0.08, 0.088, 0.028, 0.019, 0.09, 0.04, 0x30272a, [0.091, -s * 0.066, -s * 0.045]);
        for (let j = 0; j < 5; j++)
          rod(
            [s * 0.081, 0.104, -0.082 + j * 0.03],
            [s * (0.094 - j * 0.002), -0.014 + 0.006 * Math.cos(j), -0.095 + j * 0.033],
            0.023,
            0.016,
            hair,
          );
      }
      egg(0, 0.054, -0.072, 0.091, 0.095, 0.046, hair);
    } else if (part) {
      egg(0.031, 0.156, 0.069, 0.063, 0.027, 0.045, 0x32262a, [0.138, 0.17, -0.363]);
      egg(-0.046, 0.155, 0.06, 0.046, 0.032, 0.038, 0x2e2225, [0.1, 0, 0.446]);
      for (const s of [-1, 1]) egg(s * 0.079, 0.134, -0.021, 0.016, 0.06, 0.061, hair);
    } else if (tied) {
      for (const s of [-1, 1]) {
        // Side-swept locks at the temples and a bound high ponytail.
        egg(s * 0.078, 0.138, 0.032, 0.017, 0.062, 0.043, hair, [0.11, 0, s * 0.115]);
        rod([s * 0.075, 0.137, 0.066], [s * 0.082, 0.062, 0.05], 0.012, 0.005, hair);
        rod([s * 0.078, 0.142, 0.045], [s * 0.059, 0.174, -0.116], 0.013, 0.018, 0x30272b);
      }
      egg(0, 0.11, -0.061, 0.091, 0.096, 0.074, hair);
      egg(0.004, 0.166, -0.129, 0.041, 0.044, 0.033, 0x28232b);
      rod([0, 0.153, -0.12], [0.012, 0.174, -0.159], 0.038, 0.035, 0x6f3c39);
      rod([0.012, 0.174, -0.159], [0.035, 0.119, -0.197], 0.033, 0.046, hair);
      rod([0.035, 0.124, -0.196], [0.066, 0.019, -0.2], 0.047, 0.042, hair);
      rod([0.066, 0.023, -0.2], [0.093, -0.093, -0.162], 0.042, 0.018, hair);
      for (let j = -2; j <= 2; j++)
        rod(
          [0.064 + 0.011 * j, 0.04, -0.211],
          [0.099 + j * 0.013, -0.103 + 0.006 * j * j, -0.168],
          0.017,
          0.004,
          0x2f272a,
        );
    } else {
      for (const s of [-1, 1]) egg(s * 0.079, 0.128, 0.014, 0.012, 0.041, 0.053, hair);
      egg(0.031, 0.204, 0.021, 0.057, 0.032, 0.068, hair, [0, 0.37, -0.28]);
    }
  };
}
function shoes({ loft, rod }, fabric = 0x292c31) {
  loft(
    [
      [-0.077, 0.044, 0.112, 0.058],
      [-0.073, 0.053, 0.131, 0.054],
      [-0.054, 0.055, 0.132, 0.054],
      [-0.049, 0.054, 0.129, 0.052],
    ],
    0xe4e1d6,
  );
  loft(
    [
      [-0.055, 0.054, 0.132, 0.054],
      [-0.031, 0.054, 0.127, 0.054],
      [-0.012, 0.048, 0.093, 0.017],
      [0.028, 0.045, 0.064, -0.009],
      [0.039, 0.031, 0.031, -0.004],
    ],
    fabric,
  );
  for (let j = 0; j < 3; j++)
    rod(
      [-0.029, -0.009 + j * 0.01, 0.106 - 0.019 * j],
      [0.029, -0.009 + j * 0.01, 0.106 - 0.019 * j],
      0.004,
      0.004,
      white,
    );
}
function backpack(color) {
  return ({ loft, box, rod, egg }) => {
    loft(
      [
        [0.044, 0.078, 0.056, -0.157],
        [0.06, 0.138, 0.092, -0.159],
        [0.132, 0.157, 0.09, -0.161],
        [0.34, 0.151, 0.093, -0.159],
        [0.43, 0.13, 0.067, -0.133],
        [0.474, 0.082, 0.051, -0.122],
        [0.48, 0.033, 0.029, -0.119],
      ],
      color,
    );
    egg(0, 0.182, -0.229, 0.129, 0.106, 0.054, color);
    box(0, 0.213, -0.275, 0.17, 0.013, 0.005, 0xd3cdb9);
    box(0, 0.327, -0.25, 0.049, 0.047, 0.008, 0xf4e8cc);
    for (const s of [-1, 1]) {
      rod([s * 0.112, 0.405, -0.119], [s * 0.119, 0.5, -0.008], 0.018, 0.021, navy);
      rod([s * 0.118, 0.501, -0.01], [s * 0.126, 0.458, 0.083], 0.021, 0.018, navy);
      rod([s * 0.126, 0.458, 0.083], [s * 0.128, 0.252, 0.089], 0.019, 0.017, navy);
      rod([s * 0.128, 0.252, 0.089], [s * 0.146, 0.12, -0.114], 0.012, 0.015, navy);
    }
  };
}
function basketball({ egg, put }) {
  egg(0, 0, 0, 0.122, 0.122, 0.122, 0xc25a29);
  for (const rot of [
    [0, half, 0],
    [half, 0, 0],
    [0, 0, 0],
  ])
    put(new T.TorusGeometry(0.12, 0.0033, 5, 20), 0x4c281c, 0, 0, 0, rot);
}
function tablePaddle({ put, rod }) {
  for (const [z, r, c] of [
    [0, 0.012, 0xb7925e],
    [0.007, 0.004, 0xc14230],
    [-0.007, 0.004, 0x272631],
  ]) {
    const disk = new T.CylinderGeometry(0.078, 0.078, r, 22);
    disk.rotateX(Math.PI / 2);
    disk.scale(1, 1.104, 1);
    put(disk, c, 0, 0, z);
  }
  rod([0, -0.058, 0], [0, -0.183, 0], 0.019, 0.014, 0xc99b68);
  rod([0, -0.108, 0], [0, -0.18, 0], 0.016, 0.015, 0x3f555c);
}
function volley({ put }) {
  const panels = [0xf6cc44, 0x2453a2, 0xf9f6e4];
  for (let j = 0; j < 9; j++) {
    const start = (j * TAU) / 9;
    const g = new T.SphereGeometry(0.105, 5, 14, start, TAU / 9 - 0.008);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const turn = p.getY(i) * 6.393,
        x = p.getX(i),
        z = p.getZ(i);
      p.setX(i, x * Math.cos(turn) - z * Math.sin(turn));
      p.setZ(i, z * Math.cos(turn) + x * Math.sin(turn));
    }
    g.computeVertexNormals();
    put(g, panels[j % 3]);
  }
}
const tones = [
  [0xe8ba99, 0xf1ccad],
  [skin, gold],
  [0xb77d5b, 0xcb936b],
  [0x926149, 0xaa7556],
];
export function portraitParts(face) {
  const tint = tones[face.tone] || tones[1];
  const avatarHead = build((kit) => {
    head(face.hair === 'tail', face)(kit);
    if (face.frames === 'square') spectacles(kit);
    else if (face.frames === 'round') {
      const { rod, put } = kit,
        ink = 0x4a3e33;
      for (const s of [-1, 1]) {
        put(new T.TorusGeometry(0.0227, 0.0017, 6, 24), ink, 0.033 * s, 0.087, 0.105, [0, s * 0.16, 0]);
        rod([0.055 * s, 0.092, 0.101], [0.081 * s, 0.093, 0.007], 0.0019, 0.0017, ink);
      }
      rod([-0.012, 0.09, 0.109], [0.012, 0.09, 0.109], 0.00176, 0.00176, ink);
    }
  }, tint);
  return {
    avatarHead,
    avatarBody: build(baseBody, tint),
    avatarLeft: build(hand(-1), tint),
    avatarRight: build(hand(1), tint),
  };
}
export function makeUniformParts() {
  const parts = {
    ...cutUniforms(),
    under: build(baseBody),
    wave: build(greeting(false)),
    peace: build(greeting(true)),
    glasses: build(spectacles),
    scarf: build(neckerchief),
    trainerWhite: build((m) => shoes(m, 0xdadbd4)),
    head: build(head(false)),
    tie: build(head(true)),
    trainer: build(shoes),
    ball: build(basketball),
    paddle: build(tablePaddle),
    ping: build(({ egg }) => egg(0, 0, 0, 0.021, 0.021, 0.021, 0xffb749)),
    volley: build(volley),
  };
  for (let s of [-1, 1]) {
    parts['hand' + s] = build(hand(s));
  }
  for (const [i, c] of [0x304368, 0x873c47, 0x345358].entries()) parts['bag' + i] = build(backpack(c));
  return parts;
}

// The card and editor keep the standing pose. The mirror animates
// the returned joints on its own instance of the same figure.
export function dressPortrait(put, code, girl, profile, editing = false) {
  const suit = code === 'black';
  const hip = 0.884,
    cut = suit && girl ? 'blackGirl' : code;
  const body = put(profile ? 'avatarBody' : 'under', 0, hip, 0);
  const jacket = put('jacket' + cut, 0, hip, 0);
  const limbs = [];
  const head = put(
    profile ? 'avatarHead' : girl ? 'tie' : 'head',
    0,
    hip + 0.538,
    0.011,
    0,
    editing ? 0 : girl ? 0.136 : -0.04,
  );
  for (const side of [-1, 1]) {
    const arm = put('sleeve' + side + code, side * 0.183, hip + 0.436, 0, -0.022, 0, side * 0.13);
    const hand = put(profile ? (side < 0 ? 'avatarLeft' : 'avatarRight') : 'hand' + side, 0, 0, 0);
    arm.add(hand);
    hand.position.set(0, -0.272, 0);
    const leg = put('leg' + side + (suit ? cut : ''), side * 0.089, hip, 0, side * 0.048, 0, side * 0.058);
    const foot = put(suit ? 'trainer' : 'trainerWhite', 0, 0, 0);
    foot.position.set(0, -0.81, 0).applyEuler(leg.rotation).add(leg.position);
    foot.rotation.y = 0.107 * side;
    limbs.push({ side, arm, hand, leg, foot });
  }
  return { hip, body, jacket, head, limbs };
}
