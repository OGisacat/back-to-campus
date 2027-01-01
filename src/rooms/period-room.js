// The 2014 school photos show the window on the students' left, light desks
// with painted tubular frames and a green sliding board beside a recessed
// display. All writing, slides and surface patterns here are original.
import * as T from 'three';
import { half, PI, TAU, pick, rand, liveSurface, surface, noisify, paintMat } from '../engine/kit.js';
function motto(style = 0) {
  if (style === 1)
    return surface(1200, 146, (c, w, h) => {
      c.fillStyle = '#a1271e';
      c.fillRect(71, 10, 447, 126);
      c.fillRect(682, 10, 447, 126);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold 98px "Kaiti SC",serif';
      c.fillStyle = '#fcf4dd';
      c.fillText('读好书', 292, 77);
      c.fillText('交好友', 904, 77);
    });
  if (style === 2)
    return surface(1400, 126, (c, w, h) => {
      c.fillStyle = '#fff8e9';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#223e73';
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.font = 'bold 100px "Songti SC",serif';
      c.fillText('为 中 华 崛 起 而 读 书', w * 0.5, h * 0.53, 1310);
    });
  return surface(1400, 126, (c, w, h) => {
    c.fillStyle = '#fbf7ed';
    c.fillRect(0, 0, w, h);
    c.font = 'bold 91px "Songti SC","STKaiti",serif';
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.fillStyle = '#ac2923';
    c.fillText('细节决定成败', 336, 65, 605);
    c.fillText('态度决定一切', 1068, 65, 605);
    noisify(c, w, h, 6);
  });
}
const mottos = new Map();
function header(style, w, h, y, name, rail) {
  if (!mottos.has(style)) mottos.set(style, new T.MeshLambertMaterial({ map: motto(style), alphaTest: 0.33 }));
  const sign = new T.Mesh(new T.PlaneGeometry(w, h), mottos.get(style));
  sign.position.set(0, y, 0.033);
  sign.name = name;
  rail.add(sign);
}
let pennantMap;
function pennant() {
  return pennantMap ??= surface(250, 360, (c, w, h) => {
    c.beginPath();
    c.moveTo(5, 5);
    c.lineTo(245, 5);
    c.lineTo(125, 351);
    c.closePath();
    c.strokeStyle = '#f7c74b';
    c.lineWidth = 14;
    c.stroke();
    c.fillStyle = '#be2924';
    c.fill();
    c.fillStyle = '#ffdf6e';
    c.textAlign = 'center';
    c.font = 'bold 32px serif';
    c.fillText('文明班级', 125, 52);
    c.fillText('流', 125, 111);
    c.fillText('动', 125, 155);
    c.fillText('旗', 125, 200);
  });
}
export function lessonSlide(label, previous) {
  const slide = previous || liveSurface(688, 432);
  if (slide.name === label) return slide;
  const {width:w, height:h} = slide.image;
  const c = slide.image.getContext('2d');
  c.save();
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#c2d9e7');
  g.addColorStop(0.65, '#fff8e3');
  g.addColorStop(1, '#ffc785');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2; i++) {
    c.fillStyle = i ? '#587785' : '#94aeb0';
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 22)
      c.lineTo(x, 378 + i * 27 - 23 * Math.sin(x * 0.019 + i) - 14 * Math.cos(x * 0.046 + i * 3));
    c.lineTo(w, h);
    c.closePath();
    c.fill();
  }
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.fillStyle = '#ab3525';
  c.font = '80px "Brush","STKaiti",serif';
  c.fillText('云大附中', w / 2, 99);
  c.fillStyle = '#992a1d';
  c.font = 'bold 67px "Songti SC",serif';
  c.fillText(label, w / 2, 215, 605);
  c.font = '500 33px "Songti SC",serif';
  c.fillStyle = '#384b59';
  c.fillText('一二一校区　·　主题班会', w / 2, 304);
  c.restore();
  slide.name = label;
  slide.needsUpdate = true;
  return slide;
}
// A separate mobile panel runs on two horizontal rails. Its position is
// per room. Reassigning an instanced furniture set never transfers a label.
export function frontDesk(k, group, grade, chalk, poster, clock, end=0) {
  const { box, put, stick, local, mat, board } = k;
  const prop = (x, y, z, w, h, d, color, m = mat.base) => box(x, y, z, w, h, d, color, m, false);
  const gold = 0xb59b63;
  const panelW = 2.16,
    boardH = 1.325;
  local(-3.99-end, 0, 0, half, () => {
    prop(0, 1.903, 0, 4.515, 1.503, 0.108, 0x474a3e);
    // Board backing, right-hand display bezel and long chalk ledge.
    prop(-1.08, 1.904, 0.047, 2.222, 1.38, 0.038, 0x193e38);
    const halfTex = chalk.clone();
    halfTex.repeat.x = 0.5;
    halfTex.needsUpdate = true;
    board(-1.08, 1.904, 0.079, panelW, boardH, halfTex);
    prop(1.047, 1.898, 0.076, 2.045, 1.334, 0.076, 0x182121);
    prop(0.014, 1.918, 0.101, 0.038, 1.407, 0.056, 0x151e1d);
    prop(2.156, 1.914, 0.073, 0.126, 1.342, 0.086, 0x244840);
    prop(1.987, 1.289, 0.13, 0.038, 0.012, 0.012, 0x8fc677);
    for (const sign of [-1, 1]) {
      prop(0, 1.904 + 0.728 * sign, 0.116, 4.52, 0.067, 0.204, gold);
      prop(sign * 2.236, 1.904, 0.091, 0.062, 1.515, 0.169, gold);
      prop(0, 1.904 + sign * 0.686, 0.132, 4.38, 0.019, 0.139, 0x635a47);
      prop(sign * 2.123, 2.808, 0.104, 0.317, 0.212, 0.204, 0x282e2e);
      for (let j = 0; j < 9; j++) prop(sign * 2.123, 2.731 + j * 0.019, 0.21, 0.266, 0.009, 0.015, 0x121a1e);
    }
    prop(0, 1.106, 0.136, 4.55, 0.067, 0.276, 0xc1bfaf);
    prop(-1.689, 1.165, 0.186, 0.203, 0.061, 0.092, 0x955638);
    for (let j = 0; j < 5; j++)
      prop(
        -0.957 + j * 0.164,
        1.158,
        0.184,
        0.102,
        0.021,
        0.021,
        [0xfff3d6, 0xa4dffa, 0xffcc6b, 0xfffcca, 0xffebce][j],
      );

    prop(0, 2.934, 0.066, 0.308, 0.493, 0.199, 0xb2b5af);
    for (let i = 0; i < 10; i++) prop(0, 2.802 + i * 0.033, 0.17, 0.258, 0.012, 0.015, 0x767c79);
    board(-2.704, 2.44, 0.072, 0.42, 0.42, clock());
    board(2.518, 1.998, 0.051, 0.384, 0.526, pennant());
    prop(2.51, 2.294, 0.038, 0.435, 0.024, 0.027, 0x8f6643);
    // Low stone riser, cream console with a beech edge, sliding equipment rack.
    prop(0, 0.078, 0.439, 4.958, 0.156, 0.916, 0x999788, mat.granite);
    prop(0, 0.149, 0.451, 4.987, 0.041, 0.946, 0xd0c7a8, mat.granite);
    prop(-0.035, 0.574, 0.65, 1.415, 0.843, 0.498, 0xd7d4bd);
    prop(-0.031, 1.037, 0.648, 1.594, 0.099, 0.704, 0x9f6430);
    prop(-0.031, 1.095, 0.649, 1.536, 0.034, 0.65, 0xd4a368);
    prop(-0.035, 0.263, 0.904, 1.418, 0.141, 0.045, 0x92958d);
    for (let j = 0; j < 9; j++) prop(0.449, 0.517 + j * 0.032, 0.902, 0.377, 0.011, 0.017, 0x899293);
    prop(-0.232, 0.64, 0.913, 0.785, 0.53, 0.027, 0xdedbcb);
    prop(0.145, 0.654, 0.94, 0.038, 0.141, 0.04, 0x75746b);
    prop(0.156, 1.128, 0.578, 0.449, 0.029, 0.307, 0xf2eee1);
    prop(0.167, 1.147, 0.577, 0.009, 0.005, 0.306, 0xb3a78a);
    prop(0.203, 1.16, 0.583, 0.163, 0.009, 0.011, 0x395348);
    // Cabinet and classroom globe by the window, away from the front door.
    prop(-2.587, 0.475, 0.463, 0.694, 0.95, 0.599, 0xb39f79);
    prop(-2.591, 0.964, 0.455, 0.745, 0.051, 0.63, 0xd8c7a3);
    prop(-2.576, 1.021, 0.447, 0.306, 0.071, 0.164, 0x524a35);
    put('ball2', -2.564, 1.305, 0.465, 0.218, 0.218, 0.218, 0x619bab, mat.base, 0, false);
    for (let i = 0; i < 19; i++) {
      const angle = i * 2.107,
        ty = 0.15 * Math.cos(i * 2.2),
        r = Math.sqrt(0.218 * 0.218 - ty * ty);
      put(
        'ball',
        -2.564 + r * Math.sin(angle),
        1.305 + ty,
        0.465 + r * Math.cos(angle),
        0.057,
        0.049,
        0.046,
        pick([0x96a667, 0x99bc77, 0xd2b875]),
        mat.base,
        i,
        false,
      );
    }
    put('ring', -2.565, 1.304, 0.459, 0.254, 0.251, 0.208, 0xaa8658, mat.base, [0, 0.61, -0.318], false);
    stick([-2.69, 1.025, 0.448], [-2.461, 1.553, 0.47], 0.014, 0x514936, false, mat.base, false);
    board(-2.597, 1.962, 0.074, 0.446, 0.61, poster());
  });
  const rail = new T.Group();
  rail.name = 'chalkRail';
  rail.rotation.y = half;
  rail.position.set(-3.99-end, 1.904, 0);
  group.add(rail);
  header(0, 3.921, 0.371, 1.008, 'firstBanner', rail);
  header(1, 2.912, 0.376, 1.016, 'redCards', rail);
  header(2, 3.857, 0.326, 1.409, 'mottoStrip', rail);
  const display = new T.Mesh(new T.PlaneGeometry(1.834, 1.131), new T.MeshBasicMaterial({ color: 0xf8f8f2 }));
  display.name = 'classDisplay';
  display.position.set(1.046, 0, 0.127);
  rail.add(display);
  const slider = new T.Group();
  slider.name = 'slidingBoard';
  rail.add(slider);
  const border = new T.Mesh(
    new T.BoxGeometry(2.191, 1.384, 0.032),
    new T.MeshLambertMaterial({ color: 0xb8985b }),
  );
  border.position.z = 0.169;
  slider.add(border);
  const cover = chalk.clone();
  cover.offset.x = 0.5;
  cover.repeat.x = 0.5;
  cover.needsUpdate = true;
  const panel = new T.Mesh(new T.PlaneGeometry(panelW, boardH), new T.MeshLambertMaterial({ map: cover }));
  panel.position.z = 0.189;
  panel.receiveShadow = true;
  slider.add(panel);
  const handle = new T.Mesh(
    new T.BoxGeometry(0.033, 0.247, 0.047),
    new T.MeshLambertMaterial({ color: 0xaeac98 }),
  );
  handle.position.set(-1.033, -0.179, 0.212);
  slider.add(handle);
}
export function setBoard(model, room, screen) {
  let d = model.getObjectByName('classDisplay');
  if (!d) return;
  if (!Object.prototype.hasOwnProperty.call(d, 'ownSlide')) {
    d.material = d.material.clone();
    d.ownSlide = null;
    d.material.needsUpdate = true;
  }
  d.material.map = screen;
  if (d.ownSlide !== room.label) {
    d.ownSlide = room.label;
    // Vary wall arrangements without implying a documented 2012 room list.
    const style = room.code ? room.code % 3 : 0;
    model.getObjectByName('firstBanner').visible = style === 1;
    model.getObjectByName('redCards').visible = style === 2;
    model.getObjectByName('mottoStrip').visible = style === 2;
  }
  const panel = model.getObjectByName('slidingBoard');
  if (panel.roomId !== room.id) {
    panel.roomId = room.id;
    panel.position.x = room.fullBoard ? 1.08 : -1.08;
  }
  model.livePanel = panel;
}
export function movePanel(model, room, dt) {
  const panel = model.livePanel;
  if (!panel) return;
  const to = room.fullBoard ? 1.08 : -1.08;
  const delta = to - panel.position.x;
  if (Math.abs(delta) < 0.002) return;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) panel.position.x = to;
  else panel.position.x += Math.sign(delta) * Math.min(Math.abs(delta), Math.max(0.009, dt) * 3.51);
}

export function classroomLights(k, d, end=0) {
  const { box, mat } = k;
  const m = new T.MeshBasicMaterial({ color: 0xfffdef });
  for (let row = -1; row <= 1; row++)
    for (let col = -1; col <= 1; col++) {
      const x = (2.52 + end*.76) * row,
        z = col * d * 0.302;
      for (let i of [-1, 1]) {
        box(x + i * 0.486, 3.559, z, 0.012, 0.425, 0.012, 0x817e6e, mat.base, false);
        box(x + i * 0.486, 3.754, z, 0.079, 0.018, 0.097, 0xd0cdc0, mat.base, false);
        box(x, 3.238, z + i * 0.055, 1.291, 0.036, 0.042, 0xffffff, m, false, false);
      }
      box(x, 3.307, z, 1.369, 0.087, 0.168, 0xdeddd3, mat.base, false);
      for (let n of [-1, 1]) box(x + 0.648 * n, 3.266, z, 0.046, 0.068, 0.172, 0xc4c0b0, mat.base, false);
    }
  for (let sign of [-1, 1]) {
    for (let a of [-1, 1])
      box(-3.43-end, 3.524, sign * 1.055 + a * 0.535, 0.014, 0.471, 0.014, 0x756a62, mat.base, false);
    box(-3.43-end, 3.288, 1.055 * sign, 0.122, 0.095, 1.481, 0xf1eee8, mat.base, false);
    box(-3.46-end, 3.215, 1.055 * sign, 0.079, 0.046, 1.389, 0xffffff, m, false, false);
  }
}
