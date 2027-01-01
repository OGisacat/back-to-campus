import * as T from 'three';
import { half, PI, labelTexture, surface } from '../engine/kit.js';
import {
  LOW, MIN_RISE as rise,
  MIN_HALL as hall,
  MIN_ACCESS as stepFree,
  MIN_FIRST as first,
  MIN_ATRIUM as atrium,
} from '../grounds/terrain.js';
import { upperLanding } from './upper-landing.js';
import { makeMinLift } from './min-lift.js';

// Each landing is shared with the corridor. The turn and step count
// are a walkable reconstruction, not measurements of the building.
export const corner = Object.freeze({
  ...first,
  toe: stepFree.startZ,
  porch: -72.114,
  porchY: hall.floor,
  foot: -73.701,
  landing: hall.floor,
  entry: hall.entry,
});
export { stepFree };

function accessibleEntry(k) {
  const { box, local, put, deck, ramp, wall, mat, board } = k,
    r = stepFree;
  const warm = 0x905335,
    bright = 0x925237,
    trim = 0x97958f;
  const top = r.high;
  function facing(x, y, z, w, h, d, col, m = mat.base) {
    box(x, y, z, w, h, d, col, m, false);
  }
  function handrail(x0, z0, y0, x1, z1, y1) {
    const dx = x1 - x0,
      dz = z1 - z0,
      dy = y1 - y0;
    const span = Math.hypot(dx, dz),
      pitch = Math.atan2(dy, span),
      len = Math.hypot(span, dy);
    const posts = Math.ceil(span / 1.33);
    local(x0, y0, z0, -Math.atan2(dz, dx), () => {
      // Height on each pier is measured from the ramp, not the courtyard.
      for (let i = 0; i <= posts; i++) {
        const x = (span * i) / posts,
          y = (dy * i) / posts;
        facing(x, y + 0.516, 0, 0.047, 1.04, 0.052, warm);
        facing(x, y + 0.056, 0, 0.085, 0.116, 0.089, 0x704739);
      }
      for (const h of [0.218, 0.465, 0.725, 1.013]) {
        const cap = h > 1;
        put(
          'box',
          span / 2,
          dy / 2 + h,
          0,
          len + 0.03,
          cap ? 0.051 : 0.028,
          cap ? 0.096 : 0.047,
          cap ? bright : warm,
          mat.base,
          [0, 0, pitch],
          false
        );
      }
      k.railing(span / 2, 0, span, 0.068, Math.min(0, dy) - 1.14, Math.max(0, dy) + 1.055).pad = 0.155;
    });
  }
  function pad(x0, x1, z0, z1, y) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      w = x1 - x0,
      d = z1 - z0;
    deck(x, z, w, d, y);
    facing(x, (y - 0.12) / 2, z, w, y + 0.01, d, 0xb7ad99, mat.granite);
    facing(x, y - 0.039, z, w, 0.078, d, 0xd6cfbf, mat.granite);
  }
  function run(name, x, z0, z1, y0, y1) {
    const dz = z1 - z0,
      w = r.laneWidth;
    const z = (z0 + z1) / 2,
      y = (y0 + y1) / 2;
    const pitch = -Math.atan((y1 - y0) / dz),
      length = Math.hypot(dz, y1 - y0);
    ramp(x, z0, z1, w, y0, y1);
    // A single solid plinth follows each slope. Its top and the physical
    // walking plane meet the level platforms at exactly the same heights.
    const solid = new T.BoxGeometry();
    const pos = solid.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const t = 0.5 + pos.getZ(i) * Math.sign(dz);
      pos.setY(i, pos.getY(i) < 0 ? -0.092 : y0 + (y1 - y0) * t - 0.074);
    }
    solid.computeVertexNormals();
    k.shapes[name] = solid;
    put(name, x, 0, z, w - 0.026, 1, Math.abs(dz), 0xaba394, mat.granite, 0, false);
    put('box', x, y - 0.041, z, w, 0.083, length, 0xd6cfbf, mat.granite, [pitch, 0, 0], false);
    for (const s of [-1, 1]) {
      put(
        'box',
        x + s * (w / 2 - 0.037),
        y + 0.02,
        z,
        0.081,
        0.104,
        length,
        trim,
        mat.granite,
        [pitch, 0, 0],
        false
      );
    }
    const count = Math.ceil(length / 0.218);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      put(
        'box',
        x,
        y0 + (y1 - y0) * t + 0.002,
        z0 + t * dz,
        w - 0.164,
        0.004,
        0.012,
        0xbfb6a5,
        mat.base,
        [pitch, 0, 0],
        false
      );
    }
  }

  run('accessOuter', r.upX, r.startZ, r.turnZ, r.low, r.rest);
  run('accessInner', r.returnX, r.turnZ, r.finishZ, r.rest, top);
  pad(r.wallX, r.railX, r.rearZ, r.turnZ, r.rest);
  // This level apron meets the existing portico at the right column.
  // Keep the full width of the top turn free of railings and extra slopes.
  pad(r.jointX, r.wallX, corner.foot, corner.porch, top);
  pad(r.wallX, r.dividerX, r.finishZ, corner.porch, top);
  pad(r.stepX, r.dividerX, corner.porch, r.frontZ, top);

  const railAlong = (x, z0, z1, y0, y1 = y0) => handrail(x, z0, y0, x, z1, y1);
  railAlong(r.railX, r.startZ, r.turnZ, r.low, r.rest);
  railAlong(r.dividerX + 0.036, r.startZ, r.turnZ, r.low, r.rest);
  railAlong(r.dividerX - 0.036, r.finishZ, r.turnZ, top, r.rest);
  railAlong(r.wallX, r.finishZ, r.turnZ, top, r.rest);
  for (const x of [r.railX, r.wallX]) railAlong(x, r.turnZ, r.rearZ, r.rest);
  handrail(r.wallX, r.rearZ, r.rest, r.railX, r.rearZ, r.rest);
  railAlong(r.dividerX - 0.036, r.finishZ, r.frontZ, top);
  handrail(r.stepX, r.frontZ, top, r.dividerX - 0.036, r.frontZ, top);
  railAlong(r.stepX, corner.porch, r.frontZ, top);
  // Cap the edge behind the top landing where it meets the brick pier.
  handrail(r.wallX, corner.foot, top, r.wallX, r.finishZ, top);

  const emblem = surface(180, 246, (g, w, h) => {
    g.fillStyle = '#245199';
    g.fillRect(0, 0, w, h);
    g.fillStyle = g.strokeStyle = '#f6f5e9';
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.arc(73, 35, 13, 0, 2 * Math.PI);
    g.fill();
    g.beginPath();
    g.moveTo(74, 57);
    g.lineTo(81, 107);
    g.lineTo(122, 107);
    g.lineTo(143, 145);
    g.lineTo(154, 140);
    g.moveTo(78, 79);
    g.lineTo(108, 79);
    g.moveTo(57, 87);
    g.arc(72, 122, 38, -1.99, -0.17, true);
    g.stroke();
    g.fillRect(13, 179, w - 26, 3);
    g.textAlign = 'center';
    g.font = 'bold 22px "PingFang SC",sans-serif';
    g.fillText('无障碍通道', 90, 220);
  });
  const pier = hall.entry + hall.opening / 2 + 0.221;
  box(pier, 2.289, -73.427, 0.423, 2.389, 0.157, 0xb9745c, mat.brick);
  board(pier, 2.524, -73.331, 0.359, 0.502, emblem);
  // The vine trails down the outside of the lower rail, leaving both
  // paths clear. The folded centre line catches the light on each leaf.
  const leaf = new T.BufferGeometry();
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0.42, 0, 0.064, 0.47, -0.158, 0.134, 0.32, -0.354, 0.197, 0.094, -0.39, 0.238, -0.224, -0.255,
        0.252, -0.554, 0, 0.227, -0.194, 0.246, 0.18, 0.09, 0.385, 0.108, 0.329, 0.343, 0.056, 0.47, 0.153,
        0.114, 0.205, 0, 0.195, -0.132, 0,
      ],
      3
    )
  );
  leaf.setIndex([
    0, 1, 10, 1, 2, 10, 2, 3, 10, 3, 11, 10, 3, 4, 11, 4, 5, 11, 5, 6, 11, 6, 7, 11, 7, 10, 11, 7, 8, 10, 8,
    9, 10, 9, 0, 10,
  ]);
  leaf.computeVertexNormals();
  k.shapes.porticoVine = leaf;
  const foliage = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const greens = [0x487733, 0x629343, 0x83ae4c, 0x4a7922, 0x6d9632, 0x5c8c2c, 0x9db84a, 0x457022];
  k.rampLeaves = () => {
    const stem = (a, b) => k.stick(a, b, 0.006, 0x657a38, false, mat.base, false);
    for (let i = 0; i < 21; i++) {
      const t = 0.033 + (0.932 * (i + 0.17 * Math.sin(i * 7.94))) / 20;
      const z = r.startZ + (r.turnZ - r.startZ) * t,
        x = r.railX + 0.066;
      const h = r.low + (r.rest - r.low) * t;
      const arch = h + 0.622 + 0.087 * Math.sin(i * 2.23);
      const length = Math.min(arch - 0.06, 0.754 + 0.196 * Math.sin(i * 8.17));
      const swing = 0.129 * Math.sin(i * 2.356);
      let prev = [x - 0.065, h + 0.728, z];
      const n = 6 + (i % 4);
      for (let j = 0; j <= n; j++) {
        const p = j / n;
        const a = i * 3.814 + j * 1.218;
        const v = [
          x + 0.026 + 0.035 * Math.sin(p * 4.68 + i),
          arch - p * length,
          z + swing * p + 0.034 * Math.cos(a),
        ];
        stem(prev, v);
        prev = v;
        for (let m = 0; m < (p < 0.49 ? 5 : 3); m++) {
          const theta = a + m * 2.393;
          const spread = (0.145 - 0.073 * p) * (0.81 + 0.27 * Math.sin(theta * 4.35));
          const scale = 0.122 + 0.032 * Math.cos(3.11 * theta) + 0.026 * (1 - p);
          put(
            'porticoVine',
            v[0] + 0.05 + spread * 0.53 * Math.cos(theta),
            v[1] + 0.035 * Math.sin(i + theta * 2),
            v[2] + spread * Math.sin(theta),
            scale,
            scale,
            scale,
            greens[(i * 5 + j + m * 3) % greens.length],
            foliage,
            [Math.sin(theta) * 0.72, 0.75 * Math.cos(theta + 0.52), 0.52 * Math.sin(0.72 * theta)],
            false
          );
        }
      }
    }
  };
}

// On the east side of the entrance the photo shows the fluted column,
// then a red brick return with a white mullioned window above the ramp.
function lobbySide(k) {
  const { box, wall, mat, local } = k;
  const length = hall.entrance - atrium.back;
  const brick = 0xc5775f,
    chalk = 0xf3ecdb;
  const pane = new T.MeshPhongMaterial({
    color: 0x73949d,
    transparent: true,
    opacity: 0.33,
    depthWrite: false,
    side: T.DoubleSide,
    shininess: 42,
    specular: 0x37505b,
  });
  local(hall.right, 0, (atrium.back + hall.entrance) / 2, half, () => {
    const left = -length / 2,
      right = length / 2;
    const a = left + 1.05,
      b = right - 0.247,
      sill = 1.501,
      head = 3.329 + rise;
    const fill = (l, r, low, high, z, depth, c, m = mat.base) => {
      box((l + r) / 2, (low + high) / 2, z, r - l, high - low, depth, c, m, false);
    };
    // Preserve the closed perimeter of the lobby and recess the glazing.
    wall(0, 0, length, 0.216, 0, 3.817 + rise);
    const pier = (l, r, lo, hi) => {
      fill(l, r, lo, hi, -0.034, 0.107, chalk, mat.facade);
      fill(l, r, lo, hi, 0.079, 0.128, brick, mat.brick);
    };
    pier(left, a, 0, 3.817 + rise);
    pier(b, right, 0, 3.817 + rise);
    pier(a, b, 0, sill);
    pier(a, b, head, 3.817 + rise);
    for (const [l, r] of [
      [left, a],
      [a, b],
      [b, right],
    ]) {
      const top = l === a ? sill : hall.floor + 1.16;
      fill(l, r, hall.floor, top, -0.109, 0.044, 0xe2e1d8, mat.tile);
      fill(l, r, hall.floor, hall.floor + 0.142, -0.119, 0.054, 0x837b70, mat.granite);
      if (l !== a) fill(l, r, top, top + 0.037, -0.119, 0.056, 0x9e9d8c, mat.granite);
    }
    fill(a, b, sill, head, 0, 0.024, 0xf5f8f6, pane);
    for (const x of [a, a + (b - a) * 0.41, a + (b - a) * 0.68, b])
      fill(x - 0.039, x + 0.039, sill, head, 0.016, 0.217, chalk);
    for (const y of [sill, head]) fill(a - 0.047, b + 0.047, y - 0.042, y + 0.042, 0.012, 0.24, chalk);
    fill(a - 0.066, b + 0.066, sill - 0.112, sill - 0.026, 0.021, 0.381, 0xede6d8, mat.granite);
    fill(left, right, 3.536 + rise, 3.677 + rise, 0.169, 0.153, 0xede5d3, mat.facade);
    fill(left, right, hall.floor - 0.039, hall.floor + 0.019, 0.137, 0.069, 0xe7dfce, mat.granite);
  });
}

// The 2017 and 2021 courtyard photographs show a band of glazing
// at the top of the broad steps. The opening follows the existing walk.
function hallFront(k) {
  const { box, local, mat } = k;
  const trim = 0xf0ede1;
  // A single two-sided pane is enough. Opaque reflective boxes and
  // shadow-casting leaves made this opening nearly black from indoors.
  const clear = new T.MeshPhongMaterial({
    color: 0xc2dfe5,
    transparent: true,
    opacity: 0.135,
    depthWrite: false,
    side: T.DoubleSide,
    shininess: 58,
    specular: 0x7e9198,
  });
  const pane = (x, y, z, w, h) => k.put('plane', x, y, z, w, h, 1, 0xffffff, clear, 0, false, false);
  local(0, LOW + corner.porchY, hall.entrance, 0, () => {
    const { left, right, entry, opening } = hall;
    const doorLeft = entry - opening / 2,
      doorRight = entry + opening / 2;
    const cap = 3.817 + rise - hall.floor,
      head = cap - 0.36,
      transom = hall.transom;
    k.wall((left + doorLeft) / 2, 0, doorLeft - left, 0.25, 0, cap);
    k.wall((right + doorRight) / 2, 0, right - doorRight, 0.25, 0, cap);
    k.wall(entry, 0, opening, 0.18, transom, cap).pad = 0.07;
    box((left + right) / 2, (cap + head) / 2, 0.015, right - left, cap - head + 0.03, 0.221, trim, mat.facade);
    box((left + right) / 2, head, 0.079, right - left, 0.101, 0.221, 0xd2c9b8);
    for (const [a, b, n] of [
      [left, doorLeft, 4],
      [doorRight, right, 3],
    ]) {
      const mid = (a + b) / 2,
        w = b - a;
      box(mid, 0.362, 0, w, 0.738, 0.248, 0xdcd8cb, mat.facade);
      box(mid, 0.752, 0.03, w + 0.04, 0.108, 0.31, trim, mat.granite);
      box(mid, 0.103, 0.095, w, 0.167, 0.088, 0x81796c, mat.granite);
      pane(mid, (head + 0.79) / 2, 0.002, w - 0.07, head - 0.79);
      for (let j = 1; j < n; j++)
        box(a + (w * j) / n, (head + 0.78) / 2, 0.01, 0.074, head - 0.757, 0.151, trim, mat.base, false);
      for (const h of [0.806, transom, head]) box(mid, h, 0.014, w, 0.077, 0.157, trim, mat.base, false);
    }
    for (const x of [left, doorLeft, doorRight, right])
      box(x, head / 2, 0.037, 0.149, head + 0.03, 0.266, trim, mat.facade);
    pane(entry, (head + transom) / 2, 0.004, opening - 0.12, head - transom);
    for (const s of [-1, 1])
      box(entry + (s * opening) / 6, (head + transom) / 2, 0, 0.067, head - transom, 0.144, trim);
    box(entry, transom, 0.028, opening, 0.09, 0.172, trim);
    box(entry, 0.019, 0.011, opening, 0.042, 0.204, 0xbdb5a6, mat.granite);
    // Swing both glass leaves past 90° against their side windows.
    // The right leaf folds closer to the glazing to clear the mirror foot.
    for (const s of [-1, 1]) {
      const fold = s > 0 ? 1.335 : .78;
      const w = opening / 2 - .058, hinge = entry + s * (opening / 2 - .079);
      const x = hinge + s*Math.sin(fold)*w/2, z = -Math.cos(fold)*w/2;
      local(x,0,z,-s*(half+fold),()=>{
        for(let j=0;j<5;j++) k.wall((j-2)*w/5,0,w/5,.097,0,transom).pad=.112;
        pane(0, 1.272, 0, w - 0.06, 2.279);
        for (const h of [0.105, 1.047, 2.386])
          box(0, h, 0, w, h === 0.105 ? 0.174 : 0.073, 0.086, h === 1.047 ? 0xac352b : trim, mat.base, false);
        for (const end of [-1, 1]) box((end * (w - 0.06)) / 2, 1.224, 0, 0.072, 2.401, 0.099, trim);
        for (const side of [-1, 1])
          box(-s * (w / 2 - 0.164), 1.166, side * 0.088, 0.037, 0.437, 0.042, 0xb7a271);
      });
    }
  });
}

export function glazedStair(k) {
  hallFront(k);
  const { box, wall, board, deck, ramp, local, mat, stick, put } = k;
  const b = k.blocks.find((a) => a.key === 'mn'),
    c = corner;
  const item = {
    x: (c.left + c.right) / 2,
    z: (c.back + c.front) / 2,
    w: c.right - c.left,
    d: c.front - c.back,
    // Upper landings share the same leading edge as the entrance flight.
    upper: { number: 1, x: c.splitX, z: (c.back+c.upperFront)/2, w: c.right-c.left, d: c.upperFront-c.back },
    run: c.front - c.endZ,
    landingOffset: c.landingZ - c.front,
    y: LOW,
    title: '1 号楼梯 · 白柱雨棚',
    levelPoses: [],
    portraitPoses: [null],
    paths: [],
    number: 1,
    outside: true,
  };
  b.stairs.push(item);
  k.flights.push(item);
  const ivory = 0xf3ede0,
    rail = 0x843c32,
    bronze = 0x77584a;
  const lamp = new T.MeshBasicMaterial({ color: 0xfffae4 });
  const sign = (s, w, h, size, bg = '#245f5c') =>
    new T.MeshBasicMaterial({
      map: labelTexture(s, { w, h, size, ink: '#fff5dd', bg, brush: false, margin: 0.058 }),
    });
  const floor = (x0, x1, z0, z1, h) => {
    deck((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, h);
    box((x0 + x1) / 2, h - 0.131, (z0 + z1) / 2, x1 - x0, 0.252, z1 - z0, 0xe2dbcd);
    box((x0 + x1) / 2, h - 0.024, (z0 + z1) / 2, x1 - x0, 0.048, z1 - z0, 0xd3c7b1, mat.granite, false);
  };
  function partition(x0, x1, z0, z1, y0, y1, color, finish = mat.base) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    box(x, (y0 + y1) / 2, z, x1 - x0, y1 - y0, z1 - z0, color, finish);
    wall(x, z, x1 - x0, z1 - z0, y0, y1);
  }
  function fixture(x, y, z, width = 1.435) {
    box(x, y, z, width, 0.072, 0.29, 0xaaa99c, mat.base, false);
    box(x, y - 0.052, z, width - 0.079, 0.035, 0.221, 0xffffff, lamp, false, false);
  }
  function banister(x0, y0, z0, x1, y1, z1, n = 9) {
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        x = x0 + (x1 - x0) * f,
        y = y0 + (y1 - y0) * f,
        z = z0 + (z1 - z0) * f;
      box(x, y + 0.497, z, 0.038, 1.053, 0.038, rail, mat.base, false);
      if (i === 0 || i === n) box(x, y + 0.953, z, 0.076, 0.15, 0.077, bronze, mat.base, false);
    }
    for (const h of [0.18, 0.78, 1.035]) {
      stick(
        [x0, y0 + h, z0],
        [x1, y1 + h, z1],
        h === 1.035 ? 0.055 : 0.022,
        h === 1.035 ? bronze : rail,
        false,
        mat.base,
        false
      );
    }
  }
  // Both runs are parallel to Z. The same endpoints define the tread
  // mesh, walking plane, two handrails and the guide's rise.
  function run(x, fromZ, toZ, start, end) {
    const width = (c.right - c.left) / 2;
    const length = Math.abs(toZ - fromZ);
    const steps = Math.round((end - start) / 0.167);
    const dz = (toZ - fromZ) / steps;
    const depth = Math.abs(dz);
    const rise = (end - start) / steps;
    const side = Math.sign(x - c.splitX);
    ramp(x, fromZ, toZ, width, start, end);
    put(
      'box', x, (start + end) / 2 - 0.129, (fromZ + toZ) / 2,
      width - 0.014, 0.181, Math.hypot(length, end - start), 0xe9e1d1,
      mat.base, [Math.atan2((end - start) * -Math.sign(dz), length), 0, 0]
    );
    for (let j = 0; j < steps; j++) {
      const z = fromZ + dz * (j + 0.5), y = start + rise * (j + 1);
      // Keep the core a little below its finish to avoid coplanar faces.
      box(x, y - 0.133, z, width - 0.016, 0.201, depth + 0.006, 0xcfb993, mat.granite, false);
      box(x, y - 0.021, z, width - 0.009, 0.041, depth + 0.028, 0xe5d3b0, mat.granite, false);
      // A yellow centre line continues over the risers on both flights.
      box(x,y+.003,z,.071,.006,depth+.019,0xca9229,mat.base,false);
      box(x,y-rise/2-.008,z-dz/2-Math.sign(dz)*.008,.071,rise+.012,.018,0xca9229,mat.base,false);
      for (const inset of [0.034, 0.067])
        box(x, y + 0.003, fromZ + dz * j + Math.sign(dz) * inset, width - 0.117, 0.007,
          0.015, 0x867e6e, mat.base, false);
    }
    const centre = c.splitX + side * 0.061;
    banister(centre, start, fromZ, centre, end, toZ, steps);
    const hand = x + side * (width / 2 - 0.112);
    stick([hand, start + 0.94, fromZ], [hand, end + 0.94, toZ], 0.037, bronze, false, mat.base, false);
    for (let j = 0; j <= 4; j++) {
      const t = j / 4, y = start + t * (end - start) + 0.94;
      const z = fromZ + t * (toZ - fromZ);
      box(hand, y - 0.067, z, 0.025, 0.136, 0.025, 0x62574d, mat.base, false);
      box(hand + side * 0.058, y - 0.129, z, 0.117, 0.023, 0.034, 0x62574d, mat.base, false);
    }
  }
  const top = b.step * (b.floors - 1)+rise;
  const at = (x, y, z) => ({ x, y: LOW + y, z });
  local(0, LOW, 0, 0, () => {
    // The school's photograph shows a broad flight between the two white
    // columns, a window bank on the left and the doorway to the right.
    const hallDepth = c.porch - hall.back;
    const left = -42.963,
      right = stepFree.stepX - 0.056;
    function stoneSteps(a, b, z0, z1, y0, y1, n) {
      const step = (z0 - z1) / n;
      ramp((a + b) / 2, z0, z1, b - a, y0, y1);
      for (let i = 0; i < n; i++) {
        const y = y0 + ((y1 - y0) * (i + 1)) / n,
          z = z0 - (i + 0.5) * step;
        // The stone cap covers the core. Equal top faces used to flicker
        // across the entire width of the steps as the camera climbed.
        box((a + b) / 2, (y + y0) / 2 - .044, z, b - a, y - y0 + .016, step + .002, 0xc9ae8b, mat.granite);
        const overhang = i===n-1 ? 0 : .018;
        box((a+b)/2,y-.023,z+(.018-overhang)/2,b-a+.028,.046,step+.018+overhang,0xecdbb7,mat.granite,false);
        for (const d of [0.024, 0.057])
          box(
            (a + b) / 2,
            y + 0.002,
            z + step / 2 - d,
            b - a - 0.068,
            0.005,
            0.012,
            0xa19175,
            mat.base,
            false
          );
        for (let j = 1; j < Math.round((b - a) / 1.059); j++) {
          box(
            a + ((b - a) * j) / Math.round((b - a) / 1.059),
            y - 0.016,
            z,
            0.008,
            0.045,
            step + 0.038,
            0xb4a386,
            mat.base,
            false
          );
        }
      }
    }
    stoneSteps(left, right, c.toe, c.porch, 0.025, c.porchY, 7);
    floor(-44.37, stepFree.jointX, c.foot, c.porch, c.porchY);
    box(
      -40.153,
      c.porchY * 0.5 - 0.033,
      (c.foot + c.porch) / 2,
      8.433,
      c.porchY,
      c.porch - c.foot,
      0xcdb796,
      mat.granite
    );
    for (const x of [left - 0.056, right + 0.056]) {
      for (let i = 0; i < 7; i++) {
        wall(
          x,
          c.toe - ((i + 0.5) * (c.toe - c.porch)) / 7,
          0.154,
          (c.toe - c.porch) / 7,
          0.002,
          (i + 1) * 0.154 + 0.012
        ).pad = 0.035;
        box(
          x,
          (i + 1) * 0.077,
          c.toe - ((i + 0.5) * (c.toe - c.porch)) / 7,
          0.154,
          (i + 1) * 0.154 + 0.024,
          (c.toe - c.porch) / 7 + 0.015,
          0xcfc1a1,
          mat.granite
        );
      }
    }
    // The right side is part of the level landing shared with the ramp.
    {
      const x=-44.32, bay=left;
      const dx = Math.abs(x - bay),
        cx = (x + bay) / 2;
      box(cx, c.porchY / 2, c.porch + 0.063, dx, c.porchY, 0.147, 0xbca482, mat.granite);
      wall(cx, c.porch, dx, 0.153, 0, c.porchY + 0.016).pad = 0.047;
      k.railing(x, (c.foot + c.porch) / 2, 0.134, c.porch - c.foot, 0, c.porchY + 1.065, c.porchY);
      box(
        x,
        c.porchY / 2 - 0.003,
        (c.foot + c.porch) / 2,
        0.144,
        c.porchY,
        c.porch - c.foot,
        0xd4c6ac,
        mat.granite
      );
      banister(x, c.porchY, c.foot, x, c.porchY, c.porch, 9);
    }
    accessibleEntry(k);

    // A single flat hall. The stair and lift share the far wall. Neither
    // occupies a classroom or projects into the upper gallery.
    floor(hall.left, hall.right, hall.back, c.foot, hall.floor);
    const mid = (hall.left + hall.right) / 2;
    const wide = hall.right - hall.left;
    box(mid, 0.458, (hall.back + c.foot) / 2, wide, 0.963, c.foot - hall.back, 0xbcb39d, mat.granite);
    const trim = (x, z, length, angle, base) =>
      local(x, base, z, angle, () => {
        box(0, 0.58, 0, length, 1.16, 0.044, 0xe2e1d8, mat.tile, false);
        box(0, 1.171, 0.009, length, 0.035, 0.058, 0x9e9d8c, mat.granite, false);
        box(0, 0.072, 0.011, length, 0.144, 0.059, 0x837b70, mat.granite, false);
      });
    for (const side of [-1, 1]) {
      const x = side < 0 ? hall.left : hall.right;
      const end = side < 0 ? hall.entrance : atrium.back;
      partition(x - 0.082, x + 0.082, hall.back, end, 0, 3.817 + rise, ivory, mat.facade);
      trim(x - side * 0.097, (hall.back+end)/2, end - hall.back, -side * half, hall.floor);
    }
    lobbySide(k);
    // Close the narrow side returns at the entrance only. The level
    // approach on the ramp side stays open as far as the porch rail.
    for (const [a, b] of [
      [hall.left, -44.349],
      [stepFree.jointX, hall.right],
    ]) {
      partition(a, b, c.foot, hall.entrance + 0.03, 0, 3.897+rise, 0xdcd6c8, mat.granite);
      box((a + b) / 2, 1.985+rise/2, hall.entrance + 0.151, b - a, 3.729+rise, 0.188, ivory, mat.facade);
    }
    for (let i = 1; i < 12; i++)
      box(
        hall.left + (wide * i) / 12,
        hall.floor + 0.004,
        (hall.back + c.porch) * 0.5,
        0.011,
        0.006,
        hallDepth - 0.12,
        0xb1a795,
        mat.base,
        false
      );
    for (let i = 0; i < 9; i++)
      box(
        mid,
        hall.floor + 0.004,
        hall.back + 0.103 + i * 0.901,
        wide,
        0.006,
        0.01,
        0xb1a795,
        mat.base,
        false
      );
    for (const z of [hall.back + 0.515, hall.entrance - 0.153])
      box(mid, hall.floor + 0.008, z, wide - 1.07, 0.008, 0.082, 0xa16c59, mat.granite, false);
    for (const x of [hall.left + 0.523, hall.right - 0.523])
      box(
        x,
        hall.floor + 0.008,
        (hall.back + hall.entrance + 0.362) / 2,
        0.082,
        0.008,
        hall.entrance - hall.back - 0.584,
        0xa16c59,
        mat.granite,
        false
      );
    // Recessed panels in the middle of their own soffit bays, not on beams.
    for (const x of [-43.19, -39.49, -36.721]) {
      fixture(x, 3.724+rise, -75.49, 1.157);
      fixture(x, 3.732+rise, -78.839, 1.157);
    }
    const jamb = hall.entry - hall.opening / 2 - 0.221;
    box(jamb, 2.289+rise/2, -73.427, 0.41, 2.389+rise, 0.157, 0xe4e0d1, mat.facade);
    board(
      jamb,
      2.476,
      -73.331,
      0.306,
      0.828,
      labelTexture('1号楼梯', {
        w: 182,
        h: 468,
        size: 94,
        vertical: true,
        bg: '#f4f3df',
        ink: '#253d55',
        brush: false,
      })
    );
    box(hall.entry, 3.792, hall.entrance - 0.116, 0.857, 0.235, 0.126, 0xe4e2d3);
    board(hall.entry, 3.792, hall.entrance - 0.186, 0.785, 0.193, sign('安全出口', 384, 91, 65), PI);
    // Small potted plants border the left window and both column feet.
    // Foliage textures are prepared together with the rest of the grounds.
    k.porchPlants = () =>
      local(0, LOW, 0, 0, () => {
        function pot(x, y, z, r, n) {
          put('branch', x, y + 0.451 * r, z, r, 0.921 * r, r, 0xad6341, mat.base, [0, 0, PI], false);
          put('cyl', x, y + 0.857 * r, z, 1.981 * r, 0.221 * r, 1.981 * r, 0xbc6c4d, mat.base, 0, false);
          put('cyl', x, y + 0.964 * r, z, 1.796 * r, 0.026 * r, 1.796 * r, 0x453125, mat.base, 0, false);
          put(
            'ball2',
            x,
            y + 1.556 * r,
            z,
            r * 0.927,
            r * 0.87,
            r * 0.848,
            n % 2 ? 0x365123 : 0x486229,
            mat.base,
            [0.097, n, 0.19],
            false
          );
          for (let j = 0; j < 8; j++) {
            const a = n + j * 2.39;
            put(
              'plane',
              x + Math.cos(a) * r * 0.612,
              y + (1.84 + 0.271 * Math.sin(a)) * r,
              z + Math.sin(a) * r * 0.686,
              r * 2.513,
              r * 2.343,
              1,
              j % 3 ? 0x437a32 : 0x7c983d,
              mat.foliage,
              [-0.319 - j * 0.087, a, 0.188, 'YXZ'],
              false
            );
          }
          if (n % 2 === 0)
            for (let j = 0; j < 5; j++)
              put(
                'ball2',
                x + Math.cos(j * 2.4) * r * 0.57,
                y + (2.335 + Math.sin(j) * 0.278) * r,
                z + Math.sin(j * 2.4) * r * 0.477,
                r * 0.241,
                r * 0.259,
                r * 0.214,
                0xd54e45,
                mat.base,
                [j, j, 0.29],
                false
              );
        }
        pot(hall.left + 0.54, c.porchY, hall.back + 0.56, 0.335, 1);
        wall(hall.left + 0.54, hall.back + 0.56, 0.593, 0.595, c.porchY, c.porchY + 0.543).pad = 0.15;
        for (let j = 0; j < 4; j++) pot(-43.553, c.porchY, -72.454 - j * 0.244, 0.153, j);
        wall(-43.553, -72.956, 0.338, 1.231, c.porchY, c.porchY + 0.403);
        for (const s of [-1, 1]) {
          const x = s === 1 ? -35.731 : -43.726;
          for (let i=0;i<(s>0?3:5);i++)pot(x+(i-2)*.326,.016,-69.312,.202,i);
          for (let j = 0; j < 4; j++) {
            if (s < 0) pot(x,.031,-69.843-j*.537,.303,j);
            else pot(-36.485,.08+.146*j,-69.83-j*.334,.179,j);
          }
          wall(x - (s > 0 ? .321 : 0), -69.34, s > 0 ? .921 : 1.595, .284, .009, .468).pad=.152;
          if (s<0) wall(x,-70.73,.463,2.218,0,.779);
          else wall(-36.485,-70.331,.281,1.276,0,.92).pad=.113;
        }
        k.rampLeaves();
      });
    item.levelPoses.push([c.entry, -66.713, 0, 0.036, 0]);
    const step = b.step, firstTop=step+rise;
    const span = c.right - c.left, lane = span / 2;
    const depth = c.front - c.back;
    const roof = b.height + rise;
    // Full-height enclosure. A single opening spans both lanes, flush
    // with the gallery. There is no side entrance on the parking level.
    partition(c.left - 0.138, c.left, c.back, c.front, 0, roof, ivory);
    partition(c.left - 0.137, c.right, c.back - 0.12, c.back, 0, roof, ivory);
    partition(c.right, c.right + 0.135, c.back, c.front, 0, roof, ivory);
    floor(c.left, c.right, c.back, c.front, hall.floor);
    // Show the sloping soffit above a shallow tiled recess on the left.
    // Close it where headroom under the returning flight starts to drop.
    const inset = 1.16;
    // Keep the padded collision volume below the inclined walking plane
    // across the full thickness of the wall and its contact margin.
    const returnRun = c.upperFront - c.endZ;
    const underside = firstTop - (inset + .13 + .26 + c.upperFront - c.front) *
      (firstTop - hall.floor) / (2 * returnRun) - 0.214;
    partition(c.left, c.splitX, c.front - inset - 0.13, c.front - inset,
      hall.floor, underside, ivory);
    trim(c.downX, c.front - inset + 0.023, lane, 0, hall.floor);
    trim(c.left + 0.024, c.front - inset / 2, inset, half, hall.floor);
    // Solid side of the first steps, below the balusters.
    const angle = Math.atan2((firstTop - hall.floor) / 2, item.run);
    put('box', c.splitX - 0.015, hall.floor + (firstTop - hall.floor) / 4 - .089,
      (c.front + c.endZ) / 2, .144, .243, item.run / Math.cos(angle), 0xdccfbb,
      mat.granite, [angle, 0, 0], false);
    k.railing(c.splitX, (c.front + c.endZ) / 2, 0.071, c.front - c.endZ - 0.008,
      hall.floor, top + 1.06).pad = 0.125;
    for (let i = 0; i < b.floors; i++) {
      const front = i ? c.upperFront : c.front;
      const base = i ? i * step + rise : 0;
      const from = i === 0 ? c.landing : base;
      const cap = (i + 1) * step + rise, last = i === b.floors - 1;
      const gap = hall.liftWidth / 2;
      const [leftCar,rightCar] = hall.liftXs;
      // No opening behind the lifts. The outside corridor wraps around
      // the stairwell and meets the north classrooms beyond the bank.
      for (const [l, r] of [
        [c.right, leftCar - gap], [leftCar + gap, rightCar - gap],
        [rightCar + gap, hall.right],
      ]) {
        partition(l,r,hall.back-.159,hall.back,base,cap-.122,ivory,mat.facade);
        trim((l+r)/2,hall.back+.017,r-l,0,from);
      }
      if (i) {
        // A continuous back wall separates the lift machinery from the
        // straight gallery. Fill the gaps between the two shafts as well.
        partition(c.right,hall.right,hall.back-hall.liftDepth-.145,
          hall.back-hall.liftDepth-.012,base,cap-.12,ivory,mat.facade);
        upperLanding(k,i,base,cap);
        trim(c.left-.146,(c.back+c.front)/2,c.front-c.back,-half,base);
        item.levelPoses.push([c.splitX, front + 2.726, last ? -0.31 : 0.306, last ? 0.209 : 0.302, base + 0.025]);
        // Centre the active flight under its lintel on narrow screens.
        item.portraitPoses.push(last
          ? [c.splitX, front + 2.726, -0.31, 0.337, base + 0.025]
          : [c.upX, front + 2.45, 0, 0.421, base + 0.025]);
      }
      for (const x of hall.liftXs)
        box(x, from + (i ? .023 : .014), hall.back+.16, 1.41,.012,.32,0x828577,mat.granite,false);
      // The green sign stays directly above the uphill half. On the top
      // floor it marks the only remaining route, the flight down.
      const signX = last ? c.downX : c.upX;
      // Along the upper gallery the tray and soffit drop below the slab.
      // Extend the lintel down and keep the lettering below both.
      const signY = cap - (i ? 0.824 : 0.466);
      const beamTop = cap - 0.23, beamBottom = signY - 0.234;
      box(c.splitX, (beamTop + beamBottom) / 2, front - 0.072, span + 0.013, beamTop - beamBottom,
        0.19, 0xe9e6d8, mat.facade);
      board(signX, signY, front + 0.032, 1.132, 0.304, sign(i ? '1 号楼梯' : '1F  1 号楼梯', 435, 100, 64));
      if (last) {
        // Close the unused uphill opening at the roof while keeping the
        // left flight and the full corridor clear for the descent.
        banister(c.splitX, base, front, c.right, base, front, 12);
        k.railing(c.upX, front, lane, 0.086, base - 0.09, base + 1.134).pad = 0.119;
        banister(c.splitX, base, front, c.splitX, base, c.endZ, 13);
        fixture(c.splitX, cap - 0.535, (front + c.endZ) / 2, 1.413);
        break;
      }

      const midY = (from + cap) / 2;
      run(c.upX, front, c.endZ, from, midY);
      floor(c.left, c.right, c.back, c.endZ, midY);
      run(c.downX, c.endZ, c.upperFront, midY, cap);
      for (const x of [c.downX,c.upX])
        box(x,midY+.004,(c.turnZ+c.endZ)/2,.071,.007,c.endZ-c.turnZ,0xca9229,mat.base,false);
      box(c.splitX,midY+.004,c.turnZ,lane+.071,.007,.071,0xca9229,mat.base,false);
      // The landing has one continuous side-to-side crossing behind the
      // centre handrail. Align the band and the lights to that half-storey.
      trim(c.splitX, c.back + 0.021, span, 0, midY);
      for (const s of [-1, 1])
        trim(c.splitX + s * (lane - 0.022), c.turnZ, c.endZ - c.back, -s * half, midY);
      for (const [x,label] of [[c.upX,'←  ' + (i+2) + ' 楼'],[c.downX, i+1+' 楼  →']])
        board(x, midY+1.741, c.back+.038, .814,.296,sign(label,437,148,83));
      const nextSoffit = i === b.floors - 2 ? roof - 0.505 : cap + step / 2 - 0.257;
      fixture(c.splitX, nextSoffit - 0.038, c.turnZ, 1.412);
      item.paths.push([
        at(c.upX, from, i ? c.upperLandingZ : c.landingZ),
        at(c.upX, midY, c.turnZ),
        at(c.downX, midY, c.turnZ),
        at(c.downX, cap, c.upperLandingZ),
      ]);
    }
  });
  k.minLift = makeMinLift(k, b);
}
