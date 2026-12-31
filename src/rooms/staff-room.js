// Staff furniture is independent of the desks in the classrooms. The
// corner room uses facing workstations, a cross aisle and a window shelf.
import { half, PI, surface, paintMat, seededLayout, rand } from '../engine/kit.js';

let planks, screen;
export function timber(k, x, z, w, d) {
  planks ??= seededLayout(22132, () =>
    paintMat(
      surface(864, 864, (g, W, H) => {
        g.fillStyle = '#906e55';
        g.fillRect(0, 0, W, H);
        for (let i = 0; i < 30; i++) {
          const y = (i * H) / 30;
          for (let j = -1; j < 5; j++) {
            const a = ((j + (i % 5) * 0.2) * W) / 4;
            g.fillStyle = ['#c59e78', '#c9a880', '#d1aa81', '#c09b74', '#c5a079'][Math.floor(rand() * 5)];
            g.fillRect(a + 0.73, y + 0.75, W / 4 - 0.87, H / 30 - 0.72);
            g.fillStyle = '#f5e5bc64';
            g.fillRect(a + 1, y + 1, W / 4 - 1, 0.75);
            for (let q = 0; q < 18; q++) {
              g.fillStyle = q % 2 ? '#ffdaad2a' : '#8a582c17';
              g.fillRect(a + rand(0, 94), y + rand(1, 28), rand(6, 119), rand(0.3, 1.9));
            }
          }
        }
      })
    )
  );
  k.board(x, 0.032, z, w, d, planks, [-half, 0, 0]);
}

const papers = [0xe7ded1, 0xf3eae1, 0xebebd6, 0xa7bfcc, 0xd8c2ae];
const cabinet = 0xdac5a1;
function files(k, x, y, z, n, seed) {
  const colors = [0x627b86, 0xf7edd7, 0x3b677b, 0xb18865, 0x88a182, 0xb1614d, 0x686b63];
  for (let i = 0; i < n; i++) {
    const h = 0.227 + (((i + seed) * 3) % 8) * 0.011;
    k.box(x + i * 0.047, y + h * 0.5, z, 0.044, h, 0.207, colors[(i + seed) % 7], k.mat.base, false);
    if (i % 3 === 0)
      k.box(x + i * 0.047, y + h * 0.55, z + 0.104, 0.032, h * 0.55, 0.008, 0xffefdc, k.mat.base, false);
  }
}
function pot(k, x, y, z, n) {
  const { put, mat } = k;
  put('pole', x, y + 0.077, z, 0.194, 0.154, 0.194, n % 2 ? 0xa0523d : 0xe1dabc, mat.base, 0, false);
  put('pole', x, y + 0.155, z, 0.207, 0.038, 0.207, 0x775445, mat.base, 0, false);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.37 + n;
    put(
      'ball',
      x + Math.sin(a) * 0.082,
      y + 0.232 + (i % 3) * 0.036,
      z + Math.cos(a) * 0.082,
      0.043,
      0.163,
      0.039,
      [0x718143, 0x377049, 0x49834d, 0x547b40][i % 4],
      mat.base,
      [0.66, a, 0, 'YXZ'],
      false
    );
  }
}
// The paired islands and their chairs are also the anchors for the office scene.
export const OFFICE_DESK = Object.freeze({ pair: 1.414, row: 1.52, offset: 0.344, chair: 0.643 });
export function workstation(k, x, z, yaw, id, full = true) {
  const { local, box, mat, board, put } = k;
  const part = (x, y, z, w, h, d, c) => box(x, y, z, w, h, d, c, mat.base, false);
  const frame = 0xe3e2d7,
    ink = 0x34393e;
  local(x, 0, z, yaw, () => {
    const w = full ? 1.427 : 1.276;
    part(0, 0.744, 0, w, 0.049, 0.655, 0xe4d1b4);
    part(0, 0.714, 0, w + 0.007, 0.017, 0.657, frame);
    part(0, 0.484, -0.267, w - 0.083, 0.458, 0.043, frame);
    for (const s of [-1, 1]) part((w / 2 - 0.052) * s, 0.373, 0, 0.043, 0.718, 0.601, frame);
    const side = id % 2 ? 1 : -1;
    part((w / 2 - 0.236) * side, 0.376, 0, 0.331, 0.654, 0.563, 0xc8c8bf);
    for (let i = 0; i < 3; i++) {
      part((w / 2 - 0.236) * side, 0.178 + 0.201 * i, 0.282, 0.321, 0.192, 0.028, frame);
      part((w / 2 - 0.236) * side, 0.235 + 0.201 * i, 0.302, 0.154, 0.018, 0.032, 0x994635);
    }
    // Screen, stand and a small anonymous document window.
    const u = -side * 0.093;
    part(u, 0.786, -0.13, 0.284, 0.029, 0.171, ink);
    part(u, 0.897, -0.142, 0.077, 0.23, 0.067, ink);
    part(u, 1.095, -0.136, 0.561, 0.344, 0.051, 0x262b30);
    if (id % 4 !== 3) {
      screen ??= paintMat(
        surface(256, 140, (g, w, h) => {
          g.fillStyle = '#85b5cf';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#376595';
          g.fillRect(0, 0, w, 13);
          g.fillStyle = '#e1ecef';
          g.fillRect(0, 13, w, 16);
          for (let i = 0; i < 2; i++) {
            g.fillStyle = '#f7f8eb';
            g.fillRect(39 + i * 93, 33, 85, 103);
            g.fillStyle = '#8b9aa3';
            for (let j = 0; j < 13; j++) g.fillRect(46 + i * 93, 40 + 6 * j, 41 + ((j * 13) % 32), 1.7);
          }
        }),
        { emissive: 0x263642 }
      );
      board(u, 1.099, -0.109, 0.525, 0.295, screen);
    }
    part(u, 0.782, 0.129, 0.401, 0.023, 0.134, 0x485057);
    for (let i = 0; i < 4; i++) part(u, 0.794, 0.084 + i * 0.029, 0.358, 0.004, 0.005, 0x252832);
    part(u + 0.265, 0.789, 0.115, 0.059, 0.033, 0.093, ink);
    const stacks = 3 + ((id * 7) % 6),
      px = side * (w / 2 - 0.162);
    for (let j = 0; j < stacks; j++) {
      const h = 0.784 + j * 0.024;
      part(
        px + Math.sin(j * 4.31 + id) * 0.016,
        h,
        0.047,
        0.266,
        0.022,
        0.345,
        papers[(id + j) % papers.length]
      );
      part(px, h + 0.011, 0.047, 0.272, 0.004, 0.354, j % 2 ? 0xc3af8b : 0x8e9ca6);
    }
    if (id % 3 === 0) pot(k, -side * (w / 2 - 0.126), 0.769, -0.193, id);
    else files(k, -side * (w / 2 - 0.128) - 0.067, 0.77, -0.168, 4, id);
    if (!full) return;
    // Mesh-backed chair and a five-spoke castor base.
    const p = OFFICE_DESK.chair;
    part(0, 0.474, p, 0.47, 0.095, 0.43, 0x30393d);
    part(0, 0.748, p + 0.209, 0.454, 0.501, 0.057, 0x363c40);
    part(0, 0.75, p + 0.245, 0.302, 0.359, 0.022, 0x24292d);
    part(0, 0.245, p, 0.057, 0.396, 0.057, 0x969797);
    for (const s of [-1, 1]) {
      part(s * 0.243, 0.584, p, 0.033, 0.23, 0.043, ink);
      part(s * 0.244, 0.693, p, 0.052, 0.038, 0.266, ink);
    }
    for (let i = 0; i < 5; i++)
      local(0, 0, p, (i * PI * 2) / 5, () => {
        part(0, 0.104, 0.15, 0.038, 0.034, 0.31, 0x676d6a);
        put('box', 0, 0.067, 0.282, 0.066, 0.077, 0.064, 0x292f32, mat.base, 0, false);
      });
  });
}

export function staffInterior(k, depth, cornerOffice = false) {
  const { local, box, mat } = k;
  const part = (x, y, z, w, h, d, c) => box(x, y, z, w, h, d, c, mat.base, false);
  const ratio = depth / 6.3,
    center = ratio * 1.61;
  timber(k, 0, 0, 8.166, depth - 0.166);
  // Two pairs sharing a shelf at each island. Leave a full cross-aisle
  // connecting the entrances and keep the curtains clear of the chairs.
  if (cornerOffice) {
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const x = OFFICE_DESK.pair * a,
          z = OFFICE_DESK.row * b,
          id = 4 + 2 * a + b;
        for (const side of [-1, 1]) workstation(k, x + side * OFFICE_DESK.offset, z, side * half, id * 2 + side);
        part(x, 1.045, z, 0.039, 0.516, 1.453, 0xe4d8c3);
        part(x, 1.316, z, 0.358, 0.046, 1.446, 0xebe9e1);
        local(x, 1.344, z, half, () => {
          files(k, -0.58, 0, 0.016, 8 + (id % 4), id);
          if (b > 0) pot(k, 0.448, 0, 0.026, id);
          else
            for (let i = 0; i < 7; i++)
              part(0.303, 0.016 + i * 0.028, 0.002, 0.293, 0.027, 0.24, papers[i % 5]);
        });
      }
  } else
    for (const s of [-1, 1]) {
      const z = center * s,
        double = depth > 8.6;
      for (const t of double ? [-1, 1] : [s]) {
        for (let j = 0; j < 3; j++) {
          const x = (j - 1) * 1.44;
          workstation(
            k,
            x,
            z + (double ? 0.336 : 0.018) * t,
            t < 0 ? PI : 0,
            (s + 1) * 3 + (t + 1) * 1.5 + j
          );
          if (double && t < 0) continue;
          part(x, 1.004, z, 1.438, 0.475, 0.032, 0xc8c3ac);
          if (j === 1 || !double) continue;
          part(x, 1.23, z, 1.436, 0.045, 0.325, 0xece9d9);
          if (t > 0) {
            files(k, x - 0.564, 1.257, z, 9, j + s + 3);
            pot(k, x + 0.443, 1.257, z, j + 1);
          }
        }
      }
    }
  // Full-height blond storage, with stationery and kettle niches.
  for (const sign of [-1, 1]) {
    local(sign * 3.953, 0, 0, -sign * half, () => {
      const span = 4.7 * ratio;
      const n = Math.ceil(span / 0.822),
        width = span / n;
      part(0, 1.695, -0.02, span, 3.389, 0.354, 0xb2a087);
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5) * width - span / 2;
        const open = j === 2 || j === n - 3;
        for (const [h, ht] of open
          ? [
              [0.478, 0.933],
              [2.239, 1.154],
              [3.114, 0.568],
            ]
          : [
              [1.421, 2.802],
              [3.114, 0.568],
            ]) {
          part(u, h, 0.157, width - 0.009, ht - 0.011, 0.046, cabinet);
          part(
            u + (j % 2 ? -0.344 : 0.344) * width,
            Math.min(h + 0.21, 1.44) + (h > 2 ? h - 1.44 : 0),
            0.193,
            0.015,
            0.119,
            0.031,
            0x81766a
          );
        }
        if (open) {
          part(u, 1.293, 0.155, width - 0.01, 0.716, 0.023, 0x9a8a70);
          part(u, 0.95, 0.232, width, 0.055, 0.324, 0xefdeba);
          if (j === 2 && sign > 0) {
            part(u, 1.116, 0.235, 0.438, 0.266, 0.218, 0x413c38);
            part(u - 0.041, 1.117, 0.349, 0.306, 0.204, 0.021, 0x262424);
            part(u + 0.179, 1.11, 0.354, 0.044, 0.089, 0.021, 0xddd8ce);
          } else files(k, u - 0.234, 0.98, 0.218, 10, j);
        }
      }
    });
  }
  // The cool curtains are drawn partly closed, showing the mullions between panels.
  const z = -depth / 2 + 0.15;
  {
    part(0, 3.363, z, 8.068, 0.049, 0.061, 0x908f89);
    for (const start of [-3.969, -1.07, 2.539]) {
      for (let j = 0; j < 13; j++)
        part(start + j * 0.115, 2.024, z + 0.03 * (j % 2), 0.124, 2.61, 0.06, j % 2 ? 0x567fb0 : 0x385e8a);
    }
  }
  part(0, 0.487, z + 0.127, 7.244, 0.934, 0.243, 0xc2b394);
  for (let j = 0; j < 7; j++) {
    files(k, -3.42 + j, 0.262, z + 0.253, 10, j + 1);
    part(-3.172 + j, 0.241, z + 0.29, 0.499, 0.04, 0.193, 0xeeeae2);
    if (j % 2 === 0) pot(k, -3 + j, 0.964, z + 0.136, j);
  }
}
