// Court rectangles are fitted to the two 2014 pitch outlines. The spacing,
// line work, plane tree benches and net posts are estimated from later
// competition photographs. No school photos are used as game textures.
import * as T from 'three';
import { CHENG } from './terrain.js';
import { half, PI, pick, rand, TAU, surface, noisify, paintMat, labelTexture } from '../engine/kit.js';
import { textures } from '../engine/finish.js';
export const pitches = [
  { x: 27.895, z: 61.883, y: 0, a: 0 },
  { x: 48.397, z: 61.883, y: 0, a: 0 },
  { x: 37.112, z: -0.47, y: CHENG.top, a: half },
  { x: 48.745, z: -0.47, y: CHENG.top, a: half },
];
function court() {
  return surface(1440, 816, (c, w, h) => {
    c.fillStyle = '#ac4942';
    c.fillRect(0, 0, w, h);
    c.scale(w / 20.45, h / 11.58);
    c.translate(10.225, 5.79);
    c.fillStyle = '#4c8174';
    c.fillRect(-9, -4.5, 18, 9);
    c.save();
    c.globalAlpha = 0.164;
    c.strokeStyle = '#b5b0a4';
    c.lineWidth = 0.009;
    for (let x = -40; x <= 40; x++) {
      c.beginPath();
      c.moveTo(x * 0.27, -6);
      c.lineTo(x * 0.27, 6);
      c.stroke();
    }
    for (let z = -22; z <= 22; z++) {
      c.beginPath();
      c.moveTo(-12, z * 0.27);
      c.lineTo(12, z * 0.27);
      c.stroke();
    }
    c.restore();
    c.lineWidth = 0.057;
    c.strokeStyle = '#f9f2d8';
    c.strokeRect(-9, -4.5, 18, 9);
    for (let x of [-3, 0, 3]) {
      c.beginPath();
      c.moveTo(x, -4.5);
      c.lineTo(x, 4.5);
      c.stroke();
      if (x !== 0)
        for (let j = 0; j < 3; j++)
          for (let s of [-1, 1]) {
            c.beginPath();
            c.moveTo(x, s * (4.55 + j * 0.32));
            c.lineTo(x, s * (4.725 + j * 0.32));
            c.stroke();
          }
    }
    c.resetTransform();
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = 0.33;
    c.fillStyle = c.createPattern(textures.grit.image, 'repeat');
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    for (let j = 0; j < 3200; j++) {
      const x = rand(0, w),
        y = rand(0, h);
      c.strokeStyle = j % 4 === 1 ? '#2c322f31' : '#efe7d729';
      c.lineWidth = rand(0.4, 1.23);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + rand(-9, 11), y + rand(-6, 6));
      c.stroke();
    }
    noisify(c, w, h, 11);
  });
}
function net() {
  const map = surface(
    128,
    128,
    (c) => {
      c.fillStyle = '#272e2b';
      c.fillRect(0, 0, 6, 128);
      c.fillRect(0, 0, 128, 6);
      c.beginPath();
      c.arc(2, 2, 6, 0, TAU);
      c.fill();
    },
    true,
  );
  map.repeat.set(93, 10);
  map.anisotropy = 8;
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.88,
    side: T.DoubleSide,
    depthWrite: false,
    alphaTest: 0.012,
  });
}
function kitNet(k, mesh) {
  const { pole, box, mat, stick, put, wall, contact } = k;
  const height = 2.256;
  for (let sign of [-1, 1]) {
    const z = sign * 5.016;
    pole(0, 1.23, z, 0.0475, 2.46, 0x54746e, 11);
    pole(0, 0.777, z, 0.074, 1.551, 0x376752, 10);
    pole(0, 0.056, z, 0.191, 0.097, 0x667573, 12);
    pole(0, 2.471, z, 0.059, 0.06, 0xefe9db, 9);
    for (const j of [1.14, 1.31, 1.58, 2.206, 2.31]) pole(0, j, z, 0.062, 0.037, 0xbeb8a5, 9);
    for (let y of [1.271, 2.253])
      stick([0, y, z], [0, y - 0.047, sign * 4.49], 0.009, 0xdad4bd, false, mat.base, false);
    box(0, 1.48, z + 0.068 * sign, 0.135, 0.157, 0.097, 0x717d76);
    stick([0, 1.49, z], [0.164, 1.407, z], 0.016, 0xa8a399, false);
    contact(0, z, 0.967, 0.95, 0.043);
    wall(0, z, 0.164, 0.168, 0.014, 2.476);
    pole(0.011, 2.609, sign * 4.51, 0.011, 0.845, 0xf4e4cb, 7);
    for (let j = 0; j < 4; j++) pole(0.011, 2.243 + j * 0.202, sign * 4.51, 0.013, 0.1, 0xc75339, 7);
  }
  put('volleyWeb', 0, height - 0.507, 0, 1, 1, 1, 0xffffff, mesh, half, false, false);
  for (let i = 0; i < 18; i++) {
    const z1 = -4.657 + (9.314 * i) / 18,
      z2 = z1 + 9.314 / 18;
    const profile = (z) => height - 0.051 * (1 - (z / 4.657) ** 2);
    for (const d of [0, -0.985]) {
      const a = profile(z1) + d,
        b = profile(z2) + d;
      put(
        'box',
        0,
        (a + b) / 2,
        (z1 + z2) / 2,
        0.024,
        d === 0 ? 0.061 : 0.033,
        z2 - z1 + 0.003,
        0xf4ead9,
        mat.base,
        [-Math.atan2(b - a, z2 - z1), 0, 0],
        false,
      );
    }
  }
  // Fine cord silhouettes remain legible at oblique angles.
  for (let j = 0; j <= 62; j++) {
    const z = (j / 62 - 0.5) * 9.314,
      y = height - 0.051 * (1 - (z / 4.657) ** 2);
    box(0, y - 0.48, z, 0.0094, 0.976, 0.0094, 0x282826, mat.base, false);
  }
  for (let j = 1; j <= 7; j++)
    for (let i = 0; i < 6; i++) {
      const z1 = (i / 6 - 0.5) * 9.314,
        z2 = z1 + 9.314 / 6;
      const h = (z) => height - 0.051 * (1 - (z / 4.657) ** 2) - j * 0.122;
      put(
        'box',
        0,
        (h(z1) + h(z2)) / 2,
        (z1 + z2) / 2,
        0.008,
        0.008,
        z2 - z1 + 0.005,
        0x362f2b,
        mat.base,
        [-Math.atan2(h(z2) - h(z1), z2 - z1), 0, 0],
        false,
      );
    }
  wall(0, 0, 0.037, 9.5, 1.147, 2.303);
}
function scoreCase(k, x, z, yaw) {
  const { local, box, board, mat, pole, wall, put } = k;
  const rules = surface(720, 372, (c, w, h) => {
    c.fillStyle = '#e9eadc';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#0f6774';
    c.fillRect(0, 0, w, 80);
    c.font = 'bold 49px "Songti SC",serif';
    c.textAlign = 'center';
    c.fillStyle = '#fffbed';
    c.fillText('体 育 园 地', 360, 58);
    for (let i = 0; i < 3; i++) {
      const x = 18 + i * 233;
      c.fillStyle = ['#b94b32', '#28534c', '#b94b32'][i];
      c.font = 'bold 23px sans-serif';
      c.fillText(['排球比赛', '班级风采', '赛场礼仪'][i], x + 109, 119);
      for (let j = 0; j < 9; j++) {
        c.fillStyle = pick(['#7d918c', '#adb4a3', '#909b94']);
        c.fillRect(x + 4, 144 + j * 21, rand(129, 208), 5);
      }
    }
  });
  local(x, 0, z, yaw, () => {
    for (const s of [-1, 1]) pole(s * 1.204, 1.206, 0, 0.054, 2.411, 0x295e69, 11);
    box(0, 1.41, 0, 3.085, 1.595, 0.127, 0x215c69);
    board(0, 1.41, 0.068, 2.99, 1.523, rules);
    for (let i = 0; i < 6; i++) {
      const a = i * 0.181;
      put(
        'box',
        0,
        2.129 + 0.321 * Math.cos(a),
        0.383 * Math.sin(a),
        3.343,
        0.052,
        0.114,
        0x477e85,
        mat.base,
        [a, 0, 0],
        false,
      );
    }
    wall(0, 0.093, 3.191, 0.282, 0, 2.475);
  });
}
export function volleyball(k, plants) {
  const { local, box, wall, put, ground, mat, board, pole, shapes, stick, contact } = k;
  const slab = paintMat(court()),
    mesh = net();
  const web = new T.PlaneGeometry(9.314, 0.962, 24, 1);
  const pos = web.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) - 0.051 * (1 - (pos.getX(i) / 4.657) ** 2));
  web.computeBoundingSphere();
  shapes.volleyWeb = web;
  for (const p of pitches) {
    local(p.x, p.y, p.z, p.a, () => {
      board(0, 0.031, 0, 20.45, 11.58, slab, [-half, 0, 0]);
      kitNet(k, mesh);
    });
  }
  // End-line runoff, a shallow channel and the tree seats beneath Zheng Yuan.
  for (const z of [55.842, 67.87]) {
    ground(38.13, z, 41.499, 0.159, 0x7b786e, 0.014, mat.granite);
    for (let i = 0; i < 81; i++)
      box(17.559 + i * 0.514, 0.017, z, 0.026, 0.017, 0.174, 0x4d443d, mat.base, false);
  }
  for (const [i, x] of [16.9, 22.92, 29.83, 39.96, 46.02, 52.22, 59.09].entries()) {
    ground(x, 69.27, 4.612, 1.61, 0x68523e, 0.037, mat.granite);
    for (let s of [-1, 1]) {
      box(x, 0.189, 69.27 + s * 0.801, 4.726, 0.392, 0.17, 0x9a7057, mat.granite);
      box(x, 0.42, 69.27 + s * 0.801, 4.829, 0.095, 0.389, 0xbb9f82, mat.granite);
      box(x + s * 2.29, 0.19, 69.27, 0.184, 0.38, 1.572, 0x9a7057, mat.granite);
      box(x + s * 2.29, 0.418, 69.27, 0.306, 0.097, 1.71, 0xb79e87, mat.granite);
    }
    plants.tree(x, 69.28, i % 2 ? 0.908 : 1.063, 'green', 0.064, 1);
    wall(x, 69.268, 4.626, 1.89, 0.01, 0.468);
  }
  // Blue uprights and yellow cross-bars visible on the opposite side of
  // the two end-to-end courts. Keep the central doorway approach open.
  ground(48.967, 72.714, 17.749, 2.678, 0x7b9075, 0.016, mat.tile);
  for (let j = 0; j < 8; j++) {
    const x = 41.08 + j * 2.236,
      h = 1.681 + 0.204 * Math.floor(j / 2);
    pole(x, h / 2, 72.311, 0.062, h, 0x185ca5, 12);
    pole(x, h + 0.012, 72.311, 0.072, 0.068, 0xd8bd39, 12);
    contact(x, 72.311, 0.94, 0.75, 0.029);
    if (j < 7) stick([x, h, 72.311], [x + 2.236, h, 72.311], 0.037, 0xefbd3b, false);
    wall(x, 72.311, 0.138, 0.127, 0, h + 0.064);
  }
  scoreCase(k, 13.317, 73.839, PI);
  // A second arcade faces the long axis of the inside courts.
  for (let i = 0; i < 4; i++) {
    const z = -8.16 + 6.16 * i;
    const x = 57.791;
    plants.planter(x, z, 2.412, 2.642, CHENG.top, false);
    plants.tree(x, z, 0.935, 'green', CHENG.top + 0.22, 1);
    wall(x, z, 2.334, 2.595, CHENG.top, CHENG.top + 0.284);
  }
  // On the far side of this court is a red-brick hall with tall light bays.
  // Its exact ownership and dimensions are intentionally left unlabelled.
  local(70.854, 0, 1.57, -half, () => {
    const w = 40,
      h = 13.58,
      depth = 8.28;
    box(0, h / 2, 0, w, h, depth, 0xb7745e, mat.brick);
    box(0, 2.103, depth / 2 + 0.024, w, 4.261, 0.234, 0x988879, mat.gray);
    for (let j = 0; j < 11; j++) {
      const x = (j - 5) * 3.408;
      box(x, 8.065, depth / 2 + 0.193, 1.517, 6.319, 0.088, 0xe3efec, mat.glass, false);
      for (let s of [-0.75, 0, 0.75]) box(x + s, 8.052, depth / 2 + 0.284, 0.065, 6.39, 0.098, 0xe2d9bf);
      for (let t = 0; t < 5; t++) box(x, 4.893 + t * 1.568, depth / 2 + 0.283, 1.585, 0.057, 0.092, 0xede6d2);
      box(x + 1.68, 8.02, depth / 2 + 0.162, 0.253, 8.063, 0.173, 0xb97256, mat.brick);
    }
    box(0, 12.536, depth / 2 + 0.101, w, 0.426, 0.37, 0xe9dcbb);
    box(0, 13.567, 0, w + 0.473, 0.37, depth + 0.785, 0xefe5c9);
    for (let x of [-12, 0, 12]) box(x, 13.9, 0, 5, 0.632, 2.83, 0xb9b2a3);
  });
  // Facade of the return has slightly projecting piers rather than a blind
  // wall. They stay above the ground arcade and do not block the corridor.
  for (let x = 29; x < 63.05; x += 34 / 7) {
    box(x, CHENG.top + 13.867, 51.693, 0.349, 19.49, 0.256, 0xb66d59, mat.brick);
    box(x, CHENG.top + 6.08, 51.74, 0.383, 4.061, 0.263, 0x9b9995, mat.gray);
    box(x, CHENG.top + 22.071, 51.718, 0.376, 3.82, 0.29, 0xf0dfbe);
  }
  for (let h of [4.017, 7.976, 20.02, 23.916]) box(46, CHENG.top + h, 51.79, 34.14, 0.174, 0.492, 0xf3e7ce);
}
