// Street detail drawn from the street-level photos of the western footbridge.
// Shop interiors and window dressings are illustrative rather than surveyed.
import * as T from 'three';
import { half, PI, TAU, surface, labelTexture, paintMat } from '../engine/kit.js';
let seed = 172883;
const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const colors = [
  '#ccb878',
  '#ad5145',
  '#62808d',
  '#95664e',
  '#395a61',
  '#527856',
  '#d1caa2',
  '#c4d1c1',
  '#dfdecb',
  '#455268',
  '#b35532',
];
const choose = (a) => a[Math.floor(r() * a.length)];
function windowDisplay(kind) {
  const stock = surface(960, 336, (c, w, h) => {
    c.fillStyle = '#13252a';
    c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#373832');
    g.addColorStop(0.47, '#191f21');
    g.addColorStop(1, '#77766a');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let shelf = 0; shelf < 6; shelf++) {
      const u = 8 + shelf * 157;
      c.fillStyle = kind === 1 ? '#564439' : '#1b211f';
      c.fillRect(u, 59, 156, 237);
      for (let j = 0; j < 5; j++) {
        const y = 94 + j * 43;
        c.globalAlpha = 0.61;
        for (let x = u + 3; x < u + 141;) {
          const a = kind === 0 ? 4 + r() * 6 : kind === 1 ? 20 + r() * 13 : 11 + r() * 6;
          const ht = 14 + r() * 19;
          c.fillStyle = choose(colors);
          c.fillRect(x, y - ht, a, ht);
          c.fillStyle = choose(['#eeebe2', '#bda484']);
          c.fillRect(x, y - ht + 5, a, 3);
          x += a + 1;
        }
        c.globalAlpha = 0.86;
        c.fillStyle = '#a08d68';
        c.fillRect(u, y, 155, 4);
      }
    }
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#e7d8a5';
      c.fillRect(i * 264 + 61, 18, 88, 3);
      c.fillStyle = '#ffffe5';
      c.fillRect(i * 264 + 61, 23, 87, 3);
    }
    c.globalAlpha = 1;
    c.fillStyle = '#342e24';
    c.fillRect(0, 246, 960, 85);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = '#a9a38b';
      c.fillRect(i * 161 + 3, 251, 153, 78);
      c.fillStyle = '#403935';
      c.fillRect(i * 161 + 8, 259, 143, 50);
      for (let j = 0; j < 18; j++) {
        const x = 161 * i + 11 + j * 7.67;
        c.fillStyle = choose(colors);
        c.fillRect(x, 272 + r() * 3, 6, 33);
      }
    }
    c.fillStyle = '#ecede0';
    c.fillRect(0, 244, w, 6);
    const sheen = c.createLinearGradient(80, 340, 460, 0);
    sheen.addColorStop(0, '#9aaeb061');
    sheen.addColorStop(0.29, '#cbdade22');
    sheen.addColorStop(0.35, '#faf5e64b');
    sheen.addColorStop(1, '#68889841');
    c.fillStyle = sheen;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = '#aea999';
      c.fillRect(i * 191, 0, 7, h);
      c.fillStyle = '#483c33';
      c.fillRect(i * 191 + 5, 0, 3, h);
    }
    c.fillStyle = kind === 1 ? '#974131' : '#416572';
    c.fillRect(0, 167, w, 26);
    c.fillStyle = '#eee5cc';
    c.font = '500 15px sans-serif';
    c.textBaseline = 'middle';
    for (let i = 0; i < 5; i++)
      c.fillText(['文 体 用 品', '米 线　·　饵 丝', '欢 迎 光 临'][kind], 55 + 192 * i, 181);
  });
  return paintMat(stock, { emissiveMap: stock, emissive: 0x848186, emissiveIntensity: 0.321 });
}
export function westStreet(k) {
  const { local, mat, wall, put, board, pole, box, stick, ground, contact } = k;
  const stock = [0, 1, 2].map(windowDisplay);
  const paint = 0xebe9df,
    aluminium = 0xbac3c6,
    umber = 0x786651;
  const grille = surface(512, 156, (c, w, h) => {
    for (let j = 0; j < 33; j++) {
      c.fillStyle = '#5e5c56';
      c.fillRect(j * 16, 0, 4, 156);
      c.fillStyle = '#f3f0e8';
      c.fillRect(j * 16, 0, 2.45, 156);
    }
    for (const y of [3, 37, 115, 152]) {
      c.fillStyle = '#bbb7a8';
      c.fillRect(0, y, w, 3);
    }
  });
  const cage = paintMat(grille, { alphaTest: 0.39, side: T.DoubleSide });
  // Deep balconies enclosed by thin grilles, weathered downpipes, concrete
  // brows and household air units break up the view behind the bridge.
  for (const [cx, z, width, levels, start, h] of [
    [-178.9, 90.04, 39.45, 6, 2.567, 3.459],
    [-130, 90, 21.51, 4, 2.544, 2.851],
    [-94.61, 90.105, 49.44, 4, 2.541, 3.287],
  ]) {
    const blocks = Math.round(width / 6.82),
      w = width / blocks;
    for (let col = 0; col < blocks; col++) {
      const x = cx + (col - (blocks - 1) / 2) * w;
      if (col % 2 === 0) {
        pole(x - w * 0.491, start + (levels * h) / 2, z + 0.415, 0.068, levels * h + 0.24, 0xa59b86, 11);
        for (let i = 0; i < levels; i++)
          box(x - w * 0.491, start + h * (i + 0.415), z + 0.255, 0.178, 0.093, 0.467, 0x9b937d, mat.base, false);
      }
      for (let j = 0; j < levels; j++) {
        const base = start + j * h;
        const deep = col % 3 !== 1;
        local(x, base, z, 0, () => {
          if (deep) {
            const t = w - 0.492;
            box(0, 0.13, 0.569, t + 0.157, 0.29, 1.297, 0xcec6b2, mat.facade);
            box(0, 0.533, 0.57, t, 0.912, 1.077, 0xded7c4, mat.facade);
            box(0, 0.987, 1.12, t + 0.09, 0.109, 0.21, 0xb4ad9b, mat.granite);
            box(0, h - 0.226, 0.528, t + 0.163, 0.454, 1.286, 0xd7d2c5, mat.facade);
            for (let s of [-1, 1]) {
              box(s * (t * 0.5 - 0.066), h * 0.514, 0.547, 0.121, h, 0.985, 0xe2d8c7, mat.facade);
              board(s * (t * 0.5 - 0.064), h * 0.561, 0.609, 1.003, h - 1.287, cage, half * s);
            }
            for (let u = -2; u <= 2; u++) {
              const a = t / 5,
                xx = u * a;
              box(xx, h * 0.596, 0.346, a - 0.084, h - 1.343, 0.074, 0xcbdeea, mat.glass, false);
              box(xx - a / 2 + 0.018, h * 0.593, 0.522, 0.063, h - 1.222, 0.152, aluminium, mat.base, false);
              if (r() > 0.768)
                box(
                  xx,
                  1.579,
                  0.708,
                  a * 0.715,
                  0.995,
                  0.049,
                  choose([0x9f5745, 0x899eac, 0xd8c588, 0x698f95]),
                  mat.base,
                  false,
                );
            }
            if ((j + col) % 6 === 1) {
              box(-1.143, 1.207, 0.848, 1.096, 0.777, 0.468, 0xe2e2d8);
              put('cyl', -1.345, 1.199, 1.098, 0.596, 0.051, 0.596, 0x605f56, mat.base, [half, 0, 0], false);
              for (let n = -3; n <= 3; n++)
                box(-1.34, 1.209 + n * 0.065, 1.134, 0.58, 0.022, 0.039, aluminium, mat.base, false);
            }
            board(0, (h + 0.456) * 0.5, 1.158, t, h - 1.471, cage);
          } else {
            box(0, 0.078, 0.07, w, 0.189, 0.268, 0xd2c9b1, mat.facade);
            for (let side of [-1, 1]) {
              const xx = w * side * 0.25;
              box(xx, h * 0.483, 0.185, w * 0.356, h * 0.625, 0.3, 0x8393a2, mat.glass);
              box(xx, h * 0.152, 0.212, w * 0.375, 0.131, 0.542, 0xafa78f);
              board(xx, h * 0.505, 0.435, w * 0.358, h * 0.68, cage);
            }
          }
        });
      }
    }
  }
  // A small run of print, stationery and breakfast displays at the foot
  // of the bridge. Leave the tactile paving and the through route clear.
  const names = ['小锅米线', '青豆饭', '小吃', '文具', '冲印', '复印', '眼镜', '书刊', '早点', '文具'];
  const w = 70.85 / 10;
  for (const [j, name] of names.entries()) {
    const x = -140.75 + w * (j + 0.5);
    const kind = j < 3 || j === 8 ? 1 : j === 3 || j === 7 || j === 9 ? 0 : 2;
    local(x, -1.05, 90.07, 0, () => {
      board(0, 1.269, 0.372, w - 0.343, 2.413, stock[kind]);
      box(0, 0.051, 0.692, w - 0.092, 0.083, 1.019, 0xb8b2a3, mat.granite);
      if (j % 2 === 1) {
        const tone = [0x86312d, 0x356376, 0x74412d, 0x61787a][(j + 1) % 4];
        for (let i = 0; i < 18; i++) {
          const ww = (w - 0.177) / 18;
          const shade = i % 3 === 1 ? 0xd1c7ab : tone;
          put('box', (i - 8.5) * ww, 2.296, 1.168, ww + 0.006, 0.059, 1.607, shade, mat.base, [0.232, 0, 0]);
          box((i - 8.5) * ww, 2.047, 1.945, ww + 0.007, 0.177, 0.039, shade, mat.base, false);
        }
      }
      if (j > 2) {
        const x = w * 0.454,
          b = labelTexture(name, {
            w: 220,
            h: 549,
            size: name.length > 2 ? 139 : 163,
            ink: '#fff4d6',
            bg: ['#8d3a2c', '#335160', '#546d5a'][j % 3],
            vertical: true,
            brush: false,
            margin: 0.132,
          });
        for (let y of [3.598, 4.771]) box(x, y, 0.671, 0.057, 0.047, 1.274, 0x484849);
        box(x, 4.19, 1.136, 0.192, 1.438, 0.663, 0xf9f0dd);
        for (let s of [-1, 1]) board(x + s * 0.112, 4.19, 1.139, 0.599, 1.352, b, s * half);
        if (j === 3 || j === 5 || j === 7 || j === 8) {
          local(1.91, 0, 2.348, -0.294, () => {
            box(0, 0.59, 0, 0.752, 1.128, 0.079, 0xb4a486);
            board(
              0,
              0.59,
              0.058,
              0.69,
              1.071,
              labelTexture(name, {
                w: 283,
                h: 449,
                size: 162,
                margin: 0.121,
                ink: '#a23229',
                bg: '#f8eece',
                vertical: true,
                brush: false,
              }),
            );
            for (let a of [-0.346, 0.346])
              put('box', a, 0.531, -0.161, 0.065, 1.221, 0.069, umber, mat.base, [0.333, 0, 0]);
            wall(0, -0.061, 0.789, 0.417, 0, 1.163);
          });
        }
      }
    });
  }
  // Tiled pavement with expansion joints, curb drainage and crossed covers.
  for (const [x0, x1, z] of [
    [-148, -71, 98.11],
    [-51, 59, 98.11],
    [-142, 69, 133.56],
  ]) {
    for (let x = x0; x < x1; x += 2.644) {
      if (z < 103 && x > -8.41 && x < 8.41) continue;
      box(x, -1.042, z, 0.014, 0.009, 7.059, 0x837b70, mat.base, false);
    }
    for (let i = -2; i <= 2; i++) {
      const l = x1 - x0;
      box(x0 + l / 2, -1.042, z + i * 1.324, l, 0.009, 0.018, 0x9a9282, mat.base, false);
    }
  }
  for (let x = -206; x < 186; x += 12.09) {
    const z = 103.835;
    box(x, -1.036, z, 0.697, 0.031, 0.334, 0x5d594f, mat.base, false);
    for (let i = -4; i <= 4; i++) box(x + i * 0.071, -1.012, z, 0.026, 0.025, 0.31, 0xb4af9b, mat.base, false);
  }
  for (const x of [-107.478, -81.846, -51.58, -15.8, 5.664, 30.74]) {
    const z = 99 + Math.sin(x) * 1.14;
    if (x > -8 && x < 8) continue;
    pole(x, -1.042, z, 0.368, 0.021, 0x6d6759, 24);
    put('ring', x, -1.025, z, 0.339, 0.339, 0.257, 0x544f46, mat.base, [half, 0, 0], false);
    for (let t = -0.22; t < 0.24; t += 0.052)
      box(x, -1.022, z + t, 2 * sqrt0(0.061 - t * t), 0.013, 0.015, 0x524f42, mat.base, false);
  }
  function sqrt0(v) {
    return Math.sqrt(Math.max(0, v));
  }
}
