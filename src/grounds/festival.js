import { GARAGE, MIN_PIERS, MIN_RISE, MIN_NORTH } from './terrain.js';
import { SOUTH, GATE, gateHeight, upperTread, upperRise } from './south-grade.mjs';
// Temporary decorations live in one reversible layer. No new audio, people,
// textures fetched from the network or permanent obstacles in the courtyard.
import * as T from 'three';
import { half, PI, TAU, paintMat, seededLayout, liveSurface, surface, rand } from '../engine/kit.js';
import { kunming } from '../shared/campus-time.js';

const red = 0xd92726,
  dark = 0x991324,
  gold = 0xffcd61;
const silk = [0xe72c2f, 0xffb537, 0xe63543, 0x42a694, 0xffc239, 0xe84225];

export function festival(k) {
  const { box, board, local, pole, stick, put } = k;
  const motion = { value: 0 };
  const cloth = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const bright = new T.MeshLambertMaterial({ emissive: 0x5d0900, emissiveIntensity: 0.44 });
  // A short crosswind lifts the free lower edge. The top hem stays attached.
  cloth.onBeforeCompile = (shader) => {
    shader.uniforms.weaveTime = motion;
    shader.vertexShader =
      'uniform float weaveTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      float t = weaveTime * 1.7 + instanceMatrix[3].x * .54 + instanceMatrix[3].z * .39;
      float swing = max(.0, .5 - position.y);
      transformed.z += swing * (.10 * sin(t + position.x * 2.2) + .042 * cos(t * .9 + position.y * 4.6));
      transformed.y += swing * swing * .036 * cos(t + position.x * 1.5);`,
      );
  };
  k.shapes.bunting = new T.BufferGeometry();
  k.shapes.bunting.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, 0.5, 0, 0, -0.5, 0, 0.5, 0.5, 0], 3),
  );
  k.shapes.bunting.computeVertexNormals();
  // A turned, pleated profile, with separate caps and tassels.
  const form = new T.SphereGeometry(1, 32, 10);
  const p = form.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const d = 1 - ((i % 33) % 2 ? 0 : 0.036);
    p.setXYZ(i, p.getX(i) * d, p.getY(i), p.getZ(i) * d);
  }
  form.computeVertexNormals();
  k.shapes.lampion = form;
  let year = 0;
  const lettering = new Map();
  function scroll(words) {
    if (lettering.has(words)) return lettering.get(words);
    const map = surface(144, 1152, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      ['#941529', '#dc202e', '#ef3640', '#d4212d', '#b8192b', '#e63535', '#991327'].forEach((col, i) =>
        g.addColorStop(i / 6, col),
      );
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffd778';
      ctx.lineWidth = 2.3;
      ctx.strokeRect(8, 11, w - 16, h - 22);
      ctx.fillStyle = '#ffe19d';
      for (const y of [57, h - 57]) {
        ctx.save();
        ctx.translate(w / 2, y);
        ctx.rotate(PI / 4);
        ctx.strokeRect(-15, -15, 30, 30);
        ctx.fillRect(-7, -7, 14, 14);
        ctx.restore();
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 95px "Songti SC","PingFang SC",serif';
      ctx.fillStyle = '#fff2ca';
      Array.from(words).forEach((c, i) =>
        ctx.fillText(c, w / 2, 112 + ((i + 0.5) * (h - 218)) / words.length, 108),
      );
    });
    const m = paintMat(map, { side: T.FrontSide });
    lettering.set(words, m);
    return m;
  }
  const emblem = liveSurface(256, 1024);
  const medallion = paintMat(emblem);
  function updateYear(now) {
    const y = kunming(now).y;
    if (year === y) return;
    year = y;
    const c = emblem.image.getContext('2d');
    const grad = c.createLinearGradient(0, 0, 240, 900);
    grad.addColorStop(0, '#9d111f');
    grad.addColorStop(0.55, '#e72228');
    grad.addColorStop(1, '#981421');
    c.fillStyle = grad;
    c.fillRect(0, 0, 256, 1024);
    c.strokeStyle = '#ffc866';
    c.lineWidth = 3;
    c.strokeRect(12, 14, 232, 996);
    for (const yc of [136, 896]) {
      c.beginPath();
      c.arc(128, yc, 88, 0, TAU);
      c.stroke();
      c.beginPath();
      c.arc(128, yc, 95, 0, TAU);
      c.stroke();
    }
    c.fillStyle = '#ffdf8e';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold italic 99px Georgia,serif';
    c.fillText(String(y - 1927), 121, 135, 151);
    c.font = 'bold 110px "Songti SC",serif';
    Array.from('欢迎回家').forEach((v, i) => c.fillText(v, 128, 329 + i * 131));
    c.font = 'bold 51px Georgia,serif';
    c.fillText('1927', 128, 864);
    c.fillRect(103, 897, 50, 3);
    c.fillText(String(y), 128, 927);
    emblem.needsUpdate = true;
  }
  updateYear();
  function panel(x, z, angle, bottom, h, text, depth = 0.52, tie = 0.08) {
    const w = text ? h / 8 : h / 4;
    local(x, bottom, z, angle, () => {
      for (const y of [0.022, h - 0.022]) {
        for (const dir of [-1, 1]) box(dir * w * tie, y, -depth / 2, 0.05, 0.054, depth, gold);
        box(0, y, 0, w + 0.09, 0.054, 0.055, gold);
      }
      box(0, h / 2, -0.024, w, h - 0.046, 0.035, dark);
      board(0, h / 2, 0.002, w, h - 0.05, text ? scroll(text) : medallion);
    });
  }
  function lantern(x, top, z, r) {
    local(x, top, z, 0, () => {
      const center = -r * 1.29;
      pole(0, -r * 0.28, 0, r * 0.029, r * 0.58, gold, 7);
      put('lampion', 0, center, 0, r, r * 0.83, r, 0xfd3e1e, bright, 0, false);
      for (const s of [-1, 1]) {
        pole(0, center + s * r * 0.794, 0, r * 0.375, r * 0.16, gold, 16);
        pole(0, center + s * r * 0.868, 0, r * 0.257, r * 0.069, dark, 16);
      }
      pole(0, center - r * 0.99, 0, r * 0.068, r * 0.28, red);
      pole(0, center - r * 1.14, 0, r * 0.123, r * 0.14, gold);
      for (let i = -1; i <= 1; i++)
        stick(
          [i * r * 0.068, center - r * 1.19, 0],
          [i * r * 0.108, center - r * 1.86, 0],
          r * 0.048,
          0xe52b22,
          false,
        );
    });
  }
  function flags(cx, y, cz, angle, w, sag, count, size = 1) {
    local(cx, y, cz, angle, () => {
      const h = (t) => -sag * 4 * t * (1 - t);
      for (let i = 0; i < count; i++) {
        const a = i / count,
          b = (i + 1) / count;
        const x = (a - 0.5) * w;
        const dy = h(b) - h(a);
        stick([x, h(a), 0], [x + w / count, h(b), 0], 0.013 * size, 0xc5a879, false, undefined, false);
        put(
          'bunting',
          x + (w / count) * 0.5,
          (h(a) + h(b)) * 0.5 - 0.29 * size,
          0,
          (w / count) * 0.83,
          0.58 * size,
          size,
          silk[i % silk.length],
          cloth,
          [0, 0, Math.atan2(dy, w / count)],
          false,
        );
      }
    });
  }
  function flowers(x, y, z, r) {
    local(x, y, z, 0, () => {
      put('branch', 0, 0.24 * r, 0, 0.44 * r, 0.47 * r, 0.44 * r, 0xbd5835);
      pole(0, 0.451 * r, 0, 0.461 * r, 0.124 * r, 0xe17943, 18);
      put('ball2', 0, 0.587 * r, 0, 0.64 * r, 0.39 * r, 0.633 * r, 0x3e702c);
      for (let n = 0; n < 24; n++) {
        const a = n * 2.399963,
          d = Math.sqrt(n / 24);
        const cx = Math.sin(a) * d * r * 0.6,
          cz = Math.cos(a) * d * r * 0.6;
        const cy = (0.616 + 0.347 * Math.sqrt(1 - d * d)) * r;
        const size = rand(0.079, 0.142) * r;
        put(
          'ball',
          cx,
          cy,
          cz,
          size,
          size * 0.88,
          size,
          n % 5 === 3 ? 0xffce4f : n % 3 ? 0xf53926 : 0xe11730,
          undefined,
          a,
          false,
        );
      }
    });
  }
  // Follow the real tread profile, including both the risers and the treads.
  function carpet(start, count, run, rise, dir, top = SOUTH.hall) {
    for (let i = 0; i < count; i++) {
      const y = top - (i + 1) * rise,
        z = start + (i + 0.5) * run * dir;
      for (const [x, w, c] of [
        [0, 4.68, 0xc51f2c],
        [-2.21, 0.055, gold],
        [2.21, 0.055, gold],
      ]) {
        box(x, y + (x ? 0.025 : 0.018), z + dir * 0.027, w, 0.01, run + 0.011, c, undefined, false);
        box(
          x,
          y + rise / 2 + 0.011,
          z + dir * (-run * 0.5 + (x ? 0.033 : 0.027)),
          w,
          rise + 0.014,
          0.008,
          c,
          undefined,
          false,
        );
      }
    }
  }
  seededLayout(1927101, () =>
    k.detailLayer('festival', () => {
      for (const f of [GATE.upper, GATE.lower]) carpet(f.start, f.count, f.run, f.rise, 1, f.top);
      carpet(SOUTH.gateTop, SOUTH.upperCount, upperTread, upperRise, -1);
      for (const [x, w, c] of [
        [0, 4.68, 0xc51f2c],
        [-2.21, 0.055, gold],
        [2.21, 0.055, gold],
      ]) {
        box(x, x ? 1.819 : 1.811, GATE.hallZ, w, 0.011, GATE.hallDepth + 0.086, c, undefined, false);
        box(x, GATE.platformY + (x ? 0.029 : 0.021), GATE.frontZ + 0.025, w, 0.011,
          GATE.platformDepth + 0.028, c, undefined, false);
      }
      for (const side of [-1, 1]) {
        // Clear both the lintel above the outer steps and the lower
        // crossbeam inside the gate. The front rods span a pair of columns.
        panel(side * 6.01, GATE.frontZ + 0.83, 0, 1.42, 7.79, null, 0.84, 0.39);
        lantern(side * 4.05, 9.41, GATE.frontZ + 0.34, 0.79);
        lantern(side * 3.28, 9.19, 79.24, 0.58);
        for (let j = 0; j < 6; j++) {
          const z = GATE.lower.start + (2 * j + 0.5) * GATE.lower.run;
          flowers(side * 6.55, gateHeight(z, true) + 0.009, z, 0.78);
        }
        for (const [index, x] of [1.4, 3.6, 5.83, 8.02].entries()) {
          const pos = side * x;
          pole(pos, 16.94, 93.71 + GATE.signExtension, 0.034, 2.46, 0xe6ceb1);
          put('ball', pos, 18.219, 93.71 + GATE.signExtension, 0.075, 0.075, 0.075, gold);
          put(
            'plane',
            pos + 0.763,
            17.56,
            93.71 + GATE.signExtension,
            1.53,
            1.007,
            1,
            silk[index + (side < 0 ? 1 : 0)],
            cloth,
            [0, 0.14, 0],
            false,
          );
        }
        const s = side < 0 ? 0 : 1;
        panel(
          side * 15.85,
          side < 0 ? GATE.west.face + 0.79 : 91.09,
          0,
          3.81,
          10.76,
          ['桃李芬芳满校园', '春风化雨育英才'][s],
          1.02,
          0.39,
        );
        panel(side * 6.81, 75.18, PI, 2.45, 6.48, null, 0.63, 0.20);
        // Keep the flags above shop signs and below the school name.
        const lineZ = side < 0 ? GATE.west.face + 0.82 : 94;
        flags(11.56 * side, 9.37, lineZ, 0, 6.70, 0.92, 10);
        stick([14.91 * side, 9.37, lineZ], [14.91 * side, 9.37, side < 0 ? GATE.west.face : 90], 0.032, 0xaaa091, false);
        if (side < 0) stick([-8.21, 9.37, lineZ], [-8.21, 9.37, GATE.frontZ + 0.62], 0.032, 0xaaa091, false);
        stick([5.76 * side, 8.97, 75.4], [5.76 * side, 9.56, 75.4], 0.025, 0xaaa091, false);
        stick([8.21 * side, 9.37, lineZ], [7.15 * side, 9.48, GATE.frontZ], 0.032, 0xaaa091, false);
      }
      flags(0, 9.31, GATE.frontZ + 0.62, 0, 8.17, 0.883, 13, 0.85);
      flags(0, 8.97, 75.4, 0, 11.52, 1.04, 17);
      // Streamers on the piers of Min and Cheng Yuan. Keep the view through
      // the arched ground-floor arcade and the signs on each landing clear.
      const pier = k.minScrollPier;
      for (const [i, words] of ['读好书交好友', '行远路做大事'].entries()) {
        if (i === 0) panel(pier.x, pier.z + 0.14, 0, 3.14 + MIN_RISE, 15.82, words, 0.17, 0.38);
        else panel(-13.2, MIN_NORTH.front + .43, 0, 3.14 + MIN_RISE, 15.82, words);
        panel(-45.01, [-66.13, -48.8][i], half, 3.14 + MIN_RISE, 15.82, words);
        // The south landing and handrail rise above the gallery coping.
        // Hang the matching pair above the rail, clear of both cornices.
        panel([33.86, 58.14][i], -11.9, 0, 5.08, 15.82, words, 0.66);
        panel([58.14, 33.86][i], 37.9, PI, 6.32, 14.58, words, 0.66);
        panel(12.36, [-6, 32][i], -half, 4.4, 15.52, words, 0.81);
      }
      for (let j = 0; j < 4; j++) {
        const y = 7.44;
        // End the bunting beside the trim, leaving room for its wind motion.
        if (j < 3) flags(-27.42 + j * 5.16, y, MIN_NORTH.front + .43, 0, 5.16, 0.414, 9, 0.88);
        flags(46 + (j - 1.5) * 5.4, 8.72, -12.11, 0, 5.4, 0.36, 9, 0.83);
        flags(46 + (j - 1.5) * 5.4, 8.72, 38.11, 0, 5.4, 0.36, 9, 0.83);
        for (const x of [12.21, 29.72]) {
          const z = -3.28 + j * 10.86;
          stick([x, 4.37, z], [x < 21 ? 13.12 : 28.89, 4.37, z], 0.035, 0x967348, false);
          lantern(x, 4.37, z, 0.394);
        }
      }
      // Mount lanterns on the piers, never over the lettering at the
      // centre of the bicycle, scooter and stair openings.
      for (const x of MIN_PIERS.slice(4,-1)) {
        stick([x, 2.52, GARAGE.door + .81], [x, 2.52, GARAGE.door + .24], 0.028, 0x90643d, false);
        lantern(x, 2.52, GARAGE.door + .81, 0.285);
      }
      for (const side of [-1, 1]) {
        flowers(-1.75, 0.615, 13 + side * 2.66, 0.88);
        flowers(-1.75, 0.615, 13 + side * 3.68, 0.85);
        lantern(2.96, 5.36, 13 + side * 9.81, 0.39);
      }
    }),
  );
  const moving = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active = false;
  k.festivalTime = (sec) => {
    if (active && moving) motion.value = sec;
  };
  k.refreshJubilee = updateYear;
  k.showFestival = (on) => {
    active = on;
    k.setLayer('festival', on);
    k.setLayer('bank', on);
  };
}
