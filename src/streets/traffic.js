import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PI, half, rand, surface } from '../engine/kit.js';
// Each moving vehicle carries collision dimensions derived from its mesh.
// The visual and physical body follow the same four lanes on 121 Street.
const charcoal = 0x202930,
  aluminium = 0xbdc6c2,
  headlight = 0xffefc2;
function vehicle(style, tint) {
  const parts = [];
  function part(g, x, y, z, col, rot = [0, 0, 0]) {
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)).setPosition(x, y, z));
    const c = new T.Color(col),
      N = g.getAttribute('position').count,
      colors = new Float32Array(N * 3);
    for (let j = 0; j < N; j++) colors.set([c.r, c.g, c.b], j * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }
  const block = (x, y, z, w, h, d, col, rot) => part(new T.BoxGeometry(w, h, d), x, y, z, col, rot);
  const tyre = (x, y, z, r, thick, col) =>
    part(new T.CylinderGeometry(r, r, thick, 14), x, y, z, col, [half, 0, 0]);
  function wheels(axle, r, width) {
    for (let s of [-1, 1])
      for (let d of [-1, 1]) {
        tyre(axle * s, r, width * d, r, 0.203, 0x232326);
        tyre(axle * s, r, (width + 0.114) * d, r * 0.574, 0.036, aluminium);
        tyre(axle * s, r, (width + 0.135) * d, r * 0.261, 0.024, 0x5c6669);
      }
  }
  if (style === 'bus') {
    const cream = 0xf4f2dc;
    block(0, 1.572, 0, 10.88, 2.42, 2.39, cream);
    block(0, 0.743, 0, 10.92, 0.69, 2.422, tint);
    block(0, 1.73, 0, 10.89, 1.34, 2.416, 0x1e3136);
    block(-1.05, 2.877, 0, 4.73, 0.289, 1.92, 0xa6b2ae);
    for (let i = 0; i < 7; i++) block(i * 0.536 - 2.8, 3.038, 0, 0.32, 0.041, 1.52, 0x829093);
    for (let s of [-1, 1]) {
      for (let n = 0; n < 9; n++) {
        let x = n * 1.176 - 4.702;
        if (s === 1 && [3, 8].includes(n)) {
          block(x, 1.514, 1.229, 1.074, 2.16, 0.103, charcoal);
          for (let d of [-1, 1]) block(x + d * 0.247, 1.54, 1.294, 0.418, 1.832, 0.04, 0x34535a);
          continue;
        }
        block(x, 1.749, s * 1.219, 1.075, 1.088, 0.048, n % 3 === 0 ? 0x39585b : 0x3a606b);
        block(x, 1.94, s * 1.245, 1.061, 0.047, 0.044, charcoal);
        block(x, 2.13, s * 1.25, 0.037, 0.331, 0.037, charcoal);
        block(x, 1.447, s * 1.261, 0.611, 0.165, 0.026, 0x30444b);
      }
      block(0, 0.937, s * 1.223, 10.73, 0.119, 0.044, 0xf1e3b4);
      block(s * 5.469, 1.819, 0, 0.079, 1.44, 2.29, 0x2d505a);
      block(s * 5.517, 2.458, 0, 0.059, 0.42, 1.94, 0x162321);
      for (let i = 0; i < 3; i++) block(s * 5.552, 2.446, -0.5 + i * 0.48, 0.017, 0.121, 0.283, 0xe2bd5b);
      block(5.514, 0.77, s * 0.829, 0.105, 0.212, 0.44, headlight);
      block(-5.514, 0.809, s * 0.95, 0.099, 0.421, 0.208, 0x9f211d);
      block(5.46, 2.52, s * 1.292, 0.136, 0.06, 0.528, charcoal);
      block(5.47, 2.263, s * 1.508, 0.153, 0.458, 0.106, charcoal);
    }
    block(5.485, 1.076, 0, 0.122, 0.086, 2.32, 0xeae9da);
    block(5.53, 0.385, 0, 0.072, 0.112, 2.378, 0x333e41);
    for (let i = 0; i < 4; i++) block(5.501, 0.722 + i * 0.056, 0, 0.049, 0.025, 1.012, 0x364e55);
    for (const s of [-1, 1]) {
      block(5.495, 0.737, s * 0.829, 0.122, 0.29, 0.537, 0x2b343e);
      block(5.558, 0.75, s * 0.829, 0.028, 0.197, 0.436, headlight);
      block(5.566, 0.752, s * 1.079, 0.033, 0.202, 0.081, 0xe4952c);
      block(5.569, 0.749, s * 0.839, 0.032, 0.21, 0.026, 0xbcc5c6);
      block(5.49, 0.503, s * 0.772, 0.115, 0.056, 0.239, 0xf5daab);
      block(5.491, 2.758, s * 0.917, 0.084, 0.036, 0.107, 0xffe5a7);
      for (let q = 0; q < 7; q++) block(-4.339 + q * 1.033, 1.113, s * 1.227, 0.892, 0.088, 0.028, 0xcee1d5);
    }
    block(5.516, 0.514, 0, 0.068, 0.156, 0.46, 0xd3a72d);
    wheels(3.38, 0.48, 1.135);
  } else {
    const cab = style === 'taxi',
      van = style === 'van',
      h = van ? 1.87 : 1.328;
    block(0, 0.623, 0, 4.361, 0.652, 1.696, tint);
    block(-0.1, 0.332, 0, 4.085, 0.172, 1.643, 0x353c3e);
    block(0, 0.871, 0, 4.265, 0.21, 1.733, cab ? 0xf2f1e4 : tint);
    const rear = van ? -2 : -1.48,
      topBack = van ? -1.995 : -1.049,
      tip = van ? 1.745 : 1.432,
      topFront = van ? 1.392 : 0.638;
    const sx = (topBack + topFront) / 2,
      sWidth = topFront - topBack;
    block(sx, (h + 0.95) / 2, 0, sWidth, h - 0.95, 1.536, 0x38525c);
    block(sx, h + 0.027, 0, sWidth + 0.09, 0.113, 1.547, cab ? 0xdddabd : tint);
    for (let [a, b] of [
      [rear, topBack],
      [tip, topFront],
    ]) {
      const theta = Math.atan2(h - 0.887, b - a);
      block((a + b) * 0.5, (h + 0.887) * 0.5, 0, Math.hypot(b - a, h - 0.887), 0.072, 1.538, 0x355463, [
        0,
        0,
        theta,
      ]);
      for (let s of [-1, 1])
        block((a + b) * 0.5, (h + 0.887) * 0.5, s * 0.777, Math.hypot(b - a, h - 0.887), 0.076, 0.071, tint, [
          0,
          0,
          theta,
        ]);
      const p = new T.Shape();
      p.moveTo(a, 0.895);
      p.lineTo(b, 0.895);
      p.lineTo(b, h);
      p.closePath();
      for (let s of [-1, 1]) part(new T.ShapeGeometry(p), 0, 0, s * 0.761, 0x364f56);
    }
    for (let side of [-1, 1]) {
      block(-0.183, (h + 0.94) * 0.5, 0.781 * side, 0.081, h - 0.89, 0.084, 0x253539);
      if (van) block(-1.27, 1.39, 0.783 * side, 0.076, 0.961, 0.068, tint);
      block(0.89, 1.01, side * 0.902, 0.199, 0.096, 0.163, tint);
      block(0, 0.596, 0.861 * side, 4.123, 0.056, 0.03, 0x48484a);
      for (let j = 0; j < 2; j++) block(-0.89 + j * 1.18, 0.798, side * 0.87, 0.169, 0.039, 0.02, aluminium);
      block(2.185, 0.74, side * 0.625, 0.053, 0.17, 0.37, headlight);
      block(-2.19, 0.7, 0.65 * side, 0.068, 0.218, 0.37, 0xbb413c);
    }
    for (let i of [-1, 1]) {
      block(i * 2.201, 0.488, 0, 0.041, 0.144, 0.429, 0x1b4d80);
      block(i * 2.207, 0.683, 0, 0.056, 0.188, 0.631, charcoal);
    }
    if (cab) block(0, h + 0.164, 0, 0.327, 0.169, 0.59, 0xe8ede4);
    wheels(1.428, 0.319, 0.768);
  }
  const geo = mergeGeometries(parts);
  geo.computeBoundingBox();
  geo.userData.kind = style;
  return geo;
}
// Destination glass, reflected shopfronts and rubber-edged wipers are drawn
// locally. The two route numbers appear in the 2014 stop guide.
function busFace(route) {
  const tex = surface(640, 420, (c, w, h) => {
    const g = c.createLinearGradient(0, 12, 0, h);
    g.addColorStop(0, '#799495');
    g.addColorStop(0.37, '#556c72');
    g.addColorStop(0.66, '#223d48');
    g.addColorStop(1, '#192f37');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.save();
    c.globalAlpha = 0.22;
    for (let i = 0; i < 7; i++) {
      const y = 166 + 25 * Math.sin(i * 2.59),
        x = i * 91;
      c.fillStyle = i % 2 ? '#c8bca1' : '#a59881';
      c.fillRect(x, y, 90, 198);
      for (let m = 0; m < 4; m++) {
        for (let j = 0; j < 3; j++) {
          c.fillStyle = '#1a282c';
          c.fillRect(x + 9 + j * 25, y + m * 31 + 8, 18, 19);
        }
      }
    }
    c.restore();
    c.fillStyle = '#1b2e33';
    c.fillRect(5, 361, 630, 59);
    for (const x of [7, 155, 286, 597]) {
      c.fillStyle = '#38454a';
      c.fillRect(x, 89, 6, 265);
      c.fillStyle = '#c4bc89';
      c.fillRect(x + 1, 91, 2, 264);
    }
    c.fillStyle = '#26383a';
    c.fillRect(429, 236, 88, 121);
    c.strokeStyle = '#17252b';
    c.lineWidth = 14;
    c.beginPath();
    c.ellipse(493, 354, 77, 23, -0.09, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#ffffff19';
    c.beginPath();
    c.moveTo(314, 0);
    c.lineTo(438, 0);
    c.lineTo(99, 420);
    c.lineTo(0, 420);
    c.fill();
    c.fillStyle = '#17242a';
    c.fillRect(0, 0, w, 101);
    c.fillStyle = '#0c171b';
    c.fillRect(36, 6, 568, 83);
    c.fillStyle = '#fadd75';
    c.textBaseline = 'middle';
    c.font = 'bold 65px system-ui';
    c.fillText(route, 70, 46);
    c.font = 'bold 51px "PingFang SC",sans-serif';
    c.fillText('途经  一二一大街', 201, 48);
    c.strokeStyle = '#1213119e';
    c.lineWidth = 1.07;
    c.beginPath();
    for (let y = 6; y < 91; y += 4) {
      c.moveTo(20, y);
      c.lineTo(620, y);
    }
    for (let x = 21; x < 620; x += 4) {
      c.moveTo(x, 7);
      c.lineTo(x, 90);
    }
    c.stroke();
    c.fillStyle = '#eee7da';
    c.fillRect(16, 282, 98, 66);
    c.fillStyle = '#1d624a';
    c.font = '800 53px system-ui';
    c.fillText(route, 23, 314);
    c.lineWidth = 11;
    c.strokeStyle = '#253237';
    c.strokeRect(5, 5, w - 10, h - 10);
    c.lineWidth = 4;
    c.strokeStyle = '#1a282d';
    c.beginPath();
    c.moveTo(320, 95);
    c.lineTo(320, h - 6);
    c.stroke();
    for (const offset of [0, 292]) {
      c.lineCap = 'round';
      c.lineWidth = 7;
      c.strokeStyle = '#182529';
      c.beginPath();
      c.moveTo(272 + offset, 399);
      c.lineTo(175 + offset, 315);
      c.stroke();
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(66 + offset, 357);
      c.lineTo(283 + offset, 277);
      c.stroke();
    }
  });
  return new T.Mesh(
    new T.PlaneGeometry(2.287, 1.621),
    new T.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x969f98, emissiveIntensity: 0.34 }),
  );
}

export function streetTraffic(scene) {
  const shadow = new T.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 128, height: 64 }));
  const c = shadow.image.getContext('2d');
  c.filter = 'blur(5px)';
  c.fillStyle = '#110e16';
  c.fillRect(18, 13, 91, 38);
  shadow.needsUpdate = true;
  const shade = new T.MeshBasicMaterial({ map: shadow, transparent: true, opacity: 0.57, depthWrite: false });
  const plane = new T.PlaneGeometry(1, 1);
  const models = [
    vehicle('taxi', 0x268778),
    vehicle('taxi', 0x276e97),
    vehicle('van', 0xd5d1c7),
    ...[0xa4a9a7, 0x355068, 0x732d2e, 0xebe9df, 0x37393a].map((c) => vehicle('sedan', c)),
    vehicle('bus', 0x278d85),
    vehicle('bus', 0x4c7fac),
  ];
  const windshields = [busFace('22'), busFace('55')];
  const moving = [];
  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  // When a cinematic camera passes through the immediate near plane, trim
  // only the closest fragments. An approaching car remains fully visible.
  paint.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\nif(length(vViewPosition)<.194)discard;',
    );
  };
  // Metres added to the initial location in each lane. Space the groups
  // around the gate without changing the number or speed of vehicles.
  const headways = [{3:25}, {5:48,6:24,7:8}, {4:14}, {0:83}];
  for (let j = 0; j < 4; j++) {
    const count = [6, 10, 7, 3][j],
      direction = j === 3 ? 1 : -1;
    for (let i = 0; i < count; i++) {
      const isBus = j === 3 || (j === 0 && i % 3 === 0);
      const obj = new T.Mesh(models[isBus ? 8 + (i % 2) : Math.floor(rand(0, 8))], paint);
      if (isBus) {
        const windshield = windshields[i % 2].clone();
        windshield.position.set(5.57, 1.879, 0);
        windshield.rotation.y = half;
        obj.add(windshield);
      }
      const shadowPlane = new T.Mesh(plane, shade);
      shadowPlane.rotation.x = -half;
      shadowPlane.scale.set(isBus ? 14.37 : 6.03, isBus ? 4.24 : 3.04, 1);
      const z = 111.29 + 3.6 * j;
      const lead = headways[j][i] || 0;
      const start = (((i + 0.5) * 496) / count + [2, 8, -8, 24][j] + lead) % 496;
      obj.rotation.y = direction === 1 ? 0 : PI;
      scene.add(obj, shadowPlane);
      const { min, max } = obj.geometry.boundingBox;
      moving.push({
        obj,
        shadowPlane,
        z,
        kind: obj.geometry.userData.kind,
        start,
        speed: direction * [6.4, 8.47, 9.2, 6.77][j],
        halfLength: Math.max(-min.x, max.x),
        halfWidth: Math.min(isBus ? 1.295 : 0.903, Math.max(max.z, -min.z)),
        roof: max.y - 1.203,
      });
    }
  }
  const draw = (t, p) => {
    for (const car of moving) {
      const { obj, shadowPlane, z } = car,
        x = vehicleX(car, t);
      obj.position.set(x, -1.203, z);
      shadowPlane.position.set(x + 0.17, -1.17, z - 0.04);
    }
  };
  return { draw, sweep: (...args) => sweepVehicles(moving, ...args), cars: moving };
}

// The rendering and the pedestrian controller share this exact clock. Use
// a short unwrapped segment around its midpoint so that a vehicle returning
// from the far end of the street never sweeps the full map in one frame.
export const vehicleX = (car, t) => ((((car.start + car.speed * t) % 496) + 496) % 496) - 248;
export function sweepVehicles(cars, t, dt, from, x, z) {
  if (Math.max(from.z, z) < 109.5 || Math.min(from.z, z) > 123.93 || from.y > 3.63) return null;
  let best = null;
  for (const car of cars) {
    const width = car.halfWidth + 0.296,
      length = car.halfLength + 0.296;
    if (from.y - 1.69 > car.roof || Math.abs(from.z - car.z) > width + Math.abs(z - from.z)) continue;
    const delta = car.speed * dt;
    const rx = from.x - vehicleX(car, t + dt * 0.5) + delta * 0.5,
      rz = from.z - car.z;
    const vx = x - from.x - delta,
      vz = z - from.z;
    if (Math.abs(rx) > length + Math.abs(vx)) continue;
    let lo = 0,
      hi = 1;
    const intersect = (pos, v, size) => {
      if (Math.abs(v) < 1e-10) return Math.abs(pos) <= size;
      const a = (-size - pos) / v,
        b = (size - pos) / v;
      lo = Math.max(lo, Math.min(a, b));
      hi = Math.min(hi, Math.max(a, b));
      return lo <= hi;
    };
    if (!intersect(rx, vx, length) || !intersect(rz, vz, width) || (best && lo >= best.time)) continue;
    const along = (rx + lo * vx) * Math.sign(car.speed),
      across = rz + lo * vz;
    // Distinguish front and side contact for the sweep regression tests.
    // Both are handled as one encounter by the movement controller.
    const front = along > length - 0.26 && Math.abs(across) < width - 0.065;
    const sign = Math.abs(across) > 0.058 ? Math.sign(across) : car.z < 116.7 ? -1 : 1;
    const gap = width + 0.262 - sign * across;
    best = { time: lo, front, side: sign, travel: Math.max(0.443, gap) * sign, speed: car.speed, kind: car.kind };
  }
  return best;
}
