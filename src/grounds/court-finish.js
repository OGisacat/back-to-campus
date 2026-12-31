import { courtSurface, seededLayout, noisify } from '../engine/kit.js';
import { textures } from '../engine/finish.js';

// Red perimeter, green playing surfaces and red keyways. Align the
// regulation lines to the same four ring centres as the older paint.
export const hardCourt = { left: -39.4, right: -3.02, top: -74.28, bottom: -42.15 };
export function resurfacedCourt(original, ext, hoops) {
  const { x0, x1, z0, z1 } = ext,
    dx = x1 - x0,
    dz = z1 - z0;
  const { left, right, top, bottom } = hardCourt;
  let finish;
  seededLayout(201609, () => {
    finish = courtSurface(1792, Math.round((1792 * dz) / dx), (g, w, h) => {
      g.drawImage(original.image, 0, 0, w, h);
      g.scale(w / dx, h / dz);
      g.translate(-x0, -z0);
      const red = '#ac493e',
        green = '#347264',
        line = '#f8f2d7';
      const rect = (x, z, a, b, color) => {
        g.fillStyle = color;
        g.fillRect(x, z, a, b);
      };
      const arc = (x, z, r, from = 0, to = 2 * Math.PI) => {
        g.beginPath();
        g.arc(x, z, r, from, to);
        g.stroke();
      };
      g.save();
      g.beginPath();
      g.rect(left, top, right - left, bottom - top);
      g.clip();
      rect(left, top, right - left, bottom - top, red);
      g.lineWidth = 0.093;
      g.strokeStyle = line;
      const run = 26.344,
        fullX = -30.14,
        fullZ = -55.422,
        width = 15;
      rect(fullX - 7.5, fullZ - run / 2, width, run, green);
      g.strokeRect(fullX - 7.5, fullZ - run / 2, width, run);
      rect(fullX - 7.5, fullZ - 0.046, width, 0.092, line);
      arc(fullX, fullZ, 1.8);
      arc(fullX, fullZ, 0.125);
      for (const [index, [x, z, yaw]] of hoops.entries()) {
        g.save();
        g.translate(x, z);
        g.rotate(-yaw);
        const halfCourt = index >= 2,
          r = halfCourt ? 6.2 : 6.75;
        const side = index === 3 ? 6.62 : 7.26;
        const base = halfCourt ? -1.595 : -1.57;
        if (halfCourt) {
          const length = index === 2 ? 12.715 : 14.616;
          rect(-side, base, 2 * side, length, green);
          g.strokeRect(-side, base, 2 * side, length);
        }
        rect(-2.45, base, 4.9, 4.22 - base, red);
        g.strokeRect(-2.45, base, 4.9, 4.22 - base);
        arc(0, 4.22, 1.8, 0, Math.PI);
        g.setLineDash([0.34, 0.19]);
        arc(0, 4.22, 1.8, Math.PI, Math.PI * 2);
        g.setLineDash([]);
        arc(0, 0, 1.25, 0, Math.PI);
        arc(0, 0, r, 0, Math.PI);
        for (const s of [-1, 1]) {
          rect(s * r - 0.045, base, 0.09, -base, line);
          for (let i = 0; i < 4; i++) rect(s * 2.52 - 0.111, base + 1.15 + i * 0.91, 0.222, 0.067, line);
        }
        g.restore();
      }
      // Retain the concrete walkway along the west arcade. These rim
      // markings are confined to the coloured floor, never the paving.
      g.strokeStyle = '#75372e99';
      g.lineWidth = 0.044;
      g.strokeRect(left + 0.024, top + 0.024, right - left - 0.048, bottom - top - 0.048);
      g.restore();
      g.resetTransform();
      g.save();
      g.beginPath();
      g.rect(
        ((left - x0) * w) / dx,
        ((top - z0) * h) / dz,
        ((right - left) * w) / dx,
        ((bottom - top) * h) / dz,
      );
      g.clip();
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = 0.14;
      g.fillStyle = g.createPattern(textures.grit.image, 'repeat');
      g.fillRect(0, 0, w, h);
      g.restore();
      noisify(g, w, h, 7.25);
    });
  });
  return finish;
}
