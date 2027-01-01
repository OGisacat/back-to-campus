// Position from the school plan shown at 00:35 and 01:05 in the campus tour.
// The photographs do not settle the elevation, window spacing or floor count.
// This is an illustrative low dining hall with a walkable public room.
import { half, PI, labelTexture, liveSurface } from '../engine/kit.js';
import { kunming } from '../shared/campus-time.js';

export const HALL = Object.freeze({ x: 49, z: -60.4, w: 21.6, d: 12 });
export const insideHall = (x, z) => Math.abs(x - HALL.x) < HALL.w / 2 && Math.abs(z - HALL.z) < HALL.d / 2;

export function staffHall(k) {
  const { box, wall, deck, ground, mat, board, local, contact, pole } = k;
  const { x, z, w, d } = HALL;
  const cream = 0xe8decb,
    trim = 0xe0d7c6,
    plaster = 0xcec3ae,
    tile = 0xcbd1c6,
    stone = 0x837e75,
    metal = 0x738084,
    silver = 0xc2c8c2,
    dark = 0x324643,
    ruby = 0x843d32,
    steel = 0x929a9b;
  const beam = (x, y, z, w, h, d, c, m = mat.base) => box(x, y, z, w, h, d, c, m, false);
  const sign = (s, x, y, z, w, h, ink, bg) =>
    board(
      x,
      y,
      z,
      w,
      h,
      labelTexture(s, {
        w: 768,
        h: 144,
        ink,
        bg,
        brush: false,
        size: 100,
        margin: 0.085,
      }),
    );
  local(x, 0, z, 0, () => {
    k.layout.push(k.footprint(0, 0, w, d));
    ground(0, 0, w, d, 0xd6cfbf, 0.055, mat.tile);
    deck(0, 0, w, d, 0.055);
    box(0, 4.36, 0, w + 0.85, 0.34, d + 0.85, 0xc7bca8, mat.facade);
    box(0, 4.56, 0, w + 1.04, 0.105, d + 1.04, cream);
    wall(0, 0, w + 1.04, d + 1.04, 4.18, 4.62);
    // Low parapet and the projecting, pale concrete cornice.
    for (const s of [-1, 1]) {
      for (const [a, b, W, D] of [
        [0, s * 5.9, w, 0.22],
        [s * 10.69, 0, 0.22, d],
      ]) {
        box(a, 4.82, b, W, 0.54, D, plaster, mat.facade);
        box(a, 5.101, b, W + 0.14, 0.095, D + 0.14, cream);
        wall(a, b, W + 0.14, D + 0.14, 4.53, 5.15);
      }
    }
    // High windows behind the garden wall in the drill photographs.
    // Only the rear of the kitchen rises above the original dining room.
    // The stepped roof and its pale metal end are estimates from above.
    const backX=-2.244, rear=-7.47;
    box(backX,1.993,-6.771,12.314,3.992,1.398,0xb3aa96,mat.facade);
    box(backX,4.056,-6.883,12.725,.166,2.156,0xa5a08d,mat.granite);
    box(backX,5.345,-5.036,12.296,2.416,4.862,0xd3cdbb,mat.facade);
    box(backX,6.611,-5.017,12.671,.185,5.37,0xa8a595,mat.granite);
    box(backX,6.731,-5.013,12.794,.104,5.483,0xc9c5b5);
    box(backX,6.783,-5.017,12.464,.036,5.142,0x918d7c,mat.gray);
    wall(backX,-5.146,12.333,4.845,4.059,6.796);
    for(const a of [-7.462,-4.097,-.697,2.507]) {
      for(const y of [2.796,5.414]) {
        beam(a,y,rear-.037,1.812,1.233,.116,metal);
        beam(a,y,rear-.113,1.671,1.092,.086,0x7e8e8d,mat.glass);
        for(let i=-5;i<=5;i++)beam(a+i*.15,y,rear-.176,.019,1.156,.032,steel);
        beam(a,y+.149,rear-.213,1.726,.054,.046,cream);
        beam(a,y-.617,rear-.097,1.906,.097,.369,trim,mat.granite);
      }
    }
    for(const a of [-5.77,-2.4,.967])beam(a,2.736,rear-.034,1.482,1.314,.086,0x9c5849,mat.facade);
    for(const a of [-8.432,3.947])pole(a,3.279,rear-.124,.071,6.552,0x8c8978);
    box(7.235,2.157,-6.839,6.64,4.31,1.599,0xbdb7a7,mat.gray);
    box(7.233,4.421,-6.891,6.747,.257,1.855,0xacaba2,mat.granite);
    box(7.266,4.921,-5.201,6.677,.638,5.152,0x939b9a,mat.facade);
    box(7.256,5.318,-5.243,6.907,.172,5.408,0xc2c7c1);
    for(let i=0;i<27;i++)beam(4.033+i*.248,5.417,-5.243,.044,.045,5.389,0x9da9a6);
    wall(7.251,-5.195,6.79,5.283,4.124,5.441);
    for(const a of [-6.65,1.88]) {
      box(a,4.971,-1.717,1.578,.773,.935,metal,mat.gray);
      box(a,5.409,-1.717,1.327,.25,.775,dark);
      box(a,5.615,-1.718,1.81,.155,1.117,silver);
      wall(a,-1.717,1.84,1.14,4.58,5.685);
      for(let i=0;i<2;i++)beam(a,5.366+i*.109,-1.313,1.364,.027,.079,silver);
    }
    // Paired transoms above tall screened openings. The eye-level glazing
    // is open between bars, so you can see the dining tables from the lane.
    function bay(mid, span, closed = false) {
      local(mid, 0, 0, 0, () => {
        box(0, 0.49, 0, span, 0.98, 0.24, 0xa7a79e, mat.gray);
        box(0, 0.19, 0.042, span, 0.38, 0.25, stone, mat.gray);
        beam(0, 0.57, -0.127, span, 0.95, 0.034, tile, mat.tile);
        box(0, 3.723, 0, span, 0.997, 0.245, plaster, mat.facade);
        box(0, 2.09, 0, 0.36, 4.2, 0.42, trim, mat.facade);
        for (const s of [-1, 1]) {
          const a = s * span * 0.25,
            W = span * 0.5 - 0.28;
          box(a, 1.0, 0, W + 0.19, 0.108, 0.54, cream);
          beam(a, 2.98, 0, W, 0.48, 0.057, 0xb6ced0, mat.glass);
          if (closed) beam(a, 1.88, 0, W, 1.73, 0.062, 0x87999a, mat.glass);
          for (const y of [1.06, 2.72, 3.2]) beam(a, y, 0, W, 0.063, 0.15, silver);
          for (let j = -1; j <= 1; j++) beam(a + j * W * 0.49, 2.13, 0, 0.07, 2.23, 0.132, silver);
          for (let j = 1; j < 8; j++) beam(a + W * (j / 8 - 0.5), 1.915, 0.119, 0.021, 1.68, 0.026, metal);
          beam(a, 1.55, 0.125, W, 0.024, 0.028, metal);
        }
        for (const s of [-1, 1]) box(s * (span / 2 - 0.102), 2.11, 0, 0.203, 4.2, 0.35, trim, mat.facade);
        wall(0, 0, span, 0.38, 0, 4.23);
      });
    }
    for (const side of [-1, 1]) {
      local(side * (w / 2 - 0.133), 0, 0, side * half, () => {
        for (const j of [-3, 3]) bay(j, 6, j * side > 0);
      });
      local(0, 0, d / 2 - 0.128, 0, () => bay(side * 6.59, 8.42));
    }
    local(0, 0, -d / 2 + 0.128, PI, () => {
      for (const a of [-7.2, 0, 7.2]) bay(a, 7.2, true);
    });
    // A shallow entrance canopy and two open aluminium door leaves.
    box(0, 3.92, 5.87, 4.87, 0.58, 0.29, plaster, mat.facade);
    beam(0, 3.27, 5.87, 4.8, 0.76, 0.093, 0xc0d5cf, mat.glass);
    for (const a of [-2.32, -1.24, 0, 1.24, 2.32]) beam(a, 3.248, 5.87, 0.06, 0.85, 0.16, silver);
    beam(0, 2.88, 5.87, 4.9, 0.094, 0.21, silver);
    wall(0, 5.87, 4.83, 0.26, 2.81, 4.24);
    ground(0, 6.95, 5.84, 2.134, 0xbfb5a2, 0.047, mat.granite);
    deck(0, 6.95, 5.84, 2.134, 0.047);
    for (const side of [-1, 1]) {
      box(side * 2.32, 1.58, 5.87, 0.32, 3.16, 0.54, stone, mat.gray);
      box(side * 1.86, 1.46, 5.87, 0.72, 2.87, 0.128, 0xb4c6c7, mat.glass);
      for (const y of [0.18, 1.01, 2.74]) beam(side * 1.86, y, 5.87, 0.72, 0.084, 0.166, silver);
      wall(side * 1.98, 5.87, 1.065, 0.5, 0, 3.24);
      local(side * 1.495, 0, 5.93, -side * half, () => {
        const a = -side * 0.731;
        beam(a, 1.46, 0, 1.453, 2.79, 0.083, 0x90a8a9, mat.glass);
        for (const y of [0.112, 0.882, 2.794]) beam(a, y, 0, 1.498, 0.093, 0.141, silver);
        for (const offset of [-0.728, 0.728]) beam(a + offset, 1.455, 0, 0.075, 2.82, 0.146, silver);
        beam(a, 0.527, 0, 1.417, 0.69, 0.133, 0xafb7b6);
        for (const dz of [-0.123, 0.123]) beam(a - side * 0.56, 1.247, dz, 0.035, 0.52, 0.043, cream);
        wall(a, 0, 1.53, 0.22, 0, 2.84);
      });
      box(side * 2.55, 1.544, 7.493, 0.286, 3.07, 0.286, 0xc9c0ad, mat.granite);
      box(side * 2.55, 0.315, 7.493, 0.399, 0.62, 0.399, stone, mat.gray);
      wall(side * 2.55, 7.493, 0.4, 0.4, 0, 3.1);
      for (const a of [-10.43, 10.43]) {
        pole(a, 2.16, side * 6.19, 0.062, 4.32, metal);
        for (const y of [0.52, 2.16, 3.99]) pole(a, y, side * 6.19, 0.081, 0.061, silver);
      }
    }
    box(0, 3.177, 6.957, 6.77, 0.221, 2.52, cream, mat.facade);
    box(0, 3.377, 8.17, 6.85, 0.273, 0.157, trim, mat.granite);
    box(0, 3.816, 8.148, 6.94, 0.942, 0.239, ruby);
    box(0, 4.324, 8.161, 7.25, 0.146, 0.457, cream);
    sign('教 工 食 堂', 0, 3.829, 8.274, 5.58, 0.853, '#ffe7ae');
    wall(0, 6.96, 7.18, 2.71, 3.045, 4.41);
    // The kitchen is behind a continuous counter. A broad central aisle
    // leads straight here and both side aisles clear the seated diners.
    box(0, 0.554, -3.39, 21.24, 1.0, 0.65, 0xb6c8be, mat.tile);
    box(0, 1.096, -3.255, 21.25, 0.114, 1.046, steel, mat.granite);
    box(0, 3.391, -3.49, 21.25, 1.68, 0.173, cream, mat.facade);
    beam(0, 2.586, -3.299, 21.274, 0.116, 0.5, metal);
    wall(0, -3.39, 21.37, 1.3, 0, 4.15);
    for (let i = -3; i <= 3; i++) {
      const a = i * 2.966;
      for (const side of [-1, 1]) beam(a + 1.462 * side, 1.877, -3.358, 0.063, 1.46, 0.119, silver);
      sign(
        ['餐具回收', '米饭', '热菜', '素菜', '小炒', '汤品', '餐具'][i + 3],
        a,
        2.983,
        -3.389,
        2.54,
        0.541,
        '#fdf1d5',
        '#2b5a51',
      );
      beam(a, 1.985, -3.337, 2.93, 0.058, 0.142, metal);
      beam(a, 1.195, -4.89, 2.821, 0.16, 1.255, silver);
      for (const side of [-1, 1]) {
        if (Math.abs(i) === 3) {
          for (let j = 0; j < 8; j++) {
            beam(a + side * 0.471, 1.174 + j * 0.032, -3.12, 0.62, 0.024, 0.454, j % 2 ? silver : steel);
          }
          continue;
        }
        beam(a + side * 0.493, 1.24, -3.374, 0.797, 0.171, 0.467, steel);
        beam(a + side * 0.493, 1.334, -3.374, 0.848, 0.044, 0.506, silver);
        beam(a + side * 0.493, 1.36, -3.374, 0.73, 0.017, 0.401, 0x667471);
        beam(a + side * 0.493, 1.382, -3.374, 0.677, 0.035, 0.365, silver);
        beam(a + side * 0.493, 1.412, -3.374, 0.14, 0.046, 0.026, metal);
      }
      // Trays, metal bowls and a lower rail break up the serving ledge.
      beam(a, 1.092, -2.719, 2.979, 0.074, 0.036, silver);
      for (const s of [-1, 1]) {
        if (i === -2 || i === 2) {
          for (let j = 0; j < 6; j++)
            pole(a + s * 0.244, 1.19 + 0.032 * j, -2.926, 0.141, 0.044, j % 2 ? steel : silver, 12);
        }
        beam(a + s * 1.012, 1.58, -4.98, 0.762, 0.661, 0.598, steel);
        beam(a + s * 1.012, 1.935, -4.98, 0.78, 0.068, 0.615, silver);
      }
    }
    // A clock above the centre window follows the same local time as the gate.
    const face = liveSurface(256, 256);
    let minute = -1;
    k.refreshHall = (now) => {
      const bucket = Math.floor(now / 60000);
      if (bucket === minute) return;
      minute = bucket;
      const t = kunming(now);
      const g = face.image.getContext('2d');
      g.save();
      g.translate(128, 128);
      for (const [r, c] of [
        [127, '#283a37'],
        [117, '#fff7e2'],
      ]) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(0, 0, r, 0, 2 * PI);
        g.fill();
      }
      g.fillStyle = '#3f3931';
      for (let j = 0; j < 12; j++) {
        g.fillRect(-4, -108, 8, 19);
        g.rotate(PI / 6);
      }
      for (const [turn, length, breadth] of [
        [(t.hour + t.minute / 60) / 12, 65, 13],
        [t.minute / 60, 93, 8],
      ]) {
        g.save();
        g.rotate(turn * PI * 2);
        g.fillRect(-breadth / 2, -length, breadth, length + 13);
        g.restore();
      }
      g.fillStyle = '#ae4b32';
      g.beginPath();
      g.arc(0, 0, 8, 0, 2 * PI);
      g.fill();
      g.restore();
      face.needsUpdate = true;
    };
    k.refreshHall(Date.now());
    board(0, 3.703, -3.38, 0.742, 0.742, face);
    function table(a, b) {
      contact(a, b, 2.12, 2.1, 0.061);
      beam(a, 0.818, b, 1.634, 0.067, 0.791, 0x537c6d);
      beam(a, 0.774, b, 1.654, 0.041, 0.805, 0x9ca9a4);
      for (const s of [-1, 1]) {
        beam(a + s * 0.578, 0.465, b, 0.048, 0.62, 0.055, metal);
        beam(a + s * 0.578, 0.158, b, 0.054, 0.061, 1.43, metal);
        beam(a, 0.519, b + s * 0.678, 1.575, 0.069, 0.326, 0x935b36);
        for (const end of [-1, 1]) beam(a + s * 0.578, 0.279, b + end * 0.676, 0.054, 0.44, 0.052, metal);
      }
      wall(a, b, 1.68, 1.715, 0.04, 0.835);
    }
    for (const s of [-1, 1])
      for (const a of [2.882, 5.766, 8.65]) {
        for (const b of [0.07, 3.376]) table(a * s, b);
      }
    for (const a of [-8.32, -4.16, 0, 4.16, 8.32]) {
      beam(a, 4.051, 0, 0.241, 0.271, 11.69, trim);
      for (const b of [-1.04, 3.413]) {
        beam(a, 3.822, b, 1.686, 0.102, 0.313, metal);
        beam(a, 3.761, b, 1.555, 0.043, 0.252, 0xfff8d8);
      }
    }
  });
}
