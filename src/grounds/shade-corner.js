// Modelled from two views of the same corner. The notice case meets the
// field fence; the two natural stones and three trunks share one timber plinth.
import * as T from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PI, half, TAU, surface, paintMat } from '../engine/kit.js';
import { fieldRoll } from '../alumni/field-roll.js';
import { textures } from '../engine/finish.js';
let state = 71725;
const roll = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
const mix = (l, r) => l + (r - l) * roll();
const tone = (a) => a[Math.floor(roll() * a.length)];
function sportsDisplay() {
  const pic = surface(1140, 590, (c, w, h) => {
    c.fillStyle = '#f5f5ec';
    c.fillRect(0, 0, w, h);
    const seaside = c.createLinearGradient(0, 329, w, 568);
    seaside.addColorStop(0, '#d2eee9');
    seaside.addColorStop(0.53, '#81c2df');
    seaside.addColorStop(1, '#2383ba');
    for (let j = 0; j < 3; j++) {
      c.fillStyle = j === 0 ? seaside : j === 1 ? '#2779bd' : '#15578d';
      c.beginPath();
      c.moveTo(0, h);
      c.lineTo(0, 491 + j * 31);
      c.bezierCurveTo(383, 544, 623, 451 + j * 23, 1140, 429 + j * 56);
      c.lineTo(w, h);
      c.fill();
    }
    c.textAlign = 'left';
    c.fillStyle = '#245d86';
    c.font = '600 36px "PingFang SC",sans-serif';
    c.fillText('一二一校区　校园体育活动', 37, 66);
    c.fillStyle = '#397f9c';
    c.fillRect(31, 82, 1062, 3);
    const titles = ['课间操', '田径', '篮球', '排球', '乒乓球', '跳绳', '体操', '接力跑', '拔河'];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const x = 43 + i * 366,
          y = 105 + j * 124;
        c.fillStyle = i === 1 ? '#1483b5' : '#186698';
        c.fillRect(x, y, 226, 33);
        c.fillStyle = '#f9f9e9';
        c.font = '600 20px sans-serif';
        c.fillText(titles[(3 * j + i + 2) % 9], x + 13, y + 24);
        for (let k = 0; k < 5; k++) {
          const e = y + 47 + k * 12;
          let l = 0;
          c.fillStyle = '#82949a';
          while (l < (k === 4 ? 192 : 287)) {
            const d = mix(4, 28);
            c.fillRect(x + l, e, d, 3.8);
            l += d + mix(2, 7);
          }
        }
      }
    const shine = c.createLinearGradient(0, 0, 1030, 380);
    shine.addColorStop(0, '#ffffff04');
    shine.addColorStop(0.36, '#f5f6ee58');
    shine.addColorStop(0.37, '#f5f8ec23');
    shine.addColorStop(1, '#ffffff03');
    c.fillStyle = shine;
    c.fillRect(0, 0, w, h);
  });
  return paintMat(pic, { emissiveMap: pic, emissive: 0x959587, emissiveIntensity: 0.26 });
}
function boards(k) {
  const { box, local, put, mat, wall, board, pole, stick } = k;
  const x = -3.412,
    z = -31.238,
    w = 4.795,
    d = 4.378;
  box(x, 1.556, z, w, 2.963, d, 0xf3ecdd, mat.facade);
  box(x, 0.177, z, w + 0.047, 0.499, d + 0.048, 0x9b9e9a, mat.gray);
  box(x, 3.059, z, w + 0.286, 0.118, d + 0.239, 0xf9f0de, mat.granite);
  box(x, 3.132, z, w + 0.113, 0.043, d + 0.127, 0xbaa993, mat.granite);
  const hostWall=wall(x, z, w + 0.093, d + 0.11, -1.26, 3.166);
  // The larger display faces the trees; a second one looks onto the track.
  for (const [i, xx, zz, angle, bw, bh] of [
    [1, x + w / 2 + 0.018, z, half, 3.38, 1.315],
    [0, x, z + d / 2 + 0.017, 0, 3.895, 1.363],
  ]) {
    local(xx, 1.573, zz, angle, () => {
      box(0, 0, 0, bw + 0.043, bh + 0.048, 0.057, 0xabaea5, mat.base, false);
      if(i===0){
        k.fieldRoll=fieldRoll(k,k.at(0,0,.034),bw,bh,hostWall);
        const glow=k.fieldRoll.glow;
        board(0,0,.048,glow.width,glow.height,glow.material);
      }
      board(0, 0, 0.034, bw, bh, i===0?k.fieldRoll.material:sportsDisplay());
      for (let side of [-1, 1])
        for (let end of [-1, 1])
          put(
            'pole',
            side * (bw / 2 - 0.036),
            end * (bh / 2 - 0.035),
            0.05,
            0.027,
            0.027,
            0.027,
            0x777974,
            mat.base,
            [half, 0, 0],
            false,
          );
    });
  }
  const q = x + w / 2 - 0.24,
    v = z + d / 2;
  box(q, 2.705, v + 0.128, 0.456, 0.437, 0.219, 0xb5b6ab);
  box(q, 2.705, v + 0.255, 0.415, 0.394, 0.029, 0xcfd3c9);
  pole(q + 0.147, 1.46, v + 0.071, 0.024, 2.778, 0xb7b6a7, 9);
  for (let i = 0; i < 2; i++)
    put('ring', q + i * 0.049, 2.401, v + 0.172, 0.077, 0.09, 0.094, 0x73776d, mat.base, 0.07, false);
  box(x - 0.625, 2.611, v + 0.317, 1.808, 0.124, 0.744, 0xeee3ce, mat.facade);
  for (let side of [-1, 1])
    stick(
      [x - 0.63 + side * 0.71, 2.36, v + 0.025],
      [x - 0.63 + side * 0.71, 2.528, v + 0.568],
      0.022,
      0x6d716b,
      false,
    );
  // Door on the side away from the ramp.
  local(x - w * 0.5 - 0.025, 0, z, -half, () => {
    box(0, 1.044, 0, 0.971, 2.078, 0.097, 0x73878a);
    for (let y of [0.333, 0.946, 1.561]) box(0, y, 0.061, 0.817, 0.467, 0.039, 0x9aa8a7);
    box(0.32, 1.084, 0.095, 0.229, 0.048, 0.064, 0x424b4b);
  });
}
function boulder(k, key, x, y, z, rx, h, rz, angle) {
  const { cos, sin, pow, abs, sign } = Math;
  const shape = new T.IcosahedronGeometry(1, 7);
  shape.deleteAttribute('uv');
  shape.deleteAttribute('normal');
  const geo = mergeVertices(shape, 0.0001);
  const p = geo.attributes.position;
  const colors = [];
  const asym = (a, n) => sign(a) * pow(abs(a), n);
  const typ = key === 'seatBoulder' ? 1 : 2;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i),
      b = p.getY(i),
      d = p.getZ(i);
    const wav =
      sin(a * 4.773 - b * 1.56 + d * 2.82) * 0.081 +
      cos(d * 7.93 + a * 8.13 + b * 5.2) * 0.023 +
      sin(a * 23.74 + d * 13.51) * 0.013;
    const u = asym(a, 0.797) * (1 + wav - b * 0.098) + d * 0.049 + b * 0.068;
    const v = asym(d, 0.748) * (1 + wav) + a * 0.047 - b * 0.14;
    const lift = (asym(b, 0.81) + 1) * 0.5;
    const ht = Math.max(
      0,
      lift * (0.923 + 0.091 * d - 0.087 * a + wav * 0.863) - 0.064 * abs(d - 0.25) * a - 0.026,
    );
    p.setXYZ(i, u * rx, ht * h, v * rz);
    const shade = 0.733 + ht * 0.455 + wav * 1.983 - 0.068 * sin(ht * 24 + d * 12);
    colors.push(shade, shade * 0.984, shade * 0.935);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  k.shapes[key] = geo;
  const m = new T.MeshLambertMaterial({ map: textures.grit, vertexColors: true });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 localStone;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     localStone=position;
   `,
      );
    shader.fragmentShader =
      'varying vec3 localStone;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    vec3 p=localStone.xyz;
    vec2 coord=vec2(p.x*.582+p.z*.834,p.y)*1.077;
    float grain=texture2D(map,coord).r;
    float erosion=texture2D(map,coord*.18+vec2(.36,.07)).r;
    float wave=p.y+p.z*.157+.073*sin(p.x*5.36+p.z*2.4)+.064*erosion;
    float line=pow(max(.0,sin(wave*21.+grain*1.46+erosion*3.35)),8.);
    float light=clamp((.035+grain*.912+erosion*.442)*(.979-line*.318),.217,1.38);
    float mineral=abs(fract(p.z*.78+p.y*1.663+p.x*.242+.093*sin(p.z*3.44)+.151*erosion+.02*grain)-.48);
    light*=mix(.38,1.,smoothstep(.001,.017,mineral));
    diffuseColor.rgb*=light*mix(.296,1.,smoothstep(.0,.18,p.y));
   `,
      );
  };
  k.put(key, x, y - 0.004, z, 1, 1, 1, typ === 1 ? 0xa89582 : 0xc4a482, m, angle);
  k.contact(x, z, rx * 3.24, rz * 2.94, y + 0.012);
  k.wall(x, z, rx * 1.656, rz * 1.714, y - 0.053, y + h * 0.816);
}
function trunks(k, x, z, n, base) {
  const { put, mat, stick, contact } = k;
  const form =
    n === 0
      ? [
          [0, 0, 0, 0.258],
          [0.08, 0.736, -0.031, 0.224],
          [0.218, 1.241, 0.027, 0.192],
          [0.306, 1.47, 0.024, 0.174],
          [0.196, 1.726, -0.013, 0.159],
          [0.116, 2.667, 0.026, 0.137],
          [0.326, 3.849, 0.159, 0.122],
          [0.51, 5.431, 0.065, 0.067],
        ]
      : n === 1
        ? [
            [0, 0, 0, 0.276],
            [0.031, 0.914, 0.016, 0.243],
            [-0.059, 1.35, 0.04, 0.213],
            [-0.189, 2.317, 0.133, 0.198],
            [0.083, 3.05, 0.316, 0.152],
            [0.061, 4.28, 0.331, 0.104],
            [-0.47, 6.71, 0.148, 0.053],
          ]
        : [
            [0, 0, 0, 0.271],
            [0.161, 0.981, 0.023, 0.234],
            [0.281, 1.526, -0.091, 0.212],
            [0.47, 1.978, -0.211, 0.164],
            [0.546, 3.124, 0.097, 0.121],
            [-0.372, 4.671, 0.119, 0.087],
            [-0.59, 5.346, 0.202, 0.051],
          ];
  const point = (t) => [x + t[0], base + t[1] - 0.1, z + t[2]];
  // Use a single continuous ring mesh for each bent trunk. The rough edge of
  // the limewash follows the bark and has no stacked balls at its junctions.
  const spline = new T.CatmullRomCurve3(form.map((r) => new T.Vector3(r[0], r[1], r[2])));
  const positions = [],
    colors = [],
    uv = [],
    indices = [],
    slices = 15,
    levels = 53;
  for (let j = 0; j <= levels; j++) {
    const t = j / levels,
      pt = spline.getPoint(t),
      f = t * (form.length - 1),
      i = Math.min(form.length - 2, Math.floor(f));
    const radius = form[i][3] + (form[i + 1][3] - form[i][3]) * (f - i);
    for (let q = 0; q <= slices; q++) {
      const a = (q * TAU) / slices,
        m = 1 + 0.069 * Math.cos(a * 5 + pt.y * 0.96) + 0.054 * Math.sin(a * 9 - pt.y * 2.06);
      positions.push(pt.x + Math.sin(a) * radius * m, pt.y, pt.z + Math.cos(a) * radius * m);
      const wash = pt.y < 0.714 + n * 0.145 + 0.045 * Math.sin(a * 3.731) + 0.077 * Math.sin(8 * a + n);
      const color = wash ? [2.04, 1.982, 1.686] : n === 0 ? [0.313, 0.248, 0.191] : [0.789, 0.711, 0.563];
      const k = 0.91 + 0.087 * Math.cos(a * 9 - pt.y * 1.9);
      colors.push(color[0] * k, color[1] * k, color[2] * k);
      uv.push(q / slices, pt.y / 2.21);
      const v = j * (slices + 1) + q;
      if (j && q) indices.push(v - slices - 2, v - slices - 1, v, v - slices - 2, v, v - 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const key = 'seatTree' + n;
  k.shapes[key] = geo;
  put(
    key,
    x,
    base - 0.1,
    z,
    1,
    1,
    1,
    0xffffff,
    new T.MeshLambertMaterial({ map: textures.bark, vertexColors: true }),
    0,
  );
  const start = point(form[3]);
  k.wall(x + 0.103, z, 0.43, 0.382, 0.079, 3.268);
  contact(x, z, 1.328, 1.322, base + 0.013);
  // Irregular scaffold branches and whitewash stop at different heights.
  if (n === 0) {
    stick(start, [x + 0.711, base + 1.598, z - 0.266], 0.147, 0x7c624b, true, mat.bark);
    put('ball2', x + 0.73, base + 1.621, z - 0.282, 0.094, 0.084, 0.117, 0x9a8160, mat.bark, 0.188);
  }
  for (let arm = 0; arm < 9; arm++) {
    const a = arm * 2.403 + n * 0.9;
    const root = point(form[n === 0 ? 6 : 3 + (arm % 3)]);
    const len = mix(1.661, 3.281) * (n !== 0 && Math.sin(a) < 0 ? 0.59 : 1);
    const halfTip = [
      x + Math.cos(a) * len * 0.521,
      base + mix(3.736, 4.754) + (n === 0 ? 1.524 : 0),
      z + Math.sin(a) * len * 0.586,
    ];
    const top = [
      x + Math.cos(a) * len + (n === 0 ? 0.875 : 0),
      base + mix(5.29, 7.056) + (n === 0 ? 2.297 : 0),
      z + Math.sin(a) * len,
    ];
    stick(root, halfTip, mix(0.068, 0.125), 0x806d56, true, mat.bark);
    stick(halfTip, top, 0.072, 0x82725a, true, mat.bark);
    if (n !== 0 && Math.sin(a) > -0.106)
      for (let m = 0; m < 5; m++) {
        const t = a + m * 1.171;
        put(
          'plane',
          halfTip[0] + Math.sin(t) * 0.714,
          halfTip[1] + 0.041 + Math.cos(t) * 0.632,
          halfTip[2] + Math.cos(t) * 0.848,
          2.253,
          2.093,
          1,
          [0x456729, 0x517031, 0x68843f][m % 3],
          mat.foliage,
          [-0.469 - m * 0.14, t, 0.132 * Math.sin(t), 'YXZ'],
          m === 0,
        );
      }
    for (let j = 0; j < 3; j++) {
      const t = a + j * 2.117,
        tip = [top[0] + Math.cos(t), top[1] + mix(-0.457, 0.972), top[2] + Math.sin(t)];
      stick(halfTip, tip, 0.032, 0x76553f, true, mat.bark, false);
      for (let m = 0; m < 6; m++) {
        const u = t + m * 1.168,
          width = mix(1.1, 2.195);
        put(
          'plane',
          tip[0] + 0.622 * Math.cos(u),
          tip[1] + mix(-0.638, 0.593),
          tip[2] + 0.724 * Math.sin(u),
          width,
          width * 0.922,
          1,
          tone([0x3f6128, 0x537733, 0x608533, 0x789443, 0x31551d]),
          mat.foliage,
          [-mix(0.116, 1.387), u, mix(-0.441, 0.478), 'YXZ'],
          m < 2,
          true,
        );
      }
    }
  }
  k.trees.push({ x, z, r: 3.037, purple: false });
}
function timberDeck(k) {
  const { box, wall, mat, contact, deck } = k;
  const x0 = 2.34,
    x1 = 6.89,
    z0 = -33.436,
    z1 = -28.241,
    top = 0.513;
  const trees = [
    [4.036, -32.951],
    [4.368, -29.056],
    [5.739, -28.72],
  ];
  const w = x1 - x0,
    d = z1 - z0;
  box((x0 + x1) * 0.5, 0.207, (z0 + z1) * 0.5, w - 0.034, 0.415, d - 0.048, 0x5a4032, mat.facade);
  deck((x0 + x1) / 2, (z0 + z1) / 2, w, d, top);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      box(
        (x0 + x1) / 2,
        0.065 + i * 0.111,
        (z0 + z1) / 2 + s * (d / 2 - 0.023),
        w - 0.064,
        0.107,
        0.073,
        0x845c45,
        mat.facade,
      );
      box(
        (x0 + x1) / 2 + s * (w / 2 - 0.026),
        0.065 + i * 0.111,
        (z0 + z1) / 2,
        0.066,
        0.107,
        d - 0.042,
        0x885c42,
        mat.facade,
      );
    }
  }
  const stock = [0x87674e, 0x956e51, 0x785540, 0x977158, 0x876151, 0x805e47, 0x83604a];
  const count = 31;
  for (let j = 0; j < count; j++) {
    const x = x0 + ((j + 0.5) * w) / count;
    let start = z0;
    const cuts = trees
      .filter(([xx]) => Math.abs(x - xx) < 0.354)
      .map(([, zz]) => zz)
      .sort((a, b) => a - b);
    function plank(a, b) {
      if (b - a < 0.06) return;
      box(x, top - 0.038, (a + b) / 2, w / count - 0.009, 0.076, b - a, tone(stock), mat.facade);
      for (let z of [a + 0.057, b - 0.051])
        box(x, top + 0.003, z, 0.013, 0.005, 0.012, 0x574d42, mat.base, false);
    }
    for (const z of cuts) {
      plank(start, z - 0.383);
      box(x, top - 0.094, z, w / count, 0.011, 0.758, 0x352c24, mat.granite, false);
      start = z + 0.383;
    }
    plank(start, z1);
  }
  box(x1 + 0.217, 0.11, -30.864, 0.432, 0.226, 2.276, 0x815e49, mat.facade);
  deck(x1 + 0.217, -30.864, 0.434, 2.276, 0.226);
  for (const [i, [x, z]] of trees.entries()) trunks(k, x, z, i, top - 0.027);
  boulder(k, 'seatBoulder', 4.891, top, -31.021, 1.148, 1.239, 1.412, -0.131);
  boulder(k, 'seatPebble', 5.693, top, -32.862, 0.369, 0.438, 0.478, 0.083);
}
export function shadeCorner(k, plants) {
  state=71725;
  boards(k);
  // Keep the stones and timber grain stable when the case design changes.
  state=3623847341;
  timberDeck(k);
}
