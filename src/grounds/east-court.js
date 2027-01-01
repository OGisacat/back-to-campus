import { half, labelTexture, layoutSeed, pick, rand, seededLayout, surface, paintMat } from '../engine/kit.js';

// The two footprints follow the school plan. The return at the east end
// is interpreted from the roof outline, stopping at the original gatepost.
export const QINXUE = Object.freeze({ x: 49, z: -87, w: 27, d: 9, floors: 4 });
export const EAST_RETURN = Object.freeze({ x: 64.133, z: -83.924, w: 3.266, d: 6.968 });

function oldPlaster() {
  return paintMat(surface(512, 96, (g, w, h) => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, '#ada791');
    wash.addColorStop(.14, '#c7beaa');
    wash.addColorStop(.75, '#c6beab');
    wash.addColorStop(1, '#8f8b7e');
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1900; i++) {
      const x = rand(0, w), rise = rand(2, 28);
      g.fillStyle = pick(['#6657450b', '#564c3911', '#eee3c312']);
      g.fillRect(x, h - rise, rand(.4, 4), rise);
      g.fillRect(x, rand(0, h), rand(.5, 1.8), rand(.7, 3));
    }
  }));
}

// One recessed opening per set of bars. The grille and both jambs share
// the same frame, including on the short return beside the gate.
function barredWindow(k, x, y, w, h) {
  const { box, put, mat } = k;
  const trim = 0xc6c4b8, steel = 0x625f55;
  const bar = (a, b, z, width, height, depth, c) =>
    box(x+a, y+b, z, width, height, depth, c, mat.base, false);
  put('plane', x, y, -.007, w, h, 1, 0xd9dfdb, mat.sash, 0, false);
  for (const side of [-1,1]) {
    bar(side*w*.49, 0, .025, .069, h+.035, .104, trim);
    bar(0, side*h*.49, .028, w, .064, .107, trim);
    bar(side*w/6, 0, .036, .041, h, .092, trim);
  }
  bar(0, h*.184, .037, w, .063, .104, trim);
  const rods = Math.ceil(w/.146);
  for (let n = 1; n < rods; n++) bar((n/rods-.5)*w, 0, .136, .018, h, .023, steel);
  for (const f of [-.46, .123, .461]) bar(0, f*h, .153, w+.067, .026, .024, steel);
  box(x, y-h/2, .046, w+.187, .096, .374, 0xb9b09f, mat.granite, false);
}

function entrance(k, wings, w, h) {
  const { box, wall, board, ground, pole, mat } = k;
  const stone = 0xbab3a5;
  const stains = oldPlaster();
  wings.entry(0, 0, w, 0, h, null, true);
  for (const side of [-1, 1]) {
    const stop = w/2, span = stop-1.9, centre = side*(stop+1.9)/2;
    const panel = (l, r, bottom, top) =>
      box(side*(r+l)/2, (bottom+top)/2, 0, r-l, top-bottom, .29, stone, mat.facade);
    panel(1.9, stop, 0, .87);
    panel(1.9, stop, 2.786, h);
    let start = 1.9;
    for (const x of [4.68, 8.21, 11.74]) {
      panel(start, x-.942, .87, 2.786);
      barredWindow(k, side*x, 1.828, 1.884, 1.916);
      start = x+.942;
    }
    panel(start, stop, .87, 2.786);
    box(centre, .399, .115, span, .787, .111, 0xa8856d, mat.granite);
    box(centre, .821, .12, span+.032, .068, .154, 0xcfc3a8);
    for (const x of [3.24, 6.44, 9.98, 13.285]) {
      box(side*x, 1.81, .15, .021, 1.955, .018, 0x918877, mat.base, false);
      for (const y of [1.51, 2.178])
        box(side*x, y, .155, x===3.24 ? .92 : 1.49, .016, .016, 0x9b9281, mat.base, false);
    }
    // Shallow concrete weather canopy, with a darker drip line and drain.
    const width = stop-3.678, mid = side*(stop+3.678)/2;
    box(mid, 2.891, .267, width, .116, .878, 0xada695, mat.facade);
    box(mid, 2.833, .655, width, .034, .092, 0x776d60, mat.base, false);
    board(mid, 3.206, .168, width, .51, stains);
    for (const a of [6.44, 13.28]) {
      pole(side*a, 7.142, .297, .056, 14.278, 0xb4a995);
      for (const y of [.289, 2.627, 4.51, 8.61, 12.29])
        box(side*a, y, .239, .161, .067, .272, 0x807768, mat.base, false);
    }
    box(side*2.566, 1.483, .93, .282, 2.88, .31, 0xbfb9aa, mat.granite);
    wall(side*2.566, .93, .3, .32, 0, 3.48);
  }
  box(0, 3.06, 1.05, 7.45, .28, 2.12, 0xcbbda8, mat.granite);
  box(0, 3.418, 2.09, 7.64, .76, .177, 0x77372a);
  board(0, 3.42, 2.205, 6.66, .732,
    labelTexture('勤学楼', { w: 896, h: 154, size: 114, brush: false, ink: '#ffeac6' }));
  box(0, 3.827, 2.103, 7.87, .14, .344, 0xd7c8bb);
  ground(0, 1.23, 6.65, 2.6, 0xbdb4a1, .042, mat.granite);
}

function endBay(k) {
  const { local, box, wall, mat } = k;
  const { x, z, w, d } = EAST_RETURN;
  local(x, 0, z, 0, () => {
    // A single low flat roof continues east and turns at the end of
    // the lane. The old porter's window remains on the opposite post.
    box(0, 1.604, 0, w, 3.208, d, 0xc6beac, mat.facade);
    box(0, .233, .02, w+.06, .462, d+.056, 0x988e7a, mat.granite);
    box(0, 3.25, -.044, w+.325, .14, d+.226, 0x9a9788, mat.granite);
    box(0, 3.369, -.043, w+.297, .103, d+.239, 0xd7cec0);
    box(0, 3.431, -.042, w+.069, .046, d+.085, 0x969482, mat.gray);
    wall(0, 0, w, d, 0, 3.46);
    local(0, 0, d/2+.026, 0, () => barredWindow(k, -.14, 1.801, 1.783, 1.418));
    local(-w/2-.027, 0, d/2-1.01, -half, () => barredWindow(k, .012, 1.794, 1.126, 1.42));
  });
}

export function qinxueHall(k, wings) {
  const { x, z, w, d, floors } = QINXUE;
  wings.ancillary(x, z, w, d, floors, '勤学楼');
  seededLayout(230419, () => {
    k.local(x, 0, z+d/2, 0, () => entrance(k, wings, w, 3.65));
    endBay(k);
    // On the overhead view, keep the long dark roof distinct from
    // the pale concrete return. Leave the stair and deck heights intact.
    const roof = floors*3.65+.25;
    k.box(x,roof+.012,z,w-.58,.024,d-.592,0x898681,k.mat.granite,false);
    for (const side of [-1,1]) {
      k.box(x,roof+.11,z+side*(d/2-.174),w-.126,.238,.17,0xcac6b9,k.mat.granite);
      k.box(x+side*(w/2-.174),roof+.11,z,.17,.238,d-.544,0xcac6b9,k.mat.granite);
    }
  });
  // Preserve the original sequence for the canteen, street and trees.
  layoutSeed(652875753);
}
