import { constrained, recovering } from '../engine/viewport.mjs';
// Parametric sewing pattern for the 121 campus. Units are metres. One cloth
// atlas is shared across the school and the interactive uniform viewer.
import * as T from 'three';
import { liveSurface, clamp, PI, TAU } from '../engine/kit.js';
import { cloud, badge } from './uniform-pattern.js';
import { trimColors } from '../shared/return-data.mjs';

const variants = ['yellow', 'orange', 'blue', 'black'];
const navy = '#131824',
  black = '#1a1e28',
  white = '#f9fafb',
  piping = '#a4a7ac';
const stripe = (c, color, x, y, w, h) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
let atlas;
export function clothMap() {
  if (atlas) return atlas;
  const size = recovering ? 896 : constrained ? 1152 : 2048;
  atlas = liveSurface(size, size, (c) => {
    c.scale(size/2048,size/2048);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 2048, 2048);
    variants.forEach((trim, i) => {
      const formal = i === 3;
      c.save();
      c.translate(0, i * 512);
      stripe(c, formal ? black : white, 0, 0, 1056, 512);
      if (!formal) {
        for (const side of [-1, 1]) {
          c.save();
          c.translate(528, 0);
          c.scale(side, 1);
          const insert = new Path2D(
            'M267 68 Q291 110 325 160 Q362 252 341 446 L185 446 Q201 332 196 231 Q199 153 232 94 Z',
          );
          c.fillStyle = navy;
          c.fill(insert);
          c.lineWidth = 2;
          c.strokeStyle = '#49515c';
          c.stroke(insert);
          // Seams at the waist and the pocket welt outside the printed mark.
          c.beginPath();
          c.moveTo(159, 405);
          c.bezierCurveTo(164, 376, 180, 355, 188, 311);
          c.lineWidth = 8;
          c.strokeStyle = '#c0c7ca';
          c.stroke();
          c.lineWidth = 5;
          c.strokeStyle = '#edf0f3';
          c.stroke();
          c.restore();
        }
        c.save();
        c.translate(335, 244);
        c.scale(0.835, 0.478);
        cloud(c, 0, 0, 456, trim, '#9ba3a7');
        c.restore();
        // A zipper breaks the print at centre front.
        stripe(c, '#ebedef', 519, 88, 18, 358);
        stripe(c, '#b9c0c5', 526, 86, 4, 360);
        for (let j = 89; j < 444; j += 3) stripe(c, '#e6e7e7', 525, j, 6, 1);
        c.save();
        c.translate(662, 136);
        c.scale(1, 0.585);
        // All three tracksuits use the same breast patch. Only the sleeve
        // stripes and the dots in the cloud motifs follow the trim colour.
        badge(c, 0, 0, 101);
        c.restore();
        for (let h of [426, 429]) stripe(c, '#cdd2d3', 0, h, 1056, 1);
      } else {
        // Broadcloth sits beneath the lapels so it follows the chest even
        // in profile. Keep the centre of the V uninterrupted.
        c.fillStyle = '#f8f8f5';
        c.fill(new Path2D('M400 1 L656 1 L581 98 L528 197 L475 98 Z'));
        stripe(c, '#cfd1d4', 525, 22, 5, 169);
        for (let k of [78, 116, 154]) {
          c.beginPath();
          c.ellipse(529, k, 6, 3.7, 0, 0, TAU);
          c.fillStyle = '#dadddf';
          c.fill();
        }
        // Archive photos show a long blue patch with white stitching.
        c.save();
        c.translate(688, 147);
        c.scale(0.906, 0.962);
        stripe(c, '#11182a', -60, -12, 120, 25);
        stripe(c, '#21449b', -58, -11, 116, 21);
        stripe(c, '#496ab1', -57, -10, 114, 1);
        cloud(c, -56, -8, 21, '#fff', '#fff');
        c.fillStyle = '#f8f7ee';
        c.font = 'bold 20px serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('云大附中', 12, 0, 83);
        c.restore();
        for (const s of [-1, 1]) {
          c.save();
          c.translate(528, 0);
          c.scale(s, 1);
          c.strokeStyle = '#121621';
          c.lineWidth = 2;
          c.stroke(new Path2D('M128 183 Q86 242 112 349 L119 448'));
          c.strokeStyle = '#272c37';
          c.lineWidth = 1;
          c.stroke(new Path2D('M131 183 Q89 242 115 349 L122 448'));
          c.restore();
        }
        stripe(c, '#11151d', 522, 241, 3, 218);
        stripe(c, '#0c1018', 0, 9, 1, 485);
      }
      for (const s of [-1, 1]) {
        c.save();
        c.translate(s < 0 ? 1064 : 1396, 0);
        stripe(c, formal ? black : white, 0, 0, 328, 512);
        if (!formal) {
          stripe(c, navy, 140 - s * 9, 0, 48, 452);
          stripe(c, piping, 136 - s * 9, 0, 4, 452);
          stripe(c, piping, 188 - s * 9, 0, 4, 452);
          stripe(c, '#303847', 140 - s * 9, 0, 2, 452);
          // Dark raglan inset on the inside of the upper arm.
          for (const u of [0, 309]) stripe(c, navy, u, 84, 19, 369);
          if (s < 0) {
            stripe(c, white, 0, 246, 328, 71);
            stripe(c, trimColors[trim], 0, 246, 328, 9);
            stripe(c, trimColors[trim], 0, 308, 328, 9);
            stripe(c, '#00000025', 0, 244, 328, 2);
            stripe(c, '#00000025', 0, 317, 328, 2);
            cloud(c, 181, 266, 52, trim, '#747d86');
          }
          stripe(c, '#11161f', 0, 441, 328, 71);
          for (let t = 0; t < 328; t += 3) stripe(c, '#202633', t, 443, 1, 64);
        } else {
          if (s < 0) cloud(c, 149, 397, 49, '#385bb4', '#375aaf');
          stripe(c, '#444752', 0, 467, 328, 1);
          stripe(c, '#eeedeb', 0, 472, 328, 40);
        }
        c.restore();
      }
      c.save();
      c.translate(1732, 0);
      stripe(c, formal ? '#191d26' : '#121823', 0, 0, 316, 512);
      if (!formal) {
        for (const x of [148, 162]) stripe(c, '#f6f5f0', x, 0, 6, 501);
      } else {
        c.save();
        c.translate(140, 435);
        c.rotate(-PI / 2);
        cloud(c, 0, 0, 43, '#3d5eab', '#3e5ba5');
        c.restore();
        for (const u of [78, 236]) stripe(c, '#282b33', u, 0, 2, 477);
      }
      stripe(c, '#242a34', 0, 456, 316, 2);
      c.restore();
      c.restore();
    });
    // Reserved white swatch used by the solid-colour cuffs and collar pieces.
    stripe(c, 'white', 0, 483, 40, 29);
  });
  atlas.name = 'YUSS tailoring';
  atlas.anisotropy = 4;
  return atlas;
}
const signPow = (n, power) => Math.sign(n) * Math.pow(Math.abs(n), power);
const vec = (x, y, z) => new T.Vector3(x, y, z);
function fabric(type, trim, side = 0, girls = false) {
  const formal = trim === 'black',
    index = variants.indexOf(trim);
  const arm = type === 'arm',
    leg = type === 'leg',
    body = type === 'coat';
  const n = body ? 40 : arm ? 24 : 22;
  const pos = [],
    uv = [],
    col = [],
    tri = [];
  function vertex(x, y, z, color, u = 17, v = 495) {
    pos.push(x, y, z);
    const rgb = new T.Color(color);
    col.push(rgb.r, rgb.g, rgb.b);
    uv.push(u / 2048, 1 - v / 2048);
    return pos.length / 3 - 1;
  }
  function quilt(rings) {
    const first = pos.length / 3;
    for (const [i, [y, w, d, dz = 0, dx = 0, shade = 1]] of rings.entries()) {
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          a = (t - 0.5) * TAU + (side * PI) / 2;
        const sn = Math.sin(a),
          co = Math.cos(a);
        // Soft flutes and slightly irregular hems. They never detach from UVs.
        const fold =
          1 +
          (formal ? 0.01 : 0.018) * Math.sin(5 * a + y * 9) +
          (formal ? 0.008 : 0.016) * Math.cos(8 * a - y * 17) +
          0.009 * Math.cos(13 * a + y * 5);
        const power = body ? (y < 0.12 ? 0.705 : 0.895) : 0.97;
        const u0 = signPow(sn, power),
          v0 = signPow(co, power);
        const x = dx + w * fold * u0 * (arm ? 0.912 : leg && y > -0.1 ? 0.933 : 1),
          z = dz + d * fold * v0 * (arm ? 0.935 : leg && y > -0.1 ? 0.884 : 1);
        const yy = y + (body ? 0.0021 : 0.0027) * Math.cos(a * 3 + 17 * y);
        let u, v;
        if (body) {
          u = co >= 0 ? 528 + 264 * u0 : 528 + Math.sign(a) * (264 + ((Math.abs(a) - PI / 2) / PI) * 516);
          v = 440 - 825 * y;
        } else if (arm) {
          u = (side < 0 ? 1064 : 1396) + 4 + 320 * t;
          v = 60 - 781 * y;
        } else {
          u = 1736 + 308 * t;
          v = 42 - 528 * y;
          if (formal && side < 0) u = 1760;
        }
        const darken =
          shade * (1 - (body ? 0.12 : 0.09) * Math.max(0, body ? (Math.abs(sn) - 0.71) * 3 : -sn * side));
        vertex(x, yy, z, new T.Color(darken, darken, darken), u, index * 512 + clamp(v, 5, 500));
        let ix = first + i * (n + 1) + j;
        if (i && j) tri.push(ix - n - 2, ix - n - 1, ix, ix - n - 2, ix, ix - 1);
      }
    }
  }
  // The folded leaves and lapels are dimensional. The inner faces are
  // intentional so the collar reads as folded cloth in a side view.
  function leaf(points, color) {
    const center = points.reduce((p, q) => p.add(vec(...q)), vec(0, 0, 0)).multiplyScalar(1 / points.length);
    center.z += 0.002;
    const begin = vertex(center.x, center.y, center.z, color);
    let list = points.map((p) => vertex(...p, color));
    for (let j = 0; j < list.length; j++) tri.push(begin, list[j], list[(j + 1) % list.length]);
  }
  function line(p, q, r, color, r2 = r) {
    const origin = vec(...p),
      axis = vec(...q).sub(origin);
    const right = vec(0, 0, 1).cross(axis).normalize(),
      around = axis.clone().normalize().cross(right);
    const start = pos.length / 3;
    for (let d = 0; d < 2; d++)
      for (let i = 0; i <= 7; i++) {
        const angle = (TAU * i) / 7,
          rad = d ? r2 : r;
        const v = origin
          .clone()
          .addScaledVector(axis, d)
          .addScaledVector(right, Math.cos(angle) * rad)
          .addScaledVector(around, Math.sin(angle) * rad);
        const ix = vertex(v.x, v.y, v.z, color);
        if (d && i) tri.push(ix - 9, ix - 8, ix, ix - 9, ix, ix - 1);
      }
  }
  function circle(x, y, z, r, color) {
    const i = vertex(x, y, z + 0.0017, color);
    for (let j = 0; j <= 12; j++) {
      const a = (TAU * j) / 12;
      vertex(x + r * Math.cos(a), y + r * Math.sin(a), z, color);
      if (j) tri.push(i, i + j, i + j + 1);
    }
  }

  if (body) {
    quilt(
      formal
        ? [
            [-0.074, 0.145, 0.084, 0, 0, 0.52],
            [-0.071, 0.202, 0.124, 0, 0, 0.82],
            [-0.064, 0.204, 0.122],
            [0.033, 0.197, 0.124],
            [0.136, 0.182, 0.115],
            [0.204, 0.176, 0.112],
            [0.247, 0.178, 0.114],
            [0.303, 0.182, 0.117],
            [0.375, 0.195, 0.121],
            [0.427, 0.206, 0.116],
            [0.466, 0.212, 0.099],
            [0.482, 0.198, 0.094],
            [0.503, 0.137, 0.08],
            [0.514, 0.082, 0.069],
            [0.518, 0.054, 0.054],
          ]
        : [
            [-0.027, 0.168, 0.115, 0, 0, 0.66],
            [-0.024, 0.192, 0.124, 0, 0, 0.94],
            [0.003, 0.189, 0.122],
            [0.015, 0.19, 0.12, 0, 0, 0.98],
            [0.025, 0.189, 0.12, 0, 0, 0.87],
            [0.039, 0.192, 0.127],
            [0.057, 0.195, 0.129],
            [0.078, 0.189, 0.124, 0, 0, 0.91],
            [0.093, 0.185, 0.119, 0, 0, 0.98],
            [0.145, 0.178, 0.114],
            [0.19, 0.177, 0.116],
            [0.246, 0.183, 0.12],
            [0.302, 0.189, 0.123],
            [0.364, 0.195, 0.122],
            [0.413, 0.197, 0.113],
            [0.447, 0.198, 0.105],
            [0.474, 0.183, 0.094],
            [0.497, 0.14, 0.087],
            [0.512, 0.085, 0.075],
            [0.514, 0.045, 0.056],
          ],
    );
    if (formal) {
      // The girls' blazer in the archive has a buttoned shirt, a
      // slightly higher break, shorter hem and a reversed overlap.
      if (girls) {
        leaf(
          [
            [-0.052, 0.508, 0.097],
            [0.052, 0.508, 0.097],
            [0.027, 0.393, 0.139],
            [0, 0.319, 0.146],
            [-0.027, 0.393, 0.139],
          ],
          '#f2f2ef',
        );
        line([0, 0.484, 0.118], [0, 0.326, 0.147], 0.0024, '#c7c8c9');
        for (const y of [0.464, 0.404, 0.351]) circle(0, y, 0.127 + (0.466 - y) * 0.205, 0.0055, '#ebebeb');
        for (const s of [-1, 1]) {
          line([s * 0.095, 0.107, 0.115], [s * 0.119, 0.126, 0.103], 0.0024, '#41434a');
          line([s * 0.119, 0.126, 0.103], [s * 0.153, 0.132, 0.081], 0.0022, '#41434a');
        }
      }
      for (const h of girls ? [0.095, 0.193, 0.291] : [0.161, 0.261]) {
        circle(0.004, h, 0.124, 0.011, '#090f1b');
        circle(0.004, h, 0.126, 0.0083, '#333640');
        circle(0.001, h + 0.002, 0.129, 0.0015, '#10131b');
        circle(0.007, h - 0.002, 0.129, 0.0015, '#10131b');
      }
      for (const s of [-1, 1]) {
        // Narrow notch with the white shirt stand visible above the opening.
        const mirror = (pts) => (s > 0 ? pts : pts.map(([x, y, z]) => [-x, y, z]).reverse());
        leaf(
          mirror([
            [0.061, 0.52, 0.069],
            [0.124, 0.46, 0.09],
            [0.094, 0.437, 0.115],
            [0.044, 0.472, 0.105],
          ]),
          '#292e39',
        );
        leaf(
          mirror([
            [0.057, 0.47, 0.114],
            [0.115, 0.43, 0.099],
            [0.004, 0.248, 0.132],
            [0.012, 0.318, 0.138],
            [0.037, 0.404, 0.134],
          ]),
          '#222835',
        );
        line([s * 0.115, 0.43, 0.099], [s * 0.006, 0.252, 0.134], 0.00135, '#373c47');
        line([s * 0.043, 0.435, 0.133], [s * 0.002, 0.298, 0.137], 0.0015, '#171923');
        if (girls) {
          leaf(
            mirror([
              [0.005, 0.495, 0.119],
              [0.049, 0.533, 0.07],
              [0.072, 0.503, 0.107],
              [0.047, 0.448, 0.141],
            ]),
            '#fffefa',
          );
          line([s * 0.004, 0.494, 0.12], [s * 0.047, 0.448, 0.143], 0.0018, '#caced3');
          leaf(
            mirror([
              [0.035, 0.423, 0.139],
              [0.069, 0.449, 0.135],
              [0.01, 0.297, 0.142],
              [0.003, 0.283, 0.143],
            ]),
            '#1f2430',
          );
        } else {
          leaf(
            mirror([
              [0.004, 0.482, 0.112],
              [0.05, 0.524, 0.072],
              [0.077, 0.498, 0.11],
              [0.06, 0.429, 0.143],
            ]),
            '#f8f8f9',
          );
          line([s * 0.004, 0.482, 0.115], [s * 0.06, 0.429, 0.144], 0.0019, '#d1d6dc');
        }
        leaf(
          mirror([
            [0.082, 0.092, 0.118],
            [0.157, 0.113, 0.077],
            [0.158, 0.086, 0.078],
            [0.085, 0.063, 0.119],
          ]),
          '#171b25',
        );
        line([s * 0.082, 0.092, 0.119], [s * 0.157, 0.114, 0.076], 0.0024, '#393d44');
      }
    } else {
      leaf(
        [
          [-0.041, 0.498, 0.064],
          [0, 0.516, 0.077],
          [0.041, 0.498, 0.064],
          [0.048, 0.452, 0.114],
          [0, 0.414, 0.126],
          [-0.048, 0.452, 0.114],
        ],
        '#fffef8',
      );
      for (const s of [-1, 1]) {
        const points = [
          [0.05, 0.531, 0.067],
          [0.079, 0.528, 0.045],
          [0.098, 0.504, 0.093],
          [0.108, 0.49, 0.106],
          [0.109, 0.448, 0.122],
          [0.05, 0.451, 0.126],
          [0.041, 0.49, 0.109],
          [0.048, 0.508, 0.092],
        ];
        leaf(s > 0 ? points : points.reverse().map(([x, y, z]) => [-x, y, z]), '#131821');
        line([s * 0.109, 0.448, 0.123], [s * 0.05, 0.451, 0.127], 0.0027, '#f7f8f8');
        line([s * 0.05, 0.451, 0.127], [0, 0.418, 0.128], 0.0035, '#dcdfdd');
        line([s * 0.087, 0.514, 0.009], [s * 0.186, 0.477, 0.004], 0.01, '#1d2430', 0.014);
        line([s * 0.087, 0.514, 0.02], [s * 0.18, 0.477, 0.017], 0.0017, '#a5abb1');
      }
      line([0, 0.42, 0.123], [0, 0.4, 0.134], 0.004, '#a6a5a0', 0.003);
      line([0, 0.403, 0.132], [0, 0.384, 0.136], 0.003, '#c0bfb8', 0.005);
      circle(0, 0.41, 0.132, 0.0053, '#bbc0c2');
    }
    // A back collar wraps around the nape.
    for (let j = 0; j <= 26; j++)
      for (let k = 0; k < 2; k++) {
        const a = (formal ? 1.18 : 0.71) + ((TAU - (formal ? 2.36 : 1.42)) * j) / 26;
        const r = k === 0 ? 0.089 : 0.08;
        const idx = vertex(
          r * Math.sin(a),
          k ? (formal ? 0.517 : 0.535) : 0.487,
          (r - 0.005) * Math.cos(a),
          formal ? '#191d28' : '#141a24',
        );
        if (j && k) tri.push(idx - 3, idx - 1, idx, idx - 3, idx, idx - 2);
      }
  } else if (arm) {
    quilt(
      formal
        ? [
            [-0.54, 0.041, 0.042, 0, 0, 0.92],
            [-0.527, 0.04, 0.043],
            [-0.522, 0.056, 0.058, 0, 0, 0.78],
            [-0.51, 0.058, 0.058],
            [-0.397, 0.059, 0.062],
            [-0.334, 0.061, 0.06],
            [-0.29, 0.063, 0.064],
            [-0.272, 0.061, 0.066],
            [-0.255, 0.063, 0.064],
            [-0.21, 0.062, 0.065],
            [-0.11, 0.067, 0.076],
            [-0.05, 0.07, 0.081],
            [0.011, 0.065, 0.071],
            [0.042, 0.051, 0.055],
            [0.055, 0.034, 0.041],
            [0.061, 0.006, 0.006],
          ]
        : [
            [-0.534, 0.034, 0.035, 0, 0, 0.8],
            [-0.527, 0.04, 0.043],
            [-0.494, 0.047, 0.047],
            [-0.487, 0.054, 0.055, 0, 0, 0.77],
            [-0.474, 0.063, 0.065],
            [-0.453, 0.059, 0.061, 0, 0, 0.96],
            [-0.436, 0.057, 0.059, 0, 0, 0.9],
            [-0.418, 0.062, 0.063],
            [-0.391, 0.058, 0.059],
            [-0.348, 0.061, 0.065],
            [-0.318, 0.064, 0.066],
            [-0.3, 0.066, 0.064],
            [-0.289, 0.066, 0.067],
            [-0.272, 0.066, 0.068],
            [-0.256, 0.066, 0.068],
            [-0.243, 0.065, 0.067],
            [-0.216, 0.065, 0.066],
            [-0.18, 0.063, 0.066],
            [-0.138, 0.066, 0.071],
            [-0.09, 0.069, 0.078],
            [-0.051, 0.075, 0.08],
            [-0.006, 0.07, 0.073],
            [0.019, 0.062, 0.062],
            [0.038, 0.046, 0.046],
            [0.049, 0.025, 0.029],
            [0.053, 0.005, 0.005],
          ],
    );
    if (formal) for (let j = 0; j < 3; j++) circle(0.005, -0.481 + j * 0.015, 0.059, 0.0048, '#0c0e16');
  } else {
    quilt(
      [
        [-0.835, 0.051, 0.055, 0, 0, 0.65],
        [-0.823, 0.076, 0.077, 0, 0, 0.96],
        [-0.806, 0.077, 0.078],
        [-0.787, 0.074, 0.073, 0, 0, 0.88],
        [-0.767, 0.081, 0.081, 0.002],
        [-0.741, 0.075, 0.079, -0.003, 0, 0.91],
        [-0.689, 0.073, 0.079, -0.003],
        [-0.605, 0.073, 0.081, -0.007],
        [-0.532, 0.075, 0.083, -0.007],
        [-0.477, 0.076, 0.078, -0.004],
        [-0.45, 0.078, 0.081, 0],
        [-0.424, 0.08, 0.086, 0.001],
        [-0.41, 0.081, 0.087, 0.003],
        [-0.381, 0.08, 0.088, 0.003],
        [-0.351, 0.08, 0.085, 0],
        [-0.253, 0.086, 0.089, 0],
        [-0.159, 0.091, 0.095, 0],
        [-0.072, 0.093, 0.1, 0],
        [0.003, 0.092, 0.098, 0],
        [0.052, 0.07, 0.08, 0],
      ].map(([y, w, d, z, dx = 0, shade = 1]) => [
        y,
        formal && y < -0.44 ? 0.076 + (w - 0.076) * 0.35 : w,
        d,
        z,
        dx,
        shade,
      ]),
    );
  }
  if (girls)
    for (let j = 0; j < pos.length; j += 3) {
      const y = pos[j + 1];
      if (body) {
        if (y < 0.083) pos[j + 1] = 0.083 + (y - 0.083) * 0.81;
        const waist = Math.exp(-((y - 0.145) ** 2) / 0.0117);
        pos[j] *= 0.971 - 0.041 * waist;
        if (Math.abs(pos[j]) < 0.021 && y < 0.311 && pos[j + 2] > 0.12) pos[j] *= -1;
      } else if (leg) {
        // Long, straight trousers as in the full-length school photograph.
        pos[j] *= y < -0.394 ? 0.953 : 0.968;
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  geo.userData.tailored = true;
  if (arm || leg) geo.userData.hinge = arm ? -0.272 : -0.409;
  return geo;
}

export function cutUniforms() {
  const parts = {};
  for (const code of variants) {
    parts['jacket' + code] = fabric('coat', code);
    for (const side of [-1, 1]) parts['sleeve' + side + code] = fabric('arm', code, side);
  }
  parts.jacketblackGirl = fabric('coat', 'black', 0, true);
  for (const side of [-1, 1]) {
    parts['leg' + side + 'blackGirl'] = fabric('leg', 'black', side, true);
    parts['leg' + side] = fabric('leg', 'blue', side);
    parts['leg' + side + 'black'] = fabric('leg', 'black', side);
  }
  return parts;
}
// Bend fabric continuously around a hinge. One quaternion per instance drives
// the entire lower limb; both the piping and the cuff use the same coordinates.
export function cutMaterial(joint, bend = null) {
  const m = new T.MeshLambertMaterial({ map: clothMap(), vertexColors: true, side: T.DoubleSide });
  if (joint) {
    // A single reflected person uses private joint uniforms. Do not
    // change the shared per-instance buffers of the pupils in the yard.
    m.customProgramCacheKey = () => (bend ? 'portrait-' : 'pupils-') + joint;
    m.onBeforeCompile = (s) => {
      if (bend) s.uniforms.jointTurn = { value: bend };
      s.vertexShader = (bend ? 'uniform' : 'attribute') + ' vec4 jointTurn;\n' + s.vertexShader;
      const head =
        'float pivot=' +
        joint.toFixed(6) +
        '; float amount=1.-smoothstep(pivot-.068,pivot+.07,position.y); vec4 bq=normalize(mix(vec4(0.,0.,0.,1.),jointTurn,amount));';
      s.vertexShader = s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n' +
            head +
            ' objectNormal+=2.*cross(bq.xyz,cross(bq.xyz,objectNormal)+bq.w*objectNormal);',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvec3 localH=transformed-vec3(0.,pivot,0.); transformed+=2.*cross(bq.xyz,cross(bq.xyz,localH)+bq.w*localH);',
        );
    };
  }
  return m;
}
