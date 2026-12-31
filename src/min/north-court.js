import { resurfacedCourt, paintedHoops } from '../grounds/court-finish.js';
// Weathered poured concrete. Only the south athletics field uses the track
// texture. The two shorter goal areas follow the old campus diagram.
import * as T from 'three';
import { LOW } from '../grounds/terrain.js';
import { PI, half, TAU, rand, pick, courtSurface, noisify, paintMat, seededLayout } from '../engine/kit.js';
import { textures } from '../engine/finish.js';
const ext = { x0: -45.49, x1: 5.13, z0: -77.13, z1: -36.21 };
const hoops = [
  [-30.14, -67.024, 0, true],
  [-30.14, -43.82, PI, false],
  [-12.78, -70.13, 0, false],
  [-6.38, -51.66, -half, false],
];
// Both periods use the same paving, drawn before any court lines.
function paving(g,w,h) {
  const {x0,x1,z0,z1}=ext;
  const X=x1-x0, Z=z1-z0;
  g.fillStyle = '#d4ccbb';
  g.fillRect(0, 0, w, h);
  for (const [key, opacity, tone] of [
    ['grit', 0.31, 'multiply'],
    ['plaster', 0.33, 'multiply'],
    ['gray', 0.27, 'soft-light'],
  ]) {
    g.globalCompositeOperation = tone;
    g.globalAlpha = opacity;
    g.fillStyle = g.createPattern(textures[key].image, 'repeat');
    g.fillRect(0, 0, w, h);
  }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  for (let j = 0; j < 1740; j++) {
    const x = rand(0, w),
      y = rand(0, h),
      r = rand(5, 86),
      a = g.createRadialGradient(x, y, 0, x, y, r);
    a.addColorStop(0, pick(['#7868530a', '#6756470c', '#76655009', '#fef5cd14', '#fffcec11']));
    a.addColorStop(1, '#b6a98e00');
    g.fillStyle = a;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.scale(w / X, h / Z);
  g.translate(-x0, -z0);
  function line(x, y, x1, y1, color, width) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x1, y1);
    g.stroke();
  }
  // Expansion joints, patching and small chips. The edges align between bays.
  const pitch = 4.4;
  for (let x = x0 + 0.27; x < x1; x += pitch) {
    for (let z = z0 + 1.53; z < z1; z += pitch) {
      g.fillStyle = pick(['#694c3705', '#7668580a', '#f6eee108', '#e8e0c813', '#f1efef0a']);
      g.fillRect(x, z, pitch, pitch);
      line(x, z, x + pitch, z, '#6e63575c', 0.022);
      line(x, z + 0.037, x + pitch, z + 0.037, '#f5edd664', 0.02);
      if (rand() < 0.16) {
        let u = x + rand(0.27, 3.14),
          v = z;
        for (let n = 0; n < 11; n++) {
          let nX = u + rand(-0.17, 0.12),
            nZ = v + rand(0.05, 0.158);
          line(u, v, nX, nZ, '#685f5370', rand(0.009, 0.028));
          u = nX;
          v = nZ;
        }
      }
    }
    line(x, z0, x, z1, '#5e51455a', 0.024);
    line(x + 0.031, z0, x + 0.031, z1, '#fffdeb41', 0.021);
  }
  return line;
}

function concrete() {
  const { x0, x1, z0, z1 } = ext;
  const X = x1 - x0,
    Z = z1 - z0,
    W = 2048,
    H = Math.round((W * Z) / X);
  return courtSurface(W, H, (g, w, h) => {
    const line=paving(g,w,h);
    g.strokeStyle = '#fff9e1ba';
    g.lineWidth = 0.072;
    g.beginPath();
    g.arc(-30.14, -55.422, 1.8, 0, TAU);
    g.stroke();
    g.strokeRect(-37.64, -68.594, 15, 26.344);
    line(-37.64, -55.422, -22.64, -55.422, '#fff6d9b5', 0.079);
    for (const [x, z, yaw] of hoops) {
      g.save();
      g.translate(x, z);
      g.rotate(-yaw);
      g.strokeStyle = '#fff8d8ad';
      g.lineWidth = 0.078;
      g.beginPath();
      g.arc(0, 0, 6.25, 0, PI);
      g.stroke();
      g.beginPath();
      g.moveTo(-3, -1.57);
      g.lineTo(-1.8, 4.23);
      g.lineTo(1.8, 4.23);
      g.lineTo(3, -1.57);
      g.closePath();
      g.stroke();
      g.beginPath();
      g.arc(0, 4.23, 1.8, 0, TAU);
      g.stroke();
      if (x > -23) {
        g.beginPath();
        g.moveTo(-6.25, 0);
        g.lineTo(-6.25, -1.57);
        g.lineTo(6.25, -1.57);
        g.lineTo(6.25, 0);
        g.stroke();
      }
      for (let i of [-1, 1])
        for (let j = 0; j < 3; j++)
          line(
            i * (2.83 - 0.255 * j),
            -0.48 + 1.25 * j,
            i * (3.047 - 0.255 * j),
            -0.48 + 1.25 * j,
            '#fff9ddd0',
            0.07,
          );
      g.restore();
    }
    // Partial erosion of the old white paint, no solid coloured court fills.
    for (let j = 0; j < 4855; j++) {
      const x = rand(x0, x1),
        z = rand(z0, z1);
      line(
        x,
        z,
        x + rand(0.06, 0.8),
        z + rand(-0.094, 0.094),
        pick(['#bbb29f8a', '#b7ab9978', '#ad9c8444']),
        rand(0.013, 0.056),
      );
    }
    for (let j = 0; j < 14; j++) {
      const x = rand(x0, x1),
        z = rand(z0, z1);
      g.beginPath();
      g.arc(x, z, rand(0.14, 0.24), -0.85, 1.05);
      g.strokeStyle = '#554d3d51';
      g.lineWidth = 0.015;
      g.stroke();
    }
    g.resetTransform();
    noisify(g, w, h, 10.5);
  });
}

function courtyardGoal(k, x, z, a, mobile, glass) {
  const { local, box, stick, pole, put, wall, mat, contact } = k;
  const mint = mobile ? 0x82cfa4 : 0x45925e,
    dark = 0x246847;
  local(x, LOW, z, a, () => {
    contact(0, -1.71, 2.31, 3.42, 0.031);
    if (mobile) {
      box(0, 0.175, -2.13, 1.126, 0.295, 1.756, 0x4a8568, mat.base);
      box(0, 0.352, -2.42, 1.096, 0.163, 1.134, 0x73a482);
      for (const s of [-1, 1]) {
        for (const a of [-2.706, -1.41]) {
          put('cyl', s * 0.518, 0.118, a, 0.21, 0.091, 0.21, 0x333734, mat.base, [0, 0, half]);
          put('cyl', s * 0.564, 0.118, a, 0.089, 0.051, 0.089, 0xb1ac9b, mat.base, [0, 0, half]);
        }
        stick([s * 0.42, 0.286, -1.49], [s * 0.274, 3.264, -0.62], 0.065, mint, false);
        stick([s * 0.38, 0.333, -2.71], [s * 0.33, 2.447, -0.87], 0.044, dark, false);
        stick([s * 0.285, 2.49, -0.895], [s * 0.68, 3.177, -0.286], 0.042, mint, false);
      }
      for (let j = 0; j < 5; j++) box(0, 0.86 + j * 0.404, -1.3 + j * 0.113, 0.638, 0.035, 0.042, mint);
      wall(0, -1.972, 1.152, 2.063, 0, 3.18);
    } else {
      box(0, 1.71, -1.85, 0.143, 3.42, 0.168, dark);
      box(0, 0.522, -1.85, 0.223, 1.033, 0.248, 0x36624b);
      box(0, 0.076, -1.85, 0.406, 0.132, 0.452, 0x818579, mat.granite);
      for (let s of [-1, 1])
        for (let t of [-1, 1]) pole(s * 0.154, 0.158, -1.85 + t * 0.184, 0.021, 0.058, 0xb1a799);
      for (const i of [-1, 1]) {
        stick([0, 2.566, -1.84], [i * 0.74, 3.13, -0.321], 0.041, mint, false);
        stick([0, 3.41, -1.84], [i * 0.744, 3.825, -0.321], 0.031, mint, false);
      }
      wall(0, -1.85, 0.283, 0.291, 0, 3.417);
    }
    box(0, 3.24, -1.113, 0.129, 0.161, 1.68, mint);
    stick([0, 2.593, -1.76], [0, 3.215, -0.356], 0.049, mint, false);
    put('plane', 0, 3.482, -0.172, 1.797, 1.074, 1, 0xdefdf4, glass, 0, false);
    for (let i of [-1, 1]) {
      box(i * 0.901, 3.483, -0.197, 0.059, 1.147, 0.098, dark);
      box(0, 3.484 + i * 0.547, -0.197, 1.847, 0.059, 0.097, dark);
      box(i * 0.314, 3.266, -0.151, 0.034, 0.462, 0.029, 0xf0e5ce, mat.base, false);
      box(0, 3.266 + i * 0.218, -0.151, 0.647, 0.033, 0.029, 0xf0e5ce, mat.base, false);
    }
    box(0, 3.042, -0.056, 0.179, 0.083, 0.243, 0xb54824);
    put('ring', 0, 3.052, 0.193, 0.232, 0.232, 0.232, 0xcd5223, mat.base, [half, 0, 0]);
    for (let j = 0; j < 12; j++) {
      const t = (j * TAU) / 12;
      for (const d of [-1, 1]) {
        const t2 = t + d * 0.498;
        stick(
          [0.224 * Math.sin(t), 3.048, 0.193 + 0.224 * Math.cos(t)],
          [0.138 * Math.sin(t2), 2.703, 0.193 + 0.138 * Math.cos(t2)],
          0.0065,
          0xe8e0c8,
          false,
          mat.base,
          false,
        );
      }
    }
    put('ring', 0, 2.72, 0.191, 0.138, 0.138, 0.138, 0xd1cdbb, mat.base, [half, 0, 0], false);
  });
}
// Light breaks between the branch forks of the braced tree seen in the
// earlier photograph. Its upper limbs are separate from the three props.
function courtyardTree(k, x, z, base) {
  const { local, stick, put, mat, wall, contact } = k;
  k.trees.push({ x, z, r: 4.12, purple: false });
  local(x, base, z, 0, () => {
    const limb = (p, q, r, c = 0x9f8d76) => stick(p, q, r, c, true, mat.bark);
    const fork = [0.181, 3.453, 0.001];
    limb([0, -0.11, 0], [0.041, 1.68, -0.023], 0.192, 0x968778);
    limb([0.041, 1.68, -0.023], fork, 0.138, 0x847563);
    wall(0, 0, 0.418, 0.418, -0.12, 3.23);
    contact(0, 0, 4.7, 4.62, 0.029);
    for (let j = 0; j < 9; j++) {
      let a = j * 2.397,
        rad = j > 6 ? rand(0.577, 1.33) : rand(1.907, 2.457);
      const mid = [Math.cos(a) * rad * 0.51 + 0.06, rand(4.412, 5.31), Math.sin(a) * rad * 0.55];
      const tip = [Math.cos(a) * rad, rand(7.419, 8.104) - rad * 0.765, Math.sin(a) * rad];
      limb(fork, mid, rand(0.037, 0.074), 0x917757);
      limb(mid, tip, 0.054, 0x967a55);
      for (let l = 0; l < 4; l++) {
        let a1 = rand(0, TAU),
          ll = rand(0.354, 1.187);
        const end = [tip[0] + Math.cos(a1) * ll, tip[1] + rand(-0.31, 0.691), tip[2] + Math.sin(a1) * ll];
        const elbow = [
          (mid[0] + end[0]) * 0.5 + rand(-0.284, 0.368),
          (mid[1] + end[1]) * 0.5,
          (mid[2] + end[2]) * 0.5 + rand(-0.404, 0.373),
        ];
        limb(mid, elbow, 0.032);
        limb(elbow, end, 0.019);
        for (let t = 0; t < 8; t++) {
          const turn = t * 2.26 + rand(-0.32, 0.32),
            sc = rand(0.618, 1.534),
            m = rand(-0.81, 0.81);
          const colour =
            m < -0.26
              ? pick([0x547131, 0x668a35, 0x355f31, 0x507b3b])
              : pick([0x86af3d, 0x8bb544, 0x80a346, 0x759644]);
          put(
            'plane',
            end[0] + Math.cos(turn) * rand(0.01, 1.065),
            end[1] + m,
            end[2] + Math.sin(turn) * rand(0.17, 1.054),
            sc,
            sc * rand(0.74, 1.04),
            1,
            colour,
            mat.foliage,
            [-rand(0.2, 1.484), turn, rand(-0.67, 0.55), 'YXZ'],
            t < 2,
            true,
          );
        }
      }
    }
    // The old photo shows a taller centre to the crown, open forks over
    // the props and a smaller sprig extending into the lower left of the view.
    const clusters = [
      [-0.631, 8.119, 0.13, 1.51],
      [0.686, 7.781, 0.652, 1.162],
      [-1.563, 7.473, 0.071, 1.316],
      [-0.879, 7.939, 0.523, 1.305],
      [-2.427, 4.617, 0.099, 0.768],
      [1.813, 4.869, 0.421, 0.744],
      [-0.442, 7.964, -0.76, 0.981],
      [0.811, 7.178, -1.086, 0.858],
    ];
    for (const [index, [bx, by, bz, r]] of clusters.entries()) {
      const bend = [bx * 0.47 + 0.096, 3.532 + (by - 3.532) * 0.413, bz * 0.62 + 0.18];
      limb(fork, bend, index < 2 ? 0.077 : 0.046);
      const seed = [bx, by - 0.321, bz];
      limb(bend, seed, index < 2 ? 0.057 : 0.031);
      for (let j = 0; j < 7; j++) {
        const t = (TAU * j) / 7 + index * 0.91;
        const leaf = [
          bx + Math.sin(t) * r * 0.65,
          by + Math.sin(t * 2.416) * r * 0.578,
          bz + Math.cos(t) * r * 0.69,
        ];
        limb(seed, leaf, 0.018);
        for (let h = 0; h < 5; h++) {
          const a = t + 1.749 * h,
            sz = r * (0.76 + 0.403 * Math.cos(t + h));
          put(
            'plane',
            leaf[0] + 0.29 * Math.cos(a),
            leaf[1] + 0.27 * Math.sin(a),
            leaf[2] + 0.37 * Math.cos(a * 1.53),
            sz * 1.25,
            sz * 1.109,
            1,
            [0x6f943a, 0x6d9539, 0x769c39, 0x598033, 0x4f7428][h],
            mat.foliage,
            [-0.346 - 0.819 * Math.abs(Math.cos(a)), a, Math.sin(a) * 0.634, 'YXZ'],
            h < 1,
            true,
          );
        }
      }
    }
  });
}
export function northCourts(k, plants) {
  const { ground, board, mat, box, put, stick, wall, pole, contact } = k;
  const { x0, x1, z0, z1 } = ext;
  const worn = concrete();
  const coating=paintMat(worn,{emissive:0xbfb09c,emissiveIntensity:.32,emissiveMap:worn});
  let coloured;
  k.modernCourt=false;
  k.setCourt=(on)=>{
    if(on===k.modernCourt)return;
    if(on)coloured??=resurfacedCourt(ext,paving);
    coating.map=coating.emissiveMap=on?coloured:worn;
    coating.emissiveIntensity=on?.215:.32;
    k.setLayer("cementPits",!on);
    k.setLayer("paintedGoals",on);
    k.setLayer("mottoBank",on);
    k.modernCourt=on;
    for(const set of k.minDeskSwitches||[])set(on);
    k.refreshRooms=true;
  };
  board(
    (x0 + x1) / 2,
    LOW + 0.012,
    (z0 + z1) / 2,
    x1 - x0,
    z1 - z0,
    coating,
    [-half, 0, 0],
  );
  const glass = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.266,
    color: 0x9bb9b3,
    depthWrite: false,
  });
  // Keep geometry and colliders together. The two practice baskets
  // face one another along Z, unlike the old cross-court basket.
  k.detailLayer('paintedGoals',()=>{
    for (const [x,z,yaw] of paintedHoops) courtyardGoal(k,x,z,yaw,false,glass);
    // The later view has trees outside the two short baselines, on the
    // Yi side. Leave the court, the gallery and the stair approach open.
    seededLayout(201608,()=>{
      for (const [x,z,scale] of [[-5.23,-73.03,.94],[-5.92,-47.67,.9]]) {
        const first=k.trees.length;
        ground(x,z,1.55,1.55,0x78553e,LOW+.042,mat.granite);
        for (const side of [-1,1]) {
          box(x+side*.768,LOW+.098,z,.103,.153,1.616,0xc9be9f,mat.granite);
          box(x,LOW+.098,z+side*.768,1.451,.153,.103,0xc9be9f,mat.granite);
        }
        plants.tree(x,z,scale,'green',LOW+.049,2);
        k.trees[first].paintedCourt=true;
      }
    });
  });
  // The old tree wells interrupt the continuous coloured playing surface.
  const firstPit=k.trees.length;
  k.detailLayer("cementPits",()=>{
  for (const a of hoops) courtyardGoal(k,...a,glass);
  for (let [x, z, size, prop] of [
    [-21.049, -66.535, 1, true],
    [-4.937, -45.847, 0.843, false],
  ]) {
    const v = LOW + 0.016;
    ground(x, z, 2.316, 2.109, 0x69573c, v + 0.054, mat.granite);
    for (const s of [-1, 1]) {
      box(x + s * 1.109, v + 0.082, z, 0.123, 0.177, 2.151, 0xb4ab99, mat.granite);
      box(x, v + 0.082, z + s * 1.004, 2.224, 0.177, 0.135, 0xb5ae9b, mat.granite);
    }
    if (x < -16) courtyardTree(k, x, z, v + 0.081);
    else plants.tree(x, z, size, 'green', v + 0.081, 2);
    wall(x, z, 2.09, 1.984, LOW, v + 0.212);
    if (prop) {
      const n = x < -16 ? 4 : 3;
      for (let i = 0; i < n; i++) {
        let t = (x < -16 ? 0.208 : 0.297) + (TAU * i) / n;
        let bottom = [x + 1.782 * Math.cos(t), v + 0.037, z + 1.764 * Math.sin(t)];
        const top = [x + 0.083 + Math.cos(t) * 0.181, v + 3.147, z + 0.012 + Math.sin(t) * 0.146];
        stick(bottom, top, 0.049, 0x59472e, false, mat.bark);
        for (let t of [0.063, 0.847, 0.886]) {
          const start = bottom.map((v, i) => v + t * (top[i] - v));
          const end = bottom.map((v, i) => v + (t + 0.012) * (top[i] - v));
          stick(start, end, 0.056, 0x393932, false, mat.base, false);
        }
        stick(bottom, [bottom[0], v + 0.292, bottom[2]], 0.063, 0x363c32, false);
        // Keep the space underneath the bracing traversable where it really clears an adult.
        for (let j = 0; j < 7; j++) {
          const t = (j + 0.5) / 7;
          wall(
            bottom[0] + (top[0] - bottom[0]) * t,
            bottom[2] + (top[2] - bottom[2]) * t,
            0.188,
            0.188,
            v + j * 0.444,
            v + (j + 1) * 0.446,
          );
        }
      }
      for (let i = 0; i < 3; i++) pole(x + 0.081, v + 2.985 + 0.071 * i, z, 0.287, 0.055, 0x464239, 13);
    }
    for (let i = 0; i < 21; i++) {
      const t = rand(0, TAU),
        r = rand(0.38, 0.907);
      put(
        'plane',
        x + r * Math.cos(t),
        v + 0.203,
        z + r * Math.sin(t),
        0.483,
        0.326,
        1,
        pick([0x709132, 0x657929, 0x89a549]),
        mat.foliage,
        [-0.36, rand(0, TAU), 0.084, 'YXZ'],
        false,
      );
    }
    for (let j = 0; j < 164; j++) {
      const t = rand(0, TAU),
        r = rand(1.34, 4.96);
      put(
        'ball',
        x + Math.sin(t) * r,
        v + 0.007,
        z + Math.cos(t) * r,
        0.058,
        0.0045,
        0.024,
        pick([0x897441, 0x978349, 0x926844, 0xb19b69]),
        mat.base,
        t,
        false,
      );
    }
  }
  });
  for(let j=firstPit;j<k.trees.length;j++)k.trees[j].cementPit=true;
}
