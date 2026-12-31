// Wenhua Alley, beyond the south end of the Wenchang footbridge.
// The street line is geographic. Building heights, furnishings, incidental
// shop names and the placement of the student stalls are reconstructions.
import * as T from 'three';
import { wenhua, lanes, segments, lanePoint, laneDistance, offset } from './wenhua-path.mjs';
import { half, PI, TAU, surface, paintMat, labelTexture, rand, pick, seededLayout } from '../engine/kit.js';
import { cycleMaker } from '../min/minyard.js';

const brick = 0xac6550,
  ivory = 0xf4e4bf,
  steel = 0x455653,
  gold = 0xf1c673;
const swatches = [0x942f26, 0x27584c, 0x583933, 0x346288, 0x9b6342, 0x266869, 0x713e30];
const stock = [0x626c95, 0xd18640, 0xe6d2a0, 0x8db4a5, 0x863621, 0xf4ecdb, 0x4179a8];
const pavement = -1.014;
const shopNames = [
  '小锅米线',
  '复印 · 装订',
  '旧书铺',
  '炒洋芋',
  '相馆',
  '卷粉',
  '手作',
  '文具店',
  '小面馆',
  '鲜花饼',
  '杂货铺',
  '饵丝',
  '裁缝铺',
  '书报亭',
  '茶室',
  '甜品屋',
  '凉米线',
  '唱片店',
  '红豆饭',
  '文印室',
  '杂志社',
  '烤饵块',
  '布衣店',
  '咖啡屋',
];
const special = ['云大宾馆'];

export function wenhuaStreet(k) {
  const { local, box, put, board, wall, pole, stick, mat, shapes, contact } = k;
  const steelCap = 0x978f82;
  const bike = cycleMaker(k);
  // A mitered strip follows both angular turns. The pavement shares vertices
  // with the adjacent segment, avoiding gaps and coplanar boxes at bends.
  function strip(key, line, left, right, y, color, finish) {
    const parts = segments(line),
      pos = [],
      triangles = [];
    line.forEach(([x, z], i) => {
      const a = parts[Math.max(0, i - 1)],
        b = parts[Math.min(i, parts.length - 1)];
      const scale = 1 / (1 + a.dx * b.dx + a.dz * b.dz);
      for (const l of [left, right]) pos.push(x + l * (a.dz + b.dz) * scale, y, z - l * (a.dx + b.dx) * scale);
      const j = i * 2;
      if (i > 0) triangles.push(j - 2, j, j - 1, j - 1, j, j + 1);
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(triangles);
    g.computeVertexNormals();
    shapes[key] = g;
    put(key, 0, 0, 0, 1, 1, 1, color, finish, 0, false);
  }
  const signMats = new Map();
  function sign(text, style = 'shop') {
    const key = text + style;
    if (signMats.has(key)) return signMats.get(key);
    const road = style === 'road',
      hotel = style === 'hotel',
      vertical = style === 'vertical';
    const words = Array.from(text);
    const map = surface(vertical ? 112 : 512, vertical ? 640 : road ? 146 : 118, (g, w, h) => {
      const bg = road
        ? '#176589'
        : hotel
          ? '#863629'
          : vertical
            ? '#fff1c8'
            : '#' + swatches[(shopNames.indexOf(text) + swatches.length + 1) % swatches.length].toString(16);
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = road ? '#fffcdf' : '#ffe6ad9c';
      g.lineWidth = road ? 4 : 2;
      g.strokeRect(6, 6, w - 12, h - 12);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = vertical ? '#893c28' : road ? '#fffef0' : '#fff1ca';
      g.font = road ? 'bold 78px "PingFang SC",sans-serif' : 'bold 72px "Songti SC",serif';
      if (vertical)
        words.forEach((c, i) => g.fillText(c, w * 0.5, 33 + ((i + 0.5) * (h - 66)) / words.length, w - 23));
      else if (road) {
        g.fillText(text, w * 0.5, h * 0.41, w * 0.84);
        g.font = 'bold 25px sans-serif';
        g.fillStyle = '#d9f5f4';
        const latin = { 文化巷: 'W E N H U A   X I A N G', 一二一大街: 'Y I   E R   Y I   D A J I E' };
        g.fillText(latin[text], w * 0.5, h * 0.802, w * 0.88);
      } else {
        const step = Math.min(102, (w - 46) / words.length);
        words.forEach((c, i) =>
          g.fillText(c, w / 2 + step * (i + 0.5 - words.length * 0.5), h * 0.534, step - 4),
        );
      }
    });
    const m = paintMat(map, { emissiveMap: map, emissive: 0x4e4034 });
    signMats.set(key, m);
    return m;
  }
  const warm = new T.MeshLambertMaterial({ emissive: 0x704929 });
  const display = new T.MeshLambertMaterial({ transparent: true, opacity: 0.28, depthWrite: false });
  const ceramic = paintMat(
    surface(128, 156, (c, w, h) => {
      c.fillStyle = '#f3efe4';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#224584';
      for (let j = 0; j < 3; j++) {
        c.lineWidth = j + 1;
        c.strokeRect(0, 11 * j, w, h - 22 * j);
      }
      for (let j = 0; j < 10; j++) {
        c.beginPath();
        c.ellipse(64 + 25 * Math.cos(j * 0.628), 78 + 25 * Math.sin(j * 0.628), 14, 6, j * 0.628, 0, TAU);
        c.stroke();
      }
    }),
  );
  const paper = paintMat(
    surface(256, 384, (c, w, h) => {
      c.fillStyle = '#f6e5af';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#b94733';
      c.fillRect(12, 16, w - 24, 58);
      c.fillStyle = '#fff6d8';
      c.font = 'bold 42px serif';
      c.fillText('今日推荐', 38, 60, 189);
      for (let j = 0; j < 7; j++) {
        c.fillStyle = j % 2 ? '#773625' : '#2f4743';
        c.fillRect(25, 105 + j * 39, 120 - 10 * (j % 3), 9);
        c.fillStyle = '#d04c22';
        c.fillRect(193, 105 + j * 39, 30, 9);
      }
    }),
  );
  function plate(x, y, z, angle, word, w = 2.82) {
    local(x, pavement, z, angle, () => {
      pole(0, y / 2, 0, 0.046, y + 0.12, steelCap, 12);
      pole(0, 0.17, 0, 0.078, 0.34, steel, 10);
      wall(0, 0, 0.13, 0.13, 0, y + 0.32);
      box(0, y, 0.041, w + 0.071, w * 0.288 + 0.06, 0.067, 0xe7dcca);
      for (const side of [-1, 1])
        board(0, y, 0.041 + side * 0.037, w, w * 0.288, sign(word, 'road'), side < 0 ? PI : 0);
    });
  }
  // All furniture that projects into the pedestrian strip has its own
  // obstacle. Facades are outside the walkable boundary on both sides.
  function pot(x, z, r = 0.25, blossom = false) {
    const h = r * 1.44;
    put('branch', x, h * 0.5, z, r, h, r, 0xae603a, mat.base, [0, 0, PI], false);
    pole(x, h, z, r * 1.03, 0.07, brick, 12);
    wall(x, z, r * 1.64, r * 1.64, 0, h + 0.49).pad = 0.145;
    for (let j = 0; j < 5; j++) {
      const a = (TAU * j) / 5;
      const cx = x + r * 0.55 * Math.sin(a),
        cz = z + r * 0.55 * Math.cos(a);
      put(
        'ball',
        cx,
        h + r * 0.74,
        cz,
        r * 0.81,
        r * rand(0.73, 1.52),
        r * 0.72,
        pick([0x476a36, 0x558638, 0x6d912f]),
        mat.hedge,
        a,
        false,
      );
      put('plane', cx, h + r * 1.18, cz, r * 2.56, r * 2.38, 1, 0x568130, mat.foliage, [0.28, a, 0.13], false);
      if (blossom)
        put(
          'ball',
          cx,
          h + r * 1.79,
          cz,
          r * 0.31,
          r * 0.26,
          r * 0.34,
          j % 2 ? 0xf3646a : 0xffc465,
          mat.base,
          a,
          false,
        );
    }
    contact(x, z, r * 3.04, r * 2.78, 0.018);
  }
  function tree(x, z, r) {
    local(x, pavement, z, 0, () => {
      box(0, 0.042, 0, 1.1, 0.079, 1.1, 0x756040, mat.road, false);
      for (const s of [-1, 1]) {
        box(s * 0.56, 0.055, 0, 0.085, 0.105, 1.2, 0xd3c7ad, mat.granite, false);
        box(0, 0.055, s * 0.56, 1.11, 0.105, 0.085, 0xd3c7ad, mat.granite, false);
      }
      pole(0, 1.48, 0, 0.154 * r, 3.02, 0x534539, 9, mat.bark);
      pole(0, 0.536, 0, 0.162 * r, 1.067, 0xe7e1d3, 9);
      wall(0, 0, 0.31 * r, 0.31 * r, 0.018, 3.41);
      for (let i = 0; i < 5; i++) {
        const a = (TAU * i) / 5 + z,
          dx = Math.sin(a) * r * 1.46,
          dz = Math.cos(a) * r * 1.46;
        const h = rand(4.26, 5.28) + r * 0.88;
        stick([0, 2.36 + i * 0.127, 0], [dx, h - 0.48, dz], 0.104 * r, 0x5a453a, true, mat.bark);
        const green = pick([0x48703e, 0x678c3e, 0x44733c, 0x80a146]);
        put('ball2', dx, h, dz, 1.204 * r, 1.016 * r, 1.167 * r, green, mat.hedge, a);
        for (let j = 0; j < 12; j++) {
          const b = j * 1.639;
          put(
            'plane',
            dx + 1.04 * r * Math.sin(b),
            h + rand(-0.79, 0.84),
            dz + 1.18 * r * Math.cos(b),
            3.4 * r,
            3.247 * r,
            1,
            j === 2 ? 0x96af55 : green,
            mat.foliage,
            [rand(-0.58, 0.53), b, j * 0.54, 'YXZ'],
            false,
          );
        }
      }
      contact(0, 0, 3.39, 3.46, 0.013);
    });
  }
  function bookStand(x, z, w) {
    box(x, 0.59, z, w, 1.118, 0.4, 0x65432f);
    for (let j = 0; j < 3; j++) {
      const y = 0.059 + j * 0.366;
      box(x, y, z + 0.07, w + 0.08, 0.038, 0.538, 0xb17c49);
      const count = Math.floor(w / 0.094);
      for (let i = 0; i < count; i++) {
        const ht = rand(0.192, 0.316),
          u = x + w * ((i + 0.5) / count - 0.5);
        const tone = pick(stock);
        box(u, y + ht / 2 + 0.03, z + 0.17, 0.087, ht, 0.242, tone, mat.base, false);
        if (!(i % 2)) box(u, y + ht * 0.74, z + 0.295, 0.071, 0.034, 0.009, ivory, mat.base, false);
      }
    }
    wall(x, z, w, 0.61, 0, 1.17).pad = 0.16;
  }
  function stools(x, z) {
    pole(x, 0.685, z, 0.436, 0.067, 0xab7241, 20);
    pole(x, 0.335, z, 0.058, 0.662, steel, 9);
    pole(x, 0.035, z, 0.233, 0.069, steel, 16);
    for (const s of [-1, 1]) {
      box(x + s * 0.71, 0.357, z, 0.364, 0.065, 0.359, 0xaa6940);
      for (const a of [-1, 1]) box(x + s * 0.71 + a * 0.124, 0.18, z, 0.051, 0.35, 0.28, steel);
    }
    wall(x, z, 1.84, 0.87, 0, 0.74).pad = 0.16;
    contact(x, z, 2.71, 1.42, 0.014);
  }
  function kitchen(w, tag) {
    const a = w * 0.28;
    box(-a, 0.49, -0.154, 1.64, 0.928, 0.649, 0x958f82, mat.facade, false);
    box(-a, 0.995, -0.122, 1.723, 0.085, 0.764, 0xd9d8d0);
    for (let i = -1; i <= 1; i++) {
      pole(-a + i * 0.459, 1.061, -0.081, 0.18, 0.12, i ? 0xe1e9db : 0x545653, 17);
      pole(-a + i * 0.459, 1.125, -0.081, 0.166, 0.018, i === 1 ? 0xc66a31 : 0xa59648, 16);
    }
    board(a, 1.531, 0.026, 0.765, 1.06, paper);
    if (tag % 2 === 0) stools(0.48, 1.036);
  }
  function bay(width, word, index, theme) {
    const cafe = word === '咖啡屋' || word === '茶室',
      book = word === '旧书铺' || word === '书报亭';
    const food = /面馆|米线|小锅|洋芋|卷粉|饵|豆饭/.test(word);
    const specialPlace = special.includes(word);
    const frame = cafe || book ? 0x533522 : theme % 2 ? 0x323d3d : 0x816e5c;
    const color = cafe ? 0x8b3c25 : swatches[(index + theme) % swatches.length];
    const w = width - 0.071;
    // Recessed window display; jambs, reveals, shutters and sign fascia.
    box(0, 1.41, -1.104, w, 2.73, 0.079, cafe ? 0xb87d4d : 0x5c5140);
    box(0, 0.053, -0.44, w, 0.139, 1.58, 0xb7a896, mat.granite, false);
    box(0, 2.75, -0.469, w, 0.1, 1.43, 0x9f8963);
    box(0, 2.67, -0.48, w * 0.48, 0.035, 0.167, 0xffebb3, warm, false);
    for (const d of [-1, 1]) {
      box(d * w * 0.495, 1.391, -0.475, 0.155, 2.79, 1.41, 0xd3c5ad, mat.facade);
      box(d * w * 0.477, 1.411, 0.057, 0.113, 2.73, 0.167, frame);
      box(d * (w * 0.237 + 0.398), 0.29, 0.016, w * 0.468 - 0.78, 0.507, 0.13, frame);
      box(d * (w * 0.237 + 0.398), 1.612, -0.049, w * 0.468 - 0.782, 2.073, 0.049, 0x95aab2, display, false);
      box(d * (w * 0.237 + 0.398), 1.994, 0.022, w * 0.468 - 0.78, 0.048, 0.078, frame, mat.base, false);
      box(d * 0.774, 1.411, 0.057, 0.091, 2.73, 0.147, frame);
      if (w > 5.8) box(d * (w * 0.237 + 0.413), 1.525, 0.039, 0.066, 2.167, 0.142, frame, mat.base, false);
    }
    for (let j = 0; j < 3; j++) {
      const yy = 0.526 + 0.55 * j;
      box(0, yy, -0.744, w - 0.22, 0.069, 0.53, 0x805531, mat.base, false);
      if (book || food || cafe || index % 3 === 1) {
        for (let i = 0; i < 11; i++) {
          const x = (i - 5) * w * 0.081;
          if (Math.abs(x) < 0.842) continue;
          box(x, yy + 0.159, -0.585, 0.153, 0.281, 0.225, pick(stock), mat.base, false);
        }
      }
    }
    box(0, 0.146, 0.132, 1.55, 0.072, 0.32, 0xd4cab6, mat.granite, false);
    box(0, 2.418, -0.046, 1.52, 0.368, 0.124, 0x62767a, mat.glass, false);
    for (const s of [-1, 1]) {
      box(s * 0.374, 1.201, -0.126, 0.724, 2.061, 0.077, 0x9fb4bb, display, false);
      box(s * 0.032, 1.214, -0.053, 0.047, 2.049, 0.119, frame, mat.base, false);
      box(s * 0.115, 1.15, 0.048, 0.033, 0.471, 0.046, 0xdac691, mat.base, false);
    }
    const sh = specialPlace ? 0.96 : 0.817;
    box(0, 3.151, 0.168, w, sh + 0.096, 0.294, color);
    const sw = Math.min(w - 0.134, sh * 5.56);
    board(0, 3.151, 0.321, sw, sh, sign(word));
    box(0, 3.151 + sh / 2 + 0.066, 0.209, w + 0.043, 0.103, 0.524, ivory);
    if (index % 3 !== 0 || specialPlace) {
      const r = cafe || book ? 1.31 : 0.956;
      const stripes = w > 5.8 ? 15 : 11;
      for (let i = 0; i < stripes; i++) {
        const x = ((i + 0.5) / stripes - 0.5) * w;
        const tone = index % 2 && i % 2 ? ivory : color;
        put(
          'box',
          x,
          2.606,
          0.159 + r * 0.5,
          w / stripes + 0.002,
          0.052,
          r * 1.025,
          tone,
          mat.base,
          [0.18, 0, 0],
        );
        box(x, 2.42, 0.172 + r, w / stripes + 0.001, 0.179, 0.041, tone, mat.base, false);
      }
      for (const s of [-1, 1])
        stick(
          [s * (w * 0.5 - 0.078), 1.955, 0.102],
          [s * (w * 0.5 - 0.078), 2.46, r + 0.162],
          0.025,
          frame,
          false,
        );
    }
    if (book) {
      bookStand(-w * 0.292, 0.68, Math.min(1.672, w * 0.36));
      bookStand(w * 0.292, 0.68, Math.min(1.42, w * 0.36));
    } else if (food) kitchen(w, index);
    else if (cafe) stools(-0.372, 1.139);
    if (w > 4.72 && !book) pot(w / 2 - 0.531, 0.756, 0.29, index % 3 !== 0);
    if ((index + 2) % 4 === 0) {
      const x = -w / 2 + 0.55;
      box(x, 3.507, 1.16, 0.056, 0.077, 2.019, steel, mat.base, false);
      box(x, 2.856, 1.797, 0.118, 1.34, 0.671, frame);
      for (const a of [-1, 1])
        board(x + a * 0.064, 2.874, 1.797, 0.568, 1.192, sign(word, 'vertical'), a * half);
    }
    contact(0, 0.348, w * 1.4, 1.26, 0.021);
  }
  const paints = [0xd2c9af, 0xb87d66, 0xbdbeb7, 0xd4bd9c, 0xd9d2bd, 0xbfbeaf, 0xddcbaa];
  function apartment(w, h, theme, mode) {
    const modern = mode === 'hotel';
    const count = Math.max(2, Math.round(w / (modern ? 3.53 : 3.21)));
    const unit = w / count;
    const tone = modern ? 0xe2d2a9 : paints[theme % paints.length];
    const edge = modern ? 0xaf6739 : theme % 2 ? 0xe9e1c8 : 0xb9ad9a;
    const top = h * 2.967 + 3.664;
    const frame = theme % 3 === 0 ? 0x624638 : 0xe6e0d3;
    box(0, top / 2, -5.148, w, top, 7.92, tone, theme % 4 === 1 ? mat.brick : mat.facade);
    box(0, 3.667 + (top - 3.667) * 0.5, -0.502, w, top - 3.667, 1.38, tone, mat.facade);
    box(0, top, -4.36, w + 0.259, 0.334, 9.573, edge);
    box(0, top + 0.204, -4.36, w + 0.204, 0.099, 9.447, 0x787571);
    if (theme % 3 === 1) box(0.137 * w, top + 0.677, -3.61, w * 0.42, 1.14, 4.24, 0xb5aba1);
    else {
      const tint = theme % 2 ? 0x924932 : 0x586363;
      for (const s of [-1, 1])
        put('box', 0, top + 0.683, -4.395 + s * 2.34, w + 0.248, 0.147, 4.943, tint, mat.base, [
          s * 0.202,
          0,
          0,
        ]);
    }
    for (let f = 0; f < h; f++) {
      const y = 5.12 + f * 2.967;
      box(0, y - 1.328, 0.271, w + 0.093, 0.146, 0.392, edge, mat.base, false);
      for (let j = 0; j < count; j++) {
        const x = (j + 0.5) * unit - 0.5 * w;
        const wi = unit * (modern ? 0.54 : 0.661);
        const grille = !modern && (f + j + theme) % 5 === 1;
        box(x, y, 0.225, wi + 0.207, 1.831, 0.148, frame, mat.base, false);
        box(x, y, 0.313, wi, 1.636, 0.042, pick([0x7997a3, 0x547689, 0x94a6ae, 0x567078]), mat.glass, false);
        box(x, y, 0.346, 0.045, 1.691, 0.048, frame, mat.base, false);
        box(x, y + 0.468, 0.356, wi + 0.06, 0.048, 0.052, frame, mat.base, false);
        box(x, y - 0.916, 0.36, wi + 0.25, 0.109, 0.487, edge);
        if (grille) {
          box(x, y - 0.124, 0.503, wi + 0.07, 0.052, 0.045, steel, mat.base, false);
          for (let a = -5; a <= 5; a++)
            box(x + a * wi * 0.098, y, 0.49, 0.024, 1.699, 0.039, steel, mat.base, false);
        }
        if ((theme + f + j) % 4 === 0) {
          box(x - 0.301, y - 1.111, 0.569, 0.744, 0.395, 0.402, 0xe1dac9);
          put('cyl', x - 0.393, y - 1.111, 0.785, 0.319, 0.047, 0.319, 0x807f77, mat.base, [half, 0, 0], false);
          for (let i = -1; i <= 1; i++)
            box(x - 0.393, y - 1.111 + i * 0.067, 0.813, 0.318, 0.012, 0.011, 0xd7d2c4, mat.base, false);
        }
      }
      if (!modern && theme % 2 === 1) {
        box(0, y - 1.328, 0.64, w - 0.05, 0.176, 1.148, 0xa79b8a);
        box(0, y - 0.441, 1.126, w - 0.095, 0.05, 0.059, steel);
        box(0, y - 1.06, 1.126, w - 0.095, 0.335, 0.116, edge);
        for (let j = 0; j <= count * 4; j++)
          box(
            (j / (count * 4) - 0.5) * (w - 0.095),
            y - 0.662,
            1.127,
            0.027,
            0.446,
            0.031,
            steel,
            mat.base,
            false,
          );
      }
    }
    for (const s of [-1, 1]) pole(s * (w / 2 - 0.13), top / 2, 0.419, 0.054, top, 0xaea38f, 7);
  }

  let serial = 0;
  function frontage(seg, a, b, side, tag = '') {
    const length = b - a;
    if (length < 2.3) return;
    const w = length - 0.047;
    const hotel = tag === '云大宾馆';
    const [x, z] = offset(seg, (a + b) / 2, side * (hotel ? 8.08 : 6.3));
    const theme = serial++;
    local(x, pavement, z, seg.angle - side * half, () => {
      const h = hotel ? 5 : 1 + Math.floor(rand(0, 4));
      apartment(w, h, theme, hotel ? 'hotel' : 'shop');
      const n = tag ? 1 : Math.max(1, Math.round(w / 5.602));
      if (hotel) {
        for (const signum of [-1, 1]) {
          box(signum * (w / 4 + 1.495), 1.77, 0, w / 2 - 2.99, 3.56, 0.298, 0xb69b74, mat.granite);
          for (let l = -2; l <= 2; l++)
            box(signum * (w / 4 + 1.495) + l, 1.757, 0.214, 0.948, 2.049, 0.043, 0x46637d, mat.glass, false);
          pole(signum * 3.44, 1.509, 1.252, 0.24, 3.019, 0x8f4234, 16, mat.granite);
          const column = signum * 4.198;
          put('cyl', column, 0.504, 1.652, 0.74, 0.944, 0.74, 0xffffff, ceramic);
          for (const y of [0.08, 0.95]) pole(column, y, 1.652, 0.396, 0.098, 0x294570, 16);
          for (let j = 0; j < 15; j++) {
            put(
              'plane',
              column + Math.sin(j * 1.811) * 0.29,
              1.477 + Math.cos(j * 2.14) * 0.18,
              1.65 + Math.cos(j * 1.811) * 0.255,
              1.255,
              1.626,
              1,
              j % 3 ? 0x477435 : 0x749042,
              mat.foliage,
              [j * 0.078, j * 1.936, 0.09],
              false,
            );
          }
          box(signum * 1.43, 1.399, 0.173, 2.82, 2.83, 0.073, 0x9caaa0, display, false);
          box(signum * 0.058, 1.22, 0.272, 0.099, 2.512, 0.114, 0x9c7034);
        }
        for (const dx of [-2.85, -1.435, 0, 1.435, 2.85]) box(dx, 1.4, 0.242, 0.073, 2.8, 0.065, 0xae8e58);
        for (const y of [1.03, 1.131, 2.447]) box(0, y, 0.249, 5.68, 0.044, 0.038, 0xe8d49e);
        box(0, 1.365, -0.95, 5.89, 2.747, 0.083, 0x483d32);
        box(0, 0.038, 1.239, 4.268, 0.057, 2.434, 0x9a201d, mat.paving, false);
        for (const x of [-1.488, 1.488]) pole(x, 2.789, 1.2, 0.297, 0.048, 0xffedd7, 12, warm);
        box(0, 3.342, 0.927, 8.176, 1.097, 2.219, brick, mat.granite);
        board(0, 3.335, 2.048, 5.013, 0.966, sign(tag, 'hotel'));
        box(w * 0.419, 11.04, 0.621, 1.556, 8.44, 0.394, 0x8e2724);
        board(w * 0.419, 11.04, 0.826, 1.454, 8.32, sign(tag, 'vertical'));
      } else
        for (let j = 0; j < n; j++) {
          const word = tag || shopNames[(theme * 5 + j * 3) % shopNames.length];
          local(((j + 0.5) * w) / n - w / 2, 0, 0, 0, () => bay(w / n, word, theme * 5 + j, theme));
        }
    });
  }
  seededLayout(323412623, () =>
    k.detailLayer(
      'wenhua',
      () => {
        // Only the northern section is playable. A glimpse of the receding
        // street beyond the hotel keeps its frontage from looking like a dead end.
        const continuation = offset(lanes[5], lanes[5].length + 35);
        const line = [[...wenhua[0].slice(0, 1), 136.87], ...wenhua.slice(1), continuation];
        strip('alleyStreet', line, -3.28, 3.28, -1.038, 0x696965, mat.road);
        for (const side of [-1, 1]) {
          const strips =
            side === 1
              ? [
                  [3.28, 3.52],
                  [3.52, 7.5],
                ]
              : [
                  [-3.52, -3.28],
                  [-7.5, -3.52],
                ];
          const id = side < 0 ? 'West' : 'East';
          strip('alleyCurb' + id, line, ...strips[0], -1.009, 0xaea794, mat.granite);
          strip('alleyPaving' + id, line, ...strips[1], pavement, 0xc6b9a6, mat.paving);
        }
        // A blue alley plate by the eastern pavement. From the southbound
        // approach it is on the left, clear of the footbridge stairs.
        plate(-144.8, 2.94, 140.34, PI - 0.115, '文化巷', 3.12);
        plate(-161.924, 2.96, 259.19, -0.23, '文化巷', 2.79);
        // Limit the footprint of every new prop. Even the two bends keep a
        // continuous clear strip down the centre for the walk and the camera.
        for (const seg of lanes) {
          for (const side of [-1, 1]) {
            if (seg.i === 0) continue;
            const start = seg.i === 1 ? 0.1 : 0;
            const end = seg.length;
            if (side === 1 && seg.i === 4) {
              frontage(seg, 0, 13.889, side);
              frontage(seg, 13.889, 37.18, side, '云大宾馆');
            } else if (side === 1 && seg.i === 5) {
              frontage(seg, 7.03, seg.length + 12, side);
            } else {
              const n = Math.max(1, Math.round((end - start) / 13));
              for (let j = 0; j < n; j++)
                frontage(seg, start + ((end - start) * j) / n, start + ((end - start) * (j + 1)) / n, side);
            }
          }
        }
        // Connect the recessed alley mouth to the older avenue blocks.
        for (const side of [-1, 1]) {
          const cx = -149.405 + side * 6.94;
          box(cx, 1.018, 141.564, 2.041, 4.239, 5.07, side < 0 ? brick : 0xbda78c, mat.facade);
          box(cx, 3.249, 141.5, 2.25, 0.269, 5.419, ivory);
          board(cx, 1.06, 139.008, 0.682, 3.64, sign(side < 0 ? '图文快印' : '小锅米线', 'vertical'), PI);
          const x = -149.394 + side * 4.28;
          for (let i = 0; i < 3; i++) {
            pole(x, 0.38 - 1.05, 137.58 + i * 0.866, 0.072, 0.788, steel, 10);
            pole(x, 0.645 - 1.05, 137.58 + i * 0.866, 0.074, 0.103, gold, 10);
            wall(x, 137.58 + i * 0.866, 0.164, 0.164, -1.16, -0.2);
          }
          for (let j = 0; j < 4; j++) {
            const [x, z] = lanePoint(166, side * (15.34 + 17.82 * j));
            box(x, 8.41, z, 18.7, 20.3, 21.5, pick(paints), mat.facade);
          }
          const [bx, bz] = lanePoint(156, side * 12.58);
          local(bx, -1.11, bz, lanes[5].angle, () => {
            box(0, 5.4, 0, 6.06, 11.3, 25.98, side < 0 ? 0xadae97 : 0xd4c6b7, mat.facade);
            box(0, 11.13, 0, 6.481, 0.298, 26.22, 0x777e72);
          });
        }
        for (let i = 0; i < 9; i++) {
          const x = -226 + i * 15,
            z = 301 + rand(-2, 11);
          local(x, -1.04, z, PI + 0.2, () => apartment(16, 2 + (i % 5), i + 1, 'house'));
        }
        for (const s of [141, 146, 149, 152, 154, 155, 157]) {
          const [x, z] = lanePoint(s, s > 154 ? (s - 155) * 2.611 : s % 2 ? 3.53 : -3.53);
          tree(x, z, 1.18);
        }
        // Drain gratings, patched gutters, parked bikes, tree wells and wires.
        for (let i = 0; i < 13; i++) {
          const side = i % 2 === 0 ? 1 : -1;
          const s = 18.734 + i * 9.475;
          const a = lanes.find((t) => s < t.end);
          const [x, z] = lanePoint(s, side * 3.99);
          if (!(side > 0 && s > 105)) tree(x, z, rand(0.799, 1.12));
          const [px, pz] = lanePoint(s + 0.4, -side * 3.844);
          if (!(side < 0 && s > 107)) {
            local(px, pavement, pz, a.angle, () => {
              if (i % 3 !== 1) {
                bike(0, 0, half + 0.17, 0.021, i % 4 === 3);
                wall(0, 0, 0.78, 1.94, 0, 1.36).pad = 0.165;
              }
              for (const e of [-1, 1]) {
                const xx = e * 3.122 + side * 3.844;
                box(xx, -0.012, -2.176, 0.284, 0.034, 0.61, 0x4f5554, mat.base, false);
                for (let j = -3; j <= 3; j++)
                  box(xx, 0.013, -2.176 + j * 0.076, 0.261, 0.026, 0.026, steelCap, mat.base, false);
              }
            });
          }
        }
        const wires = [];
        for (const s of [12.242, 36.9, 64.8, 90.4, 113.18, 136]) {
          const [x, z] = lanePoint(s, -4.318);
          pole(x, 2.602, z, 0.103, 7.29, 0x848278, 12, mat.granite);
          wall(x, z, 0.24, 0.24, -1.12, 6.21);
          box(x, 5.861, z, 1.056, 0.084, 0.078, steel);
          stick([x, 4.234, z], [x + 1.29, 4.82, z + 0.14], 0.044, steel, false);
          box(x + 1.506, 4.829, z + 0.141, 0.602, 0.145, 0.313, steel);
          box(x + 1.506, 4.74, z + 0.141, 0.578, 0.079, 0.3, 0xffe6ad, warm, false);
          const prev = wires.at(-1);
          if (prev)
            for (let cable = 0; cable < 3; cable++) {
              const point = (n) => {
                const f = n / 9;
                return [
                  prev.x + (x - prev.x) * f + (cable - 1) * 0.431,
                  5.927 - 0.238 * (1 + cable) * 4 * f * (1 - f),
                  prev.z + (z - prev.z) * f,
                ];
              };
              for (let i = 0; i < 9; i++)
                stick(point(i), point(i + 1), 0.016, 0x302d2b, false, mat.base, false);
            }
          wires.push({ x, z });
        }
        for (let j = 0; j < 8; j++) {
          const s = 16 + j * 16.2;
          const [x, z] = lanePoint(s + 0.93);
          put('cyl', x, -1.025, z, 0.682, 0.017, 0.682, 0x494b49, mat.base, 0, false);
          put('ring', x, -1.012, z, 0.258, 0.258, 0.258, 0x898677, mat.base, [half, 0, 0], false);
        }
      },
      true,
    ),
  );
  let visible = false;
  k.streetFocus = ({ x, y, z }) => {
    const next = y > 16 || (x < -26 && z > 1 && laneDistance(x, z) < (visible ? 143 : 126));
    if (next === visible) return false;
    k.setLayer('wenhua', next);
    visible = next;
    return true;
  };
}
