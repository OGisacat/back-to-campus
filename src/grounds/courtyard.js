import { PI, half, TAU, courtSurface } from '../engine/kit.js';
import { raisedGarden } from './flower-terrace.js';

// The two narrow practice courts are end to end between the flower
// terrace and the arcade. Their sockets sit flush with the playing surface.
export const PRACTICE = Object.freeze({ x:34.38, centres:[17.01,30.98], w:6.1, d:12.64 });
export const APRON = { left:29.02, right:63.32, start:-11.472, end:38.38, drain:24.018 };
export function onBadminton(x,z,pad=0) {
  return Math.abs(x-PRACTICE.x)<PRACTICE.w/2+pad &&
    PRACTICE.centres.some(c=>Math.abs(z-c)<PRACTICE.d/2+pad);
}
function hardCourt(k) {
  const {x,centres,w,d}=PRACTICE, {left,right,start,end,drain}=APRON;
  const { box, mat, pole, board } = k;
  const W = right - left,
    D = end - start;
  // Use one continuous sheet all the way to the arcade. The net and
  // the marked rectangle of the volleyball court sit a little above it.
  const paint = courtSurface(1568, 2112, (g, s, t) => {
    g.scale(s / W, t / D);
    g.translate(-left, -start);
    g.fillStyle = '#b4464c';
    g.fillRect(left, start, W, D);
    g.fillStyle = '#398873';
    for (const z of centres) g.fillRect(x - w / 2, z - d / 2, w, d);
    g.lineWidth = 0.012;
    g.strokeStyle = 'rgba(237,220,186,.14)';
    const pitch = 0.27;
    g.beginPath();
    for (let xx = left; xx < right; xx += pitch) {
      g.moveTo(xx, start);
      g.lineTo(xx, end);
    }
    for (let zz = start; zz < end; zz += pitch) {
      g.moveTo(left, zz);
      g.lineTo(right, zz);
    }
    g.stroke();
    g.lineWidth = 0.045;
    g.strokeStyle = '#fcf6e3';
    for (const z of centres) {
      g.strokeRect(x-w/2,z-d/2,w,d);
      g.beginPath();
      for (const sign of [-1,1]) {
        const a=x+sign*(w/2-.46);
        g.moveTo(a,z-d/2);
        g.lineTo(a,z+d/2);
        for (const dz of [1.98,d/2-.76]) {
          g.moveTo(x-w/2,z+sign*dz);
          g.lineTo(x+w/2,z+sign*dz);
        }
        g.moveTo(x,z+sign*1.98);
        g.lineTo(x,z+sign*d/2);
      }
      g.stroke();
    }
  });
  board((left + right) / 2, 0.016, (start + end) / 2, W, D, paint, [-half, 0, 0]);
  for (const z of centres) for (const sign of [-1, 1]) {
    pole(x + sign * (w / 2 + 0.112), 0.021, z, 0.071, 0.016, 0x8b8e83, 14);
    pole(x + sign * (w / 2 + 0.112), 0.028, z, 0.036, 0.012, 0x515550, 14);
  }
  const run = (right - left) / 19;
  for (let i = 0; i < 19; i++) {
    const a = left + run * (i + 0.5);
    box(a, 0.025, drain, run - 0.01, 0.014, 0.159, 0xa79889, mat.granite, false);
    for (let j = 0; j < 15; j++)
      box(a + run * ((j + 0.5) / 15 - 0.5), 0.034, drain, 0.046, 0.007, 0.129, 0x55534a, mat.base, false);
  }
}
export function courtyard(k, plants) {
  const { box, mat, put, pole, wall, contact, stick } = k;
  hardCourt(k);
  raisedGarden(k, plants);
  function pot(x, z, r = 1) {
    put('branch', x, 0.366 * r, z, 0.491 * r, 0.661 * r, 0.491 * r, 0xa76343, mat.granite, [PI, 0, 0]);
    pole(x, 0.711 * r, z, 0.492 * r, 0.105 * r, 0xbd7853, 16);
    pole(x, 0.782 * r, z, 0.416 * r, 0.063 * r, 0x615440, 16);
    for (let q = 0; q < 4; q++) {
      const t = (TAU * q) / 4 + 0.3;
      const v = [x + Math.cos(t) * 0.25 * r, 1.411 * r, z + Math.sin(t) * 0.25 * r];
      stick([x, 0.73 * r, z], v, 0.052 * r, 0x665540, true, mat.bark);
      plants.bush(v[0], v[1] - 0.066, v[2], 0.577 * r, 0x477836, q === 2);
    }
    contact(x, z, 1.794 * r, 1.836 * r, 0.047);
    wall(x, z, 0.831 * r, 0.831 * r, 0, 1.766 * r);
  }
  // The arcade itself opens onto the practice court, without an extra
  // planter or a row of benches between the columns and the touchline.
  for (const a of [
    [58.14, 33.8, 0.94],
    [28.21, -10.51, 0.84],
    [15.46, 36.9, 0.819],
    [14.3, 24.36, 0.852],
    [14.48, -10.81, 0.873],
  ])
    pot(...a);
  // Dark grille panels and timber-slat edging around the enclosed end bays.
  for (const x of [32.06, 36.913]) {
    const width = x > 50 ? 4.275 : 4.18;
    box(x, 1.729, 40.268, width, 3.417, 0.21, 0xebe8db, mat.base);
    for (let j = 0; j < 5; j++) {
      box(x + (j - 2) * 0.736, 1.78, 40.118, 0.703, 1.674, 0.071, 0xb9cbd1, mat.glass, false);
      for (let n of [-1, 0, 1]) box(x + (j - 2) * 0.736 + n * 0.18, 1.782, 40.061, 0.019, 1.704, 0.041, 0x72584e);
    }
    wall(x, 40.268, width, 0.227, 0, 3.512);
  }
}
