import * as T from 'three';
import { NORTH as N, laneHeight } from '../grounds/terrain.js';
import { TAU, half, PI, surface, paintMat } from '../engine/kit.js';
import { textures } from '../engine/finish.js';

// Slim, regularly spaced trunks along the field. Older trees form the low,
// irregular canopy on the basketball side. The gate remains visible beneath.
export function avenueTrees(k, rng) {
  const { put, mat, stick, wall, contact } = k;
  const r = (a, b) => a + (b - a) * rng();
  const bark = new T.MeshLambertMaterial({ map: textures.bark, vertexColors: true });
  const trunkData = { pos: [], col: [], uv: [], tri: [] };
  function path(x, z, base, size, heavy, i) {
    const { pos, col, tri, uv } = trunkData;
    const tilt = heavy ? 1 : -1,
      mass = heavy ? r(0.148, 0.247) : r(0.118, 0.171);
    const lean = r(-0.242, 0.284),
      height = heavy ? r(1.175, 2.82) : r(1.779, 2.557);
    const core = new T.CatmullRomCurve3([
      new T.Vector3(0, -0.171, 0),
      new T.Vector3(lean * 0.183, 0.418, 0),
      new T.Vector3(lean * 0.61, height * 0.625, tilt * 0.053),
      new T.Vector3(lean, height, tilt * 0.132),
      new T.Vector3(lean + 0.121, height + 0.747, tilt * 0.315),
    ]);
    const offset = pos.length / 3,
      rad = 10,
      n = 25;
    for (let j = 0; j <= n; j++) {
      const pt = core.getPoint(j / n),
        h = pt.y,
        root = Math.exp(-Math.max(h, 0) * 3.85);
      for (let m = 0; m <= rad; m++) {
        const a = (m * TAU) / rad;
        const radius =
          mass *
          (1 -
            0.279 * (j / n) +
            root * (0.29 + 0.223 * Math.cos(a * 3)) +
            0.058 * Math.sin(3 * a + h * 1.458) +
            0.058 * Math.cos(7 * a + i));
        pos.push(x + pt.x + radius * Math.cos(a), base + h, z + pt.z + radius * Math.sin(a));
        const light = h < 0.948 + 0.049 * Math.sin(5 * a + i) + 0.06 * Math.cos(3 * a - i) + (i % 3) * 0.066,
          k = 0.96 + 0.066 * Math.cos(7 * a + j * 0.09);
        col.push(...(light ? [2.17 * k, 2.077 * k, 1.961 * k] : [0.298 * k, 0.218 * k, 0.165 * k]));
        uv.push((m / rad) * 1.37, h * 0.499);
        if (j && m) {
          const id = offset + j * (rad + 1) + m;
          tri.push(id - rad - 2, id - 1, id, id - rad - 2, id, id - rad - 1);
        }
      }
    }
    wall(x, z, mass * 1.744, mass * 1.744, base - 0.212, base + 3.74);
    k.trees.push({ x, z, r: size * 3.531, purple: false });
    const axis = core.getPoint(0.767);
    const y0 = base + axis.y;
    const root = [x + axis.x, y0, z + axis.z];
    const count = heavy ? 6 : 7;
    const angle = r(0.012, 0.766);
    const tone = [0x694d3f, 0x7c634e, 0x685342, 0x655042][i % 4];
    for (let q = 0; q < count; q++) {
      const a = angle + 2.39996 * q,
        len = r(1.865, 3.245) * size * (heavy ? 1.02 : 1.092);
      const inside = Math.sin(a) * tilt;
      const terminal = [
        root[0] + Math.cos(a) * len,
        Math.max(4.437, y0 + r(2.624, 4.15) * size),
        root[2] + Math.sin(a) * len + tilt * 0.461,
      ];
      const mid = [
        root[0] + Math.cos(a) * len * 0.324,
        Math.max(2.997, y0 + r(1.054, 1.947)),
        root[2] + Math.sin(a) * len * 0.365 + tilt * 0.126,
      ];
      const orig = q % 3 === 0 ? [root[0] - 0.056, y0 - 0.374, root[2] - 0.024] : root;
      const radius = mass * (q === 0 ? 0.783 : q < 3 ? 0.571 : 0.342);
      stick(orig, mid, radius, tone, true, mat.bark);
      stick(mid, terminal, radius * 0.607, tone, true, mat.bark);
      for (let t = 0; t < 3; t++) {
        const da = a - 0.85 + t * 0.805;
        const tip = [
          mid[0] + Math.cos(da) * len * 0.928,
          terminal[1] + r(-0.86, 0.619),
          mid[2] + Math.sin(da) * len * 0.886,
        ];
        const elbow = [
          (mid[0] + tip[0]) * 0.5 + r(-0.265, 0.235),
          (mid[1] + tip[1]) * 0.5 + r(0.036, 0.531),
          (mid[2] + tip[2]) * 0.5,
        ];
        stick(mid, elbow, mass * 0.281, tone, true, mat.bark, false);
        stick(elbow, tip, mass * 0.138, tone, true, mat.bark, false);
        const l = 1.171 * size;
        for (let s = 0; s < 8; s++) {
          const u = da + s * 2.388;
          const azimuth = l * r(0.13, 0.998),
            dim = l * r(1.269, 2.388),
            h = r(-0.997, 0.758);
          const y = Math.max(2.437 + 0.51 * dim, tip[1] + h);
          const tint =
            h < -0.556
              ? [0x284721, 0x355c2d, 0x2b5725]
              : h < 0.27
                ? [0x46682e, 0x4b793d, 0x416a28]
                : [0x77a544, 0x749437, 0x709947];
          put(
            'plane',
            tip[0] + Math.cos(u) * azimuth,
            y,
            tip[2] + Math.sin(u) * azimuth,
            dim,
            0.939 * dim,
            1,
            tint[(i + s) % 3],
            mat.foliage,
            [-r(0.119, 1.345), u, r(-0.457, 0.357), 'YXZ'],
            s < 2,
            true,
          );
        }
        // Low skirts are outside the walking envelope, leaving gaps to the court.
        if (t === 2 && (inside < 0.42 || !heavy)) {
          for (let s = 0; s < 5; s++) {
            const u = a + s * 1.26;
            put(
              'plane',
              elbow[0] + 0.812 * Math.cos(u),
              Math.max(3.231, elbow[1] + r(-0.237, 0.897)),
              elbow[2] + Math.sin(u) * 0.937,
              2.137,
              1.724,
              1,
              [0x386723, 0x547933, 0x648630][s % 3],
              mat.foliage,
              [-0.153 - s * 0.172, u, 0.047, 'YXZ'],
              s === 0,
            );
          }
        }
      }
    }
    if (i % 2 === 0) contact(x, z, 1.46, 1.31, base + 0.073);
  }
  N.fieldTrees.forEach((x, i) => path(x, -34.83, laneHeight(x, -34.83) + 0.217, r(0.817, 1.032), false, i));
  N.courtTrees.forEach((x, i) => {
    const z = -41.073 + r(-0.062, 0.086);
    path(x, z, laneHeight(x, N.right) + 0.091, r(1.064, 1.286), true, i + 10);
  });
  path(3.188, -41.824, laneHeight(3.188, N.right) + 0.095, 0.901, true, 21);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(trunkData.pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(trunkData.col, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(trunkData.uv, 2));
  geo.setIndex(trunkData.tri);
  geo.computeVertexNormals();
  k.shapes.laneTrunks = geo;
  put('laneTrunks', 0, 0, 0, 1, 1, 1, 0xffffff, bark);
}
