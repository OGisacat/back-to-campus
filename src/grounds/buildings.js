import { SOUTH, upperTread, upperRise } from './south-grade.mjs';
import { kunming, gateMessage } from '../shared/campus-time.js';
import { sashMaterial } from '../rooms/sash.js';
import { portal } from './portal.js';
import { courtFronts } from '../min/north-front.js';
import { staffHall } from './staff-hall.js';
import { schoolWings } from './teaching.js';
import { frontage } from '../streets/avenue-front.js';
import { CHENG, LOW, minBase } from './terrain.js';
import * as T from 'three';
import { PI, half, TAU, rand, pick, labelTexture, surface, paintMat } from '../engine/kit.js';

const white = 0xf1e9d7,
  stone = 0xd8cfbc,
  light = 0xefe5d2,
  tile = 0xc9806e,
  iron = 0x293d46;
export function buildings(k) {
  const { box, put, pole, stick, wall, board, local, mat, shapes, ground, contact } = k;
  mat.sash = sashMaterial();
  const glass = [0xfffaff, 0xe6f3ff, 0xd5e0f2, 0xc0ccdf, 0xf3f3f4, 0xbcc4c5];
  // An arcaded lower storey, built with a shallow segmental arch between piers.
  const arch = new T.Shape();
  arch.moveTo(-0.5, 0.96);
  arch.lineTo(-0.5, 0.02);
  arch.bezierCurveTo(-0.37, 0.91, 0.37, 0.91, 0.5, 0.02);
  arch.lineTo(0.5, 1.03);
  arch.lineTo(-0.5, 1.03);
  shapes.arch = new T.ExtrudeGeometry(arch, { depth: 0.35, bevelEnabled: false, curveSegments: 12 });
  function cornice(x, y, z, w, d) {
    for (let [dy, dx, thick, col] of [
      [-0.45, 0.32, 0.11, stone],
      [-0.23, 0.54, 0.19, white],
      [-0.08, 0.86, 0.13, stone],
      [0.08, 1.04, 0.17, white],
    ]) {
      box(x, y + dy, z, w + dx, thick, d + dx, col);
    }
    box(x, y + 0.18, z, w - 0.46, 0.14, d - 0.45, 0xbebcb3);
  }
  function windowBay(x, y, z, w, h, splits = 4, details = true) {
    box(x, y, z + 0.025, w + 0.16, h + 0.15, 0.1, 0x8f8274, mat.base, false);
    for (let n = 0; n < splits; n++) {
      const a = x - w / 2 + (w * (n + 0.5)) / splits;
      box(a, y, z + 0.082, w / splits - 0.032, h, 0.07, pick(glass), mat.glass, false);
    }
    if (w > 1.68 && h > 1.6)
      put('plane', x, y, z + 0.121, w - 0.033, h - 0.041, 1, 0xf4f7f9, mat.sash, 0, false, true);
    for (let j = 0; j <= splits; j++)
      box(
        x - w / 2 + (j * w) / splits,
        y,
        z + 0.14,
        j === 0 || j === splits ? 0.099 : 0.062,
        h + 0.1,
        0.095,
        white,
        mat.base,
        false,
      );
    for (let p of [-0.5, 0.26, 0.5]) box(x, y + p * h, z + 0.144, w + 0.09, 0.064, 0.104, white, mat.base, false);
    if (details && rand() < 0.31) {
      const edge = rand() < 0.5 ? 1 : -1;
      const wid = w / splits,
        ax = x + edge * (w - wid) * 0.5;
      box(ax, y - 0.12 * h, z + 0.136, wid - 0.119, h * 0.65, 0.047, 0x323737, mat.base, false);
      local(ax - edge * wid * 0.47, 0, z + 0.235, edge * -0.58, () => {
        box(edge * wid * 0.46, y - 0.12 * h, 0, wid * 0.88, h * 0.66, 0.042, 0xbbc7cb, mat.glass, false);
        for (let d of [-1, 1])
          box(
            edge * wid * 0.46,
            y + h * (-0.12 + d * 0.335),
            0,
            wid * 0.92,
            0.053,
            0.075,
            0xebe6d8,
            mat.base,
            false,
          );
        box(edge * wid * 0.91, y - 0.12 * h, 0, 0.054, 0.72 * h, 0.08, white, mat.base, false);
      });
    }
    if (details) {
      box(x, y - h / 2 - 0.095, z + 0.129, w + 0.34, 0.15, 0.34, light);
      box(x, y + h / 2 + 0.12, z + 0.146, w + 0.28, 0.18, 0.35, white);
    }
  }
  function arcades(w, n, customPiers, opening, rise=0) {
    const pier = i => customPiers?.[i] ?? -w / 2 + w * i / n;
    box(0, 3.78, 0.06, w + 0.55, 0.35, 0.69, stone);
    box(0, 3.99, 0.09, w + 0.69, 0.135, 0.77, light);
    for (let i = 0; i <= n; i++) {
      const x = pier(i), step = pier(i+1) - x;
      if (opening && x > opening[0] && x < opening[1]) continue;
      box(x, 1.95-rise/2, 0, 0.55, 3.9+rise, 0.61, 0x989999, mat.gray);
      box(x, 0.34-rise, 0, 0.64, 0.68, 0.72, 0x83817a, mat.granite);
      box(x, 1.86-rise/2, 0, 0.146, 1.46+rise/2, 0.635, 0xcac6b5);
      wall(x, 0, 0.67, 0.67, -rise, 4);
      if (i < n && !(opening && x < opening[1] && x+step > opening[0])) put('arch', x + 0.5 * step, 2.54, -0.19, step - 0.37, 1.19, 1.22, 0x989999, mat.gray);
    }
  }
  const wings = schoolWings(k, { cornice, arcades, windowBay });
  local(0, minBase, 0, 0, () => wings.northWest());
  local(0, LOW, 0, 0, () => wings.northEast());
  courtFronts(k, windowBay);
  function lowBlock(x, z, w, d, f, tag) {
    wings.ancillary(x, z, w, d, f, tag);
    local(x, 0, z + d / 2, 0, () => {
      for (const sign of [-1, 1]) {
        box(sign * 2.566, 1.77, 0.93, 0.282, 3.39, 0.31, 0xbfb9aa, mat.granite);
        wall(sign * 2.566, 0.93, 0.3, 0.32, 0, 3.48);
        windowBay(sign * w * 0.305, 1.56, 0.16, w * 0.24, 1.844, 4, false);
      }
      box(0, 3.06, 1.05, 7.45, 0.28, 2.12, 0xcbbda8, mat.granite);
      box(0, 3.42, 2.09, 7.64, 0.88, 0.177, 0x77372a);
      board(
        0,
        3.428,
        2.197,
        6.66,
        0.804,
        labelTexture(tag, { w: 896, h: 154, size: 114, brush: false, ink: '#ffeac6' }),
      );
      box(0, 3.926, 2.103, 7.87, 0.14, 0.344, 0xd7c8bb);
      ground(0, 1.23, 6.65, 2.6, 0xbdb4a1, 0.042, mat.granite);
    });
  }
  lowBlock(49, -87, 27, 9, 4, '勤学楼');
  staffHall(k);

  local(0, LOW, 0, 0, () => {
    // Leave the actual gallery return open along the field-side end.
    const x=-53.59, width=9.78;
    box(x,6.311,-40.773,width,4.622,.244,0x989e9f,mat.gray);
    box(x,14.53,-40.773,width,11.294,.244,tile,mat.brick);
    box(x,22,-40.773,width,4,.244,white);
    for(const h of [3.992,8.876,19.981,23.877])
      box(x,h,-40.721,width+.18,.183,.455,light);
    for(const s of [-1,1])box(x+s*4.782,14.53,-40.621,.213,11.294,.106,0xad5c46,mat.brick);
    board(x,16.03,-40.599,2.177,5.018,
      labelTexture('敏苑', {w:256,h:512,size:158,vertical:true,ink:'#ffdf91',relief:true}));
    wall(x,-40.743,width,.308,3.8,24);
  });

  // At the south end, an uninterrupted arcade opens onto the volleyball courts.
  // The motto belongs beside the vertical windows on the Zheng Yuan hall.
  local(0, CHENG.top, 0, 0, () => wings.east());

  // Zheng Yuan and the street. The colonnade projects in front of the two wings.
  // An inner flight descends from the high entrance hall to the playground.
  const limestone = 0xeee4cf,
    trim = 0xf5ebd8,
    steel = 0x333436,
    bronze = 0xa27940,
    baseStone = 0xc1b6a5;
  frontage(k, windowBay, cornice, wings);
  wings.finish();
  const at = 1.78;
  box(0, 0.795, 84.64, 16.36, 1.968, 18.86, 0xd2c3ad, mat.facade);
  ground(0, 84.62, 16.32, 18.88, 0xd2c7b3, 1.796, mat.paving);
  box(0, 9.89, 84.34, 16.27, 0.681, 19.96, 0xc9bdab, mat.facade);
  wall(0, 84.44, 16.25, 20.12, 9.12, 10.24);
  for (let i = -2; i <= 2; i++) box(i * 3.77, 9.35, 84.43, 0.286, 0.471, 19.91, 0xe5decd);
  for (let j = 0; j < 5; j++) {
    const z = 74.98 + j * 4.63;
    box(0, 9.43, z, 16.33, 0.49, 0.295, 0xe3dbc9);
    if (j < 4)
      for (let s of [-1, 1]) {
        pole(s * 3.89, 9.21, z + 2.36, 0.041, 0.82, 0x454239);
        pole(s * 3.89, 8.81, z + 2.36, 0.28, 0.133, 0x463c30, 16);
        pole(s * 3.89, 8.68, z + 2.36, 0.19, 0.156, 0xf8edce, 16);
      }
  }
  function pillar(x, z) {
    wall(x, z, 1.24, 1.24, 1.47, 10.12);
    box(x, at + 0.17, z, 1.41, 0.355, 1.41, 0xd1c5b5, mat.granite);
    pole(x, 5.83, z, 0.539, 7.24, 0xf0e7d8, 22, mat.facade);
    for (let n = 1; n < 8; n++) {
      const h = at + 0.65 + n * 0.842;
      pole(x, h, z, 0.546, 0.021, 0xb4a99a, 18);
      pole(x, h + 0.016, z, 0.547, 0.012, 0xfff6e6, 18);
    }
    for (let [h, r, d, col] of [
      [2.2, 0.675, 0.13, stone],
      [2.32, 0.598, 0.12, white],
      [2.42, 0.556, 0.094, light],
      [8.84, 0.543, 0.079, light],
      [9.06, 0.576, 0.065, stone],
      [9.15, 0.608, 0.12, white],
      [9.255, 0.689, 0.14, light],
      [9.379, 0.73, 0.14, white],
      [9.493, 0.783, 0.142, light],
    ])
      pole(x, h, z, r, d, col, 18);
    box(x, 9.67, z, 1.63, 0.241, 1.63, trim);
    contact(x, z, 3.26, 3.22, 1.824);
  }
  for (let side of [-1, 1]) {
    for (let [x, z] of [
      [5.198, 93.06],
      [7.124, 93.06],
      [5.198, 90.78],
      [7.124, 90.78],
      [7.26, 80.8],
      [7.26, 78.81],
      [6.81, 76.02],
    ])
      pillar(x * side, z);
  }
  portal(k);
  // Wrought iron scrolls and the two open leaves of the gate.
  function ironGate(w) {
    for (let i = 0; i <= 4; i++) box(0, [0.153, 0.71, 0.98, 2.611, 3.04][i], 0, w, 0.057, 0.077, steel);
    for (let j = 0; j <= 18; j++) {
      const x = (j / 18 - 0.5) * w,
        h = 3.084 + Math.sin((j / 18) * PI) * 0.472;
      box(x, h * 0.5, 0, 0.032, h, 0.045, steel);
      if (j % 2 === 0) put('ball', x, h + 0.084, 0, 0.043, 0.121, 0.05, bronze);
      if (j < 18)
        stick([x, h, 0], [x + w / 18, 3.084 + Math.sin(((j + 1) / 18) * PI) * 0.472, 0], 0.042, steel, false);
      if (j % 3 === 0 && j !== 18) {
        for (let u of [-1, 1])
          put('ring', x + w / 12 + u * 0.122, 2.829, 0, 0.118, 0.174, 0.18, steel, mat.base, u * 0.21);
        put('ring', x + w / 12, 0.432, 0, 0.244, 0.267, 0.258, steel, mat.base, 0, false);
        for (let s of [-1, 1])
          put('ring', x + w / 12 + 0.094 * s, 2.37, 0, 0.163, 0.23, 0.22, steel, mat.base, 0, false);
      }
    }
    for (let side of [-1, 1]) {
      box((side * w) / 2, 1.73, 0, 0.151, 3.5, 0.175, steel);
      put('ball2', (side * w) / 2, 3.58, 0, 0.118, 0.136, 0.12, bronze);
    }
  }
  for (let side of [-1, 1]) {
    local(side * 6.08, at, 88.42, 0, () => ironGate(3.84));
    local(side * 4.21, at, 86.37, half, () => ironGate(4));
    wall(side * 6.08, 88.42, 3.91, 0.21, 1.65, 5.52);
    wall(side * 4.21, 86.36, 0.27, 4.12, 1.6, 5.55);
    box(side * 4.16, 3.74, 88.41, 0.31, 4.07, 0.31, 0x272529);
    for (let h of [2.19, 4.75, 5.417]) box(side * 4.16, h, 88.41, 0.37, 0.092, 0.37, bronze);
    board(
      side * 4.16,
      3.576,
      88.634,
      0.454,
      2.95,
      labelTexture(side < 0 ? '云南大学附属中学' : '诚正敏毅', {
        w: 212,
        h: 1328,
        margin: 0.026,
        vertical: true,
        ink: '#672c20',
        brush: false,
        bg: '#d6b384',
        size: 137,
      }),
    );
    box(side * 4.16, 5.168, 88.592, 0.31, 0.331, 0.023, 0xe6b962);
  }
  box(0, 6.23, 88.46, 9.82, 1.34, 0.29, 0x232328);
  for (let x = -4.41; x <= 4.41; x += 0.982) box(x, 6.23, 88.304, 0.97, 1.26, 0.024, 0x3a393c);
  for (let s of [-1, 1]) {
    for (let j = 0; j < 9; j++) box(s * (4.33 + 0.377 * j), 4.08, 88.412, 0.034, 1.93, 0.035, iron);
  }
  const led = surface(1536, 214, () => {});
  let previousDay = -1,
    previousYear = -1;
  k.refreshGate = (now = Date.now()) => {
    k.refreshHall(now);
    const day = Math.floor((now + 8 * 3600000) / 86400000);
    if (day === previousDay) return;
    previousDay = day;
    const time = kunming(now);
    if (time.y === previousYear) return;
    previousYear = time.y;
    const { width: w, height: h } = led.image;
    const c = led.image.getContext('2d');
    k.refreshJubilee?.(now);
    k.refreshBanner?.(time);
    const [line, span] = gateMessage(time);
    c.fillStyle = '#1a1819';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.font = 'bold 72px "PingFang SC",sans-serif';
    c.fillStyle = '#fa4130';
    c.shadowColor = '#f42a1b';
    c.shadowBlur = 7;
    c.fillText(line, w / 2, 92, w - 82);
    c.font = '56px sans-serif';
    c.fillText(span, w / 2, 177, w - 96);
    c.shadowBlur = 0;
    c.fillStyle = '#17080888';
    for (let i = 0; i < w; i += 4) c.fillRect(i, 0, 1, h);
    for (let j = 0; j < h; j += 4) c.fillRect(0, j, w, 1);
    led.needsUpdate = true;
  };
  k.refreshGate();
  board(0, 6.24, 88.619, 9.61, 1.27, led, 0, { emissiveMap: led, emissive: 0xff956f });
  local(-7.32, 0, 83.9, half, () => {
    box(0, 5.7, 0, 4.75, 2.31, 0.19, 0x312d2b);
    for (let s of [-1, 1])
      board(
        0,
        5.74 + s * 0.45,
        0.114,
        3.99,
        0.72,
        labelTexture(s === 1 ? '读好书  交好友' : '行远路  做大事', {
          ink: '#ff4034',
          size: 129,
          h: 196,
          brush: false,
        }),
        0,
        { emissive: 0xbc2311 },
      );
  });
  // The street is below the hall, and the courtyard has a second lower landing.
  function steps(n, start, run, rise, width, inside) {
    const sign = inside ? -1 : 1;
    let end = at - n * rise;
    for (let i = 0; i < n; i++) {
      const x = 0,
        z = start + sign * (i + 0.5) * run,
        y = at - (i + 1) * rise;
      box(x, (y + end - 0.19) * 0.5, z, width, y - end + 0.19, run + 0.002, 0xb3a796, mat.granite);
      box(x, y - 0.024, z, width + 0.012, 0.052, run + 0.035, 0xd1c9ba, mat.granite);
      for (let t = 0; t < 2; t++)
        box(
          x,
          y + 0.006,
          z + sign * (run * 0.5 - 0.058 - t * 0.029),
          width - 0.04,
          0.009,
          0.012,
          0x999284,
          mat.base,
          false,
        );
      for (let j = -5; j <= 5; j++)
        box(j * 1.394 + (i % 2) * 0.28, y + 0.005, z, 0.011, 0.013, run - 0.024, 0x847969, mat.base, false);
    }
    if (inside) return;
    for (let side of [-1, 1]) {
      const x = side * (width / 2 - 0.178);
      const top = [x, at + 0.902, start],
        bottom = [x, end + 0.926, start + run * n];
      for (let v of [0, 0.16, 0.657, 0.788])
        stick([x, top[1] - v, start], [x, bottom[1] - v, bottom[2]], v ? 0.022 : 0.047, steel, false);
      for (let i = 0; i <= n * 2; i++) {
        const y = at - i * rise * 0.5,
          z = start + i * 0.5 * run;
        box(x, y + 0.401, z, i % 6 === 0 ? 0.074 : 0.021, 1.035, i % 6 === 0 ? 0.076 : 0.025, steel);
        if (i % 2 === 0) put('ring', x, y + 0.48, z, 0.121, 0.179, 0.12, steel, mat.base, half, false);
      }
    }
  }
  steps(17, 94.07, 0.351, 2.82 / 17, 16.39, false);
  steps(SOUTH.upperCount, SOUTH.gateTop, upperTread, upperRise, 16.38, true);
  // Side planters, trim, and ironwork.
  for (let side of [-1, 1]) {
    box(side * 8.24, 0.229, 92.28, 0.31, 3.15, 5.96, limestone);
    box(side * 8.24, 1.851, 92.29, 0.43, 0.168, 5.95, 0xc8b9a2, mat.granite);
    // Include the iron handrail above the stone parapet. Otherwise its top
    // is a walkable shortcut off the side of the entrance stairs.
    wall(side * 8.24, 92.29, 0.43, 5.96, -1.1, 2.76);
    for (let n = 0; n < 36; n++) box(side * 8.23, 2.28, 90 + n * 0.149, 0.028, 0.91, 0.03, iron, mat.base, false);
    box(side * 8.23, 2.72, 92.6, 0.066, 0.079, 5.34, iron);
    for (let i = 0; i < 5; i++) box(side * 8.31, 2.29, 90 + i * 1.293, 0.095, 0.912, 0.103, iron);
    box(side * 7.94, 0.929, 74.26, 0.45, 2, 2.06, 0xe1dac8);
    wall(side * 8, 74.4, 0.45, 2.06, 0, 2.02);
  }
  for (let x of [-6, -3, 0, 3, 6]) {
    box(x, SOUTH.landing + 0.021, 70.42, 0.68, 0.039, 0.38, 0x5c574e);
    for (let i = -4; i <= 4; i++) box(x + i * 0.067, SOUTH.landing + 0.049, 70.42, 0.036, 0.02, 0.29, 0x322f29, mat.base, false);
  }
}
