import { SOUTH, GATE } from '../grounds/south-grade.mjs';
import { shopfront } from './bookshop.js';
// Street elevations use the 2017 school film (00:51 and 01:32), the historical
// portico photo and 2020 footage (00:14) as proportional references.
import { PI, half, rand, pick, seededLayout, labelTexture, surface, paintMat } from '../engine/kit.js';
export function frontage(k, windowBay, cornice, wings) {
  const { put, box, board, mat, wall, ground, pole, local, stick } = k;
  const corn = 0xefe7d4,
    sill = 0xe3dccb,
    brick = 0xbe7562,
    frame = 0xe5ded0;
  const windowColors = [0xe4f1ff, 0xc5deff, 0xbcd4fd, 0xd5e4ff, 0xfefafa, 0xc9d9e4];
  function roof(x, y, z, w, d, color) {
    // Shallow hipped roofs with a raised ridge and low eave.
    const run = d * 0.5 + 0.57;
    for (let s of [-1, 1]) {
      put('box', x, y + 0.62, z + s * run * 0.5, w + 1.08, 0.18, run * 1.011, color, mat.base, [s * 0.132, 0, 0]);
      for (let i = 0; i < w; i += 0.59)
        put(
          'box',
          x - w / 2 + i,
          y + 0.71,
          z + s * run * 0.5,
          0.034,
          0.06,
          run * 1.012,
          0x86929a,
          mat.base,
          [s * 0.132, 0, 0],
          false,
        );
      box(x, y + 0.043, z + s * run, w + 1.12, 0.21, 0.21, 0x68737b);
    }
    box(x, y + 1.29, z, w + 1.06, 0.215, 0.221, 0x63717c);
    box(x, y + 0.47, z, w, 0.79, d * 0.83, 0xc8bfae);
  }
  const leftX = -29.08,
    leftW = 41.9,
    bay = GATE.west,
    zA = bay.back + 0.01,
    frontZ = 90.15;
  const low = 15.02,
    high = 19.66;
  // The courtyard entrance is a real opening. Shops and the tall window
  // screens remain on the opposite side, facing 121 Street.
  function shell(x, z, w, d, h, west) {
    wings.zheng(x, z, w, d, west);
    local(x, 0, z, 0, () => {
      for (const s of [-1, 1]) {
        box(s * (w / 2 - 0.098), h / 2 - 0.58, 0, 0.204, h + 1.16, d, brick, mat.brick);
        wall(s * (w / 2 - 0.098), 0, 0.21, d, -1.17, h);
      }
      box(0, h / 2 - 0.58, d / 2 - 0.099, w, h + 1.16, 0.207, brick, mat.brick);
      wall(0, d / 2 - 0.099, w, 0.209, -1.17, h);
      box(0, (h + 3.32) / 2, -d / 2 + 0.101, w, h - 3.32, 0.207, brick, mat.brick);
      wall(0, -d / 2 + 0.101, w, 0.209, 3.32, h);
      local(0, 0, -d / 2 + 0.079, PI, () => wings.entry(0, 0, w, 0, 3.32, null));
      box(0, 2.677, -d / 2 - 0.704, 5.364, 0.19, 1.7, corn);
      box(0, 2.976, -d / 2 - 1.469, 5.04, 0.535, 0.19, 0x77372a);
      board(
        0,
        2.962,
        -d / 2 - 1.576,
        3.85,
        0.488,
        labelTexture(west ? '正苑　西楼' : '正苑　东楼', {
          w: 672,
          h: 92,
          size: 65,
          ink: '#ffebcc',
          brush: false,
        }),
        PI,
      );
    });
  }
  // The west door, reading room and all indoor landings share the raised
  // pavement. A continuous plinth meets the lower street on the far side.
  box(leftX,-.012,83.82,leftW,2.247,18.37,0x969185,mat.gray);
  wall(leftX,83.82,leftW-.14,18.24,-1.12,SOUTH.westFloor-.015);
  local(0,SOUTH.westFloor,0,0,()=>shell(leftX, 83.82, leftW, 18.38, low, true));
  // The west block is a hall: seven full-height fins instead of repeated classrooms.
  local(leftX, SOUTH.westFloor, 83.82, 0, () => {
    cornice(0, low, 0, leftW, 18.43);
    // A low clerestory above the parapet. This is not an extra occupied floor.
    const cw = leftW - 4.6;
    wall(0, 0, cw + 0.3, 14.77, low + 0.19, low + 1.78);
    box(0, low + 0.91, 0, cw, 1.65, 14.5, 0xf3eddf, mat.facade);
    for (let i = -10; i <= 10; i++) {
      const a = 1.722 * i;
      box(a, low + 0.96, -7.302, 1.33, 0.844, 0.088, 0x41525b, mat.base, false);
      box(a, low + 0.96, -7.357, 0.06, 0.858, 0.056, 0xeee7d8, mat.base, false);
    }
    box(0, low + 1.62, -7.3, cw + 0.44, 0.166, 0.413, 0xf5f2e8, mat.facade);
    roof(0, low + 1.733, 0, cw + 0.26, 14, 0x646e76);
    for (let side of [-1, 1])
      local(0, 0, side * 9.21, side === 1 ? 0 : PI, () => {
        if (side < 0) {
          // The inner wall in the 2020 assembly photo has slender paired
          // window slots and a vertical name, unlike the street shutters.
          box(0, 14.18, 0.078, leftW, 1.018, 0.284, 0xeadeca, mat.facade);
          box(0, 14.78, 0.108, leftW + 0.15, 0.195, 0.432, 0xf6e9cb);
          for (let i = 0; i < 8; i++) {
            const px = (i - 3.5) * 3.45;
            windowBay(px, 9.418, 0.017, 1.27, 8.34, 2, false);
            for (const h of [6.94, 7.71, 10.19, 11.78]) box(px, h, 0.188, 1.288, 0.073, 0.074, 0xe4decc);
            box(px,7.29,.201,1.287,.628,.071,0xece6d8,mat.facade,false);
            if (Math.abs(px) > 2) windowBay(px, 2.006, 0.024, 1.27, 2.544, 2, false);
          }
          board(
            -15.68,
            8.11,
            0.164,
            1.65,
            4.51,
            labelTexture('正苑', { w: 208, h: 562, vertical: true, size: 148, ink: '#ffe3a0', relief: true }),
          );
          board(
            14.62,
            6.08,
            0.193,
            0.63,
            2.44,
            labelTexture('楚圖南', {
              w: 144,
              h: 501,
              vertical: true,
              ink: '#efdeba',
              size: 112,
              margin: 0.05,
              relief: true,
            }),
          );
          for (let i of [0, 1])
            board(
              16.12 + i * 1.85,
              8.34,
              0.167,
              1.354,
              6.394,
              labelTexture(i ? '讀好書交好友' : '行遠路做大事', {
                w: 176,
                h: 884,
                vertical: true,
                size: 118,
                margin: 0.012,
                ink: '#fff5df',
                relief: true,
              }),
            );
          return;
        }
        const span = leftW / 7;
        // The last two bays turn out towards the pavement. Leave the west
        // reading room and courtyard door in place behind the older wall.
        box(-span, 14.05, 0.146, 5 * span, 1.427, 0.41, 0xf1e4c6, mat.facade);
        for (let j = 0; j < 5; j++) louvres((j - 3) * span, span - 1.78);
        box(-span, 2.54, 0.415, 5 * span, 0.225, 0.81, corn);
      });
    for (let side of [-1, 1])
      local((side * leftW) / 2, 0, 0, half * side, () => {
        for (let n = 0; n < 4; n++)
          for (let j = -1; j <= 1; j++) windowBay(j * 5.13, 2.1 + 3.4 * n, 0.04, 3.21, 2.01, 3, false);
      });
  });
  function louvres(x, w) {
    const y = 8.07;
    box(x, y, 0.013, w + 0.37, 10.74, 0.49, 0x504f49);
    for (let n = 0; n < 4; n++)
      box(x + (n - 1.5) * w / 4, 8.03, 0.277, w / 4 - 0.026, 10.62, 0.085, pick(windowColors), mat.glass, false);
    for (let n = 0; n < 5; n++)
      box(x + (n - 2) * w / 4, 8.145, 0.413, n % 4 === 0 ? 0.089 : 0.046, 10.91, 0.128, frame, mat.base, false);
    for (const h of [2.6, 5.13, 6.77, 8.17, 9.56, 11.29, 13.54])
      box(x, h, 0.402, w + 0.139, 0.069, 0.145, frame, mat.base, false);
    box(x, 5.976, 0.34, w - 0.04, 1.57, 0.118, 0xc2c0ad);
    for (let n = 0; n < 23; n++)
      put('box', x, 6.907 + n * 0.19, 0.405, w - 0.11, 0.098, 0.133,
        pick([0x928b7a, 0x857f72, 0x9d9889]), mat.base, [-0.176, 0, 0], false);
    for (let n = 0; n < 11; n++)
      box(x, 5.182 + n * 0.14, 0.411, w - 0.032, 0.036, 0.08, 0xeee2c6, mat.base, false);
    for (const n of [-1, 1])
      box(x + n * (w / 2 + 0.209), 8.04, 0.412, 0.382, 10.77, 0.33, 0xc17d66, mat.brick);
  }

  const wingW = bay.right - bay.left, wingD = bay.face - bay.back;
  const wingX = (bay.right + bay.left) / 2, wingZ = (bay.back + bay.face) / 2;
  const floorY = 2.54, eaveY = SOUTH.westFloor + low;
  // Carry the upper floor past the recessed shop. The east return is
  // visible from the bookshop, even when the front is almost edge-on.
  box(wingX, (floorY + eaveY) / 2, wingZ, wingW, eaveY - floorY, wingD, brick, mat.brick);
  wall(wingX, wingZ, wingW, wingD, floorY, eaveY + 0.2, true);
  const lowerD = bay.shops - bay.back;
  box(wingX, 0.731, bay.back + lowerD / 2, wingW, 3.617, lowerD, brick, mat.brick);
  wall(wingX, bay.back + lowerD / 2, wingW, lowerD, -1.09, floorY);
  box(wingX, floorY, wingZ, wingW + 0.29, 0.2, wingD + 0.22, sill, mat.facade);
  box(wingX, floorY + 0.19, wingZ, wingW + 0.08, 0.19, wingD, 0x6d706e);
  cornice(wingX, eaveY + 0.033, wingZ, wingW + 0.08, wingD + 0.22);
  local(wingX, SOUTH.westFloor, bay.face, 0, () => {
    for (const side of [-1, 1]) louvres(side * wingW / 4, wingW / 2 - 1.41);
    box(0, 14.05, 0.136, wingW, 1.25, 0.35, 0xf2e9d7, mat.facade);
    box(0, 2.54, 0.364, wingW + 0.22, 0.18, 0.65, corn);
  });
  seededLayout(121226, () => {
    for (const side of [-1, 1]) {
      local(wingX + side * wingW / 2, SOUTH.westFloor, wingZ, half * side, () => {
        louvres(0, wingD - 1.63);
        box(0, 14.03, 0.127, wingD + .06, 1.27, 0.32, 0xeee6d3, mat.facade);
        box(0, 2.54, 0.346, wingD + 0.15, 0.18, 0.62, corn);
        for (const s of [-1, 1]) box(s * (wingD / 2 - 0.19), 8.01, 0.13, 0.38, 12.11, 0.257, 0xb36d56, mat.brick);
      });
    }
  });

  // A common upper storey extends over the entrance and along the east wing.
  const right = 62.92,
    opening = 8.13;
  const span = (right - opening) / 7;
  const center = (right + opening) / 2;
  shell(center, 82.4, right - opening, 15.5, high, false);
  box(0, 14.62, 82.39, 16.29, 9.85, 15.53, 0xe4d9ba, mat.facade);
  wall(0, 82.39, 16.31, 15.56, 9.29, 20.44, true);
  const total = right + opening,
    mid = (right - opening) * 0.5;
  for (const sign of [-1, 1]) box(mid, 17.63, 82.4 + sign * 7.755, total + 0.21, 3.53, 0.2, 0xede3ca, mat.facade);
  cornice(mid, high, 82.41, total + 0.27, 15.87);
  roof(mid, high + 0.197, 82.41, total, 15.96, 0x727e87);
  for (let side of [-1, 1])
    local(center, 0, 82.4 + side * 7.756, side === 1 ? 0 : PI, () => {
      const W = right - opening;
      for (let l = 0; l < 5; l++) {
        let y = 4.06 + l * 3.402;
        for (let j = 0; j < 7; j++) {
          const cx = (j - 3) * span;
          const pair = span * 0.449;
          for (let dir of [-1, 1]) {
            const ax = cx + dir * (pair * 0.5 + 0.139);
            windowBay(ax, y, 0.04, pair - 0.218, l === 4 ? 1.84 : 2.14, 4, false);
            if (l < 4 && j % 3 !== 0)
              box(ax, y - 0.541, 0.213, pair - 0.28, 0.043, 0.071, frame, mat.base, false);
          }
          box(cx, y, 0.172, 0.211, 2.35, 0.24, l === 4 ? corn : brick, l === 4 ? mat.base : mat.brick);
        }
        box(0, y + 0.997, 0.165, W + 0.058, 0.107, 0.37, corn);
        box(0, y - 1.132, 0.17, W + 0.064, 0.146, 0.401, sill);
      }
      for (let j = 0; j <= 7; j++) {
        const cx = (j - 3.5) * span;
        box(cx, 9.347, 0.22, 0.527, 13.62, 0.603, 0xba735d, mat.brick);
        box(cx, 17.62, 0.28, 0.586, 3.38, 0.62, corn);
        if (j % 2 === 1) {
          pole(cx + 0.108, 9.29, 0.64, 0.055, 13.57, 0xb2a38e);
          for (let i = 0; i < 5; i++) pole(cx + 0.108, 2.62 + 3.33 * i, 0.64, 0.072, 0.08, 0x8d867c);
        }
      }
      for (let y of [2.563, 15.861]) box(0, y, 0.208, W + 0.081, 0.211, 0.678, corn);
      if (side < 0)
        for (let j = 0; j < 12; j++)
          if (j !== 5 && j !== 6) windowBay((j - 5.5) * 4.43, 1.303, 0.12, 3.05, 1.778, 4, false);
    });
  for (let dir of [-1, 1])
    local(0, 0, 82.4 + dir * 7.775, dir > 0 ? 0 : PI, () => {
      box(0, 10.03, 0.19, 16.3, 0.35, 0.63, sill);
      if (dir < 0) {
        wall(0, 1.477, 16.31, 2.82, 9.72, 16.381);
        box(0, 9.926, 1.29, 16.36, 0.365, 2.93, 0xd8c9ae, mat.facade);
        for (let j = -2; j <= 2; j++) box(j * 3.77, 9.648, 1.29, 0.272, 0.265, 2.94, 0xe2d5be);
        box(0, 12.99, 1.283, 16.3, 6.083, 2.64, 0xe5c79e, mat.facade);
        seededLayout(94254, () => {
          for (let i = -2; i <= 2; i++) windowBay(i * 3.22, 17.68, 0.173, 2.82, 1.83, 3, false);
        });
        box(0, 16.14, 0.275, 16.32, 0.292, 0.64, 0xfef3dc);
        for (const y of [9.91, 10.135, 15.872, 16.08, 16.283]) {
          box(
            0,
            y,
            1.366,
            16.48 + (y > 16 ? 0.22 : 0),
            0.187,
            y > 16 ? 3.361 : 3.016,
            y > 16 ? 0xf9dfbc : 0xd4b88f,
            mat.facade,
          );
        }
        for (let i = -2.5; i <= 2.5; i++) windowBay(i * 2.49, 13.118, 2.632, 1.18, 4.42, 2, false);

      } else {
        for (let i = -2; i <= 2; i++) windowBay(i * 3.215, 17.71, 0.179, 2.89, 1.81, 3, false);
        box(0, 16.21, 0.224, 16.26, 0.32, 0.56, sill);
      }
    });
  local(right, 0, 82.3, half, () => {
    for (let n = 0; n < 5; n++)
      for (let j = -1; j < 2; j++) windowBay(j * 4.66, 4.06 + n * 3.4, 0.14, 2.983, 2.03, 4, false);
  });
  for (let s of [-1, 1])
    local(s * 8.081, 0, 82.08, -s * half, () => {
      box(0, 5.71, 0.055, 14.99, 8.01, 0.223, 0xe9dfca, mat.facade);
      for (let i = 0; i < 3; i++) {
        const x = 4.87 * (i - 1);
        windowBay(x, 5.49, 0.182, 3.3, 2.532, 4, false);
        box(x, 2.066, 0.21, 3.91, 0.573, 0.324, 0xb2a99a);
        wall(x, 0.219, 3.91, 0.342, 1.724, 2.35);
      }
    });
  // Street level. Glazing, display shelves, roller shutters, folding awnings.
  function fascia(name, w, color, ink, sub) {
    return labelTexture(name, {
      bg: color,
      ink,
      brush: false,
      size: Math.min(127, Math.floor(1090 / name.length)),
      w: 1216,
      h: 174,
      margin: 0.092,
    });
  }
  function shop(x, z, w, name, bg, ink, kind) {
    local(x, 0, z, 0, () => {
      const glassW = w - 0.33;
      // Only the independent bookshop is an open interior. Resolve the
      // recessed screens, jambs and shutters at their street-facing plane.
      wall(0, 0.294, w - 0.03, 0.624, -1.112, 2.501);
      box(0, 0.623, 0.155, w - 0.051, 3.43, 0.287, 0x565552);
      box(0, 0.221, 0.322, glassW, 2.338, 0.117, 0x17232d);
      const cases = Math.max(2, Math.round(w / 2.33));
      for (let j = 0; j < cases; j++) {
        let ax = ((j - (cases - 1) * 0.5) * glassW) / cases;
        box(ax, 0.268, 0.405, glassW / cases - 0.064, 2.34, 0.078, 0x95abb6, mat.glass, false);
        box(ax, 0.184, 0.49, glassW / cases - 0.064, 0.084, 0.035, kind === 'bank' ? 0x285e82 : 0xb9b3a6);
        box(ax - glassW / (2 * cases), 0.201, 0.48, 0.058, 2.481, 0.119, 0xbebeb3);
      }
      if (kind === 'shut') {
        box(0, 0.249, 0.51, w - 0.49, 2.422, 0.085, 0xa49d88);
        for (let i = 0; i < 36; i++)
          box(0, -0.903 + i * 0.067, 0.574, w - 0.522, 0.016, 0.011, 0x665d4d, mat.base, false);
      }
      box(0, 1.958, 0.31, w - 0.023, 1.093, 0.906, bg);
      board(0, 1.968, 0.78, w - 0.13, 1.0, fascia(name, w, bg, ink));
      for (let side of [-1, 1]) box(side * (w * 0.5 - 0.09), 0.212, 0.27, 0.164, 2.481, 0.667, 0xe2dbcb);
      for (let h of [1.405, 2.502]) box(0, h, 0.39, w, 0.088, 0.951, 0xc9c5b4);
      if (kind === 'book' || kind === 'store') {
        const sw = Math.min(w * 0.48, 3.63);
        box(-w * 0.15, -0.47, 1.091, sw, 1.01, 0.611, 0x97714a);
        for (let i = 0; i < 3; i++) {
          const by = -0.776 + 0.336 * i;
          for (let j = 0; j < 20; j++)
            box(
              -w * 0.15 + ((j - 9.5) * sw) / 21,
              by + rand(-0.025, 0.018),
              1.394,
              sw / 21 - 0.017,
              rand(0.15, 0.28),
              0.129,
              pick([0xceb572, 0xe06947, 0xaebcce, 0x5d8b98, 0xbcaf7a, 0x6f9fb2, 0xe3e0cd, 0xebe0b4]),
              mat.base,
              false,
            );
          box(-w * 0.15, by - 0.162, 1.252, sw + 0.056, 0.035, 0.49, 0xf1e8cf);
        }
        const swatch = kind === 'book' ? [0x5b799b, 0xeae2ca] : [0x9d393b, 0xaf3839];
        for (let j = 0; j < 36; j++) {
          const xx = (w * (j - 17.5)) / 36;
          put('box', xx, 1.238, 1.279, w / 36 + 0.001, 0.056, 1.35, swatch[j % 2], mat.base, [0.314, 0, 0]);
          box(xx, 0.933, 1.912, w / 36, 0.212, 0.019, swatch[j % 2], mat.base, false);
        }
        box(w * 0.34, -0.093, 0.865, 0.852, 1.766, 0.706, 0x99372c);
        box(w * 0.34, -0.141, 1.237, 0.707, 1.314, 0.051, 0x538196, mat.glass);
        wall(0, 1.06, w - 0.27, 0.92, -1.12, 1.12);
      }
      ground(0, 0.886, w, 1.76, 0xd0cabc, -0.945, mat.tile);
    });
  }
  const west = [
    ['图文快印', '#394a5c', '#f6ebd8', ''],
    ['中国建设银行', '#f1f0e9', '#153c72', 'bank'],
    ['文具用品', '#a02926', '#ffedbe', 'store'],
    ['文具书刊', '#802522', '#ffedbe', 'store'],
  ];
  const borders = [SOUTH.west, -41, -25, bay.left, bay.right];
  for (let i = 0; i < west.length; i++) {
    const depth = i === west.length - 1 ? bay.shops : zA;
    shop((borders[i] + borders[i + 1]) / 2, depth, borders[i + 1] - borders[i], ...west[i]);
  }
  const east = [
    ['强林书店', '#f1ecda', '#375e83', 'book'],
    ['眼 镜', '#155d74', '#fcf6e4', ''],
    ['体育用品', '#f3ece1', '#253d55', 'shut'],
    ['照相馆', '#9c4339', '#fff5e0', ''],
    ['文印', '#294d75', '#ede5d4', ''],
    ['文具店', '#44664e', '#fff8ef', 'store'],
    ['办公用品', '#775442', '#fbefd9', ''],
  ];
  shopfront(k, GATE.shop);
  for (let i = 1; i < 7; i++) shop(opening + span * (i + 0.5), frontZ, span, ...east[i]);
}
