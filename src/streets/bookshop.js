// An original walk-in reconstruction of the bookshop frontage. The 2022 street
// photographs show a cream fascia, a striped awning, a red fridge, outside book
// bins and a clipped shrub. The stock, shelf layout and 2012 tenancy are inferred.
import * as T from 'three';
import { surface, half, PI, labelTexture } from '../engine/kit.js';
const palette = [
  0x627f98, 0xf4e4b9, 0xb16956, 0x699f88, 0xbcb485, 0x965352, 0xe6bc67, 0x4994a1, 0xc5d9b7, 0xf5e4d7, 0xc1573f,
  0x725d42,
];
const categories = ['语文', '几何', '英语', '物理', '化学', '历史', '生物', '地理'];
let seed = 4517;
const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function bookMap() {
  return surface(1024, 512, (g, w, h) => {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 128,
          y = j * 128;
        g.fillStyle = '#' + palette[(i * 3 + j * 5) % palette.length].toString(16);
        g.fillRect(x, y, 128, 128);
        g.fillStyle = '#fff8d9';
        g.fillRect(x + 6, y + 7, 116, 49);
        g.fillStyle = '#36463c';
        g.font = 'bold 30px serif';
        g.fillText(categories[i], x + 14, y + 39);
        g.fillStyle = '#f5eed5';
        g.font = '14px sans-serif';
        g.fillText(['同步练习', '中考复习', '基础训练', '单元测试'][j], x + 14, y + 78);
        g.fillStyle = '#e9e5dc';
        g.fillRect(x + 12, y + 104, 56 + next() * 40, 4);
      }
  });
}
export function shopfront(k, { left, right, back, front }) {
  const width = right - left, xc = (right + left) / 2;
  const depth = front - back;
  // The books stand under the striped fabric, in front of the recessed
  // lintel. Keep the granite pad and the clear aisle through both displays.
  const glass = depth - 0.45;
  const aisle = 12.242 - xc;
  const { box, board, mat, put, wall, deck, local, pole, contact, stick } = k;
  const h = width / 2,
    clear = 0xf5efe0,
    blue = 0x4b7fac,
    trim = 0xe2ddd4;
  const lamp = new T.MeshBasicMaterial({ color: 0xfff7e5 });
  const manual = surface(1536, 238, (g, w, h) => {
    g.fillStyle = '#eee7d2';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#486c87';
    g.fillRect(0, h - 8, w, 8);
    for (let j = 0; j < 5; j++) {
      g.fillStyle = j % 2 ? '#2b688a' : '#5b96b7';
      g.fillRect(1346 + j * 36, 0, 17, h - 8);
    }
    g.fillStyle = '#496e83';
    g.font = '600 115px "Songti SC",serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [i, v] of [...'强林书店'].entries()) {
      const x = 292 + i * 222;
      g.fillStyle = '#447ca6';
      g.beginPath();
      g.arc(x, 103, 82, Math.PI, 2 * Math.PI);
      g.lineTo(x + 82, 173);
      g.lineTo(x - 82, 173);
      g.fill();
      g.fillStyle = '#234051';
      g.fillText(v, x + 4, 109);
      g.fillStyle = '#fffbed';
      g.fillText(v, x, 104);
    }
    g.fillStyle = '#344f67';
    g.font = 'bold 24px Georgia';
    g.fillText('C H A L L E N G E       B O O K S T O R E', 621, 203);
    g.font = '500 32px sans-serif';
    g.fillText('一二一店', 1174, 111);
  });
  const map = bookMap();
  const art = [];
  function cover(i, j) {
    const index = j * 8 + i;
    if (!art[index]) {
      const m = map.clone();
      m.repeat.set(0.125, 0.25);
      m.offset.set(i / 8, (3 - j) / 4);
      m.needsUpdate = true;
      art[index] = new T.MeshLambertMaterial({ map: m });
    }
    return art[index];
  }
  function shelf(x, z, w, rot, rows) {
    local(x, 0, z, rot, () => {
      box(0, rows * 0.189, -0.115, w, 0.378 * rows, 0.054, 0x8f724f);
      for (let s of [-1, 1])
        box(s * (w / 2 - 0.033), rows * 0.188, 0.06, 0.062, 0.376 * rows + 0.094, 0.443, 0xc4a373);
      for (let j = 0; j <= rows; j++) {
        const y = j * 0.378 + 0.086;
        box(0, y, 0.055, w, 0.043, 0.438, 0xc7a673);
        box(0, y, 0.276, w - 0.055, 0.037, 0.027, 0xedd9b7);
        if (j === rows) continue;
        let xx = -w / 2 + 0.107,
          ids = 0;
        while (xx < w / 2 - 0.132) {
          const size = 0.038 + 0.046 * next(),
            height = 0.215 + 0.105 * next();
          const c = palette[Math.floor(next() * palette.length)];
          const tilt = ids % 9 === 8 && xx < w / 2 - 0.224 ? 0.12 : 0;
          put(
            'box',
            xx,
            y + 0.023 + height / 2,
            0.094 + next() * 0.013,
            size,
            height,
            0.277,
            c,
            mat.base,
            [0, 0, -tilt],
            false,
          );
          if (!tilt && next() > 0.39) {
            box(xx, y + 0.063, 0.247, size * 0.84, 0.023, 0.009, 0xeee2bb, mat.base, false);
            box(xx, y + 0.17, 0.248, 0.014, 0.078, 0.008, 0x493e33, mat.base, false);
          }
          xx += size + 0.008 + tilt * 0.436;
          ids++;
        }
      }
      wall(0, 0.087, w, 0.42, 0.002, 0.378 * rows + 0.15);
    });
  }
  function bin(x, z, width) {
    local(x, 0, z, 0, () => {
      box(0, 0.41, 0, width, 0.788, 0.596, 0xf1e5cf, mat.tile);
      box(0, 0.483, 0.302, width - 0.12, 0.482, 0.024, 0x584f40);
      box(0, 0.773, 0.05, width + 0.057, 0.059, 0.77, clear);
      box(0, 0.173, 0.048, width + 0.032, 0.044, 0.739, 0xd6c7ac);
      box(0, 0.414, 0.375, 0.039, 0.517, 0.035, trim);
      for (let j = 0; j < Math.floor(width / 0.073) - 2; j++) {
        const h = 0.218 + next() * 0.158;
        box(
          0.073 * j - width / 2 + 0.104,
          0.24 + h / 2,
          0.33,
          0.065,
          h,
          0.077,
          palette[Math.floor(next() * palette.length)],
          mat.base,
          false,
        );
      }
      for (let i = 0; i < Math.floor(width / 0.24); i++) {
        const cx = -width / 2 + 0.135 + i * 0.24,
          n = 2 + Math.floor(next() * 4);
        for (let j = 0; j < n; j++) {
          const yy = 0.824 + j * 0.031;
          box(cx, yy, 0.251, 0.214, 0.029, 0.277, 0xefe1be, mat.base, false);
          box(cx, yy + 0.013, 0.251, 0.218, 0.008, 0.283, palette[(i + j) % 12], mat.base, false);
        }
        const topic = Math.floor(next() * 8);
        put('box', cx, 0.972, -0.103, 0.208, 0.313, 0.05, 0xeae0ba, mat.base, [-0.27, 0, 0], false);
        board(cx, 0.981, -0.072, 0.206, 0.304, cover(topic, i % 4), [-0.27, 0, 0]);
      }
      wall(0, 0.035, width, 0.751, 0, 1.081);
    });
  }
  local(xc, -1.05, back, 0, () => {
    // Historic street level floor, offered as an alcove outside the Zheng wing.
    box(0, 0.056, 1.897, width, 0.112, 3.622, 0xd3bfab, mat.tile);
    deck(0, 1.897, width, 3.622, 0.112);
    for (let i = -5; i <= 5; i++) box(i * 0.545, 0.114, 1.875, 0.006, 0.006, 3.531, 0x948474, mat.base, false);
    for (let j = 0; j < 7; j++) box(0, 0.115, 0.208 + j * 0.546, width, 0.006, 0.006, 0x97866f, mat.base, false);
    box(0, 0.091, 3.738, width + 0.019, 0.137, 0.225, 0xccc0b3, mat.granite);
    wall(0, depth / 2, width, depth, 2.635, 3.779);
    box(0, 1.407, 0.223, width, 2.629, 0.211, 0x6c584a);
    for (const s of [-1, 1]) {
      const jamb = s * (h - 0.229);
      box(s * (h - 0.135), 1.3175, depth / 2, 0.282, 2.635, depth, clear, mat.facade);
      wall(s * (h - 0.135), depth / 2, 0.282, depth, 0, 3.41);
      box(jamb, 1.515, glass, 0.478, 3.054, 0.292, trim);
      box(jamb, 0.289, glass + 0.125, 0.479, 0.494, 0.089, 0x867965, mat.granite);
      box(jamb, 2.214, glass + 0.16, 0.462, 0.236, 0.047, blue);
      shelf(s * (h - 0.47), 1.417, 1.286, -s * half, 5);
    }
    const bookWidth = (width - 1.51) / 3;
    for (let i = -1; i <= 1; i++) {
      shelf(i * bookWidth, 0.437, bookWidth - 0.01, 0, 5);
      board(
        i * bookWidth,
        2.268,
        0.48,
        bookWidth - 0.07,
        0.308,
        labelTexture(['同步教辅', '教材与工具书', '练习本  ·  文具'][i + 1], {
          w: 588,
          h: 97,
          bg: '#ded8c6',
          ink: '#394653',
          brush: false,
          size: 67,
        }),
      );
      box(i * bookWidth, 2.613, 1.52, 1.305, 0.052, 0.22, 0xc6c5bd);
      for (const a of [-1, 1])
        box(i * bookWidth, 2.57, 1.52 + 0.061 * a, 1.258, 0.034, 0.041, 0xffffff, lamp, false);
    }
    box(0, 3.16125, depth / 2, width, 1.0525, depth, 0xe7dfc6);
    box(0, 3.142, depth + 0.037, width - 0.074, 1.101, 0.139, 0xebe5d6);
    board(0, 3.151, depth + 0.121, width - 0.171, 1.035, manual);
    box(0, 3.749, depth + 0.032, width + 0.089, 0.098, 0.429, 0xece0c5);
    // Adjoining stripes meet at the same edge. Overlapping their
    // differently coloured faces produced alternating lines on the cloth.
    const stripe = (width - .489) / 54;
    for (let i = 0; i < 54; i++) {
      const x = (i - 26.5) * stripe;
      const shade = i % 2 ? 0x507c9b : 0xf4e9d7;
      put('box', x, 2.471, depth + 0.629, stripe, 0.039, 1.231, shade, mat.base, [0.283, 0, 0]);
      box(x, 2.234, depth + 1.212, stripe, 0.178, 0.026, shade, mat.base, false);
      put(
        'cyl',
        x,
        2.148,
        depth + 1.213,
        stripe,
        0.03,
        stripe,
        shade,
        mat.base,
        [half, 0, 0],
        false,
      );
    }
    for (const s of [-1, 1]) {
      stick([s * (h - 0.245), 2.213, depth + 1.194], [s * (h - 0.245), 1.712, depth - 0.145], 0.019, 0xe5dfd1, false);
      box(s * (h - 0.245), 2.243, depth + 0.582, 0.039, 0.041, 1.384, 0x585a54);
    }
    for (const [x, z, w] of [
      [aisle - 1.504, 3.795, 1.46],
      [aisle + 1.737, 3.74, 1.579],
      [0.952, 1.429, 1.553],
    ])
      bin(x, z, w);
    local(h - 0.543, 0.117, 2.979, 0, () => {
      box(0, 0.957, 0, 0.811, 1.881, 0.711, 0xb63128);
      box(0, 0.913, 0.351, 0.667, 1.467, 0.041, 0x3f4242);
      box(0, 1.658, 0.359, 0.664, 0.095, 0.06, 0xd6cdb6);
      for (let j = 0; j < 5; j++)
        for (let u = 0; u < 6; u++) {
          const x = (u - 2.5) * 0.093,
            h = 0.284 + j * 0.281;
          pole(x, h + 0.108, 0.394, 0.037, 0.195, [0x94c5c4, 0xb74133, 0x58905a, 0xd89036][(j + u) % 4], 7);
          pole(x, h + 0.213, 0.394, 0.024, 0.03, 0xdcd3bb, 7);
        }
      box(0.292, 0.946, 0.419, 0.041, 0.272, 0.055, clear);
      wall(0, 0, 0.823, 0.741, 0, 1.91);
    });
    for (const x of [aisle - 0.84, aisle + 0.84]) {
      box(x, 1.31, glass, 0.053, 2.451, 0.052, 0xd8d3c3);
      box(x + 0.024, 1.201, glass + 0.068, 0.041, 0.55, 0.052, 0x867a5c);
      wall(x, glass, 0.055, 0.067, 0, 2.5);
    }
    box(0, 2.579, glass, width - 0.339, 0.096, 0.368, 0x575347);
    contact(0, 3.994, width - 0.32, 1.481, 0.026);
  });
}
