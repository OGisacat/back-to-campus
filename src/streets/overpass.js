// Silver railings, ribbed steel girders and terracotta treads. No real-world
// navigation measurements are implied by the simplified access ramps.
import { routes, BRIDGES, HALF_WIDTH } from '../grounds/terrain.js';
import { PI, half, rand, pick, TAU, labelTexture, surface, paintMat } from '../engine/kit.js';
export function overpasses(k) {
  const { local, put, box, pole, wall, ground, stick, board, mat, contact } = k;
  const rail = 0xe5e7e1,
    beam = 0x5f7077,
    edge = 0x8b999f,
    dark = 0x42565d;
  // Thin uprights are made from a single perforated rail map per panel.
  const grill = paintMat(
    surface(512, 192, (c, w, h) => {
      for (let i = 0; i <= 16; i++) {
        let x = (i * w) / 16;
        c.fillStyle = '#959d9b';
        c.fillRect(x - 2.5, 0, 6.5, h);
        c.fillStyle = '#ecece0';
        c.fillRect(x - 2.5, 0, 4, h);
      }
      c.fillStyle = '#e6e5df';
      c.fillRect(0, 2, w, 6);
      c.fillRect(0, h - 7, w, 7);
    }),
    { alphaTest: 0.4, side: 2 },
  );
  function guard(xa, za, xb, zb, h1, h2, thick = 0.039, close = true) {
    const dx = xb - xa,
      dz = zb - za,
      D = Math.hypot(dx, dz);
    const n = Math.max(1, Math.ceil(D / 2.39));
    if (D < 0.055) return;
    local(xa, 0, za, -Math.atan2(dz, dx), () => {
      let theta = Math.atan2(h2 - h1, D);
      const length = Math.hypot(D, h2 - h1);
      for (let h of [0.105, 1.14])
        stick(
          [0, h1 + h, 0],
          [D, h2 + h, 0],
          h > 1 ? thick : 0.024,
          h > 1 ? rail : 0xb8c2bd,
          false,
          mat.base,
          false,
        );
      for (let i = 0; i <= n; i++) {
        const s = i / n,
          H = h1 + (h2 - h1) * s;
        box(D * s, H + 0.561, 0, 0.081, 1.159, 0.069, rail, mat.base, false);
        box(D * s, H + 0.04, 0, 0.157, 0.06, 0.184, edge, mat.base, false);
        if (i < n) {
          const H2 = H + ((h2 - h1) * 0.5) / n;
          if (Math.abs(theta) < 0.016) board(((i + 0.5) * D) / n, H2 + 0.614, 0, D / n, 1.02, grill);
          else {
            let bars = Math.max(2, Math.floor(D / n / 0.141));
            for (let l = 1; l < bars; l++)
              box(
                ((i + l / bars) * D) / n,
                H + ((h2 - h1) * l) / (bars * n) + 0.62,
                0,
                0.024,
                1.035,
                0.024,
                0xd3dad4,
                mat.base,
                false,
              );
          }
          if (close) k.railing(((i + 0.5) * D) / n, 0, D / n, 0.023, H2 - 0.13, H2 + 1.11);
        }
      }
    });
  }
  function footing(x, z, b) {
    const g = -1.17;
    const h = b.top - 0.679;
    box(x, g + 0.091, z, 1.64, 0.28, 1.69, 0x968d80, mat.granite);
    pole(x, (g + h) / 2, z, 0.429, h - g, 0x7d8e95, 18);
    for (let y of [g + 0.37, h - 0.24]) pole(x, y, z, 0.534, 0.166, 0x657780, 18);
    for (let s of [-1, 1]) stick([x, h - 1.18, z], [x + s * 1.24, h + 0.05, z], 0.132, 0x7d8e95, false);
    box(x, h, z, 3.25, 0.31, 0.61, beam);
    wall(x, z, 1.01, 1.01, g, h + 0.083);
    contact(x, z, 5.1, 4.5, g + 0.15);
  }
  for (const r of routes) {
    let dx = r.x1 - r.x0,
      dz = r.z1 - r.z0;
    const len = Math.hypot(dx, dz),
      y = r.y0,
      dY = r.y1 - r.y0;
    const depth = Math.hypot(len, dY),
      angle = Math.atan2(dY, len),
      w = r.width;
    local(r.x0, y, r.z0, -Math.atan2(dz, dx), () => {
      const slant = (h, width, z, t, c, casts = true) =>
        put('box', len / 2, dY * 0.5 + h, z, depth, t, width, c, mat.base, [0, 0, angle], casts);
      slant(-0.17, w, 0, 0.264, r.deck ? 0x8a8d88 : 0x7d8280);
      for (let s of [-1, 1]) {
        let z = (w * 0.5 - 0.128) * s;
        slant(-0.422, 0.091, z, 0.547, beam);
        slant(-0.642, 0.267, z, 0.087, dark);
        slant(-0.173, 0.251, z, 0.105, edge);
        slant(-0.031, 0.104, z, 0.146, 0xc4c9bf);
        for (let i = 0.51; i < len - 0.22; i += 1.421)
          box(i, (i * dY) / len - 0.389, z, 0.041, 0.503, 0.199, edge, mat.base, false);
      }
      for (let i = 0.75; i < len; i += 2.18)
        box(i, (i * dY) / len - 0.466, 0, 0.131, 0.31, w - 0.226, beam, mat.base, false);
      if (r.deck) {
        box(len * 0.5, -0.042, 0, len, 0.11, w - 0.075, 0xa09990, mat.granite, true);
        for (let i = 0.2; i < len; i += 3.36) {
          box(i, 0.018, 0, 0.036, 0.018, w - 0.28, 0x7e7a75, mat.base, false);
          if (i + 0.5 < len) pole(i + 0.5, 0.018, w * 0.36, 0.101, 0.019, 0x787570, 14);
        }
      } else {
        // Ramps on the sides for wheeling bicycles, stepped path in the centre.
        const n = 36;
        for (let i = 0; i < n; i++) {
          const L = len / n,
            a = (i + 0.5) / n,
            h = dY * a;
          box(a * len, h - 0.068, 0, L + 0.003, 0.213, w - 0.718, i % 4 ? 0x994d43 : 0xa05a4a, mat.granite);
          box(a * len + L / 2 - 0.045, h + 0.039, 0, 0.036, 0.009, w - 0.786, 0xc7b3a4, mat.base, false);
          if (i % 9 === 8)
            box(a * len - L * 0.19, h + 0.041, 0, 0.079, 0.009, w - 0.81, 0xf7d686, mat.base, false);
        }
        for (let s of [-1, 1]) {
          slant(0.016, 0.257, s * (w * 0.5 - 0.252), 0.094, 0x8d989e);
          slant(0.112, 0.034, s * (w * 0.5 - 0.395), 0.076, 0x626e72);
        }
        const offset = 0.66 * len;
        const supportHeight = y + (offset * dY) / len + 0.576;
        pole(offset, -y - 1.117 + supportHeight / 2, 0, 0.277, supportHeight, 0x798589, 18);
        wall(offset, 0, 0.667, 0.77, -y - 1.21, (offset * dY) / len - 0.449);
      }
      if (r.deck && dz !== 0) {
        // Leave open slots to the four approach ramps.
        for (const s of [-1, 1]) guard(3.321, s * (w * 0.5 - 0.041), len - 3.321, s * (w * 0.5 - 0.041), 0, 0);
        for (const x of [0.018, len - 0.018]) guard(x, -w / 2, x, w / 2, 0, 0);
      } else {
        for (const s of [-1, 1]) guard(0, s * (w * 0.5 - 0.066), len, s * (w * 0.5 - 0.066), 0, dY);
        if (r.deck && len > 22) {
          const h = 5.25;
          pole(len * 0.76, -3.22, 0, 0.269, 5.51, 0x76888b, 18);
          wall(len * 0.76, 0, 0.62, 0.62, -5.8, -0.46);
        }
      }
    });
  }
  for (const b of BRIDGES) {
    for (const z of [b.z1, 108.49, 124.92, b.z2]) footing(b.x, z, b);
    for (const side of [-1, 1])
      local(b.x + side * (HALF_WIDTH + 0.041), 0, 116.776, side * half, () => {
        const name = surface(1300, 124, (c, w, h) => {
          c.fillStyle = '#276397';
          c.fillRect(0, 0, w, h);
          c.lineWidth = 3;
          c.strokeStyle = '#c2dcd5';
          c.strokeRect(5, 5, w - 10, h - 10);
          c.textAlign = 'center';
          c.font = '600 67px "PingFang SC", sans-serif';
          c.fillStyle = '#f4f4eb';
          c.fillText('一 二 一 大 街', w * 0.5, 85);
          c.font = '500 49px sans-serif';
          c.fillText('人行天桥', w * 0.827, 83);
          c.font = '500 53px sans-serif';
          c.fillText('↑    ↑    ↑', w * 0.18, 83);
        });
        box(0, b.top - 0.335, 0.023, 8.2, 0.743, 0.066, 0x465963);
        board(0, b.top - 0.334, 0.066, 8.11, 0.71, name);
      });
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const z = s < 0 ? b.z1 : b.z2,
          l = b[(s < 0 ? 'n' : 's') + (t > 0 ? 'e' : 'w')],
          x = b.x + t * (l + 1.08);
        pole(x, 0.241, z + s * 1.32, 0.048, 2.62, 0x8c9899, 12);
        wall(x, z + s * 1.32, 0.098, 0.098, -1.1, 1.66);
        pole(x, -1.008, z + s * 1.32, 0.118, 0.11, 0x858783, 10);
        const sign = surface(208, 208, (c, w, h) => {
          c.fillStyle = '#1d5e98';
          c.fillRect(0, 0, w, h);
          c.strokeStyle = 'white';
          c.strokeRect(6, 6, w - 12, h - 12);
          c.beginPath();
          c.moveTo(19, 188);
          for (let j = 0; j < 5; j++) {
            c.lineTo(19 + j * 29, 157 - j * 23);
            c.lineTo(48 + j * 29, 157 - j * 23);
          }
          c.lineTo(185, 65);
          c.lineWidth = 8;
          c.lineJoin = 'round';
          c.stroke();
          c.fillStyle = 'white';
          c.beginPath();
          c.arc(79, 43, 12, 0, TAU);
          c.fill();
          c.lineWidth = 10;
          c.beginPath();
          c.moveTo(79, 57);
          c.lineTo(63, 99);
          c.lineTo(43, 130);
          c.moveTo(63, 99);
          c.lineTo(92, 91);
          c.lineTo(92, 111);
          c.moveTo(40, 83);
          c.lineTo(79, 57);
          c.lineTo(99, 74);
          c.lineTo(119, 54);
          c.stroke();
        });
        board(x, 1.396, z + s * 1.32, 0.704, 0.704, sign, t * half, { side: 2 });
      }
  }
}
