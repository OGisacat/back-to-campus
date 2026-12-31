import { eastGate } from './east-gate.js';
import { pavementY, GATE, gateHeight } from "./south-grade.mjs";
import { kunming } from '../shared/campus-time.js';
import { courtyard } from './courtyard.js';
import { eastWalk, flagPlatform, westBoundary } from './schoolyard.js';
import { volleyball } from './volleyball.js';
import { avenue } from '../streets/street.js';
import { LOW, CHENG, withoutParking } from './terrain.js';
import { northGround } from '../min/minyard.js';
import { textures } from '../engine/finish.js';
import * as T from 'three';
import { layoutSeed, seededLayout, rand, pick, PI, TAU, half, surface, courtSurface, paintMat, noisify, labelTexture, night } from '../engine/kit.js';
import { plantKit } from './nature.js';
import { northYard } from '../min/north-yard.js';
function sportsMap() {
  const w = 1536,
    h = 3072;
  return courtSurface(w, h, (c) => {
    c.fillStyle = '#547e65';
    c.fillRect(0, 0, w, h);
    c.scale(w / 50, h / 100);
    {
      c.lineWidth = 0.086;
      c.strokeStyle = '#ffe8c9';
      for (let i = 0; i <= 5; i++) {
        let x = 1 + i * 1.135;
        c.beginPath();
        c.roundRect(x, x, 50 - x * 2, 100 - x * 2, 25 - x);
        c.fillStyle = i === 5 ? '#668b75' : '#ac453b';
        c.fill();
        c.stroke();
      }
      for (let i = 0; i <= 5; i++) {
        c.beginPath();
        c.moveTo(1, 62 - i * 1.55);
        c.lineTo(6.675, 62 - i * 1.55);
        c.stroke();
      }
      c.font = 'bold .68px Arial';
      c.fillStyle = '#ffefd3';
      for (let n = 0; n < 5; n++) c.fillText(5 - n, 1.36 + 1.135 * n, 63.14);
    }
    function arc(x, y, r, a, b) {
      c.beginPath();
      c.arc(x, y, r, a, b);
      c.stroke();
    }
    function court(x, z) {
      c.save();
      c.translate(x, z);
      c.fillStyle = '#57887c';
      c.fillRect(-7.8, -14.3, 15.6, 28.6);
      c.strokeStyle = '#f5eed3';
      c.lineWidth = 0.086;
      c.beginPath();
      c.moveTo(-7.5, 0);
      c.lineTo(7.5, 0);
      c.stroke();
      c.strokeRect(-7.5, -14, 15, 28);
      arc(0, 0, 1.8, 0, TAU);
      for (let a = 0; a < 2; a++) {
        c.fillStyle = '#be655b';
        c.fillRect(-2.45, -14, 4.9, 5.8);
        c.strokeRect(-2.45, -14, 4.9, 5.8);
        arc(0, -8.2, 1.8, 0, TAU);
        arc(0, -12.41, 6.64, 0, PI);
        for (let s of [-1, 1]) {
          c.beginPath();
          c.moveTo(s * 6.64, -12.41);
          c.lineTo(s * 6.64, -14);
          c.stroke();
        }
        c.rotate(PI);
      }
      c.restore();
    }
    for (let x of [16.75, 33.25]) for (let z of [34.5, 65.5]) court(x, z);

    c.setTransform(c.canvas.width/w,0,0,c.canvas.height/h,0,0);
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = 0.56;
    c.fillStyle = c.createPattern(textures.sport.image, 'repeat');
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.11;
    for (let i = 0; i < 1900; i++) {
      const x = rand(0, w),
        y = rand(0, h);
      c.strokeStyle = i % 3 ? '#e2dad1' : '#303532';
      c.lineWidth = rand(0.21, 1.25);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + rand(-9, 9), y + rand(-8, 8));
      c.stroke();
    }
    c.globalAlpha = 1;
    noisify(c, w, h, 12);
  });
}
function playground(k) {
  const { put, box, stick, wall, board, ground, mat, pole, local, contact, scene } = k;
  const backboard = new T.MeshLambertMaterial({
    color: 0xb2cbc3,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.288,
    depthWrite: false,
  });
  function hoop(x, z, angle) {
    local(x, z < -34 ? LOW : 0, z, angle, () => {
      const col = 0x629f7d;
      contact(0, -1.81, 2.61, 3.3);
      box(0, 1.62, -1.88, 0.166, 3.15, 0.166, col);
      box(0, 0.136, -1.92, 0.69, 0.236, 0.79, 0x487370);
      wall(0, -1.88, 0.48, 0.46, 0, 3.21);
      stick([0, 2.13, -1.88], [0, 3.09, -0.29], 0.062, col, false);
      stick([0, 3.17, -1.88], [0, 3.49, -0.29], 0.074, col, false);
      for (let i of [-1, 1]) stick([0, 3.12, -1.76], [i * 0.69, 3.23, -0.23], 0.043, col, false);
      for (const s of [-1, 1]) {
        box(0.897 * s, 3.5, -0.149, 0.051, 1.139, 0.066, 0x588b6e);
        box(0, 3.5 + s * 0.546, -0.149, 1.828, 0.046, 0.061, 0x588b6e);
        box(0, 3.29 + s * 0.224, -0.113, 0.646, 0.029, 0.025, 0xf6ecdb);
        box(s * 0.308, 3.29, -0.113, 0.028, 0.465, 0.026, 0xf6ecdb);
      }
      board(0, 3.5, -0.154, 1.81, 1.1, backboard);
      box(0, 3.06, -0.068, 0.18, 0.072, 0.181, 0xc43f13);
      put('ring', 0, 3.057, 0.23, 0.245, 0.245, 0.245, 0xdf4917, mat.base, [half, 0, 0]);
      for (let j = 0; j < 10; j++) {
        const a = (TAU * j) / 10;
        stick(
          [Math.cos(a) * 0.23, 3.05, 0.23 + Math.sin(a) * 0.23],
          [Math.cos(a + 0.26) * 0.151, 2.66, 0.23 + Math.sin(a + 0.26) * 0.151],
          0.009,
          0xfff6da,
          false,
          mat.base,
          false,
        );
      }
      put('ring', 0, 2.669, 0.23, 0.145, 0.145, 0.145, 0xf9ecd8, mat.base, [half, 0, 0], false);
    });
  }
  board(-30, 0.045, 16, 50, 100, paintMat(sportsMap(), { alphaTest: 0.44 }), [-half, 0, 0]);

  for (let z of [0.5, 31.5])
    for (let s of [-1, 1]) for (let p of [-8.25, 8.25]) hoop(-30 + p, z + s * 12.46, s === 1 ? PI : 0);
  const net = surface(
    64,
    64,
    (c, w, h) => {
      c.strokeStyle = '#28594a';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(64, 64);
      c.moveTo(0, 64);
      c.lineTo(64, 0);
      c.stroke();
    },
    true,
  );
  net.repeat.set(24, 20);
  net.anisotropy = 2;
  const fence = paintMat(net, { side: T.DoubleSide, transparent: true, depthWrite: false, opacity: 0.87 });
  for (let [x, z, n, a] of [[-56.1, 16, 22, half]]) {
    local(x, z < 0 ? LOW : 0, z, a, () => {
      for (let j = 0; j <= n; j++) {
        const b = 4 * (j - n / 2);
        pole(b, 1.78, 0, 0.066, 3.54, 0x276759);
        if (j < n) {
          board(b + 2, 1.82, 0, 4, 3.35, fence);
          box(b + 2, 3.51, 0, 4, 0.077, 0.087, 0x336654);
          box(b + 2, 0.19, 0, 4, 0.08, 0.08, 0x336654);
          k.railing(b + 2, 0, 4, 0.17, 0, 3.5);
        }
      }
    });
  }
  // Flag platform at the edge of the track.
  flagPlatform(k);
  pole(-0.42, 8.58, 13, 0.086, 13.38, 0xd9d9da, 18);
  put('ball2', -0.42, 15.3, 13, 0.159, 0.159, 0.159, 0xfbd674);
  const paintBanner = (c, w, h, time=kunming()) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#a50f20');
    g.addColorStop(0.15, '#e92135');
    g.addColorStop(0.6, '#e11425');
    g.addColorStop(0.92, '#f42235');
    g.addColorStop(1, '#a91828');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffcf54';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    // From the field the flagpole projects onto the centre of the fabric.
    // Keep its sightline between glyphs even for an odd-length anniversary.
    const chars = Array.from('云大附中建校' + time.age + '周年庆祝大会');
    const mid = Math.floor(chars.length / 2);
    const gap = 20, usable = w / 2 - gap - 52;
    const size = Math.min(118, Math.floor(usable / (chars.length - mid) * 0.94));
    c.font = 'bold ' + size + 'px "Songti SC",SimSun,serif';
    for (const [side, line] of [chars.slice(0, mid), chars.slice(mid)].entries()) {
      const left = side ? w / 2 + gap : 52;
      line.forEach((char, i) => c.fillText(char, left + (i + 0.5) * usable / line.length, h * 0.536, size));
    }
    for (let j = 0; j < 260; j++) {
      c.fillStyle = j % 2 ? '#c2111715' : '#ffa6990c';
      let x = rand(0, w);
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + rand(-26, 26), h);
      c.lineTo(x + rand(5, 16), h);
      c.fill();
    }
    noisify(c, w, h, 5);
  };
  const cotton=surface(2048,176,paintBanner);
  k.refreshBanner = time => {
    const c=cotton.image;
    seededLayout(1927,()=>paintBanner(c.getContext('2d'),c.width,c.height,time));
    cotton.needsUpdate=true;
  };
  const fabric = new T.PlaneGeometry(19.3, 1.57, 72, 6);
  let fp = fabric.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const a = fp.getX(i);
    fp.setY(i, fp.getY(i) + a * a * 0.0014 + Math.cos(a * 1.7) * 0.031);
    fp.setZ(i, Math.sin(a * 4.33) * 0.032 + 0.026 * Math.sin(a * 8.1 + fp.getY(i)));
  }
  fabric.computeVertexNormals();
  const sign = new T.Mesh(fabric, paintMat(cotton, { side: T.FrontSide }));
  sign.rotation.y = -half;
  sign.position.set(2.95, 4.434, 13);
  sign.castShadow = true;
  sign.receiveShadow = true;
  sign.material.userData.event = true;
  scene.add(sign);
  const reverseFabric = new T.Mesh(fabric, new T.MeshLambertMaterial({ color: 0xab1d28, side: T.BackSide }));
  reverseFabric.position.copy(sign.position);
  reverseFabric.rotation.copy(sign.rotation);
  reverseFabric.material.userData.event = true;
  scene.add(reverseFabric);
  for (let st of [-1, 1]) {
    pole(2.97, 2.72, 13 + st * 9.83, 0.049, 5.44, 0x777775);
    wall(2.97, 13 + st * 9.83, 0.097, 0.097, 0.431, 5.445);
    for (let v of [3.89, 5.35])
      stick([2.95, v, 13 + st * 9.58], [2.96, v - 0.2, 13 + st * 9.9], 0.015, 0xd5cfb3, false);
  }
  const flag = surface(576, 384, (c, w, h) => {
    c.fillStyle = '#e93221';
    c.fillRect(0, 0, w, h);
    function star(x, y, r, a) {
      c.fillStyle = '#ffdf46';
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        let angle = a + (i * PI) / 5,
          d = i % 2 ? r * 0.382 : r;
        c.lineTo(x + Math.cos(angle) * d, y + Math.sin(angle) * d);
      }
      c.closePath();
      c.fill();
    }
    star(96, 96, 57.6, -half);
    for (let [x, y] of [
      [10, 2],
      [12, 4],
      [12, 7],
      [10, 9],
    ])
      star(x * 19.2, y * 19.2, 19.2, Math.atan2(5 - y, 5 - x));
  });
  let cloth = new T.PlaneGeometry(3.3, 2.2, 22, 6);
  cloth.translate(1.65, -1.1, 0);
  let red = new T.Mesh(cloth, paintMat(flag, { side: T.DoubleSide }));
  red.rotation.y = -1.99;
  red.position.set(-0.42, 15.12, 13);
  scene.add(red);
  return (t) => {
    const attr = cloth.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const a = attr.getX(i);
      attr.setZ(i, Math.sin(a * 3 - t * 3.3) * a * 0.079 + Math.cos(a * 5.3 - t * 2.35) * a * 0.025);
    }
    attr.needsUpdate = true;
    cloth.computeVertexNormals();
  };
}
export async function grounds(k, checkpoint) {
  const { ground, box, put, pole, stick, mat, local, wall, board, contact } = k;
  const plants = plantKit(k),
    { tree, planter, bush } = plants;
  withoutParking(-675, 675, -675, 675, (x0, x1, z0, z1) =>
    ground((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0x7c8465, -1.63),
  );
  ground(8.5, 84.26, 117, 11.51, 0xd5c8ac, 0, mat.paving);
  // Retain the edge of the raised school site where the pavement meets the lane.
  box(-60.65, -0.656, 24.318, 0.76, 1.29, 107.3, 0xa18068, mat.gray);
  // The brick boundary and its foundation meet in one continuous plinth.
  wall(-60.65, 24.318, 0.76, 107.3, -1.32, 0.389).pad = 0.087;
  box(-60.65, 0.162, 24.318, 0.76, 0.348, 107.3, 0xb4785c, mat.brick);
  box(-60.65, 0.355, 24.318, 0.81, 0.072, 107.3, 0xd7c7ac, mat.granite);
  box(-55.46, -0.756, 76.233, 11.14, 1.46, 5.39, 0xa68c79, mat.gray);
  wall(-55.46, 76.233, 11.14, 5.39, -1.49, -0.026);
  box(-55.16, 0.371, 76.831, 10.39, 1.04, 3.106, 0xae7661, mat.brick);
  box(-55.16, 0.948, 76.831, 10.46, 0.13, 3.188, 0xe4d5b8);
  wall(-55.16, 76.83, 10.4, 3.13, -1.42, 1.01);
  ground(-55.71, 84.74, 12.13, 10.58, 0x9f9991, -1.053, mat.paving);

  northGround(k, plants);
  if (checkpoint) await checkpoint(3);
  for (let side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = side * (7.19 - i * 1.17);
      pole(x, 2.054, 76.04, 0.427, 0.566, 0x71412f, 16);
      wall(x, 76.04, 0.78, 0.78, 1.76, 2.694);
      bush(x, 2.49, 76.04, 0.54);
    }
    for (const z of [82.43, 85.31, 89.31]) {
      const x = (z > 88 ? 5.05 : 6.48) * side;
      pole(x, 2.007, z, 0.36, 0.432, 0x754431, 16);
      wall(x, z, 0.67, 0.67, 1.769, 2.659);
      bush(x, 2.37, z, 0.622);
    }
    // Keep the old planters clear of the projecting bay and the approach
    // between the bookshop's two outside bins.
    for (let j = 0; j < (side > 0 ? 1 : 4); j++) {
      const a = side > 0 ? 8.946 : side * (25.92 + j * 1.36);
      const z = side > 0 ? 95.31 : 94.52;
      planter(a, z, side > 0 ? 0.966 : 1.35, side > 0 ? 0.741 : 1.77, -1.04);
      bush(a, -0.84, z, side > 0 ? 0.684 : 0.74);
      wall(a, z, side > 0 ? 0.858 : 1.22, side > 0 ? 0.694 : 1.34, -1.04, 0.12);
    }
  }
  // Pots ascend along the rail. Each rests on one nosing, with a narrow
  // foot even where the foliage overhangs the tread below it.
  seededLayout(22614, () => {
    for (const side of [-1, 1]) {
      for (let i = 0; i < GATE.lower.count; i += 2) {
        const x = side * 7.41;
        const z = GATE.lower.start + (i + 0.5) * GATE.lower.run;
        const y = gateHeight(z, true) + 0.007;
        put('branch', x, y + 0.174, z, 0.263, 0.35, 0.263, 0x9b563c, mat.base, [PI, 0, 0]);
        pole(x, y + 0.332, z, 0.285, 0.083, 0xa96046, 15);
        pole(x, y + 0.374, z, 0.249, 0.009, 0x453623, 13);
        bush(x, y + 0.39, z, 0.367, 0x42602c);
        wall(x, z, 0.56, 0.52, y - 0.11, y + 0.79);
      }
    }
  });
  eastWalk(k, plants);
  volleyball(k, plants);
  westBoundary(k, plants);
  // Keep the pit by the west wing clear of the terrace return and its handrails.
  for (const [x,z] of [[-40.12,71.96],[-20.57,71.94],[12.24,69.29]]) {
    const base=x<0?pavementY(x):0;
    planter(x,z,3.83,2.147,base,false);
    tree(x,z,0.72,'green',base+0.22,1);
  }
  for (let z of [-86, -91.35, -46, -37, 48, 70]) tree(65.64, z, 0.765, 'green', z === 48 ? CHENG.top : 0, 0);
  // Fences define the edges of the miniature environment.
  for (let [x, z, n, a] of [
    [-60, -69.62, 14, half],
    [-60, 19.0, 26, half],
    // Leave the opening beside the staff canteen between two fence bays.
    [66,-88.8,4,half],
    [66,1.5,37,half],
    [3, -98, 30, 0],
  ]) {
    local(x, x<65 && z < -55 ? LOW : 0, z, a, () => {
      box(0, 0.46, 0, 4.2 * n, 0.97, 0.4, 0xb4785c, mat.brick);
      box(0, 1, 0, 4.2 * n, 0.15, 0.56, 0xe2ceac);
      box(0, 2.29, 0, 4.2 * n, 0.082, 0.08, 0x425351);
      for (let j = 0; j <= n; j++) {
        box((j - n / 2) * 4.2, 1.26, 0, 0.42, 2.56, 0.54, 0xc58864, mat.brick);
        for (let i = 1; i <= 15 && j < n; i++)
          box((j - n / 2) * 4.2 + i * 0.265, 1.7, 0, 0.038, 1.45, 0.043, 0x384b4e, mat.base, false);
      }
      wall(0, 0, 4.2 * n, 0.62, -2, 2.9);
    });
  }
  eastGate(k,plants);
  avenue(k, plants);
  northYard(k,plants);
  if (checkpoint) await checkpoint(4);
  local(0, CHENG.top, 0, 0, () => courtDetails(k, plants));
  if (checkpoint) await checkpoint(5);
  return playground(k);
}

function courtDetails(k, plants) {
  const { put, mat, pole, box, stick, board, wall, contact, ground, local } = k;
  const { bush, tree } = plants;
  for (let i = 0; i < 11; i++) bush(-59.81 + 0.917 * i, 0.96 - CHENG.top, 76.94, 0.746, 0x37632c, i % 4 === 1);
  for (let z of [80.94, 83.44, 85.81]) bush(-51.23, -1 - CHENG.top, z, 0.882, 0x476c32, true);
  // Table tennis in the sheltered passage, leaving its axial walkway clear.
  function table(x, z) {
    local(x, 0, z, 0, () => {
      const teal = 0x285478;
      box(0, 0.748, 0, 2.756, 0.058, 1.546, teal);
      wall(0, 0, 2.76, 1.55, 0, 0.96);
      for (let d of [-1, 1]) {
        box(d * 1.361, 0.782, 0, 0.022, 0.009, 1.516, 0xf4eede, mat.base, false);
        box(0, 0.782, d * 0.752, 2.69, 0.009, 0.023, 0xf4eede, mat.base, false);
        box(0, 0.602, d * 0.57, 2.19, 0.164, 0.057, 0xa0342a);
        for (let s of [-1, 1]) {
          box(d * 0.933, 0.361, s * 0.572, 0.075, 0.714, 0.076, 0xa3312a);
          stick([d * 0.956, 0.103, 0.573 * s], [d * 0.291, 0.656, s * 0.573], 0.018, 0xa23125, false);
        }
        pole(0, 0.84, 0.856 * d, 0.023, 0.254, 0x2c393f);
      }
      box(0, 0.854, 0, 0.016, 0.158, 1.687, 0x2b3b49);
      box(0, 0.939, 0, 0.022, 0.011, 1.7, 0xffefcf);
      box(0, 0.786, 0, 2.709, 0.007, 0.022, 0xf5f2e9, mat.base, false);
      contact(0, 0, 3.88, 2.345, 0.048);
    });
  }
  table(17.23, 6.98);
  table(25.3, 20.92);
  table(17.23, -1.47);
  table(25.3, 4.73);
  table(15.92, 42.079);
  // Keep the red apron open up to the south arcade. Stair 3 is inside.
  courtyard(k, plants);
  layoutSeed(595609106);
  // Notice cases and red handrails along the low white-tiled passages.
  for (let z of [3.52, 22.46]) {
    const t = surface(820, 362, (c, w, h) => {
      c.fillStyle = '#23594c';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#f7ead6';
      c.font = 'bold 48px serif';
      c.textAlign = 'center';
      c.fillText('校 园 之 窗', 410, 60);
      for (let i = 0; i < 5; i++) {
        let x = 28 + i * 154;
        c.fillStyle = pick(['#edddb3', '#eee8db', '#c7d5d6']);
        c.fillRect(x, 90, 138, 235);
        c.fillStyle = '#99342b';
        c.fillRect(x + 15, 111, 100, 9);
        for (let j = 0; j < 16; j++) {
          c.fillStyle = '#5b635d';
          c.fillRect(x + 18, 144 + j * 10, rand(52, 104), 2);
        }
      }
    });
    local(11.42, CHENG.walkY - CHENG.top, z, -half, () => {
      box(0, 1.67, 0, 3.94, 1.73, 0.144, 0xad9c86);
      board(0, 1.68, 0.081, 3.81, 1.624, t);
      for (let u of [-1, 1]) pole(u * 1.64, 0.636, 0, 0.053, 1.32, 0xc8c3b7);
      box(0, 2.594, 0, 4.21, 0.091, 0.731, 0x6d817a);
      wall(0, 0, 4, 0.21, 0.11, 2.69);
    });
  }
}
