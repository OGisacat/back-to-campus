import { staffInterior } from './staff-room.js';
import { kunming } from '../shared/campus-time.js';
import { mainStaff } from '../grounds/terrain.js';
import { deskLayout } from './desk-layout.js';
import { deskNumbers } from './desk-numbers.js';
// Furniture uses one reusable, instanced model per room type. The floor, doors,
// corridors, signs and window views are permanent parts of the main scene.
import * as T from 'three';
import { frontDesk, classroomLights, setBoard, movePanel, lessonSlide } from './period-room.js';
import { PI, TAU, half, makeKit, liveSurface, surface, noisify, pick, rand, seededLayout } from '../engine/kit.js';

// Chalk artwork, timetable and flags are immutable across room layouts.
const boards = new Map();
function blackboard(rear = false, lab = false, grade = 2) {
  const key = rear ? 'rear' : lab ? 'lab' : grade;
  if (!boards.has(key)) {
    // Loading new chalk artwork must not change the books on the next desk.
    boards.set(key, seededLayout(12100 + (rear ? 10 : lab ? 11 : grade), () => paintChalk(rear, lab, grade)));
  }
  return boards.get(key);
}
function paintChalk(rear, lab, grade) {
  return surface(1536, 476, (c, w, h) => {
    c.fillStyle = rear ? '#274b43' : '#233e38';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 227; i++) {
      c.save();
      c.translate(rand(0, w), rand(0, h));
      c.rotate(rand(-0.21, 0.21));
      c.fillStyle = pick(['#fffdea03', '#fffadc08', '#102a2a0b', '#102a2a0f']);
      c.fillRect(-178, -20, 356, rand(15, 66));
      c.restore();
    }
    c.lineCap = 'round';
    c.lineJoin = 'round';
    function text(txt, x, y, size, color = '#e5ecdc', turn = 0) {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.font = size + 'px "Kaiti SC",KaiTi,STKaiti,cursive';
      c.fillStyle = color;
      let a = 0;
      for (const v of txt) {
        c.fillText(v, a, rand(-2, 2));
        a += c.measureText(v).width * 1.06;
      }
      c.restore();
    }
    function line(a, b, color = '#d7e0cc', weight = 3) {
      c.strokeStyle = color;
      c.lineWidth = weight;
      c.beginPath();
      c.moveTo(...a);
      c.lineTo(...b);
      c.stroke();
    }
    if (rear) {
      text('春华秋实，桃李芬芳', 349, 110, 89, '#ffe9a7', -0.012);
      text('始于 1927', 582, 187, 53, '#f3ab93');
      text('读好书     交好友', 89, 304, 62, '#a9dedd', -0.019);
      text('行远路     做大事', 882, 317, 62, '#a9dedd', 0.008);
      for (let i = 0; i < 20; i++) {
        const x = i * 79 + 19,
          y = rand(358, 441);
        line([x, 476], [x - 7, y], '#9dc9a0', 4);
        c.fillStyle = pick(['#ead594', '#e7aaa0', '#e6dcc0']);
        for (let j = 0; j < 5; j++) {
          c.beginPath();
          c.arc(x - 7 + 10 * Math.sin((j * TAU) / 5), y + 10 * Math.cos((j * TAU) / 5), 6, 0, TAU);
          c.fill();
        }
      }
    } else if (lab) {
      text('实验记录', 64, 81, 61, '#f8e0a0');
      text('一、观察与记录', 73, 201, 48);
      text('二、分析数据', 70, 292, 48);
      text('三、整理器材', 71, 390, 48);
      for (let j = 0; j <= 5; j++) line([600, 55 + 69 * j], [1431, 55 + 69 * j]);
      for (let j = 0; j <= 4; j++) line([600 + 208 * j, 55], [600 + 208 * j, 400]);
      for (let [i, v] of ['次数', '第一次', '第二次', '第三次'].entries()) text(v, 643 + i * 207, 107, 39);
    } else if (grade === 1) {
      text('§ 1.2   有理数', 57, 78, 59, '#f4e3aa', -0.006);
      line([57, 99], [494, 97], '#e0d39c');
      text('一、数轴', 62, 181, 46);
      text('原点　正方向　单位长度', 67, 258, 44);
      text('二、相反数', 62, 371, 49, '#b3ded5');
      c.save();
      c.translate(236, 0);
      c.scale(0.838, 1);
      line([683, 177], [1406, 177], '#f4e3aa', 4);
      line([1386, 162], [1406, 177], '#f4e3aa');
      line([1381, 191], [1406, 177], '#f4e3aa');
      for (let i = -4; i <= 4; i++) {
        let x = 1026 + i * 75;
        line([x, 161], [x, 177]);
        text(String(i), x - (i < 0 ? 24 : 10), 224, 35);
      }
      text('A', 791, 124, 43, '#f8d78d');
      text('B', 1241, 124, 43, '#f8d78d');
      text('例   在数轴上找出 －3 和 3。', 655, 341, 42);
      text('练习    第 1、2 题', 981, 429, 34, '#f2c1a7');
      c.restore();
    } else if (grade === 3) {
      text('二次函数的图象', 63, 77, 56, '#f5dea2', -0.009);
      line([58, 95], [480, 95], '#ebd79b');
      text('y = ax²  （a ≠ 0）', 75, 209, 52);
      text('观察抛物线的开口方向', 69, 306, 42);
      text('对称轴　　顶点坐标', 71, 393, 44, '#b5ded3');
      line([780, 379], [1432, 379]);
      line([1093, 433], [1093, 46]);
      text('x', 1430, 411, 31);
      text('y', 1053, 48, 31);
      for (let n = -200; n < 200; n += 4)
        line([1093 + n, 379 - n * n * 0.0076], [1097 + n, 379 - (n + 4) ** 2 * 0.0076], '#f6d386', 4);
      text('O', 1058, 419, 33);
      text('y = x²', 1310, 97, 36, '#f6d386');
    } else {
      text('§ 2.1   勾股定理', 55, 82, 58, '#f8e2a6', -0.01);
      line([53, 101], [537, 98], '#e3daae');
      text('在 Rt△ABC 中，∠C = 90°', 62, 183, 43);
      text('AC² + BC² = AB²', 75, 272, 49, '#dfe7d6', -0.007);
      text('例   若 a = 3， b = 4， 求 c。', 63, 390, 42);
      const a = [840, 92],
        b = [1168, 363],
        d = [843, 364];
      for (const p of [
        [a, b],
        [b, d],
        [d, a],
        [
          [843, 340],
          [866, 340],
        ],
        [
          [866, 340],
          [866, 363],
        ],
      ])
        line(...p, '#e8e7cf', 4);
      for (const p of [
        ['A', 808, 84],
        ['B', 1171, 385],
        ['C', 805, 394],
        ['a', 982, 409],
        ['b', 787, 234],
        ['c', 1033, 216],
      ])
        text(...p, 40, '#f6d78c');
      line([1240, 33], [1239, 442], '#a9c4bc');
      text(kunming().m + '月' + kunming().date + '日', 1277, 99, 36, '#f8e0a0');
      text(kunming().weekday, 1288, 160, 38);
      text('值 日', 1307, 277, 37, '#eda99b');
      text('第三组', 1296, 344, 36);
    }
    noisify(c, w, h, 16);
  });
}
let dial;
function clockFace() {
  if (!dial) dial = liveSurface(256, 256);
  refreshDial();
  return dial;
}
let minuteStamp = -1;
function refreshDial() {
  const time = Math.floor(Date.now() / 60000);
  if (!dial || minuteStamp === time) return;
  minuteStamp = time;
  const { hour, minute } = kunming();
  const c = dial.image.getContext('2d');
  c.save();
  c.clearRect(0, 0, 256, 256);
  c.translate(128, 128);
  c.fillStyle = '#faf8e6';
  c.strokeStyle = '#4a453b';
  c.lineWidth = 12;
  c.beginPath();
  c.arc(0, 0, 120, 0, TAU);
  c.fill();
  c.stroke();
  c.fillStyle = '#2d302f';
  c.font = 'bold 22px Arial';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) c.fillText(String(i), 94 * Math.sin((i * PI) / 6), -94 * Math.cos((i * PI) / 6));
  for (const [a, b] of [
    [(TAU * minute) / 60, 78],
    [(TAU * ((hour % 12) + minute / 60)) / 12, 55],
  ]) {
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(b * Math.sin(a), -b * Math.cos(a));
    c.lineWidth = 7;
    c.stroke();
  }
  c.fillStyle = '#ac4e3c';
  c.beginPath();
  c.arc(0, 0, 6, 0, TAU);
  c.fill();
  c.restore();
  dial.needsUpdate = true;
}
let flagMap, timetable;
function redFlag() {
  return flagMap ??= surface(384, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ce3128';
    ctx.fillRect(0, 0, w, h);
    const star = (x, y, r, a = 0) => {
      ctx.fillStyle = '#ffdd58';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const t = a + (i * PI) / 5,
          rr = i % 2 ? r * 0.382 : r;
        ctx.lineTo(x + Math.sin(t) * rr, y - Math.cos(t) * rr);
      }
      ctx.closePath();
      ctx.fill();
    };
    star(64, 64, 38);
    for (const [x, y] of [
      [128, 26],
      [154, 51],
      [154, 90],
      [128, 115],
    ])
      star(x, y, 12.8, Math.atan2(64 - x, y - 64));
  });
}
function paper() {
  return timetable ??= surface(272, 394, (g, w, h) => {
    g.fillStyle = '#fbf8e9';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#962e2b';
    g.font = 'bold 25px sans-serif';
    g.textAlign = 'center';
    g.fillText('课程表', w / 2, 37);
    g.fillStyle = '#55534c';
    g.font = '16px sans-serif';
    const subjects = ['语文', '数学', '英语', '体育', '美术', '地理', '历史', '自习'];
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 9; j++) {
        const x = 10 + i * 42,
          y = 62 + 34 * j;
        g.strokeStyle = '#8a9c99';
        g.strokeRect(x, y, 42, 34);
        g.fillText(
          i === 0 ? (j ? String(j) : '周') : j ? subjects[(i * 3 + j) % subjects.length] : '一二三四五'[i - 1],
          x + 21,
          y + 23,
        );
      }
  });
}

function makeRoom(kit, kind, variant, depth, green, cornerOffice, plan=deskLayout(depth), end=0) {
  const {desk:deskX,bench:benchX,rows:seatRows}=plan;
  const group = new T.Group(),
    k = makeKit(group, kit);
  const { box, mat, put, board, stick, contact, local } = k;
  const ivory = 0xe4dec5,
    metal = green ? 0x344b45 : kind === 'class' ? 0x8ca99f : 0x5d716e,
    warm = 0xb57842;
  const prop = (x, y, z, w, h, d, c, m = mat.base, r = 0) => put('box', x, y, z, w, h, d, c, m, r, false);
  const stand = (x, z, sy, w, d, c) => {
    for (const s of [-1, 1])
      for (const j of [-1, 1]) prop(x + (s * w) / 2, sy / 2, z + (j * d) / 2, 0.033, sy, 0.033, c);
  };
  function notebook(x, y, z, rotation = 0, width = 0.173, length = 0.246) {
    const bookColor = pick([0x7c9e8b, 0x999ac1, 0x7792b1, 0xd8775c, 0xdbb045, 0xf2e6ca]);
    local(x, y, z, rotation, () => {
      prop(0, 0.018, 0, width, 0.036, length, 0xefdfbd);
      prop(0, 0.039, 0, width + 0.008, 0.006, length + 0.009, bookColor);
      prop(0.025, 0.043, -0.013, width * 0.35, 0.003, length * 0.54, 0xebeadc);
      prop(0, 0.018, -length / 2, width, 0.039, 0.012, bookColor);
    });
  }
  function books(x, y, z, n = 4) {
    for (let i = 0; i < n; i++)
      notebook(x + rand(-0.017, 0.017), y + i * 0.044, z + rand(-0.023, 0.023), rand(-0.055, 0.055));
  }
  function chair(x, z, rot = 0, scale = 1) {
    local(x, 0, z, rot, () => {
      const w = 0.37 * scale;
      stand(0, 0, 0.413, 0.292, w * 0.81, metal);
      prop(0, 0.44, 0, 0.358, green ? 0.038 : 0.061, w, green ? 0x316753 : 0xbc874c);
      if (green) {
        for (const sign of [-1, 1]) prop(0.014, 0.298, sign * w * 0.407, 0.319, 0.027, 0.026, metal);
        prop(0.16, 0.618, 0, 0.045, 0.042, w, 0x3a6557);
      }
      for (const sign of [-1, 1]) prop(0.152, 0.611, sign * w * 0.38, 0.027, 0.432, 0.03, metal);
      prop(0.16, 0.771, 0, 0.045, 0.173, w, green ? 0x2c5e4c : 0xb4844e);
      prop(0.16, 0.744, 0.001, 0.051, 0.012, w * 0.902, green ? 0x3e7a62 : 0x976036);
    });
  }
  function curtain() {
    const deep = variant ? 0x547998 : 0x4f7199;
    prop(0, 3.25, -2.847, 8.072+2*end, 0.04, 0.046, 0x918979);
    for (const x of [-3.75-end, -0.36, 0.14, 3.26+end]) {
      const count = variant && x < 0 ? 10 : 6;
      for (let i = 0; i < count; i++) {
        let z = -2.833 + Math.cos(i * 2.26) * 0.034;
        const width = 0.105;
        for (let j = 0; j < 2; j++) {
          const t = (i - 2.5) * 0.075,
            xx = x + t;
          put(
            'box',
            xx,
            2.596 - 1.254 * j,
            z,
            width,
            1.283 + 0.027 * Math.sin(i),
            0.041,
            i % 2 === 1 ? deep : 0x7999b5,
            mat.base,
            [0.024 * j, i % 2 === 1 ? -0.66 : 0.66, (i - 2.5) * 0.021 * (j ? 1 : -1)],
            false,
          );
        }
      }
      prop(x, 1.967, -2.742, 0.413, 0.079, 0.101, 0x3e566f);
    }
  }
  function classBoards(lab) {
    const chalk = blackboard(false, lab, variant || 2);
    for (const s of [-1, 1]) {
      const front = s === -1;
      local(3.981 * s, 0, 0, -s * half, () => {
        prop(0, 1.59, 0, 4.41, 1.433, 0.135, 0x747069);
        board(0, 1.59, 0.077, 4.29, 1.335, front ? chalk : blackboard(true));
        prop(0, 0.857, 0.065, 4.516, 0.06, 0.198, 0xc8c4b5);
        for (const e of [-1, 1]) {
          prop(0, 1.59 + 0.701 * e, 0.062, 4.49, 0.034, 0.065, 0xa09e90);
          prop(e * 2.175, 1.59, 0.062, 0.034, 1.421, 0.065, 0xaaa8a2);
        }
        if (front) {
          prop(-0.877, 0.919, 0.089, 0.206, 0.079, 0.089, 0x996238);
          for (let i = 0; i < 5; i++)
            prop(
              -0.53 + i * 0.23,
              0.902,
              0.13,
              0.093,
              0.025,
              0.025,
              i % 3 ? 0xf2ebe0 : 0xf3cca5,
              mat.base,
              i * 0.37,
            );
          prop(0, 2.826, -0.013, 1.045, 0.717, 0.067, 0x9c793e);
          board(0, 2.827, 0.038, 0.997, 0.664, redFlag());
          board(2.581, 2.449, 0.032, 0.415, 0.415, clockFace());
          prop(-2.446, 2.589, 0.043, 0.334, 0.533, 0.218, 0x574733);
          for (let h = 0; h < 8; h++) prop(-2.446, 2.438 + h * 0.045, 0.161, 0.267, 0.022, 0.016, 0x34322f);
        } else {
          board(-2.456, 1.643, 0.07, 0.393, 0.594, paper());
          for (let j = 0; j < 4; j++) {
            prop(2.489, 1.026 + 0.367 * j, 0.085, 0.373, 0.269, 0.013, j % 2 ? 0xe8ab9e : 0xe0df99);
          }
        }
      });
    }
    prop(-3.653, 0.048, 0, 0.79, 0.096, 4.72, 0xab855e);
    prop(-3.676, 0.562, 0, 0.512, 1.022, 1.43, 0xa77748);
    prop(-3.647, 1.111, 0, 0.672, 0.079, 1.548, 0xc49561);
    prop(-3.391, 0.758, 0, 0.026, 0.447, 0.874, 0x91603a);
    books(-3.69, 1.148, 0.321, 4);
    prop(-3.58, 1.19, -0.37, 0.319, 0.057, 0.418, 0xf2eada);
    prop(-3.533, 1.227, -0.347, 0.203, 0.013, 0.018, 0x3d505b, mat.base, 0.38);
    prop(-2.603, 3.33, -0.711, 0.089, 0.52, 0.092, 0x948e80);
    prop(-2.592, 3.054, -0.711, 0.399, 0.135, 0.494, 0xf1ede3);
    prop(-2.795, 3.054, -0.579, 0.035, 0.072, 0.107, 0x565b68);
  }
  // A desk's front apron is also the backrest for the preceding pair.
  // The board end starts with just a desk. The window-side and aisle-side
  // legs carry the bench on each following frame, ending in a free bench.
  function furnitureRow(row,z,span,j) {
    const first=row===0, last=row===seatRows;
    const x=deskX(row), seat=benchX(row-1), edge=span/2-.024;
    const paint=green?[0x20513f,0x205340,0x275945,0x225147][(row+j*3)%4]:0xd8bb89;
    const frame=green?0xa47145:0x79918f, trim=green?0x143e33:0x977142;
    const foot=green?0x343f39:0x637977;
    const back=last?seat+.178:x-.213;
    if(!last){
      prop(x,.749,z,.447,.039,span,paint);
      prop(x,.724,z,.438,.012,span-.006,trim);
      prop(x,.534,z,.405,.033,span-.042,green?0x153d33:0x936238);
      prop(x+.187,.553,z,.021,.035,span-.03,trim);
      prop(x,.625,z,.388,.172,.018,frame);
      prop(x-.158,.206,z,.049,.046,span-.06,foot);
      for(const s of [-1,1]){
        const end=z+s*edge;
        prop(x,.622,end,.403,.202,.044,frame);
        for(const t of [-1,1]){
          prop(x+t*.163,.378,end,.04,.705,.043,frame);
          prop(x+t*.163,.04,end,.045,.073,.047,foot);
          prop(x+t*.162,.695,end+s*.024,.016,.016,.01,0xd5cca1);
        }
      }
    }
    // One board serves both sides. The rear row gets a narrow cap because
    // there is no desktop behind it.
    prop(back,last?.679:.618,z,.031,last?.217:.204,span-.025,paint);
    if(last)prop(back,.795,z,.049,.024,span-.012,trim);
    if(!first){
      const rear=last?back:x-.163;
      const front=seat-.125;
      prop(seat,.441,z,.338,.039,span-.03,paint);
      prop(seat-.166,.437,z,.012,.034,span-.035,trim);
      prop(seat,.387,z,.044,.055,span-.064,foot);
      for(const s of [-1,1]){
        const end=z+edge*s;
        // One continuous welded side channel under the seat and into the
        // next desktop. No independent chair legs between those rows.
        const from=front-.027, to=last?back+.021:x+.181;
        prop((from+to)/2,.038,end,to-from,.055,.042,foot);
        prop((front+rear)/2,.402,end,rear-front+.034,.045,.04,foot);
        prop(front,.225,end,.038,.378,.042,foot);
        if(last)prop(back,.411,end,.044,.759,.043,foot);
        else prop((back+rear)/2,.544,end,rear-back+.041,.061,.04,frame);
        prop(back+.033,.673,end+s*.02,.018,.017,.009,0xb7b3a5);
      }
    }
    const from=first?x-.247:seat-.191, to=last?back+.04:x+.215;
    contact((from+to)/2,z,to-from,span+.067,.023);
  }
  function desks() {
    const zs=plan.seats.slice().reverse(), pairs=plan.pairs;
    if(!green) deskNumbers(group,plan);
    for(let i=0;i<=seatRows;i++) {
      for(const [j,[a,b]] of pairs.entries()) furnitureRow(i,(a+b)/2,plan.span,j);
      if(i===seatRows) break;
      const x=deskX(i);
      for (let j = 0; j < zs.length; j++) {
        const z = zs[j];
        // Leave the continuous painted surface visible between pairs.
        if(green && rand()<.66)continue;
        if (rand() < 0.374) {
          const s = j % 2 ? 1 : -1;
          const n = Math.floor(rand(1, 4));
          books(x - 0.067, 0.78, z + 0.132 * s, n);
          if (i !== 0 && rand() < 0.64) {
            prop(x + 0.044, 0.791, z - 0.119 * s, 0.208, 0.025, 0.232, 0xf2ebdf);
            prop(x + 0.067, 0.809, z - 0.135 * s, 0.146, 0.01, 0.013, 0x243e4a, mat.base, rand(-0.33, 0.33));
          }
        } else if (rand() < 0.82) {
          prop(x + 0.025, 0.784, z, 0.24, 0.015, 0.32, 0xf7e8ce, mat.base, 0.023);
          prop(x + 0.027, 0.795, z, 0.225, 0.006, 0.007, 0xb1a286);
          prop(x - 0.127, 0.816, z + 0.048, 0.048, 0.074, 0.172, pick([0xb26545, 0x688092, 0x515a60]));
        }
        if (rand() < 0.132) {
          const col = pick([0x8bb4c5, 0x567983, 0xd99882, 0x84a486]);
          const dz = (j % 2 ? 1 : -1) * 0.191;
          put('cyl', x - 0.134, 0.906, z + dz, 0.076, 0.238, 0.076, col, mat.base, 0, false);
          put('cyl', x - 0.134, 1.034, z + dz, 0.081, 0.024, 0.081, 0xe7e8da, mat.base, 0, false);
        }
        // Hooks sit at the end of a double desk. A satchel tucks under
        // the top instead of intersecting the next row's shared backrest.
        if (j%2===0 && rand() < .24) {
          const c = pick([0x405276, 0x5a5553, 0xb04c41, 0x5b8880]);
          const side=z-(plan.era==='later'?.255:.295);
          prop(x+.015,.386,side,.249,.342,.069,c);
          prop(x+.019,.351,side-.045,.179,.153,.027,0x404c5c);
          for (const t of [-1,1]) prop(x+t*.068,.594,side,.02,.094,.022,0x373b40);
        }
      }
    }
  }
  function lab() {
    for (let i = -1; i <= 1; i++)
      for (let side of [-1, 1]) {
        const x = i * 1.567,
          z = side * 1.534;
        prop(x, 0.446, z, 0.743, 0.893, 1.75, 0xb3bbbd);
        prop(x, 0.911, z, 0.871, 0.074, 1.844, 0x425d61);
        prop(x + 0.38, 0.481, z, 0.027, 0.63, 1.54, 0x668991);
        prop(x - 0.199, 0.956, z, 0.319, 0.014, 0.371, 0x1a3035);
        prop(x - 0.311, 1.084, z, 0.025, 0.233, 0.026, 0xb7b3a7);
        prop(x - 0.222, 1.199, z, 0.205, 0.032, 0.033, 0xb7b3a7);
        for (let j of [-1, 1]) {
          prop(x - 0.137, 0.993, z + 0.443 * j, 0.233, 0.092, 0.264, ivory);
          chair(x + 0.553, z + 0.51 * j);
        }
        contact(x, z, 2.2, 2.98, 0.028);
      }
  }
  function screen(auditorium = false) {
    const t = surface(824, 456, (c, w, h) => {
      c.fillStyle = auditorium ? '#fff2d6' : '#e1ecf0';
      c.fillRect(0, 0, w, h);
      c.fillStyle = auditorium ? '#932b20' : '#316272';
      c.fillRect(0, 0, w, 17);
      c.textAlign = 'center';
      c.font = 'bold 67px "Songti SC",serif';
      c.fillText(auditorium ? '读好书　交好友' : '云南大学附属中学', w / 2, 201);
      c.font = '32px "Songti SC",serif';
      c.fillText(auditorium ? '读 书 交 流 会' : '诚　正　敏　毅', w / 2, 283);
      c.fillStyle = '#bc875a';
      c.fillRect(w / 2 - 100, 328, 200, 3);
    });
    board(-3.889, 1.977, 0, 3.44, 1.9, new T.MeshBasicMaterial({ map: t }), half);
    prop(-3.909, 1.977, 0, 0.036, 1.994, 3.55, 0x222923);
    prop(-3.88, 3.034, 0, 0.097, 0.114, 3.848, 0x303739);
  }
  function lecture(auditorium) {
    if (!auditorium) {
      // The lecture screen covers a clean board, not a second lesson.
      prop(-3.946,1.758,0,.016,1.39,5.09,0x25423a);
      prop(-3.977, 1.761, 0, 0.054, 1.498, 5.17, metal);
    } else {
      for (let side of [-1, 1])
        for (let i = 0; i < 10; i++) {
          prop(
            -3.862 + (i % 2) * 0.069,
            1.77,
            side * (1.82 + i * 0.077),
            0.176,
            3.26,
            0.122,
            i % 2 ? 0xa33727 : 0x7c2226,
          );
        }
    }
    screen(auditorium);
    prop(-3.619, 0.091, 0, 0.882, 0.181, 5.06, 0xc8b694);
    prop(-3.59, 0.59, 0.537, 0.425, 0.921, 0.803, 0x75654e);
    prop(-3.573, 1.124, 0.538, 0.55, 0.184, 0.968, ivory);
    for (let i = 0; i < 6; i++) {
      const x = -2.105 + 0.805 * i,
        y = 0.126 * i + 0.035;
      for (const s of [-1, 1]) {
        const z = s * 1.56;
        prop(x + 0.125, y / 2, z, 0.805, y, 1.986, 0xc6b59c, mat.granite);
        if (!auditorium) {
          prop(x, y + 0.78, z, 0.331, 0.045, 1.899, 0xcd9c70);
          prop(x - 0.144, y + 0.541, z, 0.047, 0.443, 1.87, 0xbf916b);
        }
        for (let j = -1; j <= 1; j++) {
          const a = z + j * 0.601;
          if (!auditorium) prop(x, y + 0.414, a - 0.285, 0.216, 0.818, 0.048, 0x949996);
          const cushion = auditorium ? 0x9a2d2b : 0xab7550;
          prop(x + 0.328, y + 0.491, a, 0.37, 0.12, 0.546, cushion);
          prop(x + 0.524, y + 0.701, a, 0.075, 0.412, 0.502, cushion);
          prop(x + 0.294, y + 0.239, a, 0.094, 0.478, 0.087, metal);
          if (auditorium) prop(x + 0.326, y + 0.66, a + 0.272, 0.383, 0.077, 0.046, 0x643b23);
        }
      }
    }
  }
  function meeting() {
    screen();
    for (let s of [-1, 1]) {
      prop(0, 0.792, s * 1.293, 4.581, 0.086, 0.835, 0x8e5337);
      prop(0, 0.401, s * 1.028, 4.311, 0.801, 0.063, 0x713820);
      for (let j = -3; j <= 3; j++) {
        const x = j * 0.632;
        prop(x, 0.852, s * 1.379, 0.333, 0.029, 0.259, 0xf5f1de);
        prop(x, 0.872, s * 1.297, 0.213, 0.01, 0.011, 0x293842);
        prop(x, 0.47, s * 1.98, 0.543, 0.103, 0.47, 0x8c9e8f);
        prop(x, 0.767, s * 2.21, 0.515, 0.57, 0.068, 0x8da69a);
        stand(x, s * 1.986, 0.444, 0.41, 0.339, 0x815332);
        for (let f of [-1, 1]) prop(x + 0.236 * f, 0.691, s * 1.984, 0.04, 0.056, 0.424, 0x825336);
      }
    }
  }
  function other() {
    const library = kind === 'reading';
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        const x = i * 1.31,
          z = j * 1.55;
        const color = 0xa67747;
        prop(x, 0.746, z, 1.84, 0.084, 0.763, color);
        stand(x, z, 0.742, 1.67, 0.62, metal);
        for (let s of [-1, 1]) {
          chair(x + s * 0.476, z + 0.563 * j, half * -j);
          if (library) chair(x + s * 0.476, z - 0.563 * j, half * j);
          books(x + s * 0.406, 0.79, z, 2 + Math.floor(rand(0, 5)));
        }
        if (!library) {
          prop(x, 0.816, z, 0.415, 0.043, 0.224, 0x403b35);
          prop(x, 0.892, z, 0.067, 0.156, 0.066, 0x4b4743);
          prop(x, 1.045, z, 0.509, 0.334, 0.067, 0x373c3f);
          prop(x, 1.045, z + 0.032 * j, 0.483, 0.31, 0.011, 0x759cce);
        }
        contact(x, z, 3.1, 2.42, 0.021);
      }
    {
      for (let s of [-1, 1]) {
        let x = 3.937 * s;
        prop(x, 1.24, 0, 0.311, 2.48, 4.78, 0x785842);
        for (let j = 0; j < 6; j++) {
          prop(x, 0.09 + j * 0.4, 0, 0.374, 0.052, 4.736, 0xad8d66);
          for (let i = 0; i < 52; i++) {
            const h = rand(0.197, 0.337);
            prop(
              x - 0.143 * s,
              0.119 + j * 0.4 + h / 2,
              -2.266 + 0.089 * i,
              0.083,
              h,
              0.078,
              library
                ? pick([0x99785b, 0xd2c3af, 0x446b81, 0x7f4737, 0xb79e6c, 0x799477])
                : pick([0x698899, 0x5e849c, 0x40728a, 0xf4ecd3]),
            );
          }
        }
      }
    }
  }
  if (kind === 'class' || kind === 'lab') {
    if (kind === 'lab') classBoards(true);
    else {
      frontDesk(k, group, variant, blackboard(false, false, variant), paper, clockFace, end);
      classroomLights(k, depth, end);
      // A low class book exchange next to the window, away from the doors.
      if (depth >= 6.26) {
        const z = depth * 0.5 - 0.244;
        local(-2.761-end, 0, z, 0, () => {
          prop(0, 0.496, 0.209, 1.027, 0.964, 0.044, 0x98775b);
          for (const t of [-1, 1]) prop(t * 0.513, 0.518, 0, 0.048, 1.03, 0.443, 0xbf9868);
          for (let i = 0; i < 4; i++) {
            const y = 0.064 + 0.315 * i;
            prop(0, y, 0, 1.073, 0.036, 0.453, 0xcca578);
            if (i === 3) break;
            for (let j = 0; j < 13; j++) {
              const ht = 0.196 + ((i * 17 + j * 3) % 7) * 0.014;
              const x = -0.441 + j * 0.067;
              prop(
                x,
                y + ht * 0.5 + 0.022,
                0.014,
                0.062,
                ht,
                0.281,
                [0x77929f, 0x994344, 0xe2cea5, 0x447a67, 0xa4ae6a, 0xad8056][(i + j) % 6],
              );
              prop(x, y + ht * 0.55, -0.13, 0.048, 0.022, 0.009, 0xf5dfb6);
            }
          }
        });
      }
      local(3.989+end, 0, 0, -half, () => {
        prop(0, 1.734, 0.015, 4.492, 1.438, 0.097, 0x867455);
        board(0, 1.737, 0.073, 4.388, 1.346, blackboard(true));
        prop(0, 1.002, 0.069, 4.546, 0.051, 0.171, 0xc8ba97);
        board(-2.438, 1.895, 0.08, 0.366, 0.516, paper());
        for (let j = 0; j < 9; j++) {
          let x = (j - 4) * 0.481;
          prop(x, 2.81, 0.026, 0.424, 0.343, 0.021, j % 3 === 0 ? 0xeac373 : 0xe9a866);
          prop(x, 2.867, 0.04, 0.337, 0.024, 0.012, 0xa33e2c);
          prop(x, 2.812, 0.04, 0.301, 0.012, 0.012, 0x9b6048);
        }
        board(2.516, 2.368, 0.091, 0.405, 0.405, clockFace());
      });
    }
    if (kind === 'class') desks();
    else lab();
  } else if (kind === 'meeting') meeting();
  else if (kind === 'lecture' || kind === 'auditorium') lecture(kind === 'auditorium');
  else if (kind === 'office') staffInterior(k,depth,cornerOffice);
  else other();
  if (kind === 'class') {
    local(0, 0, (depth - 6.3) * 0.5, PI, curtain);
    if (depth > 8.35) {
      for (let s of [-1, 1]) {
        const z = s * (depth * 0.5 - 0.96);
        prop(-3.59, 0.543, z, 0.542, 1.072, 1.15, 0xb8ae8a);
        prop(-3.59, 1.102, z, 0.61, 0.069, 1.207, 0xe0c797);
        prop(-3.302, 0.638, z, 0.064, 0.671, 1.05, 0xd2c29b);
        prop(-3.27, 0.638, z, 0.033, 0.669, 0.023, 0x81745f);
        for (let j = -1; j <= 1; j++) books(-3.592, 1.139, z + j * 0.297, 3 + Math.abs(j));
      }
    }
  } else if (kind !== 'office') curtain();
  k.bake();
  // The sun shadow map is static. Moving models use contact shadows.
  for (const child of group.children) {
    child.castShadow = false;
    child.receiveShadow = true;
  }
  return group;
}

export function roomLife(kit) {
  const pool = new Map();
  const current = [];
  const screens = new Map(), spare = [];
  let lastX = Infinity,
    lastZ = Infinity,
    lastY = Infinity;
  return (p, dt) => {
    refreshDial();
    for (const m of current) if (m.livePanel) movePanel(m, m.room, dt);
    if (!kit.refreshRooms && Math.abs(lastX - p.x) + Math.abs(lastZ - p.z) + Math.abs(lastY - p.y) < 0.34) return;
    kit.refreshRooms = false;
    lastX = p.x;
    lastZ = p.z;
    lastY = p.y;
    for (const a of current) a.visible = false;
    current.length = 0;
    const near = [];
    for (const a of kit.rooms) {
      if (p.y < a.y - 0.51 || p.y > a.y + a.block.step + 0.48) continue;
      const dx = Math.max(0, Math.abs(a.x - p.x) - a.w / 2),
        dz = Math.max(0, Math.abs(a.z - p.z) - a.d / 2);
      const distance = dx * dx + dz * dz;
      if (distance < 112)
        near.push({ a, distance });
    }
    near.sort((x, y) => x.distance - y.distance);
    // Keep the same model and slide when two neighbouring rooms swap
    // distance order. Reuse at most five display canvases across all wings.
    const wanted = near.slice(0,5);
    // Never show seated people when the corresponding furniture is pooled out.
    kit.activeMinOffice = wanted.find(({a}) => mainStaff(a) && a.floor===3)?.a;
    for (const [room, screen] of screens) {
      if (wanted.some(({a}) => a === room)) continue;
      screens.delete(room);
      spare.push(screen);
    }
    for (const { a } of wanted) {
      const variant = a.kind === 'class' ? Math.floor(a.code / 100) || 2 : 0;
      const green = a.kind === 'class' && kit.greenDesks !== false;
      const cornerOffice = a.kind==='office' && a.block.key==='mn';
      const end = a.endSpace / a.furnitureScale;
      const key = (end ? 'extended-'+end.toFixed(3)+'-' : '') + (a.desks?.era||'') +
        (cornerOffice?'min-':green ? 'green-' : '') + a.kind + '-' + variant + ((a.kind === 'class'||a.kind==='office') ? '-' + a.depth.toFixed(2) : '');
      if (!pool.has(key)) pool.set(key, []);
      const models = pool.get(key);
      let m = models.find((t) => !t.visible && t.room === a) ||
        models.find((t) => !t.visible && !wanted.some(({a}) => a === t.room)) ||
        models.find((t) => !t.visible);
      if (!m) {
        m = models.length ? models[0].clone() :
          seededLayout(192710 + variant * 10000 + Math.round(a.depth * 100), () =>
            makeRoom(kit, a.kind, variant, a.depth, green, cornerOffice, a.desks, end));
        models.push(m);
        kit.scene.add(m);
      }
      m.visible = true;
      m.position.set(a.x, a.y + (a.floor === 1 ? 0.037 : 0), a.z);
      // clone() can represent a half-turn with X and Z both at ±π.
      // Reset all three axes so revisiting a pooled room cannot swap
      // the teacher's board and the back wall.
      m.rotation.set(0, a.angle + (a.kind === 'class' ? PI : 0), 0);
      if (a.kind === 'class') {
        m.room = a;
        const screen = lessonSlide(a.label, screens.get(a) || spare.pop());
        screens.set(a, screen);
        setBoard(m, a, screen);
      }
      m.scale.set(a.furnitureScale, Math.min(1, a.block.step / 3.8), a.kind === 'class'||a.kind==='office' ? 1 : a.depth / 6.3);
      current.push(m);
    }
  };
}
