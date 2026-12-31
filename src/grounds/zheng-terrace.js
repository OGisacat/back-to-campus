import * as T from 'three';
import { PI, surface, paintMat } from '../engine/kit.js';
import { SOUTH as s, edgeRun, apronTop, pavementY } from './south-grade.mjs';

// A low-relief interpretation of the motif in the field photograph.
// Draw the campus architecture, not invented dates, names or inscriptions.
function stoneRelief() {
  const texture = surface(1536, 152, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#838681');
    bg.addColorStop(0.11, '#c6c7c0');
    bg.addColorStop(0.82, '#c3c3bd');
    bg.addColorStop(1, '#a8aaa4');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    let seed = 173;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 6900; n++) {
      g.fillStyle = n % 2 ? '#fffef642' : '#6a655f31';
      g.fillRect(w * r(), h * r(), 1 + 1.7 * r(), 0.9 + 1.25 * r());
    }
    g.lineJoin = 'round';
    g.lineCap = 'round';
    function lines(...coords) {
      g.moveTo(coords[0], coords[1]);
      for (let j = 2; j < coords.length; j += 2) g.lineTo(coords[j], coords[j + 1]);
    }
    function tree(x, y, s) {
      lines(x, y, x - s * 0.052, y - 0.54 * s, x + 0.038 * s, y - 0.79 * s);
      lines(x - 0.02 * s, y - 0.23 * s, x - 0.23 * s, y - 0.59 * s);
      lines(x - 0.02 * s, y - 0.36 * s, x + 0.21 * s, y - 0.57 * s);
      for (const [u, v, a] of [
        [-0.16, -0.6, 0.22],
        [0.17, -0.66, 0.2],
        [0, -0.825, 0.225],
      ]) {
        g.moveTo(x + (u + a) * s, y + v * s);
        g.arc(x + u * s, y + v * s, a * s, 0, PI * 2);
      }
    }
    function house(x, y, width, levels, bays, story) {
      const ht = levels * story,
        b = width / bays;
      g.rect(x, y - ht, width, ht);
      lines(x - 3, y - ht, x - 3, y - ht - 4, x + width + 3, y - ht - 4, x + width + 3, y - ht);
      for (let j = 0; j < levels; j++) {
        const ly = y - ht + j * story;
        lines(x, ly + story - 2, x + width, ly + story - 2);
        for (let i = 0; i < bays; i++) {
          g.rect(x + (i + 0.2) * b, ly + 3, b * 0.6, story * 0.56);
          lines(x + (i + 0.5) * b, ly + 3, x + (i + 0.5) * b, ly + story * 0.56 + 3);
        }
      }
    }
    function campus() {
      g.beginPath();
      for (let i = 0; i < 2; i++) {
        g.moveTo(6, 76 + i * 12);
        for (let j = 1; j <= 32; j++)
          g.lineTo(6 + j * 47.63, 55 + i * 12 + 9 * Math.sin(j * 0.76) + 16 * Math.sin(j * 1.475));
      }
      house(28, 110, 129, 3, 7, 21);
      house(162, 110, 85, 4, 5, 20);
      house(335, 88, 105, 2, 5, 21);
      house(445, 88, 153, 3, 8, 19);
      house(829, 125, 83, 2, 5, 17);
      house(916, 125, 147, 3, 8, 18);
      house(1151, 109, 144, 4, 7, 17);
      house(1300, 109, 59, 5, 3, 17);
      house(1364, 109, 140, 4, 7, 17);
      for (const t of [
        [60, 132, 47],
        [155, 128, 60],
        [263, 123, 47],
        [294, 118, 79],
        [329, 122, 55],
        [478, 121, 39],
        [595, 120, 68],
        [637, 125, 38],
        [865, 129, 46],
        [1059, 135, 46],
        [1113, 126, 81],
        [1149, 133, 48],
        [1362, 125, 55],
        [1480, 135, 68],
      ])
        tree(...t);
      for (const x of [699, 834]) for (const dx of [0, 10]) g.rect(x + dx, 96, 4, 30);
      g.rect(692, 79, 168, 17);
      g.rect(688, 74, 176, 5);
      for (let i = 0; i < 4; i++) lines(692 - i * 2, 126 + 4 * i, 861 + i * 2, 126 + 4 * i);
      for (let i = 0; i < 3; i++) lines(3, 122 + 5 * i, 217, 125 + 5 * i, 452, 108 + 6 * i, 655, 134 + 5 * i);
      for (let i = 0; i < 3; i++) lines(892, 137 + 4 * i, 1215, 121 + 5 * i, 1528, 132 + 4 * i);
      for (const a of [27, 32, 38]) {
        g.moveTo(775 + a, 39);
        g.arc(775, 39, a, 0, PI * 2);
      }
      g.rect(754, 28, 42, 7);
      for (let i = 0; i < 4; i++) g.rect(756 + i * 11, 35, 3, 13);
      lines(751, 49, 799, 49, 796, 53, 754, 53);
      g.stroke();
    }
    for (const [offset, col] of [
      [2, '#efeee5'],
      [0, '#777e7c'],
    ]) {
      g.save();
      g.translate(0.5 * offset, offset);
      g.strokeStyle = col;
      g.lineWidth = 1.76;
      campus();
      g.restore();
    }
    for (let u = 1; u < 8; u++) {
      g.fillStyle = '#63676470';
      g.fillRect((u * w) / 8, 0, 1, h);
      g.fillStyle = '#eee9dfb2';
      g.fillRect((u * w) / 8 + 1, 0, 1, h);
    }
  });
  return paintMat(texture);
}
// Section through the grade. Both sloping parts meet the paving at the
// same height as southLevel(). The volume extends back to the west wing.
function bank(k, a, b, key) {
  const y0 = pavementY(a),
    y1 = pavementY(b),
    height = Math.max(y0, y1);
  const d = s.front - s.field + 0.032,
    span = b - a;
  const shape = new T.Shape();
  shape.moveTo(0, -0.14);
  shape.lineTo(span, -0.14);
  shape.lineTo(span, y1 - 0.061);
  shape.lineTo(0, y0 - 0.061);
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(-span / 2, -height / 2, -d / 2);
  k.shapes[key] = geo;
  k.put(key, (a + b) / 2, height / 2, s.field + d / 2, 1, 1, 1, 0xa4a199, k.mat.granite, 0, false);
  const angle = Math.atan2(y1 - y0, span),
    len = Math.hypot(y1 - y0, span);
  const slab = (z, width, shift, h, color, material) => {
    // Offset along the normal, so the upper corners meet without seams.
    k.put(
      'box',
      (a + b) / 2 + (h / 2 - shift) * Math.sin(angle),
      (y0 + y1) / 2 + (shift - h / 2) * Math.cos(angle),
      z,
      len,
      h,
      width,
      color,
      material,
      [0, 0, angle],
      false,
    );
  };
  slab(s.field + d / 2, d, 0.004, 0.078, 0xd2c8b5, k.mat.paving);
  slab(s.field + 0.069, 0.387, 0.017, 0.104, 0xc9c4ba, k.mat.granite);
  slab(s.field + 0.271, 0.018, 0.012, 0.012, 0x766a59, k.mat.base);
  // Coursed stone follows the actual wall height. The westmost edge
  // dies into the track instead of ending in a stack of stairs.
  const n = Math.ceil(span / 1.48);
  for (let i = 0; i < n; i++) {
    const x = a + (span * (i + 0.5)) / n,
      h = pavementY(x);
    if (h > 0.21)
      k.box(x, 0.069, s.field - 0.015, span / n - 0.015, 0.137, 0.114, 0x868481, k.mat.granite, false);
    if (h > 0.29) k.box(x, h / 2, s.field - 0.012, 0.013, h - 0.212, 0.02, 0x78756c, k.mat.base, false);
  }
  const start = key === 'westRun' ? a + 1.16 : a;
  const end = b;
  const z = s.field + 0.056;
  const points = Math.ceil((end - start) / 1.82);
  for (let i = 0; i <= points; i++) {
    if (!i && start !== s.west + 1.16) continue;
    const x = start + ((end - start) * i) / points,
      y = pavementY(x);
    k.box(x, y + 0.522, z, 0.076, 1.036, 0.082, 0x879599);
    k.box(x, y + 0.048, z, 0.168, 0.112, 0.171, 0x6f787a, k.mat.granite);
    if (i % 3 === 0 || i === points) k.box(x, y + 1.081, z, 0.121, 0.085, 0.116, 0xb5c2c8);
  }
  for (let i = 0; i < points; i++) {
    const x0 = start + (i * (end - start)) / points,
      x1 = start + ((i + 1) * (end - start)) / points;
    const mid = (x0 + x1) / 2,
      h = pavementY(mid);
    k.railing(mid, z, x1 - x0, 0.132, -0.069, h + 1.084, h).pad = 0.223;
    for (let j = 1; j < 9; j++) {
      const x = x0 + ((x1 - x0) * j) / 9;
      k.box(x, pavementY(x) + 0.521, z, 0.034, 0.831, 0.038, 0xbcc9ca, k.mat.base, false);
    }
  }
  for (const y of [0.14, 0.907, 1.038]) {
    const dx = end - start,
      dy = pavementY(end) - pavementY(start);
    k.put(
      'box',
      (start + end) / 2,
      y + (pavementY(start) + pavementY(end)) / 2,
      z,
      Math.hypot(dx, dy) + 0.035,
      0.057,
      0.072,
      0xb4c4c6,
      k.mat.base,
      [0, 0, angle],
      false,
    );
  }
}

export function raisedWalkways(k) {
  const { box, mat, wall } = k;
  bank(k, s.west, s.westRamp, 'westRun');
  bank(k, s.westRamp, s.eastRamp, 'westPavement');
  bank(k, s.eastRamp, s.left, 'westLink');
  const artWidth = 14.24,
    artX = (s.westRamp + s.eastRamp) / 2;
  box(artX, 0.56, s.field - 0.032, artWidth + 0.072, 0.883, 0.064, 0x96928e, mat.granite);
  k.board(artX, 0.565, s.field - 0.067, artWidth, 0.838, stoneRelief(), PI);
  // Continue along the last cheek as the gate-side steps drop away.
  box(
    s.left - 0.044,
    s.landing / 2,
    (s.field + apronTop) / 2,
    0.094,
    s.landing,
    edgeRun,
    0xb1aa9a,
    mat.granite,
  );
  // Second, shallow flight spans the gate axis. The vertical break turns
  // around the east edge. There is no railing across either entrance.
  const end = s.front + 0.028,
    riser = s.landing / s.lowerCount;
  for (let j = 0; j < s.lowerCount; j++) {
    const z = s.field + (j + 0.5) * s.tread,
      x = s.right + edgeRun - (j + 0.5) * s.tread;
    const w = x - s.left,
      mid = (x + s.left) / 2,
      h = riser * (j + 1);
    box(
      mid,
      h - riser / 2,
      z + (end - z) / 2,
      w,
      riser + 0.003,
      end - z,
      j === s.lowerCount - 1 ? 0xcdc2af : 0xd7cbb8,
      j === s.lowerCount - 1 ? mat.paving : mat.granite,
      false,
    );
    box(mid, h - 0.022, z + 0.065, w, 0.051, 0.17, 0xe0d5bf, mat.granite, false);
    box(x - 0.065, h - 0.021, (z + end) / 2, 0.17, 0.051, end - z, 0xe0d5bf, mat.granite, false);
    for (const t of [0.071, 0.114]) {
      box(mid, h + 0.008, z + t, w, 0.006, 0.012, 0x827a69, mat.base, false);
      box(x - t, h + 0.008, (z + end) / 2, 0.012, 0.006, end - z, 0x827a69, mat.base, false);
    }
    for (let u = s.left + 1.34; u < x - 0.32; u += 1.34) {
      box(u, h + 0.006, z + 0.266, 0.012, 0.007, 0.531, 0x928979, mat.base, false);
      box(u, h - 0.092, z - 0.004, 0.012, 0.117, 0.014, 0x93887a, mat.base, false);
    }
    for (let u = z + 1.318; u < end - 0.15; u += 1.318)
      box(x - 0.269, h + 0.006, u, 0.528, 0.007, 0.013, 0x978979, mat.base, false);
  }
  // Drain grates sit below the lowest tread, aligned with the track strip.
  const lip = s.field + 0.039,
    x1 = s.right + edgeRun;
  box((x1 + s.left) / 2, 0.02, lip, x1 - s.left, 0.034, 0.31, 0xa29a8b, mat.granite, false);
  for (let x = s.left + 0.4; x < x1; x += 3.11) {
    box(x, 0.048, lip, 0.705, 0.025, 0.278, 0x434441, mat.base, false);
    for (let i = -4; i <= 4; i++)
      box(x + i * 0.077, 0.067, lip, 0.037, 0.024, 0.254, 0x84817a, mat.base, false);
  }
  // Low stone returns lead up to the existing side walls of the portico.
  for (const dir of [-1, 1]) {
    const x = dir * 8.032;
    for (let i = 0; i < 6; i++) {
      const z = s.gateFoot + 0.201 + i * 0.392,
        top = s.landing + 0.164 + (i + 1) * 0.123;
      box(x, top / 2, z, 0.315, top, 0.393, 0xbcb29e, mat.granite);
      box(x, top, z, 0.351, 0.061, 0.4, 0xdacdb9, mat.granite);
      wall(x, z, 0.345, 0.4, 0, top + 0.04).pad = 0.071;
    }
  }
}
