import { westLane } from '../streets/west-lane.js';
import { fieldEdge } from '../grounds/field-edge.js';
import { shadeCorner } from '../grounds/shade-corner.js';
// Min Yuan lies below the track. The May 2019 photograph establishes the
// retaining wall, lip of the short stair, and the planted guard rail.
// Dimensions are reconstructed. Smooth lanes and risers share the walk model.
import { LOW, NORTH as N, withoutParking } from '../grounds/terrain.js';
import { half } from '../engine/kit.js';
import { northCourts } from './north-court.js';
import { eastApproach } from '../grounds/flower-terrace.js';
import { layoutSeed } from '../engine/kit.js';
const rail = 0x934634;
export function northTerraces(k, plants) {
  const { box, mat, ground, stick, pole, put, local, wall } = k;
  const drop = -LOW;
  function pad(x0, x1, z0, z1, y, col, finish = mat.paving) {
    ground((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, col, y, finish);
  }
  pad(-61, 67, N.track, 79, 0, 0xc6bfb1);
  pad(N.upperX, 67, N.north, -34, 0, 0xc8beac);
  withoutParking(-61, N.upperX, N.north, -34, (x0, x1, z0, z1) =>
    pad(x0, x1, z0, z1, LOW, 0xcbbfab, mat.granite),
  );

  function stretch(x0, x1, z0, z1, y0, y1, m = mat.granite, col = 0xc1b8a5) {
    const angle = Math.atan2(y1 - y0, z1 - z0),
      len = Math.hypot(z1 - z0, y1 - y0);
    put(
      'box',
      (x0 + x1) / 2,
      (y0 + y1) / 2 - 0.082,
      (z0 + z1) / 2,
      x1 - x0,
      0.164,
      len,
      col,
      m,
      [-angle, 0, 0],
      false,
    );
  }
  function broadSteps([x0, x1, z0], z1, count) {
    const step = (z1 - z0) / count;
    for (let j = 0; j < count; j++) {
      const low = LOW + (j / count) * drop,
        top = low + drop / count;
      const z = z0 + (j + 0.5) * step,
        w = x1 - x0,
        x = (x0 + x1) / 2;
      box(x, (LOW + top) / 2 - 0.055, z, w, top - LOW + 0.11, step + 0.003, 0xaa9e8e, mat.granite);
      box(x, top - 0.031, z - 0.014, w + 0.02, 0.071, step + 0.039, 0xcac0ad, mat.granite);
      for (let i = 0; i < 2; i++)
        box(x, top + 0.006, z - step / 2 + 0.026 + i * 0.035, w - 0.09, 0.008, 0.013, 0x736b5f, mat.base, false);
      for (let i = 0.95 + (j % 2) * 0.59; i < w; i += 1.31)
        box(x0 + i, top + 0.006, z, 0.011, 0.007, step - 0.01, 0x776d5c, mat.base, false);
    }
    // Small stone cheeks either side of the stair.
    for (const x of [x0, x1]) {
      const angle = Math.atan2(drop, z1 - z0);
      put(
        'box',
        x,
        LOW / 2 + 0.085,
        (z0 + z1) / 2,
        0.245,
        0.104,
        Math.hypot(drop, z1 - z0),
        0xd6cab2,
        mat.granite,
        [-angle, 0, 0],
      );
      const face = x === x0 ? 1 : -1;
      for (let j = 0; j < count; j++) {
        const z = z0 + (j + 0.5) * step,
          y = LOW + ((j + 1) / count) * drop;
        wall(x + face * 0.018, z, 0.196, step + 0.002, LOW, y + 0.036).pad = 0.043;
        box(
          x + face * 0.018,
          (y + LOW) / 2 - 0.008,
          z,
          0.196,
          y - LOW + 0.016,
          step + 0.002,
          0xb6a997,
          mat.granite,
        );
      }
    }
  }
  broadSteps(N.steps, N.court, 8);
  function drain(x0, x1, z, y) {
    const w = x1 - x0;
    box((x0 + x1) * 0.5, y - 0.015, z, w, 0.026, 0.238, 0x423f3c, mat.granite, false);
    for (let i = 0.029; i < w; i += 0.09)
      box(x0 + i, y + 0.001, z, 0.048, 0.018, 0.201, 0x8b8782, mat.base, false);
    for (let s of [-1, 1])
      box((x0 + x1) * 0.5, y + 0.004, z + s * 0.107, w, 0.019, 0.027, 0x625f57, mat.base, false);
  }
  westLane(k);
  fieldEdge(k);
  shadeCorner(k, plants);
  drain(N.steps[0] + 0.24, N.steps[1] - 0.24, N.steps[2] - 0.161, LOW + 0.024);
  // The east lane rises back towards the low building and east gate.
  const dx = N.upperX - N.lowerX;
  local((N.upperX + N.lowerX) * 0.5, 0, 0, -half, () => {
    // put here uses local Z along -X
    stretch(N.northWall, N.eastFoot, -dx / 2, dx / 2, 0, LOW, mat.paving, 0xc6bba5);
  });
  // Only the north end needs a retaining face. The south end of the
  // terrace blends into the paved junction in front of Yi Yuan.
  for (let i = 0; i < 27; i++) {
    const x = N.lowerX + ((i + 0.5) * dx) / 27,
      h = ((i + 0.5) * drop) / 27 + 0.044;
    box(x, LOW + h / 2 - 0.037, N.northWall, dx / 27 + 0.005, h, 0.237, i % 5 ? 0xac9982 : 0xbdaa92, mat.granite);
  }
  for (const h of [0.095, 0.614, 0.992])
    stick([N.lowerX, LOW + h, N.northWall], [N.upperX, h, N.northWall], 0.034, rail, false);
  for (let i = 0; i <= 10; i++)
    pole(N.lowerX + (i * dx) / 10, LOW + 0.476 + (i / 10) * drop, N.northWall, 0.04, 0.993, rail);
  k.railing(N.lowerX + dx / 2, N.northWall, dx, 0.223, LOW, 1, LOW);
  // Turn the retaining face and its handrail with the higher paved court.
  // The far side of the upper pad previously ended in a free-floating plane.
  const edgeZ = (N.northWall + N.north) / 2,
    span = N.northWall - N.north;
  box(N.upperX, LOW / 2, edgeZ, 0.236, -LOW, span, 0x9c8c7e, mat.granite);
  box(N.upperX, 0.021, edgeZ, 0.344, 0.117, span, 0xddcdb8, mat.granite);
  for (const h of [0.385, 0.965]) box(N.upperX, h, edgeZ, 0.056, 0.046, span, rail);
  for (let i = 0; i <= 17; i++) pole(N.upperX, 0.51, N.northWall - (i * span) / 17, 0.038, 0.974, rail);
  k.railing(N.upperX, edgeZ, 0.255, span, LOW - 0.044, 1.036, 0);
  for (let i = 0; i <= 12; i++) {
    const x = N.lowerX + (i * dx) / 12;
    const y = LOW + (i * drop) / 12;
    for (const z of [-68.6, -51.97]) box(x, y + 0.011, z, 0.048, 0.019, 1.48, 0xaa9886, mat.base, false);
  }
  northCourts(k, plants);
  eastApproach(k, plants);
  layoutSeed(1550853198);
}
