import { GATE } from './south-grade.mjs';
// A raised, painted metal school name. These are hand-shaped strokes, so the
// proportions, side faces and cast shadow can be seen from below the stairs.
// Horizontal positions were estimated against the 00:15 portico view.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { half, PI, labelTexture } from '../engine/kit.js';
const nameStrokes = [
  [
    [
      [19, 12, 4],
      [35, 10, 5.6],
      [64, 9, 5.7],
      [76, 8, 6],
    ],
    [
      [9, 31, 4],
      [11, 40, 6],
      [12, 50, 4.7],
    ],
    [
      [11, 32, 4.7],
      [31, 29, 4.7],
      [73, 27, 4.8],
      [90, 28, 5.6],
      [90, 37, 5.4],
      [87, 43, 2.1],
    ],
    [
      [49, 12, 4],
      [51, 22, 6],
      [50, 39, 6],
      [49, 58, 4.3],
    ],
    [
      [21, 40, 3.8],
      [33, 40, 3.3],
    ],
    [
      [24, 53, 3.9],
      [37, 52, 4.2],
    ],
    [
      [63, 39, 3.2],
      [77, 37, 4.4],
    ],
    [
      [62, 52, 3.9],
      [73, 51, 4.1],
    ],
    [
      [25, 68, 4.7],
      [47, 66, 4.2],
      [71, 64, 5.3],
    ],
    [
      [14, 85, 4.4],
      [39, 82, 4.4],
      [65, 81, 4.1],
      [87, 80, 4.8],
    ],
    [
      [46, 84, 5.1],
      [36, 97, 5.3],
      [27, 109, 5.3],
      [51, 108, 5.7],
      [74, 104, 4.5],
    ],
    [
      [63, 94, 4.3],
      [73, 102, 6.1],
      [80, 111, 3.8],
    ],
  ],
  [
    [
      [11, 44, 3.9],
      [27, 44, 5.1],
      [58, 42, 5.6],
      [84, 39, 5.7],
    ],
    [
      [50, 12, 4.2],
      [51, 29, 6.6],
      [48, 54, 6.8],
      [39, 76, 6.4],
      [22, 96, 5.8],
      [8, 104, 2.8],
    ],
    [
      [51, 50, 4.1],
      [65, 71, 5.7],
      [83, 93, 7.4],
      [96, 100, 3.5],
    ],
  ],
  [
    [
      [11, 19, 3.2],
      [13, 34, 5.5],
      [13, 83, 5.45],
      [14, 105, 4.4],
    ],
    [
      [15, 18, 3.6],
      [29, 12, 4.1],
      [36, 14, 4.3],
      [30, 31, 4.6],
      [23, 42, 4.1],
      [32, 52, 4.8],
      [33, 64, 4.5],
      [26, 68, 4.3],
      [19, 65, 2.6],
    ],
    [
      [59, 8, 3.2],
      [54, 21, 4.9],
      [43, 36, 4.8],
      [36, 42, 2.1],
    ],
    [
      [48, 33, 3.2],
      [49, 52, 5.2],
      [48, 85, 4.84],
      [48, 106, 3.3],
    ],
    [
      [54, 43, 3.9],
      [67, 41, 3.7],
      [95, 37, 4.3],
    ],
    [
      [79, 13, 4.1],
      [82, 29, 5.6],
      [82, 69, 4.8],
      [81, 98, 5.1],
      [77, 105, 3.8],
      [69, 100, 2.3],
    ],
    [
      [58, 60, 4],
      [65, 67, 4.9],
      [68, 73, 2.8],
    ],
  ],
  [
    [
      [11, 35, 4],
      [12, 47, 5.9],
      [14, 70, 5.6],
    ],
    [
      [14, 35, 4.8],
      [40, 32, 4.3],
      [73, 31, 4.7],
      [89, 32, 5.3],
      [89, 45, 5.4],
      [84, 67, 5.9],
    ],
    [
      [15, 69, 4.5],
      [43, 67, 5.5],
      [82, 65, 5.1],
    ],
    [
      [50, 8, 4.7],
      [49, 24, 6.5],
      [49, 65, 5.8],
      [50, 102, 5.3],
      [49, 115, 3],
    ],
  ],
];
function raisedStrokes(k) {
  const parts = [];
  const metrics = [
    [-3.62, 11.675, 1.707, 2.376],
    [-0.882, 11.605, 1.826, 2.203],
    [1.907, 11.655, 1.715, 2.092],
    [4.307, 11.716, 1.581, 2.455],
  ];
  for (const [i, glyph] of nameStrokes.entries()) {
    const [cx, cy, w, h] = metrics[i];
    for (const stroke of glyph) {
      const path = new T.CatmullRomCurve3(stroke.map((a) => new T.Vector3(...a)));
      const strips = [[], []],
        ends = [];
      const steps = 4 * stroke.length;
      for (let n = 0; n <= steps; n++) {
        const t = n / steps,
          v = path.getPoint(t),
          d = path.getTangent(t);
        const normal = new T.Vector2(-d.y, d.x).normalize();
        for (const s of [-1, 1]) {
          const r = v.z * s;
          strips[+(s === 1)].push([v.x + r * normal.x, v.y + r * normal.y]);
        }
        if (!n || n === steps) {
          const a = Math.atan2(normal.y, normal.x) + (n === steps ? PI : 0);
          let cap = [];
          for (let j = 1; j < 8; j++)
            cap.push([v.x + v.z * Math.cos(a + (j * PI) / 8), v.y + v.z * Math.sin(a + (j * PI) / 8)]);
          ends.push(cap);
        }
      }
      const ring = [...strips[0], ...ends[1], ...strips[1].reverse(), ...ends[0]];
      const line = new T.Shape(
        ring.map(([x, y]) => new T.Vector2(cx + (w * (x - 50)) / 100, cy - (h * (y - 60)) / 120)),
      );
      parts.push(
        new T.ExtrudeGeometry(line, { depth: 0.106, bevelSize: 0.011, bevelThickness: 0.013, bevelSegments: 1 }),
      );
    }
  }
  k.shapes.schoolInscription = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  k.put('schoolInscription', 0, 0, 94.792, 1, 1, 1, 0x514937, k.mat.base);
  k.board(
    5.985,
    11.432,
    94.811,
    0.5,
    1.754,
    labelTexture('楚圖南', {
      w: 202,
      h: 644,
      vertical: true,
      size: 173,
      margin: 0.025,
      relief: true,
      ink: '#3d3628',
      font: 'bold 171px "Kaiti SC",STKaiti,serif',
    }),
  );
}
export function portal(k) {
  const { box, wall, mat, local, put, stick, pole, contact } = k;
  // In the front photo, the whole name panel including its cornices
  // measures just over a quarter of the span. Keep the soffit at 9.42 m.
  const extra = GATE.signExtension;
  box(0, 11.745, 92.314 + extra / 2, 17.481, 4.26, 4.904 + extra, 0xead599, mat.facade);
  wall(0, 92.35 + extra / 2, 17.521, 4.96 + extra, 9.414, 14.149);
  for (const [y, ht, w, d, color] of [
    [9.502, 0.166, 17.805, 5.242, 0xbaa785],
    [9.668, 0.193, 17.764, 5.207, 0xe3c58e],
    [9.806, 0.089, 17.943, 5.331, 0xf1d89b],
    [9.888, 0.075, 17.594, 5.149, 0xc4a66f],
    [9.967, 0.094, 17.756, 5.209, 0xf7e3ae],
    [13.324, 0.071, 17.597, 5.059, 0xb59c72],
    [13.459, 0.207, 17.751, 5.229, 0xe9d197],
    [13.594, 0.075, 17.836, 5.367, 0xf8e4aa],
    [13.729, 0.203, 17.81, 5.282, 0xd2b87f],
    [13.894, 0.143, 18.001, 5.538, 0xf0d699],
    [14.024, 0.126, 18.166, 5.76, 0xf7e2ad],
    [14.113, 0.072, 18.128, 5.685, 0x8b7a5d],
  ])
    box(0, y, 92.32 + extra / 2, w, ht, d + extra, color, mat.facade);
  for (let j = 0; j < 8; j++) {
    box((j - 3.5) * 2.08, 13.817, 94.984 + extra, 0.021, 0.249, 0.024, 0xb7a076, mat.base, false);
  }
  local(0, 0, extra, 0, () => raisedStrokes(k));
  // The ceiling is supported by paired columns. Broad shadow reveals, joint
  // strips and coffer mouldings give the dark hall depth from the street.
  for (let j = 0; j < 3; j++)
    for (let i = -2; i < 2; i++) {
      const cx = (i + 0.5) * 3.77,
        cz = 77.29 + j * 4.635;
      for (const sign of [-1, 1]) {
        box(cx + sign * 1.655, 9.504, cz, 0.131, 0.134, 4.11, 0xc7b9a3);
        box(cx, 9.508, cz + sign * 2.032, 3.31, 0.126, 0.124, 0xdccbb0);
      }
    }
  // Boarded back of the LED sign in the 85th anniversary group picture.
  for (let j = -3; j <= 3; j++) box(j * 1.328, 6.237, 88.241, 0.042, 1.24, 0.03, 0x151719, mat.base, false);
  for (let n = -12; n < 13; n++) {
    box(n * 0.672, 10.041, 94.943 + extra, 0.044, 0.059, 0.098, 0x746245, mat.base, false);
  }
  for (const s of [-1, 1]) {
    for (const y of [5.604, 6.857]) box(0, y, 88.223, 9.695, 0.038, 0.049, 0x151919);
    stick([s * 3.752, 6.81, 88.453], [s * 3.752, 9.276, 88.453], 0.029, 0x3e3f3d, false);
    const x = s * 4.16;
    pole(x, 5.606, 88.41, 0.143, 0.177, 0x57412c, 10);
    put('ball2', x, 5.829, 88.41, 0.119, 0.164, 0.119, 0xb38847, mat.base, 0);
    // Very short stair-edge posts and the granite drain at the street foot.
    for (let j = 0; j < 5; j++) {
      const xx = s * (1.297 + j * 1.502);
      box(xx, -1.039, 100.44, 0.655, 0.024, 0.438, 0x877f74, mat.granite, false);
      box(xx, -1.024, 100.44, 0.58, 0.015, 0.367, 0x443f35, mat.base, false);
      for (let u = -5; u <= 5; u++)
        box(xx + u * 0.051, -1.012, 100.44, 0.023, 0.011, 0.393, 0xae9f88, mat.base, false);
    }
    // Shaded end bays along the vestibule. Keep the central gate free for
    // both the walker and the automatic entry path.
    local(s * 7.882, 1.789, 84.1, -s * half, () => {
      box(0, 3.431, 0, 5.971, 6.883, 0.166, 0xcbbd9f, mat.granite);
      box(0, 0.43, 0.093, 6.11, 0.86, 0.237, 0x6c6960, mat.granite);
      for (let n of [-1, 0, 1]) {
        const u = n * 1.865;
        box(u, 1.944, 0.141, 1.798, 2.168, 0.133, 0x846649);
        box(u, 1.942, 0.229, 1.674, 2.042, 0.074, 0x352d29);
        box(u, 1.941, 0.286, 1.608, 1.991, 0.044, 0xe7d8b5, mat.facade);
        for (let i = 0; i < 2; i++)
          box(u, 2.739 - i * 0.114, 0.317, 1.183 - 0.31 * i, 0.051, 0.042, 0x803731, mat.base, false);
        for (let j = 0; j < 2; j++)
          for (let line = 0; line < 12; line++)
            box(
              u + (j - 0.5) * 0.718,
              2.407 - line * 0.101,
              0.318,
              0.61 - (line % 5) * 0.016,
              0.018,
              0.022,
              0x80776c,
              mat.base,
              false,
            );
      }
      wall(0, 0.141, 5.986, 0.45, 0, 5.23);
    });
  }
}
