// Photo references: YUSS 2012 archive 2,5 and the 2014/2016 track views.
// The flag platform, grass-block tree strip and arcade form a stepped edge.
import * as T from 'three';
import { CHENG as C, NORTH } from './terrain.js';
import { half, PI, TAU, rand, pick, surface, labelTexture, paintMat, noisify } from '../engine/kit.js';
function pavers() {
  const t = surface(
    384,
    384,
    (c, w, h) => {
      c.fillStyle = '#859359';
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 10; j++)
        for (let i = 0; i < 10; i++) {
          const x = (i * w) / 10,
            y = (j * h) / 10,
            u = w / 10;
          c.fillStyle = pick(['#beb690', '#c2b79a', '#b9ac88', '#acaa90', '#c4b99e']);
          c.fillRect(x, y, u - 1, u - 1);
          c.fillStyle = pick(['#79904d', '#76874c', '#808646', '#849653', '#637e47']);
          c.beginPath();
          c.roundRect(x + 8, y + 8, u - 16, u - 16, 5);
          c.fill();
          c.fillStyle = '#57462951';
          c.fillRect(x + 9, y + 10, u - 21, 3);
        }
      noisify(c, w, h, 20);
    },
    true,
  );
  return t;
}
export function eastWalk(k, plants) {
  const { box, mat, board, pole, stick, ground, wall, put, contact, local } = k;
  const colors = [0xc1b6a4, 0xbeb8ac, 0xcec5b8, 0xbeb5a6, 0xc9c1b2];
  // Each riser's front is at the midpoint of its smooth walking interval.
  for (let i = 0; i < 5; i++) {
    const h = (i + 1) * 0.16,
      z0 = C.north + (i + 0.5) * C.dz,
      z1 = C.south - (i + 0.5) * C.dz;
    const x0 =
      i < 3 ? C.track + ((C.walk - C.track) * (i + 0.5)) / 3 : C.wall + ((C.arcade - C.wall) * (i - 2.5)) / 2;
    const width = 66 - x0,
      x = (x0 + 66) * 0.5,
      z = (z0 + z1) * 0.5;
    box(
      x,
      h - 0.079,
      z,
      width,
      0.16,
      z1 - z0,
      i === 2 ? 0xd0c2a9 : 0xd7cebb,
      i === 2 ? mat.paving : mat.granite,
      false,
    );
    box(x0 + 0.052, h - 0.018, z, 0.154, 0.047, z1 - z0, 0xe0dacc, mat.granite, false);
    for (const dist of [0.085, 0.122])
      box(x0 + dist, h + 0.006, z, 0.015, 0.009, z1 - z0 - 0.027, 0x83756a, mat.base, false);
    for (let zz = z0 + 0.685; zz < z1; zz += 1.318) {
      box(x0 + 0.214, h + 0.004, zz, 0.472, 0.009, 0.012, 0x93897e, mat.base, false);
      box(x0 - 0.011, h - 0.086, zz, 0.016, 0.141, 0.013, 0x928677, mat.base, false);
    }
    for (const zz of [z0, z1]) {
      box(x, h - 0.022, zz, width, 0.053, 0.114, 0xd6cbb7, mat.granite, false);
      for (let a = x0 + 0.44; a < 65.8; a += 1.518)
        box(a, h + 0.004, zz + (zz < 0 ? 0.232 : -0.232), 0.012, 0.011, 0.478, 0x9c9586, mat.base, false);
    }
  }
  // Narrow concrete stream channel with metal grate panels between the tracks
  // and the broad shallow steps. Tops are below the pedestrian eye line.
  ground(-4.723, 13.39, 0.342, 79.37, 0x888077, 0.022, mat.granite);
  for (let j = 0; j < 24; j++) {
    const z = -24.48 + j * 3.297;
    box(-4.727, 0.029, z, 0.324, 0.021, 0.57, 0x343732, mat.base, false);
    for (let i = 0; i < 8; i++)
      box(-4.727, 0.043, z - 0.243 + i * 0.068, 0.308, 0.024, 0.028, 0x96948b, mat.base, false);
  }
  for (let a of [-1, 1]) box(-4.732 + a * 0.182, 0.021, 13.39, 0.043, 0.037, 79.39, 0xcec5b7, mat.granite, false);
  const stripX = 4.157;
  // Plane trees cast shade along the path without blocking cross aisles.
  const treeZ = [-23.85, -17.12, -10.14, -3.21, 3.84, 10.27, 16.21, 23.63, 30.21, 37.91, 44.92, 51.08];
  const grass = pavers();
  for (const [i, z] of treeZ.entries()) {
    const dx = rand(-0.137, 0.121),
      d = i === 5 || i === 6 ? 4.324 : 5.624;
    const tex = grass.clone();
    tex.repeat.set(1.041, d / 2.624);
    tex.needsUpdate = true;
    board(stripX, C.walkY + 0.016, z, 2.737, d, tex, [-half, 0, 0]);
    for (const s of [-1, 1]) {
      box(stripX + s * 1.383, C.walkY + 0.036, z, 0.109, 0.095, d + 0.055, 0xbeaf9e, mat.granite);
      box(stripX, C.walkY + 0.034, z + s * d * 0.5, 2.78, 0.089, 0.107, 0xcabdaa, mat.granite);
    }
    ground(stripX + dx, z, 1.16, 1.23, 0x695e42, C.walkY + 0.033, mat.granite);
    const size = Math.abs(z - 13) < 10 ? 0.918 : rand(0.854, 1.069);
    plants.tree(stripX + dx, z, size, 'green', C.walkY + 0.073, 2);
    // The walkthrough looks down the lane past the benches, then turns
    // back to the arcade at 01:00. Keep gaps between adjacent tree beds.
    if ([1, 3, 4, 5, 6, 7, 9, 10, 11].includes(i)) {
      const x = stripX + 1.054,
        len = i === 5 || i === 6 ? 2.08 : d - 0.43;
      for (const s of [-1, 1]) {
        box(x + s * 0.25, C.walkY + 0.232, z, 0.071, 0.406, len - 0.11, 0x543c2e);
        for (const j of [-1, 0, 1])
          box(x + s * 0.25, C.walkY + 0.203, z + j * (len / 2 - 0.212), 0.115, 0.354, 0.117, 0x3a3d35);
      }
      for (let j = 0; j < 6; j++) {
        box(x + (j - 2.5) * 0.108, C.walkY + 0.443, z, 0.103, 0.071, len, j % 3 === 0 ? 0x8a6140 : 0x79523b);
      }
      wall(x, z, 0.651, len, C.walkY, C.walkY + 0.479);
      contact(x, z, 0.94, len + 0.23, C.walkY + 0.056);
    }
    for (let j = 0; j < 21; j++) {
      const zz = z + rand(-d * 0.47, d * 0.47),
        xx = stripX + rand(-1.22, 1.22);
      put(
        'ball',
        xx,
        C.walkY + 0.042,
        zz,
        0.046,
        0.008,
        0.091,
        pick([0xb69a59, 0x896e38, 0x938046, 0xa88d4a]),
        mat.base,
        rand(0, PI),
        false,
      );
    }
    if (i < 4 || i >= 8)
      for (const a of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const dz = 1.19 + j * 0.597;
          plants.bush(stripX - 0.794, C.walkY + 0.018, z + a * dz, 0.416, 0x4b6a31);
        }
      }
  }
  // Freestanding sports board at the southern end of the tree strip.
  // Render an illustrated layout, without names or student portraits.
  local(4.029, C.walkY, 53.437, 0.183, () => {
    const panel = surface(660, 452, (c, w, h) => {
      c.fillStyle = '#f4f2e6';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#337e9b';
      c.fillRect(0, 0, w, 79);
      c.textAlign = 'center';
      c.font = '600 37px sans-serif';
      c.fillStyle = 'white';
      c.fillText('校 园 体 育 活 动', w / 2, 54);
      const names = ['篮 球', '排 球', '乒 乓 球', '跳 绳', '接 力 跑', '田 径'];
      for (let i = 0; i < 6; i++) {
        const x = 120 + 210 * (i % 3),
          y = 158 + 172 * Math.floor(i / 3);
        c.fillStyle = i % 2 ? '#e6ece9' : '#e1edf1';
        c.fillRect(x - 95, y - 65, 190, 157);
        c.save();
        c.translate(x, y - 26);
        c.strokeStyle = '#375d83';
        c.fillStyle = '#375d83';
        c.lineWidth = 9;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(5, -15, 10, 0, TAU);
        c.fill();
        c.beginPath();
        c.moveTo(4, 1);
        c.lineTo(-3, 30);
        c.lineTo(-27, 49);
        c.moveTo(-3, 30);
        c.lineTo(23, 46);
        c.moveTo(-23, 12 - i * 4);
        c.lineTo(4, 2);
        c.lineTo(30, -21 + i * 6);
        c.stroke();
        c.fillStyle = '#c66738';
        c.beginPath();
        c.arc(43, -32 + i * 6, 9, 0, TAU);
        c.fill();
        c.restore();
        c.fillStyle = '#28506e';
        c.font = '600 25px sans-serif';
        c.fillText(names[i], x, y + 69);
      }
    });
    box(0, 1.185, 0, 2.019, 1.39, 0.081, 0x79857e);
    board(0, 1.185, 0.044, 1.942, 1.325, panel);
    for (const s of [-1, 1]) {
      pole(s * 0.917, 0.961, 0, 0.028, 1.86, 0xe6e2d3, 9);
      box(s * 0.917, 0.05, 0, 0.089, 0.064, 0.561, 0x7e8481);
    }
    wall(0, 0, 2.025, 0.13, 0, 1.913);
  });
  for (let z of [-19.11, 26.92, 49.11]) {
    const x = 10.602;
    pole(x, C.walkY + 0.491, z, 0.304, 0.947, 0x286782, 19);
    pole(x, C.walkY + 0.792, z, 0.309, 0.164, 0x232d34, 19);
    put('ball2', x, C.walkY + 0.914, z, 0.313, 0.196, 0.314, 0x316782);
    wall(x, z, 0.51, 0.51, C.walkY, C.walkY + 1.057);
  }
  for (const z of [-21.87, -12.83, 4.87, 17.7, 34.77, 43.55]) {
    const x = 11.072;
    pole(x, C.walkY + 0.018, z, 0.304, 0.035, 0x867e6a, 24, mat.granite);
    put('ring', x, C.walkY + 0.045, z, 0.278, 0.278, 0.256, 0x575040, mat.base, [half, 0, 0], false);
    for (let j = -3; j <= 3; j++)
      box(x, C.walkY + 0.039, z + 0.056 * j, 0.353, 0.019, 0.017, 0x625647, mat.base, false);
  }
  // Short rainwater downpipes, steel bands and floor numbers.
  for (let z of [-24.6, -3.27, 29.514, 50.69]) {
    const x = 12.596;
    pole(x, 12.4 + C.top, z, 0.068, 23.742, 0xadaca3, 9);
    for (let j = 0; j < 10; j++) pole(x, C.top + 1.252 + j * 2.32, z, 0.08, 0.071, 0x8c887f, 12);
    stick([x, C.top + 0.613, z], [x - 0.233, C.top + 0.348, z], 0.069, 0xa8a69b, false);
    pole(x - 0.232, C.top + 0.225, z, 0.072, 0.275, 0xaea89f, 9);
  }
  // On the anniversary photographs the square arcade piers are faced in
  // small grey tiles all the way down. Dark stone protects the foot.
  for (let j = 0; j < 15; j++) {
    const z = -25 + (76 * j) / 14;
    box(13, C.top + 0.387, z, 0.714, 0.775, 0.74, 0x747777, mat.granite);
    box(13, C.top + 0.781, z, 0.708, 0.056, 0.756, 0xb2ada2, mat.granite);
    for (let s of [-1, 1]) {
      box(13 + s * 0.297, C.top + 1.902, z, 0.081, 2.239, 0.686, 0x9ca1a0, mat.gray);
      for (let n = 0; n < 4; n++) {
        box(
          13 + s * 0.346,
          C.top + 0.955 + n * 0.428,
          z,
          0.015,
          0.014,
          0.659,
          pick([0x736c66, 0x756e67, 0x827b70]),
          mat.base,
          false,
        );
      }
    }
    if (j % 3 === 1) {
      box(12.64, C.top + 1.632, z, 0.036, 0.408, 0.32, 0x676c6c, mat.base, false);
      board(
        12.606,
        C.top + 1.632,
        z,
        0.29,
        0.361,
        labelTexture('诚', { size: 96, w: 139, h: 169, ink: '#fbf8e6', bg: '#356662' }),
        -half,
      );
    }
  }
}

// Curved front lip, granite joints and low lateral steps reconstructed from
// two directions. The anniversary fittings remain a separate removable layer.
export function flagPlatform(k) {
  const { box, wall, pole, local, put, mat, shapes, board } = k;
  const center = 13,
    front = (z) => -4.598 + 0.0411 * z * z;
  function fan(name, offset, len, height, y, color) {
    const outline = new T.Shape();
    outline.moveTo(2.6, -len);
    outline.lineTo(front(len) + offset, -len);
    for (let i = 1; i <= 32; i++) {
      const t = -len + (2 * len * i) / 32;
      outline.lineTo(front(t) + offset, t);
    }
    outline.lineTo(2.6, len);
    outline.lineTo(2.6, -len);
    shapes[name] = new T.ExtrudeGeometry(outline, { depth: height, bevelEnabled: false, steps: 1 });
    put(name, 0, y, center, 1, 1, 1, color, mat.granite, [-half, 0, 0]);
  }
  fan('rostrum', 0, 6.89, 0.543, 0.001, 0xb8ac9c);
  fan('rostrumLip', -0.053, 6.974, 0.049, 0.548, 0xe4d9c7);
  for (let s of [-1, 1]) {
    // The curved front has a drop. Only the shallow wings have an approach.
    local(-4.646, 0, center + s * 5.861, half, () => k.ramp(0, 0, 1.178, 4.424, 0, 0.594));
    k.deck(-2.779, center + s * 5.861, 1.396, 4.424, 0.594);
    for (let n = 0; n < 4; n++) {
      const depth = 5.638 - n * 0.417;
      const xx = -3.669 + 0.294 * n;
      box(xx, 0.077 + n * 0.141, center + s * (5.475 + 0.23 * n), 1.728, 0.153, depth, 0xcfc6b4, mat.granite);
      box(
        xx - 0.843,
        0.161 + n * 0.141,
        center + s * (5.475 + 0.23 * n),
        0.076,
        0.034,
        depth,
        0xf0dfcc,
        mat.granite,
      );
    }
  }
  for (let i = 0; i < 21; i++) {
    const a = -6.93 + i * 0.693;
    const x = front(a);
    box(x - 0.012, 0.294, center + a, 0.029, 0.537, 0.017, 0x81776b, mat.base, false);
    box(x + 0.245, 0.599, center + a, 0.59, 0.009, 0.012, 0x9c9282, mat.base, false);
  }
  for (let j = 0; j < 13; j++) {
    const z = -6.5 + j + 0.5;
    const x = front(z);
    k.deck((x + 2.6) / 2, center + z, 2.6 - x, 1.003, 0.594);
  }
  box(-0.393, 0.819, 13, 2.325, 0.443, 4.457, 0x9d4838, mat.granite);
  box(-0.397, 1.537, 13, 1.242, 1.068, 1.296, 0xa44735, mat.granite);
  box(-0.402, 2.078, 13, 1.28, 0.055, 1.338, 0xb55743, mat.granite);
  wall(-0.399, 13, 2.346, 4.477, 0.53, 1.044);
  wall(-0.399, 13, 1.22, 1.314, 0.54, 2.065);
  const seal = surface(430, 244, (g, w, h) => {
    g.fillStyle = '#c7c1b6';
    g.strokeStyle = '#6c6964';
    g.lineWidth = 6;
    g.beginPath();
    g.ellipse(215, 122, 206, 115, 0, 0, TAU);
    g.fill();
    g.stroke();
    g.strokeStyle = '#807d77';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(215, 122, 191, 104, 0, 0, TAU);
    g.stroke();
    g.fillStyle = '#69685e';
    g.textAlign = 'center';
    g.font = 'bold 31px serif';
    g.fillText('云南大学附属中学', 215, 64);
    g.fillRect(126, 144, 178, 5);
    g.fillRect(128, 96, 174, 7);
    for (let j = 0; j < 7; j++) g.fillRect(139 + j * 24, 103, 7, 43);
    g.beginPath();
    g.moveTo(116, 90);
    g.lineTo(215, 68);
    g.lineTo(314, 90);
    g.fill();
    g.font = '19px Georgia';
    g.fillText('YUSS  ·  1927', 215, 181);
    noisify(g, w, h, 12);
  });
  board(-4.627, 0.283, 13, 0.913, 0.494, seal, -half);
}

export function westBoundary(k, plants) {
  const { box, put, mat, board, pole } = k;
  const ivy = surface(
    384,
    384,
    (g, w, h) => {
      g.fillStyle = '#334633';
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 2830; j++) {
        g.fillStyle = pick([
          '#466130',
          '#577242',
          '#627d46',
          '#446730',
          '#28472b',
          '#364f28',
          '#607748',
          '#537134',
        ]);
        g.beginPath();
        g.ellipse(rand(-7, w + 7), rand(-7, h + 7), rand(3, 13), rand(2, 7), rand(-1.8, 1.8), 0, TAU);
        g.fill();
      }
      noisify(g, w, h, 14);
    },
    true,
  );
  const x = NORTH.fenceX;
  // Ivy and blue plaques hang from the net itself. The open diamonds
  // between them show the lower lane, including from the field side.
  ivy.repeat.set(54, 1);
  board(x+.036,3.011,16,87.997,.217,paintMat(ivy),half);
  for (let j = 0; j < 199; j++) {
    put(
      'plane',
      x+.063,
      rand(2.862, 3.163),
      -27.47 + j * 0.438,
      1.697,
      rand(0.868, 1.179),
      1,
      pick([0x324920, 0x486d32, 0x698830, 0x456338]),
      mat.foliage,
      [rand(-0.461, 0.05), half, rand(-0.252, 0.252), 'YXZ'],
      false,
    );
  }
  const message = '每天锻炼一小时健康工作五十年幸福生活一辈子';
  for (let [i, word] of Array.from(message).entries()) {
    const z = -24.2 + (i * 80.42) / (message.length - 1);
    box(x+.091, 1.445, z, 0.107, 1.238, 1.414, 0x274985);
    board(
      x+.15,
      1.445,
      z,
      1.399,
      1.209,
      labelTexture(word, { w: 152, h: 152, size: 125, ink: '#f5f4e8', bg: '#27568a' }),
      half,
    );
    if (i % 2 === 1) {
      pole(x+.039, 3.318, z, 0.016, 2.16, 0xc1bfaf);
      put(
        'plane',
        x+.057,
        3.911,
        z - 0.178,
        0.406,
        0.756,
        1,
        pick([0xffb828, 0xe85054, 0x917ecc, 0x42a791]),
        new T.MeshLambertMaterial({ side: T.DoubleSide, userData: { event: true } }),
        half,
        false,
      );
    }
  }
  for (let z of [-22.7, -8.91, 6.561, 21.62, 36.96, 52.67]) {
    plants.tree(x+1.199, z, 0.664, 'green', 0, 0);
  }
}
