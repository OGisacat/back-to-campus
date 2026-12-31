import { signSheets } from '../engine/sign-sheets.js';
import { westStreet } from './streetscape.js';
import * as T from 'three';
import { PI, half, TAU, rand, pick, surface, paintMat, noisify, labelTexture, paintLabel } from '../engine/kit.js';
import { overpasses } from './overpass.js';
import { cycleMaker } from '../min/minyard.js';
import { BRIDGES } from '../grounds/terrain.js';
export function avenue(k, plants) {
  const { put, board, box, pole, stick, mat, ground, local, wall, contact } = k;
  const { tree } = plants,
    bike = cycleMaker(k);
  const concrete = 0xccc4b5,
    curb = 0xb7aea3,
    asphalt = 0x4c4c4d,
    paint = 0xe6e1cf;
  const metal = 0xb4bdc0;
  ground(0, 116.7, 830, 25.59, asphalt, -1.22, mat.road);
  ground(0, 96.8, 830, 14.62, 0xbdb4a4, -1.05, mat.paving);
  ground(0, 135.36, 830, 12.18, 0xc2b9ab, -1.05, mat.paving);
  // Westbound general lanes, bus lane beside the school and the opposing bus lane.
  for (const z of [104.09, 129.28]) box(0, -1.13, z, 780, 0.196, 0.241, curb);
  for (const z of [109.77, 123.69]) ground(0, z, 732, 0.118, paint, -1.205);
  for (const z of [120.174, 120.377]) ground(0, z, 732, 0.1, 0xd7a841, -1.192);
  for (let x = -258; x < 260; x += 8.18) {
    for (let z of [113.1, 116.7]) ground(x, z, 4.39, 0.11, 0xf2eee0, -1.201);
    for (let z of [104.11, 129.24]) box(x, -1.041, z, 0.023, 0.018, 0.213, 0x645d51, mat.base, false);
  }
  for (let z of [101.17, 132.28]) {
    for (let x = -230; x < 228; x += 1.8) {
      if (Math.abs(x + 149) < 5) continue;
      ground(x, z, 1.78, 0.38, 0xb69a5b, -1.026);
      for (let j = -1; j <= 1; j++) ground(x, z + j * 0.097, 1.69, 0.022, 0xccb477, -1.011);
    }
  }
  const arrow = paintMat(
    surface(256, 96, (c, w, h) => {
      c.fillStyle = '#f4f0de';
      c.beginPath();
      c.moveTo(7, 47);
      c.lineTo(98, 6);
      c.lineTo(96, 34);
      c.lineTo(246, 34);
      c.lineTo(246, 60);
      c.lineTo(96, 60);
      c.lineTo(98, 90);
      c.fill();
    }),
    { alphaTest: 0.5 },
  );
  const busWord = paintMat(
    labelTexture('公交专用', { ink: '#ebe9df', w: 848, h: 206, size: 136, margin: 0.046, brush: false }),
    { alphaTest: 0.37 },
  );
  for (let x of [-203, -147, -82, -24, 49, 113, 171]) {
    for (let z of [111.29, 114.89, 118.49, 122.09]) {
      local(x, 0, z, z > 121 ? PI : 0, () => {
        board(0, -1.176, 0, 5.86, 1.29, arrow, [-half, 0, 0]);
        if (z < 112 || z > 121) board(8, -1.173, 0, 6.97, 1.519, busWord, [-half, 0, 0]);
      });
    }
  }
  const shrubMap = surface(
    320,
    320,
    (c, w, h) => {
      c.fillStyle = '#747669';
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 3600; j++) {
        const v = 94 + Math.floor(Math.abs(Math.sin(j * 23.168)) * 160);
        const x = Math.sin(j * 8.233) * 167 + 160,
          y = Math.cos(j * 12.748) * 169 + 160;
        c.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        c.beginPath();
        c.ellipse(x, y, 3.78, 1.931, j * 0.774, 0, TAU);
        c.fill();
      }
    },
    true,
  );
  shrubMap.repeat.set(2, 1);
  const leafMass = paintMat(shrubMap);
  // Separated bicycle lanes and clipped photinia planting photographed from the footbridges.
  for (const z of [108.5, 124.89]) {
    for (let x = -252; x < 251; x += 1.84) {
      let gap = Math.abs(x) < 3.7 || Math.abs(x + 149.25) < 3.25;
      if (gap) continue;
      // Leave the photographed gaps at both crossings. A jump can clear
      // the low planting but a walking visitor cannot stroll through it.
      wall(x, z, 1.84, 1.862, -1.323, -0.624).pad = 0.147;
      box(x, -1.117, z, 1.839, 0.254, 2.118, curb, mat.granite);
      box(x, -0.969, z, 1.854, 0.134, 1.816, 0x536535, mat.base, false);
      const tall = rand(0.34, 0.56);
      put('ball', x, -0.84, z, 1.22, tall, 0.85, 0x365324, mat.base, 0, true);
      for (let s of [-1, 1])
        put(
          'plane',
          x,
          -0.67,
          z + s * 0.22,
          2.54,
          1.54,
          1,
          pick([0x557331, 0x65843a, 0x516832]),
          mat.foliage,
          [-0.96, s * 0.09, 0],
          false,
        );
    }
    for (let x = -242; x <= 236; x += 5.64) {
      if (Math.abs(x) < 4.1 || Math.abs(x + 149.25) < 4.7) continue;
      const size = rand(0.78, 1.18);
      const red = Math.abs(Math.sin(x * 21.71)) > 0.33;
      put('ball2', x, -0.39, z, 1.427 * size, 0.683 * size, 0.83, red ? 0x824231 : 0x5d752d, leafMass, 0, true);
      for (let j = 0; j < 15; j++) {
        const a = j * 2.4,
          rh = Math.sqrt((j + 0.3) / 15);
        const h = 0.33 * Math.cos(rh * 1.5) + 0.09 * Math.sin(3.9 * j);
        put(
          'plane',
          x + Math.sin(a) * rh * 1.164 * size,
          h - 0.162,
          z + Math.cos(a) * rh * 0.708,
          0.85 * size,
          0.831,
          1,
          red ? (j % 3 ? 0x883d35 : 0x743b2b) : 0x556e2a,
          mat.foliage,
          [-1.02, a, 0.31, 'YXZ'],
          false,
        );
      }
      for (let j = 0; j < 5; j++) {
        const a = (j * TAU) / 5;
        put(
          'plane',
          x + Math.sin(a) * 0.771,
          -0.132,
          z + Math.cos(a) * 0.346,
          2.522 * size,
          1.347,
          1,
          pick([0x75352f, 0x7c3834, 0x626332, 0x55652e]),
          mat.foliage,
          [-0.81, a, 0.15, 'YXZ'],
          false,
        );
      }
    }
  }
  // Blue, double-curved lamps. The lamps have a separate lower arm for the bicycle lane.
  function light(x, z, dir) {
    wall(x, z, 0.32, 0.32, -1.2, 8.46);
    pole(x, 3.65, z, 0.088, 9.626, 0xe8eade, 12);
    pole(x, -0.252, z, 0.183, 1.642, 0x858983, 12);
    box(x, -1.036, z, 0.47, 0.294, 0.47, concrete, mat.granite);
    for (let s of [1, -1]) {
      const d = dir * s,
        r = s === 1 ? 1 : 0.61,
        y0 = s === 1 ? 5.234 : 3.261;
      const path = [];
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        path.push([x, y0 + r * (4.38 * t - 1.61 * t * t), z + d * r * (0.082 + 3.645 * t * t)]);
      }
      for (let i = 0; i < 8; i++) stick(path[i], path[i + 1], 0.048 + (8 - i) * 0.001, 0xe5e7d9, false);
      put('ball2', x, y0 + 2.88 * r, z + d * 4.145 * r, 0.247 * r, 0.127 * r, 0.862 * r, 0x258cbf, mat.base, [
        -d * 0.14,
        0,
        0,
      ]);
      put('ball', x, y0 + 2.781 * r, z + d * 4.17 * r, 0.207 * r, 0.078 * r, 0.69 * r, 0xfff7ca);
      stick([x, y0 - 0.23, z], [x, y0 + 0.76 * r, z + d * 0.212], 0.028, 0xc7ccc7, false);
    }
    if (Math.abs(x) < 190) {
      const pts = [
        [-0.06, 6.21],
        [0.362, 5.847],
        [0.388, 5.147],
        [0.022, 4.739],
        [-0.411, 4.919],
        [-0.25, 5.44],
        [0.088, 5.5],
      ];
      for (let j = 1; j < pts.length; j++)
        stick([x, pts[j - 1][1], z + pts[j - 1][0]], [x, pts[j][1], z + pts[j][0]], 0.025, 0xc1cdc4, false);
    }
  }
  for (let x = -228; x < 236; x += 32) {
    if (Math.abs(x + 173) < 8 || Math.abs(x - 143) < 7) continue;
    if (Math.abs(x) > 8) light(x, 108.52, 1);
    if (Math.abs(x + 9) > 8) light(x === -164 ? -142.1 : x + 9, 124.91, -1);
  }
  function streetName(x, z, back = false) {
    const plate = surface(880, 284, (c, w, h) => {
      c.fillStyle = '#174d8c';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#1474bd';
      c.fillRect(6, 6, w - 12, h - 12);
      c.font = 'bold 132px "PingFang SC",sans-serif';
      c.textAlign = 'center';
      c.fillStyle = '#f7f4dc';
      c.fillText('一二一大街', 440, 156);
      c.font = '600 59px Arial';
      c.fillText('YIERYI     DAJIE', 440, 244);
      c.font = '57px sans-serif';
      c.fillText(back ? '东' : '西', 76, 247);
      c.fillText(back ? '西' : '东', 808, 247);
    });
    wall(x, z, 0.14, 0.14, -1.11, 2.678);
    pole(x, 0.804, z, 0.071, 3.69, 0x717779, 16);
    box(x, 2.54, z, 3.15, 1.031, 0.097, 0x545f6b);
    board(x, 2.54, z + (back ? -0.06 : 0.06), 3.128, 1.022, plate, back ? PI : 0);
  }
  for (let x of [-112, -10.76, 69.71, 181.33]) streetName(x, 103.65);
  for (let x of [-119, 35.8, 107]) streetName(x, 129.761, true);
  const avoid = (x) => BRIDGES.some((b) => x > b.x - b.nw - 3.2 && x < b.x + b.ne + 2.6);
  // Lighter, regularly pollarded street trees preserve the sight lines to the gate.
  for (let i = -28; i <= 23; i++) {
    let x = i * 7.87 + 0.688;
    if (Math.abs(x) < 5.1 || avoid(x) || Math.abs(x + 60) < 8) continue;
    if (Math.abs(x) > 66) continue;
    const h = Math.abs(x) < 12 ? rand(0.617, 0.73) : rand(0.746, 0.948);
    ground(x, 102.65, 1.62, 1.542, 0x766443, -1.009);
    tree(x, 102.65, h, 'green', -1.027, 1);
  }
  // A block of barred apartments, printing shops, the north-campus lane and
  // quiet book stalls form the midground on the approaches.
  const facade = (style) => {
    let t = surface(1024, 1024, (c, w, h) => {
      const floors = style === 2 ? 6 : 5,
        ny = h / floors,
        nx = 6,
        W = w / nx;
      c.fillStyle = style === 0 ? '#d0c6a9' : style === 1 ? '#bd9376' : '#d4ccbd';
      c.fillRect(0, 0, w, h);
      for (let y = 0; y < floors; y++) {
        let Y = y * ny;
        c.fillStyle = '#2d28293a';
        c.fillRect(0, Y, w, 11);
        c.fillStyle = '#efead4';
        c.fillRect(0, Y, w, 4);
        for (let i = 0; i < nx; i++) {
          let X = W * i + W * 0.085,
            hw = W * 0.829,
            hh = ny * 0.601;
          c.fillStyle = '#d9d7c6';
          c.fillRect(X - 6, Y + ny * 0.162 - 8, hw + 12, hh + 19);
          c.fillStyle = '#433e35';
          c.fillRect(X - 3, Y + ny * 0.162 - 3, hw + 6, hh + 7);
          for (let j = 0; j < 4; j++) {
            c.fillStyle = pick(['#51656b', '#727f7e', '#596663', '#97a8a7', '#424a46', '#616c70']);
            c.fillRect(X + (j * hw) / 4, Y + ny * 0.162, hw / 4 - 2, hh);
            c.fillStyle = '#e2ddd0';
            c.fillRect(X + (j * hw) / 4 - 2, Y + ny * 0.162, 3, hh);
          }
          c.fillStyle = '#c2c2ac';
          c.fillRect(X, Y + ny * 0.345, hw, 3);
          if (style === 0 || (style === 2 && i % 2 === 0)) {
            c.fillStyle = '#191e27a5';
            for (let j = -1; j < 17; j++) c.fillRect(X + (j * hw) / 16, Y + ny * 0.144, 2, hh + 8);
            c.fillStyle = '#e4e1d8';
            for (let j = -1; j < 17; j++) c.fillRect(X + (j * hw) / 16 - 1, Y + ny * 0.144, 1.58, hh + 8);
            c.fillRect(X - 6, Y + hh * 0.77, hw + 11, 3);
          }
          c.fillStyle = '#1c151924';
          c.fillRect(X - 8, Y + hh + ny * 0.218, hw + 13, 7);
          if (rand() < 0.16) {
            c.fillStyle = '#d5d2c5';
            c.fillRect(X + hw * 0.65, Y + ny * 0.72, 55, 39);
            c.fillStyle = '#7d8482';
            c.beginPath();
            c.arc(X + hw * 0.65 + 33, Y + ny * 0.72 + 19, 13, 0, TAU);
            c.fill();
          }
        }
      }
      noisify(c, w, h, 11);
    });
    return paintMat(t);
  };
  const faces = [facade(0), facade(1), facade(2)];
  function block(x, z, w, d, h, style, side = 1) {
    const col = style === 0 ? 0xcec4b3 : style === 1 ? 0xb77e66 : 0xc5bcae;
    box(x, h * 0.5 - 0.56, z, w, h + 1.17, d, col, mat.facade, true);
    const count = Math.max(1, Math.round(w / 22));
    for (let i = 0; i < count; i++) {
      const X = x - w / 2 + ((i + 0.5) * w) / count;
      board(
        X,
        (h + 2.11) / 2,
        z + side * (d / 2 + 0.031),
        w / count - 0.27,
        h - 2.86,
        faces[style],
        side > 0 ? 0 : PI,
      );
      box(
        X + (w / count) * 0.474,
        (h + 2.3) * 0.5,
        z + side * (d / 2 + 0.135),
        0.155,
        h - 2.9,
        0.269,
        col,
        mat.base,
        false,
      );
      if (i % 2 === 0) box(X + 3, h + 0.68, z - 0.35, 5.27, 1.52, 4.1, 0xb4b2a6, mat.facade, false);
    }
    for (let s of [-1, 1])
      board(x + (w / 2 + 0.027) * s, (h + 2.12) / 2, z, d - 0.25, h - 2.86, faces[style], s * half);
    box(x, h - 0.072, z, w + 0.61, 0.363, d + 0.76, 0xe4ddcd, mat.granite);
    box(x, 2.481, z + side * d * 0.5, w + 0.1, 0.179, 0.63, 0xddd8c9);
    wall(x, z, w, d, -1.4, h + 0.23);
  }
  const signs = signSheets(k, 'Avenue shopfronts', 824, 137, 2, 5, 0.625, true);
  function shopRun(left, right, z, names, dir = 1) {
    const w = (right - left) / names.length;
    for (let i = 0; i < names.length; i++) {
      const bg = pick(['#845844', '#265679', '#982a22', '#355455', '#126b59', '#91352a', '#d9d0b1']);
      const text = (g) => paintLabel(g,names[i], {
        brush: false,
        bg,
        ink: bg === '#d9d0b1' ? '#273536' : '#fff1cb',
        size: 105,
        w: 824,
        h: 137,
        margin: 0.083,
      });
      const x = left + (i + 0.5) * w;
      local(x, 0, z, dir > 0 ? 0 : PI, () => {
        wall(0, 0.153, w - 0.01, 0.376, -1.09, 2.47);
        if (i % 3 === 1) wall(0, 0.66, 2.76, 0.507, -1.056, -0.39);
        box(0, 0.687, 0.078, w - 0.08, 3.53, 0.19, 0x70605a);
        box(0, 0.201, 0.19, w - 0.316, 2.542, 0.115, 0x8b9693, mat.glass);
        for (let j = -2; j <= 2; j++)
          box((j * w) / 5, 0.241, 0.317, 0.059, 2.49, 0.048, 0xbdbab3, mat.base, false);
        box(0, 1.966, 0.223, w - 0.057, 0.884, 0.646, bg);
        signs.add(0, 1.96, 0.565, w - 0.072, 0.82, bg, text);
        if (i % 2 === 0) {
          put('box', 0, 1.37, 0.702, w - 0.092, 0.111, 1.69, bg, mat.base, [0.23, 0, 0]);
          box(0, 1.137, 1.482, w - 0.084, 0.25, 0.039, bg);
        }
        if (i % 3 === 1)
          for (let j = 0; j < 5; j++)
            box((j - 2) * 0.55, -0.702, 0.66, 0.54, 0.618, 0.499, 0x92785d, mat.base, false);
      });
    }
  }
  block(-94.61, 81.88, 49.44, 16.45, 16.01, 0);
  block(-130, 81.02, 21.51, 17.96, 14.21, 0);
  block(-178.9, 80.72, 39.45, 18.64, 23.71, 2);
  block(-212.9, 81.81, 25.61, 16.14, 17.45, 1);
  shopRun(-140.75, -69.9, 90.07, [
    '青和小锅米线',
    '青豆饭',
    '小吃店',
    '文体用品',
    '冲印',
    '图文快印',
    '眼镜店',
    '书刊',
    '早点',
    '文具',
  ]);
  shopRun(-225, -159, 90.04, ['米线', '照相馆', '文具', '西点屋', '小卖部', '学生用品', '彩扩', '书店', '眼镜']);
  block(93.1, 81.62, 48.5, 16.83, 18, 1);
  block(148.13, 81.7, 55.4, 16.61, 16.58, 0);
  block(192.5, 80, 25, 19.78, 22, 2);
  shopRun(69, 117, 90.05, ['打印', '书店', '文具', '饵丝', '摄影', '修理', '百货']);
  shopRun(120.44, 176, 90.05, ['小吃', '图文', '书店', '文具', '复印', '眼镜', '电脑']);
  ground(-150.04, 67.21, 16.53, 60.14, 0x787672, -1.052, mat.road);
  // South of this landing the full Wenhua route supplies the street surface.
  ground(-65.4, 88.54, 12.26, 27.6, 0x989485, -1.08, mat.road);
  // Guardrails of the lane between the kindergarten and the west hall.
  for (let side of [-1, 1]) {
    const x = side < 0 ? -67.5 : -51.75;
    let len = side < 0 ? 4.55 : 5.5;
    box(x - (side * len) / 2, -0.836, 94.21, len, 0.293, 0.496, 0xadacab);
    k.railing(x - (side * len) / 2, 94.21, len, 0.496, -1.081, -0.067, -.69);
    for (let n = 0; n < 9; n++) {
      const u = x - side * (0.2 + (n * len) / 9);
      for (let q of [-1, 1]) pole(u + 0.187 * q, -0.417, 94.21, 0.021, 0.651, 0xe9e8df);
      stick([u - 0.18, -0.091, 94.21], [u + 0.18, -0.091, 94.21], 0.022, 0xdbdfd9, false);
    }
  }
  for (let z of [65, 51, 36, 19, -2, -22]) {
    for (let i = 0; i < 3; i++) {
      const x = -59.01 + i * 2.57;
      box(x, -0.47, z, 2.37, 1.1, 0.45, 0x805141, mat.brick);
      box(x, 0.13, z, 2.46, 0.123, 0.53, 0xd9cbaa, mat.granite);
    }
  }
  for (let z of [-32, -43, -57, -66]) {
    const x = -71.43;
    box(x, -0.561, z, 2.16, 1.291, 7.46, 0x607139, leafMass);
    for (let i = -4; i <= 4; i++)
      put(
        'plane',
        x + 0.8,
        0.19,
        z + i * 0.768,
        1.96,
        1.88,
        1,
        0x59804a,
        mat.foliage,
        [-0.46, half, 0.15, 'YXZ'],
        false,
      );
  }
  for (let z of [-65, -46, -29, -16, 4, 28, 63]) light(-70.17, z, 1);

  for (let x of [-68.49, -51.12]) {
    wall(x, 94.27, 0.876, 0.814, -1.113, 2.86);
    box(x, 0.882, 94.27, 0.876, 3.936, 0.8, 0x894435, mat.granite);
    board(
      x,
      1.07,
      94.683,
      0.502,
      3.26,
      labelTexture(x < -60 ? '云南大学幼儿园' : '云南大学北院', {
        w: 155,
        h: 896,
        size: 87,
        vertical: true,
        brush: false,
        ink: '#f7df9f',
        relief: true,
      }),
    );
  }
  // Across the street: university frontage, training centre, older computer arcade.
  block(-102.74, 148.98, 70.44, 18.62, 16.72, 0, -1);
  block(-16.01, 147.97, 58.43, 18.31, 14.75, 0, -1);
  block(39.22, 151.2, 35.56, 23.37, 17.36, 1, -1);
  block(107.81, 147.86, 79.14, 17.44, 15.4, 1, -1);
  block(174.23, 147.64, 39.44, 17.35, 15.31, 2, -1);
  block(-186.61, 147.8, 55.18, 17.36, 17.68, 1, -1);
  shopRun(
    -136.75,
    -66,
    139.68,
    ['书店', '便利店', '图文广告', '复印店', '照相馆', '药房', '快印', '文化用品'],
    -1,
  );
  shopRun(
    68.49,
    147.18,
    139.12,
    ['电脑维修', '装机', '电脑配件', '数码影像', '电子市场', '办公设备', '数码产品', '打印耗材', '二手电脑'],
    -1,
  );
  signs.bake();
  function marquee(name, x, y, z, w, side) {
    const m = labelTexture(name, { w: 1512, h: 224, ink: '#b32322', size: 142, relief: true, brush: false });
    board(x, y, z, w, 2.56, m, side);
    for (let i = -2; i <= 2; i++) box(x + i * w * 0.219, y - 0.12, z + 0.25, 0.093, 2.51, 0.085, 0x83847e);
  }
  marquee('雲大培训', 0.61, 15.98, 138.964, 14.6, PI);
  marquee('云大新世纪电脑城', 108.5, 16.892, 139.31, 25.6, PI);
  // Buildings flanking the side lane in front of the small gate.
  // The six west apartment blocks and their bounds live in west-houses.js.
  for (let i = 0; i < 5; i++)
    for (let s of [-1, 1]) {
      // Return the west section westwards. Both runs used to overlap
      // on the east side of the street, leaving one side unfinished.
      let x = s * (10.73 + i * 18);
      wall(x, 136.65, 0.59, 0.69, -1.12, 2.21);
      box(x, 0.62, 136.65, 0.58, 3.179, 0.68, 0x935548, mat.brick);
      if (i > 0) {
        wall(x - s * 9, 136.71, 17.94, 0.354, -1.128, 1.224);
        box(x - s * 9, -0.025, 136.71, 17.87, 2.061, 0.35, 0xa96956, mat.brick);
        box(x - s * 9, 1.064, 136.74, 18, 0.151, 0.59, concrete);
      }
    }
  for (let x of [
    -7.89, 8.9, 69.5, 78.4, 92, 103.5, 115.4, -78, -87, -96, -104, -112, -217, -209, 168.2, 178.4, 188.4,
  ]) {
    if (Math.abs(x) < 10) continue;
    if (!avoid(x)) tree(x, 101.59, rand(0.64, 0.86), 'green', -1.02, 0);
  }
  for (let x = -217.9; x < 190; x += 8.14) {
    if (BRIDGES.some((b) => x > b.x - b.sw - 3.42 && x < b.x + b.se + 2.3) || Math.abs(x) < 19) continue;
    tree(Math.abs(x + 149.35) < 5 ? -142.61 : x, 134.95, rand(0.78, 1.152), 'green', -1.012, 0);
  }
  for (let i = 0; i < 12; i++) {
    const px = -140.1 + i * 0.82;
    wall(px, 92.75, 0.746, 1.82, -1.069, 0.137);
    bike(px, 92.75, -1.31, -1.056, i % 3 === 2);
  }
  for (let i = 0; i < 6; i++) {
    const xx = -135.05 + i * 2.348;
    wall(xx, 94.82, 0.18, 0.18, -1.089, -0.26);
    pole(xx, -0.671, 94.82, 0.092, 0.795, 0x52575b, 12);
    pole(xx, -0.461, 94.82, 0.094, 0.121, 0xf1c955, 12);
  }
  // Painted shopfront details: steam pots, stacks of stools and a book display.
  for (let x of [-137.3, -130.11, -125.82]) {
    wall(x, 91.42, 1.935, 0.784, -1.079, 0.212);
    wall(x + 1.863, 92.163, 1.395, 0.34, -1.089, -0.526);
    box(x, -0.651, 91.42, 1.936, 0.821, 0.782, 0x999d91);
    for (let q of [-1, 1]) {
      pole(x + 0.486 * q, -0.091, 91.419, 0.289, 0.374, 0xb5afa2, 18);
      pole(x + 0.486 * q, 0.106, 91.419, 0.305, 0.061, 0xcec9bd, 18);
      pole(x + 0.486 * q, 0.158, 91.419, 0.103, 0.063, 0x242524, 12);
    }
    for (let n = 0; n < 4; n++) {
      const u = x + 1.31 + n * 0.369;
      box(u, -0.563, 92.163, 0.284, 0.069, 0.317, 0xb23923);
      for (let s of [-1, 1]) box(u + s * 0.114, -0.822, 92.163, 0.036, 0.465, 0.297, 0x8e2a17);
    }
  }
  for (let i = 0; i < 10; i++) {
    wall(-39 + i * 0.95, 96.1, 0.82, 1.814, -1.068, 0.16);
    wall(27.36 + i * 0.99, 96.3, 0.83, 1.84, -1.068, 0.144);
    bike(-39 + i * 0.95, 96.1, 1.2, -1.05, i === 0 || i === 4);
    bike(27.36 + i * 0.99, 96.3, -1.23, -1.05, i % 3 === 1);
  }
  westStreet(k);
  // Two bus platforms. The shop names in the rest of the street are approximate.
  for (let [X, Z, sign] of [
    [-207.3, 99.81, 1],
    [-186.61, 134.79, -1],
  ]) {
    local(X, 0, Z, sign < 0 ? PI : 0, () => {
      const map = surface(768, 448, (c, w, h) => {
        c.fillStyle = '#e5e5d9';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#185c53';
        c.fillRect(0, 0, w, 94);
        c.fillStyle = '#fffce7';
        c.font = 'bold 54px sans-serif';
        c.textAlign = 'center';
        c.fillText('师范大学', w / 2, 68);
        for (let row = 0; row < 5; row++) {
          c.fillStyle = '#16574b';
          const y = 142 + row * 59;
          c.font = 'bold 33px sans-serif';
          c.fillText(['10', '22', '55', '96', '111'][row], 63, y);
          c.fillRect(116, y - 9, 608, 4);
          for (let j = 0; j < 18; j++) {
            c.beginPath();
            c.arc(116 + 35.7 * j, y - 7, 5, 0, TAU);
            c.fill();
          }
        }
      });
      for (let s of [-1, 1]) pole(2.78 * s, 0.521, 0, 0.067, 3.13, 0x1e644d, 14);
      box(0, 2.072, 0.173, 6.23, 0.172, 1.816, 0x335f54);
      box(0, 0.51, -0.22, 5.71, 2.46, 0.119, 0x306159);
      board(0, 0.583, -0.139, 3.59, 2.13, map);
      wall(0, -0.21, 5.86, 0.25, -1.1, 1.93);
      box(0, -0.53, 0.43, 4.55, 0.074, 0.411, 0x958167);
      for (let s of [-1, 1]) box(1.73 * s, -0.82, 0.43, 0.078, 0.59, 0.31, 0x46504d);
    });
  }
  // Utility spans and period shop awnings.
  for (let i = 0; i < 7; i++) {
    const x = -217 + 29 * i;
    wall(x, 92, 0.21, 0.21, -1.165, 8.343);
    pole(x, 3.621, 92, 0.109, 9.42, 0x777575, 9);
    for (let j = 0; j < 3; j++)
      for (let m = 0; m < 7; m++) {
        const P = (n) => [x + (30 * n) / 7, 7.687 - j * 0.18 - 0.738 * Math.sin((n / 7) * PI), 92 + j * 0.155];
        stick(P(m), P(m + 1), 0.017, 0x2a2a27, false, mat.base, false);
      }
  }
  overpasses(k);
}
