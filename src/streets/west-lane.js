import * as T from 'three';
import { PI, half, TAU, clamp, night, surface, paintMat, labelTexture } from '../engine/kit.js';
import { textures } from '../engine/finish.js';
import { LOW, NORTH as N, YI_SOUTH as south, laneHeight, curbLimit, gardenLink } from '../grounds/terrain.js';
import { avenueTrees } from './west-lane-trees.js';

// Looking towards the west gate, the retaining wall and higher field are to
// the left. The shaded road descends along that wall. At the bend there is a
// separate opening to the right into the basketball court. Units are metres.
const kerb = 0.149,
  surfaceOffset = 0.024;
const lightStone = 0xc9c3b4;
const width = 6.4;
// A small-scale canopy mask complements the coarser sun shadow map.
// The patches stay fixed to the ground when the visitor turns or jumps.
function groundLight(m) {
  let s = 1208305;
  const rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  const map = surface(
    1024,
    512,
    (c, w, h) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 32; i++) {
        const x = rand() * w,
          y = rand() * h,
          span = 18 + rand() * 57;
        for (let j = 0; j < 51; j++) {
          const a = rand() * TAU,
            d = rand() ** 0.62 * span;
          const X = x + Math.cos(a) * d,
            Y = y + Math.sin(a) * d * 0.857;
          const b = 4 + rand() * 16;
          c.fillStyle = 'rgba(255,255,255,' + (0.07 + 0.47 * rand()) + ')';
          c.beginPath();
          c.ellipse(X, Y, b, b * (0.4 + rand() * 0.5), rand() * PI, 0, TAU);
          c.fill();
        }
      }
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = c.createPattern(textures.grit.image, 'repeat');
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 147; i++) {
        const x = rand() * w,
          y = rand() * h;
        c.fillStyle = '#00000067';
        c.beginPath();
        c.ellipse(x, y, rand() * 32, rand() * 15, rand() * PI, 0, TAU);
        c.fill();
      }
    },
    true,
  );
  map.anisotropy = 5;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.skyBreaks = { value: map };
    shader.uniforms.twilight = night;
    shader.fragmentShader =
      'uniform sampler2D skyBreaks; uniform float twilight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec2 lanePos=vec2(vMapUv.x,-vMapUv.y)*6.4;
     float belt=smoothstep(-53.,-38.,lanePos.x)*(1.-smoothstep(-3.5,7.6,lanePos.x));
     float middle=1.-smoothstep(1.36,3.76,abs(lanePos.y+37.6));
     vec2 coord=lanePos*vec2(.057,.114)+vec2(.032,.18);
     float sunSpots=texture2D(skyBreaks,coord).r;
     sunSpots*=.65+.35*texture2D(skyBreaks,coord.yx*1.62).r;
     outgoingLight+=diffuseColor.rgb*vec3(1.,.967,.81)*belt*middle*sunSpots*1.956*(1.-twilight*.936);
     #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'westLaneDapple';
  return m;
}

function paverMaterial(rng) {
  const canvas = surface(
    1024,
    1024,
    (c, w, h) => {
      c.fillStyle = '#827e79';
      c.fillRect(0, 0, w, h);
      const sx = w / 12,
        sy = h / 23;
      for (let j = 0; j < 23; j++)
        for (let i = -1; i < 12; i++) {
          const x = (i + (j % 2) * 0.5) * sx,
            y = j * sy;
          const pale = 171 + Math.floor(rng() * 25);
          c.fillStyle = 'rgb(' + pale + ',' + (pale - 4) + ',' + (pale - 11) + ')';
          c.fillRect(x + 1.04, y + 0.82, sx - 1.38, sy - 1.41);
          c.fillStyle = '#fffdf56b';
          c.fillRect(x + 1.19, y + 1.45, sx - 2, 1.149);
          c.fillStyle = '#51483f4a';
          c.fillRect(x + sx - 1.136, y + 0.9, 0.985, sy - 1.02);
          if (rng() < 0.098) {
            c.fillStyle = '#675c5559';
            const x1 = x + sx * rng();
            c.beginPath();
            c.moveTo(x1, y + sy);
            c.lineTo(x1 + rng() * 9, y + sy - 1.1 - rng() * 2.35);
            c.lineTo(x1 + rng() * 11, y + sy);
            c.fill();
          }
        }
      c.globalAlpha = 0.31;
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = c.createPattern(textures.grit.image, 'repeat');
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      const pixels = c.getImageData(0, 0, w, h),
        d = pixels.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = (rng() - 0.5) * 18;
        d[i] += v;
        d[i + 1] += v;
        d[i + 2] += v;
      }
      c.putImageData(pixels, 0, 0);
    },
    true,
  );
  canvas.anisotropy = 8;
  return groundLight(paintMat(canvas, { vertexColors: true }));
}
function mesh(k, name, columns, rows, at, material, shade = () => 1, repeat = width) {
  const geo = new T.BufferGeometry(),
    position = [],
    tint = [],
    uv = [],
    faces = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= columns; i++) {
      const p = at(i / columns, j / rows),
        n = i + j * (columns + 1);
      position.push(...p);
      uv.push(p[0] / repeat, -p[2] / repeat);
      const c = shade(p[0], p[2]);
      tint.push(c, c * (1 + 0.017 * (1 - c)), c * (1 + 0.068 * (1 - c)));
      if (i && j) faces.push(n - columns - 2, n - 1, n, n - columns - 2, n, n - columns - 1);
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  k.shapes[name] = geo;
  k.put(name, 0, 0, 0, 1, 1, 1, 0xffffff, material, 0, false, true);
}
// Dim the sheltered sides. A mottled pattern of light between trees keeps
// the small-scale shade distinct from the renderer's campus-wide shadow map.
function coverShade(x, z) {
  const trees = clamp((1.6 - x) / 7.15, 0, 1) * clamp((x + 51.6) / 8.7, 0, 1);
  const path = clamp((z + 45.32) / 4.2, 0, 1);
  const variation =
    0.55 +
    0.24 * Math.sin(x * 1.31 + z * 0.92) +
    0.13 * Math.cos(z * 2.05 - x * 0.845) +
    0.08 * Math.sin(z * 5 - x * 3.4);
  const side = clamp((Math.abs(z - N.axis) - 1.76) / 1.3, 0, 1);
  const edge = 0.31 * Math.exp(-Math.abs(z - N.left) * 6) + 0.207 * Math.exp(-Math.abs(z - N.right) * 5);
  return (0.99 - edge) * (1 - clamp(trees * path * (0.352 + 0.357 * variation + side * 0.177), 0, 0.786));
}
function pavedJunction(k, rng) {
  const pavers = paverMaterial(rng);
  const { box, put, mat, wall, stick, board } = k;
  const roadY = (x, z) => laneHeight(x, z) + surfaceOffset;
  const slab = (name, a, b, c, d, spacing = 0.383) => {
    mesh(
      k,
      name,
      Math.ceil((b - a) / spacing),
      Math.ceil((d - c) / spacing),
      (u, v) => {
        const x = a + (b - a) * u,
          z = c + (d - c) * v;
        let top = surfaceOffset;
        if (z < N.court) top *= clamp((z - N.eastFoot) / 0.315, 0, 1);
        return [x, laneHeight(x, z) + top, z];
      },
      pavers,
      coverShade,
    );
  };
  // End the brick at the court edge. Continue the junction around the low
  // curved bay of Yi Yuan, with a second transition down to the open arcade.
  slab('gateLaneWest', -61, N.lowAt, N.court, N.track);
  slab('gateLaneEast', N.lowAt, N.upperX, N.court, N.track, 0.292);
  mesh(
    k,
    'gardenReturn',
    24,
    10,
    (u, v) => {
      const x = south.east + (N.upperX - south.east) * u,
        z = N.eastFoot + v * (N.court - N.eastFoot);
      return [x, gardenLink(x, z) + surfaceOffset * 0.97, z];
    },
    pavers,
    coverShade,
  );
  // A wide step breaks the wall precisely at the court entrance, not on
  // the running track side of the road.
  for (const [lo, hi] of [
    [-40.122, N.steps[0]],
    [N.steps[1], south.east],
  ]) {
    const length = hi - lo,
      n = Math.ceil(length / 0.618);
    for (let i = 0; i < n; i++) {
      const x = lo + ((i + 0.5) * length) / n,
        top = laneHeight(x),
        w = length / n;
      const h = top - LOW;
      if (h < 0.012) continue;
      box(x, (LOW + top) / 2 - 0.027, N.court + 0.115, w + 0.012, h + 0.064, 0.239, 0x82715d, mat.granite, false);
      for (let j = 0; j < 5; j++) {
        let t = top - j * 0.261,
          b = Math.max(t - 0.254, LOW - 0.073);
        if (t - b < 0.021) break;
        box(
          x,
          (b + t) * 0.5,
          N.court - 0.026,
          w - 0.012,
          t - b,
          0.111,
          [0x9e8f7e, 0xa39787, 0x958a7b, 0xa99c83][(i + 3 * j) % 4],
          mat.granite,
          false,
        );
      }
      box(x, top - 0.029, N.court + 0.019, w + 0.004, 0.119, 0.352, 0xc7b8a1, mat.granite, false);
      wall(x, N.court + 0.019, w + 0.008, 0.35, LOW - 0.119, top + 0.032).pad = 0.056;
    }
  }
  // Return into the service stair is set behind the hedge.
  const start = south.tangent, landingWidth = south.east - start, mid = start + landingWidth / 2;
  box(mid, -0.067, -42.591, landingWidth, 0.175, 1.304, 0xb5ad9c, mat.granite, false);
  box(mid, LOW * 0.5, -43.202, landingWidth, -LOW, 0.132, 0x978e82, mat.gray, false);
  wall(mid, -43.215, landingWidth + .024, 0.186, LOW - 0.097, 0.08);
  box(start + .031, LOW * 0.5, -42.637, 0.141, -LOW, 1.293, 0x948675, mat.granite, false);
  wall(start + .02, -42.633, 0.185, 1.25, LOW - 0.04, 0.959);
  for (const z of [-43.157, -42.637, -42.107]) k.pole(start + .034, 0.463, z, 0.032, 0.938, 0x6f4b3a);
  for (const h of [0.283, 0.846, 0.939]) box(start + .034, h, -42.64, 0.047, 0.044, 1.163, 0x714937);
  slab('laneApproach', -5.16, 21.56, N.track, -28.971, 0.315);
  const stone = new T.MeshLambertMaterial({ map: textures.grit, vertexColors: true });
  // Graded pavement beside the fence. Its rounded corner follows the same
  // circular arc as the raised edge in the collision model.
  const top = (x, z) => roadY(x, z) + kerb * clamp((-29.174 - z) / 0.875, 0, 1);
  function lip(a, b) {
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2;
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      length = Math.hypot(dx, dz);
    const ha = top(...a),
      hb = top(...b);
    k.local(x, (ha + hb) / 2, z, -Math.atan2(dz, dx), () => {
      const angle = Math.atan2(hb - ha, length);
      put(
        'box',
        0,
        -0.108,
        0,
        Math.hypot(length, hb - ha) + 0.006,
        0.213,
        0.172,
        0xb2a99c,
        mat.granite,
        [0, 0, angle],
        false,
      );
      put('box', 0, -0.019, 0, length + 0.003, 0.043, 0.176, 0xd7cec0, mat.granite, [0, 0, angle], false);
      box(-length / 2, (ha - hb) / 2 - 0.066, 0, 0.008, 0.14, 0.182, 0x756b61, mat.base, false);
    });
  }
  function footpath(n, a, b) {
    const count = Math.ceil((b - a) / 0.746);
    mesh(
      k,
      'westWalk' + n,
      count * 2,
      6,
      (u, v) => {
        const x = a + (b - a) * u,
          z = N.left + (N.track - N.left) * v;
        return [x, top(x, z), z];
      },
      stone,
      (x, z) => 0.629 * coverShade(x, z) + 0.262,
      1.62,
    );
    for (let j = 0; j < count; j++) {
      const x = a + ((b - a) * j) / count,
        y = top(x, N.left);
      lip([x, N.left], [a + ((b - a) * (j + 1)) / count, N.left]);
      stick(
        [x, y + 0.001, N.left + 0.062],
        [x, top(x, N.track) - 0.001, N.track],
        0.009,
        0x817971,
        false,
        mat.base,
        false,
      );
    }
  }
  footpath(0, -59.864, N.curbX);
  // The small apron has two sides, so a visitor can also step onto it from
  // the timber platform and come down by the first tree.
  const bend = (t) => [N.curbX + N.radius * Math.sin(t * half), N.curbZ - N.radius * Math.cos(t * half)];
  mesh(
    k,
    'westWalkCorner',
    14,
    28,
    (u, v) => {
      const [x1, z] = bend(v),
        x = N.curbX + (x1 - N.curbX) * u;
      return [x, top(x, z), z];
    },
    stone,
    (x, z) => 0.914 * coverShade(x, z),
    1.835,
  );
  for (let i = 0; i < 22; i++) lip(bend(i / 22), bend((i + 1) / 22));
  mesh(
    k,
    'wallApron',
    9,
    7,
    (u, v) => {
      const x = -5.943 + (curbLimit(N.curbZ) + 5.943) * u,
        z = N.curbZ + (-29.174 - N.curbZ) * v;
      return [x, top(x, z), z];
    },
    stone,
    () => 0.935,
    1.835,
  );
  // Flat stone in the narrow part behind the white notice wall.
  mesh(
    k,
    'wallFillet',
    5,
    6,
    (u, v) => {
      const x = -5.943 + (N.curbX + 5.943) * u,
        z = N.track + (N.curbZ - N.track) * v;
      return [x, top(x, z), z];
    },
    stone,
    () => 0.787,
    1.835,
  );
  for (let i = 0; i < 5; i++) lip([0.322, N.curbZ + i * 0.616], [0.322, N.curbZ + (i + 1) * 0.616]);
  for (const [x, z, r] of [
    [2.633, -36.382, 0.349],
    [3.85, -38.968, 0.372],
    [1.207, -33.902, 0.309],
    [-27.36, -38.503, 0.31],
    [-52.272, -37.834, 0.298],
    [12.3, -36.016, 0.336],
  ]) {
    const y = roadY(x, z) + 0.004;
    const angle = Math.atan2(laneHeight(x - r, z) - laneHeight(x + r, z), r * 2);
    put('cyl', x, y, z, r * 2, 0.017, r * 2, 0x7a7165, mat.granite, [0, 0, -angle], false);
    put(
      'ring',
      x,
      y + 0.013,
      z,
      r * 0.94,
      r * 0.94,
      r * 0.646,
      0x554f49,
      mat.base,
      [half, 0, -angle, 'ZXY'],
      false,
    );
    for (let i = -4; i <= 4; i++) {
      const v = r * i * 0.179;
      put(
        'box',
        x,
        y + 0.013,
        z + v,
        1.78 * Math.sqrt(r * r - v * v),
        0.008,
        0.013,
        0x4d4942,
        mat.base,
        [0, 0, -angle],
        false,
      );
    }
  }
  for (const [x, z] of [
    [-1.424, -35.793],
    [-42.193, -36.279],
    [6.631, -34.911],
  ]) {
    const y = roadY(x, z);
    box(x, y + 0.005, z, 0.337, 0.017, 0.505, 0x3c3833, mat.base, false);
    for (let j = 0; j < 8; j++)
      box(x, y + 0.018, z - 0.211 + j * 0.06, 0.331, 0.021, 0.037, 0x807668, mat.base, false);
  }
  // The runner's fence stands on a stone retaining wall, one level above
  // the walk. The white-wall corner provides access to the upper field.
  function retain(a, b) {
    const n = Math.ceil((b - a) / 0.802);
    for (let j = 0; j < n; j++) {
      const x = a + ((b - a) * (j + 0.5)) / n,
        dx = (b - a) / n;
      const lo = Math.min(-0.066, roadY(x - 0.5 * dx, N.track) - 0.158);
      box(x, lo / 2, N.track + 0.105, dx + 0.012, -lo + 0.052, 0.252, 0x78746d, mat.granite, false);
      for (let r = 0; r < 4; r++) {
        const y = -0.126 - r * 0.29;
        if (y + 0.16 < lo) break;
        box(
          x,
          y,
          N.track - 0.049,
          dx - 0.009,
          0.281,
          0.124,
          [0x706c67, 0x7f776c, 0x746f68, 0x796f65][(3 * r + j) % 4],
          mat.granite,
          false,
        );
      }
    }
    box((a + b) / 2, 0.147, N.track - 0.006, b - a, 0.342, 0.332, 0x8d8073, mat.granite);
    box((a + b) / 2, 0.337, N.track - 0.006, b - a, 0.063, 0.418, 0xcbc0ac, mat.granite);
    wall((a + b) / 2, N.track - 0.017, b - a, 0.2, LOW, 0.355).pad = 0.136;
    wall((a + b) / 2, N.track + 0.031, b - a, 0.216, LOW - 0.147, 0.081).pad = 0.138;
  }
  retain(...N.fieldWall);
  box(-4.201, -0.066, -33.77, 3.475, 0.433, 0.566, 0xa79c88, mat.granite, false);
  for (const [i, x] of N.fieldTrees.entries()) {
    const z = -34.83,
      h = top(x, z);
    const dx = (laneHeight(x + 0.57, z) - laneHeight(x - 0.57, z)) / 1.14;
    const dz = (laneHeight(x, z + 0.48) - laneHeight(x, z - 0.48)) / 0.96;
    const tilt = [-Math.atan(dz), 0, Math.atan(dx), 'ZXY'];
    put('box', x, h + 0.012, z, 1.556, 0.035, 1.345, 0x736559, mat.granite, tilt, false);
    put(
      'box',
      x,
      h + 0.035,
      z,
      1.487,
      0.026,
      1.273,
      i === N.fieldTrees.length - 1 ? 0xa34c52 : 0x317a6d,
      mat.paving,
      tilt,
      false,
    );
    for (let l = -8; l <= 8; l++)
      for (let q = -6; q <= 6; q++) {
        if (q * q + l * l < 10 || ((q + 8) * 3 + l) % 2) continue;
        put(
          'box',
          x + l * 0.081,
          h + 0.05 + l * 0.081 * dx + q * 0.086 * dz,
          z + q * 0.086,
          0.023,
          0.005,
          0.027,
          0x374c42,
          mat.base,
          tilt,
          false,
        );
      }
  }
  for (let i = 0; i < 73; i++) {
    const x = -40.2 + rng() * 38.98,
      z = N.left - 0.23 - rng() * 4.043;
    put(
      'ball',
      x,
      roadY(x, z) + 0.006,
      z,
      0.029,
      0.004,
      0.068,
      i % 3 === 0 ? 0x6f6b42 : 0x9d7655,
      mat.base,
      rng() * PI,
      false,
    );
  }
}
function treeBeds(k) {
  const { box, wall, put, stick, mat } = k;
  const y = (x, z) => laneHeight(x, z) + surfaceOffset;
  const iron = 0x492f2b;
  const fence = (x0, z0, x1, z1, ht = 0.943) => {
    const len = Math.hypot(x1 - x0, z1 - z0),
      n = Math.ceil(len / 1.815);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n,
        z = z0 + ((z1 - z0) * i) / n,
        h = y(x, z);
      box(x, h + ht * 0.5, z, 0.062, ht, 0.062, iron, mat.base, false);
      box(x, h + 0.091, z, 0.091, 0.172, 0.089, 0x633b31, mat.base, false);
      box(x, h + ht, z, 0.086, 0.047, 0.083, 0x755042, mat.base, false);
      if (i === n) continue;
      const dx = (x1 - x0) / n,
        dz = (z1 - z0) / n;
      for (let q = 1; q < 13; q++) {
        const a = x + (dx * q) / 13,
          b = z + (dz * q) / 13;
        box(a, y(a, b) + ht * 0.53, b, 0.024, ht - 0.186, 0.029, 0x50312b, mat.base, false);
      }
      for (const q of [0.146, ht - 0.124, ht])
        stick(
          [x, h + q, z],
          [x + dx, y(x + dx, z + dz) + q, z + dz],
          q === ht ? 0.033 : 0.022,
          0x684238,
          false,
          mat.base,
          false,
        );
    }
    k.railing(
      (x0 + x1) / 2,
      (z0 + z1) / 2,
      // Include the wider foot of the end post at the stair return.
      Math.abs(x1 - x0) + 0.091,
      Math.abs(z1 - z0) + 0.089,
      LOW - 0.035,
      Math.max(y(x0, z0), y(x1, z1)) + ht,
    );
  };
  function bed(a, b, outer, inside, high) {
    const count = Math.ceil((b - a) / 0.537);
    const mid = (outer + inside) / 2;
    for (let i = 0; i < count; i++) {
      const x = a + ((b - a) * (i + 0.5)) / count,
        step = (b - a) / count;
      const rise = Math.atan2(y(x + step / 2, outer) - y(x - step / 2, outer), step);
      const ground = y(x, outer);
      put(
        'box',
        x,
        ground - 0.014,
        outer - 0.045,
        step + 0.014,
        0.267,
        0.167,
        lightStone,
        mat.granite,
        [0, 0, rise],
        false,
      );
      box(x, ground - 0.101, mid, step + 0.003, 0.368, outer - inside - 0.12, 0x554637, mat.granite, false);
      const innerY = y(x, inside);
      box(
        x,
        (innerY + ground) / 2 - 0.016,
        inside,
        step + 0.005,
        0.231 + ground - innerY,
        0.146,
        0xb1a89a,
        mat.granite,
        false,
      );
      for (let r = 0; r < 2; r++) {
        const z = mid + (r ? 1 : -1) * (outer - inside) * 0.189;
        const radius = high ? 0.666 : 0.437;
        const h = ground + (high ? 0.48 : 0.335);
        put(
          'hedgeRound',
          x,
          h,
          z,
          step * 0.887,
          radius * 0.73,
          radius * 0.836,
          r ? 0x64933b : 0x518337,
          mat.hedge,
          [0.051 * i, 0.21 * r, 0.042],
          false,
        );
        for (let m = 0; m < 6; m++) {
          const angle = 2.4 * m + 0.69 * i;
          if (high && r && m % 2 === 1) {
            put(
              'plane',
              x + Math.sin(angle) * 0.182,
              h + 0.066 + 0.141 * Math.cos(m * 1.037),
              z + 0.478,
              0.912,
              0.874,
              1,
              [0x3f7b27, 0x436c31, 0x68a038][i % 3],
              mat.foliage,
              [-0.466, Math.sin(angle) * 0.57, angle, 'YXZ'],
              false,
            );
          }
          put(
            'plane',
            x + Math.sin(angle) * 0.198,
            h + 0.145 + 0.019 * Math.sin(m),
            z + Math.cos(angle) * 0.202,
            high ? 1.42 : 1.019,
            high ? 1.077 : 0.682,
            1,
            [0x42642a, 0x506f35, 0x365322, 0x50803a][(m + i + r) % 4],
            mat.foliage,
            [-0.314 - m * 0.193, angle, 0.135, 'YXZ'],
            m === 2,
          );
        }
      }
      wall(x, mid, step, outer - inside, LOW - 0.106, ground + (high ? 0.958 : 0.694));
    }
    if (!high) fence(a, inside + 0.022, b, inside + 0.022);
    fence(a, inside, a, outer - 0.135);
    if (!high) fence(b, outer - 0.135, b, inside);
  }
  for (const [a, b] of N.beds) bed(a, b, N.right, N.court, false);
  N.stairBeds.forEach(([a,b],i) => bed(a, b, N.right+.1*i, N.court-.07, true));
}
// The panels are interpretive, hand-drawn campus sketches. No photograph,
// student name, notice text or other private data is copied onto them.
function cases(k) {
  const { box, board, mat } = k;
  function paint(style) {
    const map = surface(768, 326, (c, w, h) => {
      const colors = ['#446975', '#36705c', '#884e45', '#58716a'];
      const accent = colors[style % 4],
        cream = '#eee5cf';
      c.fillStyle = cream;
      c.fillRect(0, 0, w, h);
      c.fillStyle = accent;
      c.fillRect(17, 13, w - 34, 6);
      c.fillRect(17, h - 22, w - 34, 4);
      c.fillStyle = '#4b5f5c';
      c.font = '600 27px "Songti SC",serif';
      c.textAlign = 'left';
      c.fillText(['田径场 · 晨跑', '树下的课间', '灰砖与白拱门', '云附 · 一二一'][style], 33, 58);
      c.fillStyle = accent;
      c.font = '600 19px Georgia,serif';
      c.textAlign = 'right';
      c.fillText('YUSS   /   121', 733, 53);
      const a = c.createLinearGradient(0, 75, 0, 282);
      a.addColorStop(0, '#b3cbd1');
      a.addColorStop(1, '#e1d8b6');
      c.fillStyle = a;
      c.fillRect(32, 76, 449, 204);
      c.fillStyle = '#9d604b';
      c.fillRect(32, 130, 449, 117);
      for (let b = 0; b < 10; b++) {
        const x = 45 + b * 44;
        for (let j = 0; j < 3; j++) {
          c.fillStyle = '#47595a';
          c.fillRect(x, 141 + 27 * j, 28, 16);
          c.fillStyle = '#e6dcc4';
          c.fillRect(x + 13, 141 + 27 * j, 2, 16);
          c.fillRect(x - 1, 157 + 27 * j, 30, 2);
        }
        c.fillStyle = '#3e4744';
        c.beginPath();
        c.arc(x + 14, 235, 16, PI, TAU);
        c.fill();
        c.fillRect(x - 2, 235, 32, 16);
      }
      for (let y of [127, 161, 188, 215]) {
        c.fillStyle = '#f0e3ca';
        c.fillRect(32, y, 449, 4);
      }
      for (let i = 0; i < 4; i++) {
        const x = 55 + ((97 * i + 41 * style) % 386);
        c.fillStyle = '#524434';
        c.fillRect(x, 182, 5, 66);
        for (let j = 0; j < 12; j++) {
          c.fillStyle = ['#536642', '#6b8149', '#477053', '#839455'][j % 4];
          c.beginPath();
          c.arc(x + Math.cos(j * 2.4) * 20, 172 + Math.sin(j * 2.4) * 23, 17 + (j % 7), 0, TAU);
          c.fill();
        }
      }
      c.fillStyle = '#a55342';
      c.fillRect(32, 250, 449, 30);
      c.fillStyle = '#f2e8c8';
      c.fillRect(32, 257, 449, 2);
      c.fillRect(32, 270, 449, 2);
      c.fillStyle = accent;
      c.font = 'bold 34px "Kaiti SC",serif';
      c.textAlign = 'center';
      const motto = ['读好书', '交好友', '行远路', '做大事'][style];
      c.fillText(motto, 611, 137);
      c.font = '20px "Songti SC",serif';
      const body = [
        ['操场上的第一圈', '从铃声响起之前开始'],
        ['下课后在树下碰头', '放学再一起走回家'],
        ['穿过长长的拱廊', '一眼就能看见操场'],
        ['写在黑板上的愿望', '从今天开始'],
      ][style];
      body.forEach((t, j) => c.fillText(t, 611, 205 + j * 31));
      const g = c.createLinearGradient(0, 0, w * 1.2, h * 0.3);
      g.addColorStop(0, '#fffbe833');
      g.addColorStop(0.425, '#fffbe813');
      g.addColorStop(0.426, '#fffbe841');
      g.addColorStop(0.7, '#fffbe821');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    });
    return paintMat(map);
  }
  const posts = [0, 1, 2, 3].map(paint);
  const sign = (x, y, z, w, h, index) => {
    box(x, y, z, w + 0.147, h + 0.158, 0.073, 0x6f7065, mat.base, false);
    board(x, y, z - 0.05, w, h, posts[index % 4], PI);
    for (let s of [-1, 1]) {
      box(x + s * (w * 0.5 + 0.026), y, z - 0.052, 0.048, h + 0.127, 0.035, 0xc5bfb1, mat.base, false);
      box(x, y + s * (h * 0.5 + 0.024), z - 0.054, w + 0.115, 0.046, 0.052, 0xd4cabb, mat.base, false);
    }
  };
  sign(-3.548, 1.575, -33.536, 3.387, 1.348, 0);
  // Breaks between cases line up with the whitewashed trees.
  for (const [i, x] of [-40.47, -37.473, -34.477, -31.482, -28.483, -25.486].entries()) {
    sign(x, 0.632, -34.178, 2.78, 1.124, (i % 3) + 1);
    for (let s of [-1, 1]) box(x + s * 1.321, 0.124, -34.087, 0.053, 1.769, 0.119, 0x596463, mat.base, false);
  }
  const m = labelTexture('读好书　交好友　行远路　做大事', {
    w: 1100,
    h: 108,
    size: 56,
    bg: '#534d42',
    ink: '#f0d595',
    margin: 0.045,
    brush: true,
  });
  board(-19.625, -0.036, -34.203, 5.783, 0.556, m, PI);
}

export function westLane(k) {
  let seed = 48533;
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  pavedJunction(k, rng);
  treeBeds(k);
  cases(k);
  avenueTrees(k, rng);
}
