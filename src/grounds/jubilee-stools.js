import * as T from 'three';
import { half, PI, TAU, pick, rand, liveSurface, surface } from '../engine/kit.js';

// The seat faces +X toward the flagpole. All dimensions are local metres.
// Each successive row shifts from lake blue to ink blue. UVs for the
// timber and the steel stay fixed as the cushion changes colour.
const dyes = [
  '#559ccc',
  '#4893c8',
  '#3989bf',
  '#347db6',
  '#2f74af',
  '#2b69a5',
  '#275e99',
  '#244f87',
  '#21497d',
];
const tile = 288,
  atlas = 1024,
  footX = 0.149,
  footZ = 0.162,
  seatX = 0.185,
  seatZ = 0.202;
const ink = 0x294b68,
  heel = 0x233445,
  brass = 0xe3ab60;

function upholstery(coarse) {
  // Normalized tile coordinates are shared across resolutions.
  const size = coarse ? 640 : atlas;
  return surface(size, size, (c) => {
    c.scale(size / atlas, size / atlas);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, atlas, atlas);
    dyes.forEach((tone, i) => {
      c.save();
      c.translate((i % 3) * tile, Math.floor(i / 3) * tile);
      c.fillStyle = tone;
      c.fillRect(0, 0, tile, tile);
      // Fine, crossed threads soften into the dye at distance.
      c.beginPath();
      c.rect(0, 0, tile, tile);
      c.clip();
      c.lineWidth = 1;
      for (let j = -tile; j < tile * 2; j += 3) {
        c.strokeStyle = 'rgba(250,252,254,.064)';
        c.beginPath();
        c.moveTo(j, 0);
        c.lineTo(j + tile, tile);
        c.stroke();
        c.strokeStyle = 'rgba(8,24,52,.085)';
        c.beginPath();
        c.moveTo(j, 0);
        c.lineTo(j - tile, tile);
        c.stroke();
      }
      // Stitched perimeter; a small sunrise above a scrolling cloud.
      c.beginPath();
      c.roundRect(39, 47, 210, 194, 32);
      c.strokeStyle = 'rgba(16,36,64,.34)';
      c.lineWidth = 2.5;
      c.stroke();
      c.lineWidth = 1.1;
      c.setLineDash([3, 2.1]);
      c.strokeStyle = 'rgba(252,238,191,.88)';
      c.stroke();
      c.setLineDash([]);
      c.translate(144, 145);
      c.fillStyle = '#ffd78b';
      c.beginPath();
      c.arc(3, -11, 10, 0, TAU);
      c.fill();
      c.strokeStyle = '#e7f1f5';
      c.lineCap = c.lineJoin = 'round';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-33, 8);
      c.lineTo(-24, 8);
      c.bezierCurveTo(-23, -1, -12, -5, -5, 2);
      c.bezierCurveTo(1, -1, 8, 2, 12, 8);
      c.lineTo(33, 8);
      c.moveTo(-24, 14);
      c.lineTo(10, 14);
      c.bezierCurveTo(19, 14, 20, 19, 12, 20);
      c.lineTo(-4, 20);
      c.moveTo(18, 14);
      c.lineTo(26, 14);
      c.stroke();
      c.restore();
    });
    // Bookmatched grain and the thin glue lines of the bent ash plies.
    const gradient = c.createLinearGradient(0, 881, 0, 994);
    for (const [y, tone] of [
      [0, '#ce8b48'],
      [0.13, '#ffdb96'],
      [0.44, '#edb570'],
      [0.79, '#e5a35c'],
      [1, '#9c6135'],
    ])
      gradient.addColorStop(y, tone);
    c.fillStyle = gradient;
    c.fillRect(0, 872, 885, 152);
    for (let j = 0; j < 49; j++) {
      c.beginPath();
      for (let x = 0; x <= 884; x += 4) {
        const y = 881 + j * 2.4 + Math.sin(x * 0.018 + j * 0.19) * 1.85 + Math.cos(x * 0.037 - j * 0.22);
        if (x) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      c.lineWidth = j % 5 ? 0.85 : 1.55;
      c.strokeStyle = j % 3 ? '#94512835' : '#ffedba6a';
      c.stroke();
    }
    for (const y of [905, 927, 948, 969]) {
      c.fillStyle = '#995729';
      c.fillRect(0, y, 884, 2.4);
      c.fillStyle = '#fddca0';
      c.fillRect(0, y - 2, 884, 1.6);
    }
  });
}

export function stoolGeometry(detailed = true) {
  const positions = [],
    normals = [],
    colours = [],
    uvs = [],
    indices = [];
  const colour = new T.Color();
  const blank = [0.947, 0.067];
  function vertex(x, y, z, nx, ny, nz, tone, light = 1, uv = blank) {
    const length = Math.hypot(nx, ny, nz);
    colour.setHex(tone);
    positions.push(x, y, z);
    normals.push(nx / length, ny / length, nz / length);
    colours.push(colour.r * light, colour.g * light, colour.b * light);
    uvs.push(...uv);
    return positions.length / 3 - 1;
  }
  function bridge(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      indices.push(a[i], a[j], b[i], a[j], b[j], b[i]);
    }
  }
  function cap(loop, center, flip = false) {
    for (let i = 0; i < loop.length; i++) {
      const j = (i + 1) % loop.length;
      indices.push(center, loop[flip ? j : i], loop[flip ? i : j]);
    }
  }
  // Radius changes at the lip, piping and undercut of the shell.
  const n = detailed ? 3 : 2;
  const clothUV = (x, z) => [(144 + z * 642) / atlas, 1 - (144 - x * 642) / atlas];
  function outline(y, inset, turn, tone, light, material, r = 0.068) {
    const ring = [];
    const halfX = seatX - inset,
      halfZ = seatZ - inset;
    for (let corner = 0; corner < 4; corner++) {
      const sx = corner < 2 ? 1 : -1,
        sz = corner === 0 || corner === 3 ? 1 : -1;
      for (let i = 0; i <= n; i++) {
        const a = (corner + i / n) * half,
          ux = Math.sin(a),
          uz = Math.cos(a);
        const x = sx * (halfX - r) + r * ux,
          z = sz * (halfZ - r) + r * uz;
        const curve = 0.013 * (z / seatZ) ** 2 - 0.004 * (x / seatX) ** 2;
        const c = Math.cos(turn),
          s = Math.sin(turn);
        let uv = blank;
        if (material === 'cloth') uv = clothUV(x, z);
        if (material === 'wood') uv = [0.43 + 1.17 * x + 0.83 * z, 1 - (891 + (0.389 - y) * 2520) / atlas];
        ring.push(vertex(x, y + curve, z, ux * c + 0.234 * x * s, s, uz * c - 0.64 * z * s, tone, light, uv));
      }
    }
    return ring;
  }
  function shell(rows, material, bottom, top) {
    let previous;
    for (const [height, inset, tilt, tone, light, r] of rows) {
      const ring = outline(height, inset, tilt, tone, light, material, r);
      if (previous) bridge(previous, ring);
      else cap(ring, vertex(0, height, 0, 0, -1, 0, bottom, 0.45), true);
      previous = ring;
    }
    const h = rows.at(-1)[0];
    cap(previous, vertex(0, h, 0, 0, 1, 0, top, 1, material === 'cloth' ? clothUV(0, 0) : blank));
  }
  const white = 0xffffff;
  shell(
    detailed
      ? [
          [0.349, 0.018, -1.27, 0x936139, 0.82, 0.058],
          [0.357, 0.003, -0.33, white, 0.94],
          [0.383, 0, 0.09, white, 1],
          [0.388, 0.004, 0.91, white, 1.12],
          [0.389, 0.012, half, 0xcca05f, 1],
        ]
      : [
          [0.349, 0.014, -1.05, 0xa56939, 0.9],
          [0.357, 0.002, 0, white, 1],
          [0.388, 0, 0.26, white, 1.05],
        ],
    'wood',
    0x825337,
    0xac744d,
  );

  shell(
    detailed
      ? [
          [0.387, 0.017, -1.1, white, 0.46],
          [0.391, 0.008, -0.25, white, 0.72],
          [0.419, 0.004, 0.09, white, 0.99],
          [0.43, 0.004, 0.38, white, 1.07],
          [0.438, 0.008, 0.71, white, 1.1],
          [0.445, 0.017, 1.2, white, 1.08, 0.058],
          [0.447, 0.027, half, white, 1.02, 0.048],
          [0.446, 0.048, 1.63, white, 0.98, 0.039],
          [0.445, 0.084, half, white, 1, 0.034],
        ]
      : [
          [0.387, 0.014, -0.65, white, 0.62],
          [0.426, 0.004, 0.24, white, 1.02],
          [0.445, 0.019, 1.33, white, 1, 0.058],
          [0.446, 0.042, half, white, 1, 0.038],
        ],
    'cloth',
    0x26272f,
    white,
  );

  // A fine, folded welt follows the curved edge above the ash.
  if (detailed)
    shell(
      [
        [0.395, 0.007, -1.1, 0x9e733b, 1],
        [0.397, 0.0035, -0.18, 0xe9cd8a, 1],
        [0.399, 0.0035, 0.18, 0xffeabe, 1],
        [0.4, 0.007, 1.1, 0xc49550, 1],
      ],
      'welt',
      0x222836,
      0x283446,
    );

  // Sweep a round tube over a centreline. The front and back hoops echo
  // the arches of the school arcade. The top carries two inset stretchers.
  function tube(nodes, U, segments) {
    const path = nodes.map((v) => new T.Vector3(...v.slice(0, 3)));
    let before;
    for (let i = 0; i < nodes.length; i++) {
      const [x, y, z, r, colour, light = 1] = nodes[i];
      const N = path[Math.min(i + 1, path.length - 1)]
        .clone()
        .sub(path[Math.max(i - 1, 0)])
        .normalize();
      const V = N.clone().cross(U).normalize();
      const R = V.clone().cross(N);
      const ring = [];
      for (let j = 0; j < segments; j++) {
        const a = (j * TAU) / segments;
        const dir = R.clone().multiplyScalar(Math.cos(a)).addScaledVector(V, Math.sin(a));
        ring.push(vertex(x + dir.x * r, y + dir.y * r, z + dir.z * r, dir.x, dir.y, dir.z, colour, light));
      }
      if (before) bridge(before, ring);
      else cap(ring, vertex(x, y, z, -N.x, -N.y, -N.z, colour, light), true);
      if (i === nodes.length - 1) cap(ring, vertex(x, y, z, N.x, N.y, N.z, colour, light));
      before = ring;
    }
  }
  for (const dir of [1, -1]) {
    const frame = detailed
      ? [
          [0.0026, footZ, 0.017, heel, 0.57],
          [0.009, footZ - 0.001, 0.0196, heel, 1],
          [0.025, footZ - 0.003, 0.0196, heel, 1],
          [0.026, footZ - 0.0031, 0.0186, brass, 1.1],
          [0.048, footZ - 0.005, 0.0186, brass, 1.21],
          [0.049, footZ - 0.0051, 0.0178, ink, 1.05],
        ]
      : [
          [0.0026, footZ, 0.018, brass, 0.76],
          [0.044, 0.157, 0.0178, ink, 1],
        ];
    const steps = detailed ? 4 : 2;
    for (let i = 0; i <= steps; i++) {
      const t = (half * i) / steps;
      frame.push([
        0.268 + 0.069 * Math.sin(t),
        0.061 + 0.069 * Math.cos(t),
        0.0178,
        ink,
        1 - (0.26 * i) / steps,
      ]);
    }
    const arch = frame.map(([y, z, r, tone, light]) => [dir * (footX - 0.085 * y), y, z, r, tone, light]);
    tube(
      [
        ...arch,
        ...arch
          .slice()
          .reverse()
          .map(([x, y, z, ...rest]) => [x, y, -z, ...rest]),
      ],
      new T.Vector3(1, 0, 0),
      detailed ? 8 : 5,
    );
    // A navy tie bar joins each pair of legs below the seat.
    const cross = detailed
      ? [
          [-0.144, 0.313, 0.114, 0.0074, brass, 1.2],
          [-0.143, 0.313, 0.114, 0.009, brass, 1],
          [-0.142, 0.313, 0.114, 0.009, ink, 1],
          [-0.1405, 0.313, 0.114, 0.014, ink, 1.08],
          [0.1405, 0.313, 0.114, 0.014, ink, 1.08],
          [0.142, 0.313, 0.114, 0.009, ink, 1],
          [0.143, 0.313, 0.114, 0.009, brass, 1],
          [0.144, 0.313, 0.114, 0.0074, brass, 1.2],
        ]
      : [
          [-0.122, 0.313, 0.114, 0.013, ink, 0.92],
          [0.122, 0.313, 0.114, 0.013, ink, 0.92],
        ];
    tube(
      cross.map(([x, y, z, ...rest]) => [x, y, z * dir, ...rest]),
      new T.Vector3(0, 1, 0),
      detailed ? 8 : 4,
    );
  }
  const body = new T.BufferGeometry();
  for (const [key, data, size] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['uv', uvs, 2],
    ['color', colours, 3],
  ])
    body.setAttribute(key, new T.Float32BufferAttribute(data, size));
  body.setIndex(indices);
  body.computeBoundingSphere();
  return body;
}

// Small objects are narrower than a texel in the campus shadow map.
// Use a shared soft projection and a separate contact patch at each foot.
function shadowStamp(map, mask, sun, dusk) {
  const size = map.image.width,
    scale = size / 1.54;
  const shadow = mask.getContext('2d');
  shadow.resetTransform();
  shadow.clearRect(0, 0, size, size);
  shadow.setTransform(scale, 0, 0, scale, size / 2, size / 2);
  const dx = -sun.x / sun.y,
    dz = -sun.z / sun.y;
  const project = 0.447 / Math.max(1, Math.hypot(dx, dz) * 0.78);
  const sx = dx * project,
    sz = dz * project;
  shadow.fillStyle = shadow.strokeStyle = '#1b1d33';
  shadow.lineCap = 'round';
  shadow.lineJoin = 'round';
  shadow.beginPath();
  shadow.roundRect(sx - seatX, sz - seatZ, seatX * 2, seatZ * 2, 0.068);
  shadow.fill();
  shadow.lineWidth = 0.036;
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      shadow.beginPath();
      shadow.moveTo(x * footX, z * footZ);
      shadow.lineTo(x * 0.13 + sx * 0.61, z * 0.131 + sz * 0.61);
      shadow.quadraticCurveTo(x * 0.123 + sx * 0.75, z * 0.123 + sz * 0.75, x * 0.12 + sx * 0.76, sz * 0.76);
      shadow.stroke();
    }
  const c = map.image.getContext('2d');
  c.clearRect(0, 0, size, size);
  c.save();
  c.globalAlpha = 0.43 - 0.18 * dusk;
  c.filter = 'blur(2.1px)';
  c.drawImage(mask, 0, 0);
  c.restore();
  c.save();
  c.setTransform(scale, 0, 0, scale, size / 2, size / 2);
  function shade(x, z, r, alpha) {
    const g = c.createRadialGradient(x, z, 0, x, z, r);
    g.addColorStop(0, 'rgba(10,19,37,' + alpha + ')');
    g.addColorStop(1, 'rgba(10,19,37,0)');
    c.fillStyle = g;
    c.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  shade(0, 0, 0.37, 0.24);
  for (const x of [-1, 1]) for (const z of [-1, 1]) shade(x * footX, z * footZ, 0.061, 0.82);
  c.restore();
  map.needsUpdate = true;
}

// The narrow woven strip leaves a bare margin before the first row
// and stops short of the drain below the steps.
function aisleRunner(k, coarse) {
  const runner = { x: -10.18, z: 13, w: 10.2, d: 1.88 };
  const map = surface(coarse ? 768 : 1536, coarse ? 144 : 288, (c, width, height) => {
    const w = 1536,
      h = 288;
    c.scale(width / w, height / h);
    c.fillStyle = '#86232c';
    c.fillRect(0, 0, w, h);
    const dye = c.createLinearGradient(0, 0, 0, h);
    dye.addColorStop(0, '#872630');
    dye.addColorStop(0.12, '#a32a32');
    dye.addColorStop(0.6, '#ac3039');
    dye.addColorStop(0.9, '#a02833');
    dye.addColorStop(1, '#862731');
    c.fillStyle = dye;
    c.fillRect(12, 12, w - 24, h - 24);
    c.strokeStyle = '#dfb374';
    for (const [edge, width] of [
      [7, 1.2],
      [13, 2.8],
    ]) {
      c.lineWidth = width;
      c.strokeRect(edge, edge, w - 2 * edge, h - 2 * edge);
    }
    for (const x of [24, w - 24])
      for (const y of [24, h - 24]) {
        c.save();
        c.translate(x, y);
        c.rotate(PI / 4);
        c.lineWidth = 1.5;
        c.strokeRect(-5, -5, 10, 10);
        c.fillStyle = '#e8c18a';
        c.fillRect(-1.5, -1.5, 3, 3);
        c.restore();
      }
    const image = c.getImageData(0, 0, width, height);
    // Keep the weave deterministic and independent of schoolmates.
    let n = 741;
    for (let i = 0; i < image.data.length; i += 4) {
      n = (Math.imul(1664525, n) + 1013904223) >>> 0;
      const v = (n >>> 28) - 7.5;
      for (let j = 0; j < 3; j++) image.data[i + j] += v;
    }
    c.putImageData(image, 0, 0);
  });
  k.box(
    runner.x,
    0.051,
    runner.z,
    runner.w,
    0.013,
    runner.d,
    0xffffff,
    new T.MeshLambertMaterial({ map }),
    false,
  );
  k.jubileeRunner = runner;
}

export function addJubileeStools(k) {
  const coarse = matchMedia('(pointer:coarse)').matches;
  const finish = new T.MeshPhongMaterial({
    vertexColors: true,
    map: upholstery(coarse),
    shininess: 24,
    specular: 0x2a3039,
    emissive: 0x031039,
    emissiveIntensity: 0.26,
  });
  // One map for all nine rows. Only the upper tiles slide; the wood grain
  // and the plain swatch used on the legs are in a fixed strip below.
  finish.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 seatTile;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nif (uv.y > 0.16 && uv.x < 0.3) vMapUv += seatTile;',
      );
  };
  const shadow = liveSurface(256, 256);
  const mask = document.createElement('canvas');
  mask.width = mask.height = shadow.image.width;
  const shade = new T.MeshBasicMaterial({
    map: shadow,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  finish.userData.event = shade.userData.event = true;
  const seats = [];
  // Retain the original four random samples per seat so changing the
  // ceremony cannot change the layout of the streets or the schoolmates.
  for (let row = 0; row < 9; row++) {
    for (let i = -9; i <= 9; i++) {
      if (Math.abs(i) < 2) continue;
      const pos = Math.abs(i) - 2;
      const x = -6.36 - row * 0.907 - (row >= 4 ? 0.42 : 0) + 0.074 * (pos / 7) ** 2 + rand(-0.009, 0.009);
      const z = 13 + Math.sign(i) * (1.412 + pos * 0.697 + (pos >= 4 ? 0.19 : 0)) + rand(-0.016, 0.016);
      const angle = (z - 13) * 0.014 + rand(-0.01, 0.01);
      const color = new T.Color(pick([0xfbfcff, 0xffffff, 0xf6f8fa]));
      const transform = new T.Matrix4().makeRotationY(angle).setPosition(x, 0.045, z);
      seats.push({
        x,
        z,
        transform,
        color,
        u: ((row % 3) * tile) / atlas,
        v: (-Math.floor(row / 3) * tile) / atlas,
        close: false,
      });
      k.local(x, 0.048, z, angle, () => k.board(0, 0, 0, 1.54, 1.54, shade, [-half, 0, 0]));
    }
  }
  // Separate the removable collision layer from the permanent track.
  // Leave space to walk along each row and down the centre aisle.
  k.detailLayer('jubileeSeats', () => {
    aisleRunner(k, coarse);
    for (const { x, z } of seats) k.wall(x, z, 0.4, 0.4, 0.045, 0.5).pad = 0.16;
  });
  const meshes = [false, true].map((detailed) => {
    const mesh = new T.InstancedMesh(stoolGeometry(detailed), finish, seats.length);
    mesh.name = detailed ? 'Jubilee seats · near' : 'Jubilee seats · far';
    mesh.receiveShadow = true;
    mesh.geometry.setAttribute(
      'seatTile',
      new T.InstancedBufferAttribute(new Float32Array(seats.length * 2), 2).setUsage(T.DynamicDrawUsage),
    );
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0, seats[0].color);
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.count = 0;
    mesh.boundingSphere = new T.Sphere(new T.Vector3(-10.2, 0.27, 13), 8.5);
    k.scene.add(mesh);
    return mesh;
  });
  let lastX,
    lastY,
    lastZ,
    lastLight = -1;
  // Reassign instances only when the visitor crosses a distance band.
  // A wider exit radius prevents flicker near its edge.
  const range = coarse ? 3.2 : 4.85;
  k.updateJubileeSeats = (p, dusk, sun) => {
    if (!meshes[0].visible) return;
    const lighting = Math.round(dusk * 4);
    if (lighting !== lastLight) {
      shadowStamp(shadow, mask, sun, lighting / 4);
      lastLight = lighting;
    }
    if (
      lastX != null &&
      (Math.abs(lastX - p.x) + Math.abs(lastY - p.y) + Math.abs(lastZ - p.z) < 0.26 ||
        (!meshes[1].count && (Math.abs(p.x + 10.2) > 11 || Math.abs(p.z - 13) > 13 || p.y > 8)))
    )
      return;
    let update = lastX == null;
    lastX = p.x;
    lastY = p.y;
    lastZ = p.z;
    const height2 = (p.y - 0.4) ** 2;
    for (const seat of seats) {
      const close =
        (seat.x - p.x) ** 2 + (seat.z - p.z) ** 2 + height2 < (range + (seat.close ? 0.45 : 0)) ** 2;
      if (close !== seat.close) {
        update = true;
        seat.close = close;
      }
    }
    if (!update) return;
    for (const mesh of meshes) mesh.count = 0;
    for (const seat of seats) {
      const mesh = meshes[Number(seat.close)];
      mesh.setMatrixAt(mesh.count, seat.transform);
      mesh.geometry.attributes.seatTile.setXY(mesh.count, seat.u, seat.v);
      mesh.setColorAt(mesh.count++, seat.color);
    }
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      mesh.geometry.attributes.seatTile.needsUpdate = true;
    }
  };
}
