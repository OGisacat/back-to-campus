// Five quiet encounters, modelled in the same scale as the rest of the cast.
// Use shapes and colours only. No photo textures, names or scripted dialogue.
import * as T from 'three';
import { build as sculpt } from './uniform.js';
import {mainStaff} from '../grounds/terrain.js';
import { OFFICE_DESK as desk } from '../rooms/staff-room.js';

const PI = Math.PI;
const sides = [-1, 1];
const profiles = {
  suit: {
    skin: 0xe1ae8d,
    hair: 0x201f23,
    width: 0.082,
    chin: 0.056,
    arch: 0.002,
    smile: 0.018,
    frames: 0x29232a,
    coat: 0x1d2d46,
    shirt: 0xe8ebf1,
    pants: 0x21314a,
  },
  red: {
    skin: 0xe9b695,
    hair: 0x302329,
    width: 0.08,
    chin: 0.051,
    arch: 0.004,
    smile: 0.02,
    frames: 0x46212a,
    coat: 0xb52939,
    shirt: 0x201f27,
    pants: 0x202027,
  },
  black: {
    skin: 0xd39a79,
    hair: 0x211f23,
    width: 0.087,
    chin: 0.057,
    arch: 0.005,
    smile: 0.021,
    coat: 0x202127,
    shirt: 0x202127,
    pants: 0x30343c,
  },
  cream: {
    skin: 0xe5ab87,
    hair: 0x241c1f,
    width: 0.085,
    chin: 0.053,
    arch: 0.003,
    smile: 0.024,
    coat: 0xe4c5ad,
    shirt: 0xe4c5ad,
    pants: 0x292630,
  },
  grey: {
    skin: 0xe4ae8d,
    hair: 0x211f24,
    width: 0.093,
    chin: 0.067,
    arch: 0.001,
    smile: 0.023,
    frames: 0x928880,
    coat: 0x515c66,
    shirt: 0x1757b3,
    pants: 0x303641,
  },
};
function stroke({ rod }, points, radius, color) {
  for (let i = 1; i < points.length; i++) rod(points[i - 1], points[i], radius, radius, color);
}
function spectacles(k, style) {
  const { frames: f, width: w } = profiles[style];
  if (!f) return;
  const r = style === 'grey' ? 0.00138 : 0.0022;
  for (const s of sides) {
    const frame = [
      [0.007, 0.102, 0.112],
      [0.014, 0.105, 0.111],
      [0.052, 0.105, 0.105],
      [0.064, 0.102, 0.1],
      [0.063, 0.084, 0.101],
      [0.057, 0.077, 0.103],
      [0.019, 0.076, 0.112],
      [0.011, 0.08, 0.113],
      [0.007, 0.102, 0.112],
    ];
    stroke(
      k,
      frame.map(([x, y, z]) => [s * x, y, z]),
      r,
      f
    );
    stroke(
      k,
      [
        [s * 0.064, 0.1, 0.1],
        [s * (w + 0.003), 0.1, 0.025],
        [s * w, 0.094, -0.007],
      ],
      r,
      f
    );
    k.egg(s * 0.062, 0.1, 0.102, 0.0027, 0.0021, 0.0022, 0xe4cdb3);
  }
  stroke(
    k,
    [
      [-0.008, 0.098, 0.112],
      [0, 0.1, 0.114],
      [0.008, 0.098, 0.112],
    ],
    r,
    f
  );
}
function hair(k, style) {
  const { egg, rod, loft } = k;
  const { hair: h, width: w } = profiles[style];
  const long = style === 'red' || style === 'cream';
  const quiff = style === 'black',
    crop = style === 'grey';
  const sheen = long ? 0x392a2a : 0x29262b;
  // Keep the temples close to the skull and the back full behind the ears.
  loft(
    [
      [0.04, w * 0.88, 0.082, -0.013],
      [0.09, w * 1.025, 0.103, -0.007],
      [0.144, w * 1.076, 0.106, -0.006],
      [0.201, w * 0.83, 0.084, -0.009],
      [0.235, 0.012, 0.013, -0.009],
    ],
    h,
    24,
    [1.08, PI * 2 - 1.08]
  );
  if (long) {
    const end = style === 'red' ? -0.059 : -0.156;
    egg(0, 0.148, -0.04, w + 0.019, 0.107, 0.09, h);
    loft(
      [
        [end - 0.012, 0.067, 0.045, -0.087],
        [end + 0.022, 0.124, 0.072, -0.078],
        [0.066, w + 0.02, 0.086, -0.062],
        [0.165, w + 0.017, 0.09, -0.038],
        [0.223, 0.065, 0.07, -0.024],
        [0.246, 0.006, 0.009, -0.022],
      ],
      h,
      24,
      [0.8, PI * 2 - 0.8]
    );
    for (const s of sides) {
      const main = s < 0;
      egg(s * 0.085, 0.092, 0, 0.027, 0.108, 0.058, h, [-0.28, 0, 0.08 * s]);
      egg(s * 0.098, 0.039, -0.026, 0.029, 0.101, 0.062, h, [0.06, 0, 0.18 * s]);
      egg(s * (main ? 0.027 : 0.058), 0.2, main ? 0.046 : 0.025, main ? 0.074 : 0.049, 0.04, 0.067, h, [
        0.07,
        -0.04,
        s * -0.37,
      ]);
      egg(s * 0.074, 0.164, 0.039, 0.026, 0.064, 0.05, h, [0.23, 0.03, -0.35 * s]);
      for (let j = 0; j < 4; j++) {
        const y = end + j * 0.007,
          x = s * (0.087 + j * 0.011);
        egg(x, y + 0.044, -0.064 + j * 0.023, 0.023, 0.05, 0.033, j === 2 ? sheen : h, [0.36, 0, 0.32 * s]);
        egg(x - 0.011 * s, (0.055 + y) / 2, -0.065 + j * 0.021, 0.022, (0.097 - y) / 2, 0.024, h, [
          -0.16,
          0,
          -0.14 * s,
        ]);
      }
    }
  } else {
    loft(
      [
        [0.146, w + 0.004, 0.099, 0.002],
        [0.169, w + 0.005, 0.106, 0.002],
        [0.207, w * 0.94, 0.098, -0.003],
        [crop ? 0.232 : 0.226, w * 0.7, 0.074, -0.007],
        [0.241, 0.004, 0.004, -0.007],
      ],
      h,
      24
    );
    for (const s of sides) {
      egg(s * (w - 0.006), 0.144, 0.027, 0.015, 0.051, 0.053, h, [0.35, 0, 0.09 * s]);
      rod([s * (w - 0.003), 0.155, 0.048], [s * (w - 0.003), 0.102, 0.035], 0.012, 0.004, h);
    }
    if (quiff) {
      for (let i = -6; i <= 6; i++) {
        const u = i / 6;
        const y = 0.278 - 0.064 * u * u;
        egg(u * 0.064, 0.194, 0.044 - 0.018 * u * u, 0.024, 0.051, 0.056, h, [-0.17, 0, -0.15]);
        rod(
          [u * 0.066, 0.2, 0.066 - 0.016 * u * u],
          [u * 0.067 + 0.014, y + 0.007 * Math.cos(i * 4), 0.046],
          0.022,
          0.002,
          i % 3 === 2 ? sheen : h
        );
      }
    } else if (!crop) {
      egg(0.008, 0.208, 0.041, 0.078, 0.032, 0.06, sheen, [0, 0.28, 0.107]);
      egg(-0.033, 0.175, 0.08, 0.046, 0.015, 0.019, h, [0, -0.23, 0.23]);
    } else {
      for (let j = -6; j <= 6; j++)
        egg(j * 0.011, 0.216 - 0.021 * (j / 6) ** 2, 0.039, 0.016, 0.024, 0.051, h, [0.12, 0, 0.07 * j]);
    }
  }
}
function face(style) {
  return sculpt((k) => {
    const { egg, rod, loft } = k;
    const p = profiles[style],
      { skin: c, width: w, chin } = p;
    const woman = style === 'red' || style === 'cream';
    loft(
      [
        [-0.001, 0.014, 0.033, 0.047],
        [0.007, chin * 0.7, 0.054, 0.037],
        [0.023, chin * 1.02, 0.076, 0.021],
        [0.046, w * 0.884, 0.084, 0.016],
        [0.066, w * 0.967, 0.089, 0.012],
        [0.089, w, 0.091, 0.01],
        [0.124, w * 1.01, 0.095, 0.005],
        [0.163, w * 0.955, 0.092, 0.004],
        [0.196, w * 0.8, 0.082, 0.002],
        [0.22, w * 0.38, 0.047, -0.003],
        [0.223, 0.008, 0.008],
      ],
      c,
      36
    );
    for (const s of sides) {
      egg(s * w, 0.083, 0, 0.014, 0.024, 0.016, c);
      egg(s * (w + 0.006), 0.083, 0.01, 0.006, 0.012, 0.006, 0xc18165);
      const ex = w * 0.395,
        ez = 0.01 + 0.091 * Math.sqrt(1 - (ex / w) ** 2);
      const turn = [0, s * 0.432, 0.035 * s],
        y = 0.09;
      egg(s * ex, y, ez + 0.0008, 0.014, 0.0053, 0.0029, 0xffefda, turn);
      egg(s * ex, y, ez + 0.003, 0.0058, 0.00535, 0.0028, 0x452e28, turn);
      egg(s * ex, y, ez + 0.0046, 0.0037, 0.00423, 0.0019, 0x201a20, turn);
      egg(s * ex - 0.0019, y + 0.002, ez + 0.006, 0.0016, 0.00161, 0.00135, 0xfff6e9);
      stroke(
        k,
        [
          [s * (ex - 0.0126), y, 0.1],
          [s * ex, y + 0.0047, ez + 0.003],
          [s * (ex + 0.014), y + 0.0014, ez - 0.0058],
        ],
        0.0012,
        0x462b25
      );
      stroke(
        k,
        [
          [s * (ex - 0.017), 0.113, 0.1],
          [s * (ex + 0.003), 0.114 + p.arch, ez + 0.001],
          [s * (ex + 0.021), 0.111, ez - 0.013],
        ],
        woman ? 0.0021 : 0.0028,
        0x4c3026
      );
    }
    egg(0, 0.078, 0.099, 0.009, 0.022, 0.008, c);
    egg(0, 0.066, 0.102, 0.011, 0.009, 0.009, c);
    for (const s of sides) egg(s * 0.008, 0.065, 0.1035, 0.0052, 0.0032, 0.0051, 0xc1886c);
    const a = p.smile;
    const lip = woman ? 0x99453e : 0x854538;
    const open = style === 'grey' || style === 'cream';
    if (open) {
      egg(0, 0.04, 0.1, a * 0.91, 0.0065, 0.002, lip);
      egg(0, 0.0417, 0.102, a * 0.79, 0.0031, 0.0017, 0xfff3df);
    }
    stroke(
      k,
      [
        [-a, 0.046, 0.096],
        [-a * 0.64, 0.042, 0.099],
        [0, 0.039, 0.101],
        [a * 0.64, 0.042, 0.099],
        [a, 0.046, 0.096],
      ],
      0.0017,
      lip
    );
    if (woman) egg(0, 0.035, 0.098, 0.011, 0.0026, 0.0028, 0xc47769);
    spectacles(k, style);
    hair(k, style);
  });
}

function shoes(k, x, y, z, s, woman, suit) {
  const { egg, box } = k;
  const shoe = suit ? 0x151c29 : 0x222127;
  egg(x, y + 0.051, z + 0.038, 0.055, 0.047, 0.13, shoe, [0, s * 0.08, 0]);
  egg(x, y + 0.077, z - 0.013, 0.052, 0.059, 0.077, shoe);
  egg(x, y + 0.023, z + 0.046, 0.056, 0.021, 0.134, 0x19181c, [0, s * 0.08, 0]);
  if (woman) box(x, y + 0.016, z - 0.044, 0.067, 0.033, 0.053, shoe);
}
function trousers(k, style, hip) {
  const { loft, rod, egg } = k;
  const { pants } = profiles[style];
  const woman = style === 'red' || style === 'cream';
  for (const s of sides) {
    if (style === 'black' || style === 'grey') {
      const x = s * 0.084;
      rod([x, hip, 0.001], [x, 0.45, 0.303], 0.082, 0.062, pants);
      egg(x, 0.447, 0.3, 0.065, 0.063, 0.066, pants);
      rod([x, 0.45, 0.3], [x, 0.09, 0.247], 0.062, 0.049, pants);
      shoes(k, x, 0, 0.248, s, false, false);
      continue;
    }
    const x = style === 'suit' ? (s < 0 ? 0.023 : -0.052) : s * (woman ? 0.087 : 0.119);
    const z = style === 'suit' ? (s < 0 ? 0.111 : -0.025) : s * 0.024;
    const width = woman ? 0.062 : 0.073;
    loft(
      [
        [0.064, width * 0.85, 0.069, z, x],
        [0.11, width * 0.92, 0.079, z + 0.005, x],
        [0.15, width * 0.83, 0.07, z * 0.96, x],
        [0.32, width * 0.91, 0.077, z * 0.68, (x + s * 0.073) / 1.91],
        [0.437, width * 0.94, 0.079, z * 0.53 + 0.015, s * 0.076],
        [0.473, width, 0.075, z * 0.47 + 0.009, s * 0.08],
        [hip - 0.141, width + 0.012, 0.094, 0.012, s * 0.083],
        [hip - 0.065, width + 0.019, 0.105, 0.002, s * 0.078],
        [hip + 0.02, width + 0.011, 0.09, 0, s * 0.07],
      ],
      pants,
      14
    );
    shoes(k, x, 0, z, s, woman, style === 'suit');
  }
  egg(0, hip, 0, woman ? 0.167 : 0.173, 0.1, 0.111, pants);
}
function palm(k, p, q, c) {
  const { egg, rod } = k;
  rod(p, q, 0.026, 0.021, c);
  egg(...p, 0.025, 0.025, 0.025, c);
  egg(...q, 0.022, 0.022, 0.022, c);
  const u = new T.Vector3(...q).sub(new T.Vector3(...p)).normalize();
  const orth = new T.Vector3(0, 0, 1);
  if (Math.abs(u.z) > 0.81) orth.set(1, 0, 0);
  orth.addScaledVector(u, -orth.dot(u)).normalize();
  for (let i = 0; i < 4; i++) {
    const b = new T.Vector3(...q).addScaledVector(orth, (i - 1.5) * 0.011);
    const e = b.clone().addScaledVector(u, 0.028 - 0.003 * (i - 1.3) ** 2);
    rod(b.toArray(), e.toArray(), 0.0067, 0.0055, c);
    egg(e.x, e.y, e.z, 0.0056, 0.0056, 0.0056, c);
  }
}
function sleeves(k, style) {
  const { skin, coat } = profiles[style];
  const { rod, egg } = k;
  for (const s of sides) {
    const arm = (x, y, z) => [s * x, y, z];
    const a = arm(style === 'red' || style === 'cream' ? 0.159 : 0.183, 0.425, 0);
    let b, c, d;
    if (style === 'suit') {
      b = arm(0.205, s > 0 ? 0.188 : 0.194, 0.128);
      c = arm(-0.123, s > 0 ? 0.278 : 0.209, s > 0 ? 0.184 : 0.14);
      d = arm(-0.188, s > 0 ? 0.303 : 0.224, s > 0 ? 0.15 : 0.095);
    } else if (style === 'red') {
      b = arm(0.218, 0.204, -0.038);
      c = arm(0.158, 0.101, 0.083);
      d = arm(0.138, 0.067, 0.087);
    } else if (style === 'cream') {
      b = arm(0.191, 0.168, 0.074);
      c = arm(0.066, 0.139, 0.203);
      d = arm(0.013, 0.15, 0.211);
    } else if (style === 'black') {
      b = arm(0.212, 0.214, 0.181);
      c = arm(0.112, 0.243, 0.383);
      d = arm(0.06, 0.234, s < 0 ? 0.433 : 0.406);
    } else {
      b = arm(0.218, 0.211, 0.153);
      c = arm(0.141, 0.223, 0.404);
      d = arm(0.119, 0.208, 0.479);
    }
    const wide = style === 'grey',
      r = wide ? 0.078 : 0.065;
    const bare = style === 'black';
    const hem = bare ? b.map((v, i) => v * 0.8 + a[i] * 0.2) : b;
    egg(...a, r, r * 0.93, r, coat);
    rod(a, hem, r, 0.054, coat);
    if (bare) rod(hem, b, 0.044, 0.049, skin);
    egg(...b, 0.05, 0.05, 0.05, bare ? skin : coat);
    const end = c.map((v, i) => 0.14 * b[i] + 0.86 * v);
    rod(b, end, bare ? 0.047 : 0.05, bare ? 0.033 : 0.042, bare ? skin : coat);
    rod(
      end,
      c,
      bare ? 0.034 : 0.043,
      bare ? 0.027 : 0.039,
      bare ? skin : wide ? 0x303840 : style === 'suit' ? 0xdce4ef : coat
    );
    if (style === 'black' && s === 1) {
      rod(end, c, 0.036, 0.03, 0x5b453b);
      egg(...c.map((v, i) => (i === 1 ? v + 0.022 : v)), 0.028, 0.012, 0.026, 0xb2ab9a);
    }
    if (style !== 'red') palm(k, c, d, skin);
    else egg(...c, 0.026, 0.018, 0.02, skin);
  }
}
// The shirt, revers and edging all use the same cross-sections. The front
// edges follow the collar opening rather than a flat decal over the chest.
function outfit(style, hip) {
  return sculpt((k) => {
    const { loft, egg, rod, box } = k,
      { skin, shirt, coat } = profiles[style];
    const suit = style === 'suit',
      jacket = style === 'grey',
      red = style === 'red',
      woman = red || style === 'cream';
    const tee = style === 'black';
    const w = jacket ? 0.206 : woman ? 0.163 : 0.183;
    rod([0, 0.48, -0.004], [0, 0.649, 0.016], 0.064, 0.049, skin);
    const rings = [
      [-0.044, w - 0.009, 0.119],
      [0.065, w - 0.012, 0.115],
      [0.213, w - (woman ? 0.033 : 0.015), 0.111],
      [0.348, w, 0.128, 0.002],
      [0.43, w + 0.005, 0.119, 0.002],
      [0.479, w - 0.017, 0.098, -0.006],
      [0.512, 0.092, 0.079, -0.004],
      [0.534, 0.057, 0.06],
    ];
    loft(rings, shirt, 26);
    if (jacket || red || suit) {
      const panel = rings.map(([y, a, b, z]) => [y, a + 0.013, b + 0.012, z]);
      const open = suit
        ? [0.07, 0.001, 0.001, 0.178, 0.33, 0.64, 0.77, 1]
        : red
          ? [0.52, 0.315, 0.323, 0.374, 0.426, 0.59, 0.71, 1]
          : [0.26, 0.26, 0.248, 0.256, 0.29, 0.394, 0.85, 1.02];
      loft(panel, coat, 28, (i) => [open[i], 2 * PI - open[i]]);
      const edge = (i, s, v) => {
        const [y, a, b, z = 0] = panel[i],
          t = open[i] + v;
        return [s * a * Math.sin(t), y, b * Math.cos(t) + z + 0.001];
      };
      for (const s of sides) {
        const line = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => edge(i, s, 0));
        if (jacket) {
          stroke(k, line, 0.003, 0x262b31);
          stroke(k, [edge(1, s, 0.75), edge(2, s, 0.85)], 0.006, 0x3b4955);
        } else {
          const p = red ? 0xcc3b42 : 0x2e415c;
          const start = red ? 2 : 3;
          const lapel = panel.slice(start, 7).map(([y, a, b, z]) => [y, a + 0.003, b + 0.004, z]);
          loft(lapel, p, 7, (i) => {
            const begin = open[i + start],
              end = begin + [0.01, 0.313, 0.445, 0.067, 0.03][i];
            return s > 0 ? [begin, end] : [-end, -begin];
          });
          stroke(k, line.slice(2, 7), 0.002, p);
          stroke(k, [edge(1, s, 0.342), edge(1, s, 0.87)], 0.009, coat);
        }
      }
      if (suit) {
        for (const s of sides)
          rod([s * 0.061, 0.54, 0.06], [s * 0.036, 0.458, 0.125], 0.022, 0.005, 0xfffaf2);
        rod([0, 0.505, 0.101], [0, 0.3, 0.144], 0.016, 0.031, 0x293965);
        egg(0, 0.503, 0.108, 0.021, 0.023, 0.015, 0x233458);
        for (let i = 0; i < 4; i++) {
          const y = 0.466 - i * 0.031,
            z = 0.136 + i * 0.009;
          rod([-0.013, y - 0.009, z], [0.013, y + 0.01, z - 0.004], 0.003, 0.003, 0xabc0d6);
        }
        box(-0.113, 0.399, 0.121, 0.052, 0.011, 0.005, 0xe4dfdf, [0, -0.43, 0.14]);
      } else if (red) {
        for (let i = 0; i < 3; i++) egg(0.078, 0.074 + i * 0.042, 0.122, 0.009, 0.009, 0.005, 0x31242b);
        stroke(
          k,
          [
            [-0.067, 0.528, 0.081],
            [-0.047, 0.462, 0.121],
            [0, 0.415, 0.131],
            [0.047, 0.462, 0.121],
            [0.067, 0.528, 0.081],
          ],
          0.00165,
          0xe1daca
        );
        for (let i = 0; i < 5; i++) {
          const t = (2 * PI * i) / 5;
          rod(
            [0, 0.407, 0.133],
            [0.014 * Math.sin(t), 0.407 + 0.014 * Math.cos(t), 0.135],
            0.005,
            0.001,
            0xffecc3
          );
        }
      } else {
        loft(
          [
            [0.5, 0.11, 0.103],
            [0.548, 0.083, 0.083],
            [0.559, 0.076, 0.074],
          ],
          0x25282f,
          20,
          [0.999, 2 * PI - 0.999]
        );
        loft(
          [
            [-0.055, w, 0.121],
            [0.002, w + 0.002, 0.132],
          ],
          0x323b43,
          26,
          [0.259, 2 * PI - 0.259]
        );
        // A printed sprig on the blue shirt, and ribbing along the zip.
        stroke(
          k,
          [
            [-0.031, 0.24, 0.125],
            [-0.003, 0.307, 0.137],
            [0.024, 0.354, 0.138],
          ],
          0.0035,
          0xe3ebd2
        );
        for (let i = 0; i < 6; i++) {
          const side = i % 2 ? 1 : -1;
          egg(
            -0.03 + i * 0.011 + 0.012 * side,
            0.263 + i * 0.018,
            0.128 + i * 0.002,
            0.012,
            0.021,
            0.004,
            [0x77913d, 0x45914d, 0xb8d47a, 0xf4eed0, 0xd7e6ae, 0x539146][i],
            [-0.12, 0, -0.87 * side]
          );
        }
        for (const side of sides) {
          stroke(
            k,
            [
              [side * 0.043, 0.532, 0.074],
              [side * 0.075, 0.539, 0.032],
              [side * 0.082, 0.545, -0.006],
            ],
            0.012,
            0x1f2932
          );
          stroke(
            k,
            [
              [side * 0.043, 0.539, 0.071],
              [side * 0.07, 0.514, 0.075],
              [side * 0.061, 0.454, 0.132],
            ],
            0.006,
            0x313c44
          );
        }
      }
    } else if (tee) {
      loft(
        [
          [0.498, 0.091, 0.106, -0.005],
          [0.521, 0.077, 0.101],
          [0.56, 0.065, 0.067],
        ],
        0x17171a,
        18
      );
      // A small, original geometric print, without lettering.
      egg(0, 0.325, 0.131, 0.069, 0.065, 0.009, 0x876149, [0.11, 0, 0]);
      for (const s of sides) {
        egg(s * 0.031, 0.338, 0.14, 0.023, 0.021, 0.006, 0xd5b489);
        egg(s * 0.031, 0.338, 0.145, 0.016, 0.015, 0.003, 0x3c3537);
        box(s * 0.057, 0.403, 0.127, 0.052, 0.012, 0.01, 0xebe1ce, [0, 0.32 * s, 0.04 * s]);
      }
      box(0, 0.405, 0.14, 0.049, 0.013, 0.006, 0xede6db);
    } else {
      loft(
        [
          [0.448, 0.013, 0.007, 0.124],
          [0.515, 0.071, 0.024, 0.072],
          [0.547, 0.074, 0.045, 0.039],
        ],
        skin,
        16
      );
      for (const s of sides) {
        stroke(
          k,
          [
            [s * 0.078, 0.531, 0.071],
            [s * 0.045, 0.473, 0.121],
            [0, 0.438, 0.132],
          ],
          0.0054,
          0xd8b697
        );
        for (let j = 1; j <= 10; j++) {
          const f = j / 10;
          egg(s * 0.072 * f, 0.468 + 0.062 * f * f, 0.128 - 0.044 * f * f, 0.0051, 0.0051, 0.0051, 0x563732);
          if (j < 9)
            egg(
              s * (0.008 * j + 0.017),
              0.411 + 0.066 * f,
              0.132 - 0.019 * f,
              0.0035,
              0.0031,
              0.0036,
              0xffe5c2
            );
        }
      }
    }
    if (style === 'cream') {
      // A slim folder held against the sweater.
      box(-0.009, 0.233, 0.155, 0.232, 0.289, 0.042, 0x38595d, [0.02, 0.015, -0.093]);
      box(-0.007, 0.236, 0.157, 0.229, 0.283, 0.037, 0xf5edde, [0.02, 0.015, -0.093]);
      box(-0.007, 0.232, 0.18, 0.231, 0.287, 0.005, 0x577b78, [0.02, 0.015, -0.093]);
      box(-0.044, 0.318, 0.184, 0.087, 0.026, 0.002, 0xeae5d1, [0.02, 0.015, -0.093]);
    }
    sleeves(k, style);
    if (tee) {
      // A marked exercise book at the near edge of the desk.
      box(0, 0.204, 0.453, 0.307, 0.009, 0.207, 0x678674);
      box(0, 0.211, 0.453, 0.298, 0.007, 0.196, 0xfff4d7);
      for (const s of sides) {
        for (let j = 0; j < 6; j++) box(0.075 * s, 0.215, 0.392 + 0.024 * j, 0.114, 0.001, 0.002, 0x97a2ac);
        stroke(
          k,
          [
            [0.075 * s, 0.216, 0.46],
            [0.091 * s, 0.216, 0.449],
            [0.126 * s, 0.216, 0.487],
          ],
          0.002,
          0xbd3831
        );
      }
      rod([-0.036, 0.216, 0.464], [-0.099, 0.323, 0.396], 0.003, 0.006, 0xba3027);
      rod([-0.099, 0.323, 0.396], [-0.106, 0.335, 0.388], 0.006, 0.006, 0xd9c396);
    }
    // Put the hip at the origin in the clothing model, ground at -hip.
    trousers(
      {
        egg: (x, y, z, ...a) => egg(x, y - hip, z, ...a),
        rod: (a, b, ...c) => rod([a[0], a[1] - hip, a[2]], [b[0], b[1] - hip, b[2]], ...c),
        loft: (rings, ...a) =>
          loft(
            rings.map(([y, ...p]) => [y - hip, ...p]),
            ...a
          ),
        box: (x, y, z, ...a) => box(x, y - hip, z, ...a),
      },
      style,
      hip
    );
  });
}

// Only the shared third-floor office hosts this vignette. Positions are
// relative to its centre, in world axes. The two seated poses use the
// same row spacing and rotated workstations as staffInterior().
export function teachers(parent, kit, material, shade) {
  const room = kit.rooms.find((r) => mainStaff(r) && r.floor===3);
  if (!room) return () => {};
  const scale = room.width / 8.4;
  const standingZ = room.width * .369;
  const seatX = (desk.pair - desk.offset - desk.chair) * scale + 0.09;
  // The office now faces east. Keep the seated poses tied to the
  // workstations; leave both doorways and the central walk clear.
  const poses = [
    ['suit', room.x - .792, room.y + .033, room.z + standingZ, 2.326, .91],
    ['red', room.x + 1.101, room.y + .033, room.z + standingZ - .028, 2.235, .84],
    ['cream', room.x - 3.108, room.y + .033, room.z + .372, 1.728, .811],
    ['grey', room.x - desk.row, room.y + .004, room.z - seatX, PI, .601],
    ['black', room.x + desk.row, room.y + .004, room.z + seatX, 0, .601],
  ];
  const ensemble = new T.Group();
  ensemble.name = 'Min · Staff office';
  parent.add(ensemble);
  const cull = new T.Sphere(new T.Vector3(), 1.1),
    plane = new T.PlaneGeometry(1, 1);
  const made = [];
  function make([style, x, y, z, yaw, hip]) {
    const figure = new T.Group();
    figure.name = 'Teacher · ' + style;
    figure.position.set(x, y, z);
    figure.rotation.y = yaw;
    const body = new T.Mesh(outfit(style, hip), material);
    body.position.y = hip;
    const head = new T.Mesh(face(style), material);
    head.position.set(0, hip + 0.583, 0.037);
    head.scale.setScalar(1.056);
    body.receiveShadow = head.receiveShadow = true;
    figure.add(body, head);
    const floor = new T.Mesh(plane, shade);
    floor.rotation.x = -PI / 2;
    floor.position.set(0, 0.006, hip < 0.7 ? 0.278 : 0.036);
    floor.scale.set(0.699, 0.49, 1);
    figure.add(floor);
    ensemble.add(figure);
    return { figure, head };
  }
  // The same day/night and people controls govern figures, props and shadows.
  return (p, t, frustum) => {
    ensemble.visible = kit.activeMinOffice === room;
    if (!ensemble.visible) return;
    for (let i = 0; i < poses.length; i++) {
      const pose = poses[i],
        [style, x, y, z] = pose;
      const seated = pose[5] < 0.7,
        distance = (p.x - x) ** 2 + (p.z - z) ** 2;
      cull.center.set(x, y + 0.86, z);
      const visible = distance < 289 && distance > 0.155 && frustum.intersectsSphere(cull);
      if (!visible) {
        if (made[i]) made[i].figure.visible = false;
        continue;
      }
      const { figure, head } = (made[i] ??= make(pose));
      figure.visible = true;
      const look = Math.atan2(p.x - x, p.z - z) - pose[4];
      const gaze = Math.atan2(Math.sin(look), Math.cos(look));
      const phase = i * 2.14 + t;
      const towards =
        Math.max(0, Math.min(1, 1.3 - distance / 16)) * Math.max(0, Math.min(1, 2.25 - Math.abs(gaze)));
      head.rotation.set(
        (seated ? (style === 'black' ? 0.318 : 0.134) - 0.38 * towards : 0) + 0.02 * Math.sin(phase * 1.18),
        0.083 * Math.sin(phase * 0.57) + 0.47 * gaze * towards,
        0.024 * Math.cos(phase * 0.67),
        'YXZ'
      );
    }
  };
}
