import * as T from 'three';
import { buildCubicles } from './cubicles.js';
import { surface, labelTexture } from '../engine/kit.js';
import { level, isMin, MIN_WEST, MIN_NORTH, northWashroomView } from '../grounds/terrain.js';

// The later Cheng plans show men / utility / women from each outer stair
// toward the classrooms. All other locations are model estimates.
export const serviceRuns = {
  cn: { a: 3.93, b: 11.23, men: 1, utility: 1.37 },
  cs: { a: -11.23, b: -3.93, men: -1, utility: 1.37 },
  // On Min's north wing both entrances are east of stair 2. The
  // vestibules follow alumni recollections, not the Cheng floor plan.
  mn: { a: MIN_NORTH.wc0 + 30, b: MIN_NORTH.wc1 + 30, men: 1 },
  mw: { a: MIN_WEST.wc0, b: MIN_WEST.wc1, men: 1 },
  yn: { a: 4.544, b: 10.432, men: 1 },
  q: { a: 7.694, b: 13.328, men: 1 },
};
const pose = (p, yaw, pitch = 0) => [p.x, p.z, yaw, pitch, p.y - level(p.x, p.z) + 0.019];
const label = (men) => {
  const bg = men ? '#285477' : '#904942';
  const map = surface(656, 208, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = '#fff9e6';
    c.lineWidth = 4;
    c.strokeRect(7, 7, w - 14, h - 14);
    c.font = 'bold 84px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(men ? '男卫生间' : '女卫生间', 389, 110, 435);
    c.beginPath();
    c.arc(91, 48, 16.5, 0, Math.PI * 2);
    c.fill();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(54, 113);
    c.lineTo(69, 77);
    c.lineTo(113, 77);
    c.lineTo(128, 113);
    c.stroke();
    c.fillRect(74, 72, 34, 48);
    if (!men) {
      c.beginPath();
      c.moveTo(91, 62);
      c.lineTo(127, 143);
      c.lineTo(55, 143);
      c.fill();
    }
    for (const x of [80, 102]) c.fillRect(x - 7, 113, 14, 59);
    c.fillRect(153, 34, 3, 136);
  });
  return new T.MeshBasicMaterial({ map });
};
export function washroomBuilder(k) {
  const { box, wall, mat, local, board, at, footprint } = k;
  const signs = [label(false), label(true)];
  const utility = new T.MeshBasicMaterial({
    map: labelTexture('工具房', { w: 360, h: 124, bg: '#35615b', ink: '#fffbe5', size: 75, brush: false }),
  });
  const light = new T.MeshBasicMaterial({ color: 0xfff9dc });
  return function build(b, run, lip, reach) {
    const { a, b: end, men } = run;
    const closet = run.utility || 0;
    const width = end - a,
      midpoint = (a + end) / 2;
    const slot = (width - closet) / 2;
    const cap = b.step - 0.217;
    b.facilities = [];
    // The published Cheng diagrams begin at 2F. Do not copy these rooms
    // down into the open ground-floor arcades in Cheng, Min or Yi.
    // Only Min has the two-part vestibule. Yi shares its floor
    // height, but keeps its own washroom plan and sight lines.
    const vestibule = isMin(b.key);
    for (let i = b.openGround ? 1 : 0; i < b.floors; i++) {
      const top = lip;
      const depth = Math.min(reach - (i === 0 ? 0.66 : vestibule ? .074 : .23), 9.72);
      const min = b.key === 'mn';
      // Approach from the end of the gallery. A head-on shot of the
      // midpoint would fill a portrait display with the utility closet.
      const side = b.key === 'cs' ? -1 : 1;
      const doorShift = Math.max(.161, 1.797 - slot / 2);
      const approach = b.step < 4 ? 1.936 : 2.476;
      const offset = -.26;
      const ref = at(midpoint + side * (width / 2 + offset), i * b.step, top + approach);
      // Centre the angle subtended by the near sign, not the entire bay.
      const lateral = slot / 2 - doorShift + offset;
      const sight = (Math.atan2(lateral - .73, approach - .16) + Math.atan2(lateral + .73, approach - .16)) / 2;
      const signY = Math.min(2.646, cap - 0.364);
      const signPitch = Math.atan2(signY - 1.69, Math.hypot(approach - .16, lateral));
      const row = {
        floor: i + 1,
        block: b,
        utilities: !!closet,
        rooms: [],
        ...footprint(midpoint, top - depth / 2, width, depth),
        pose: min ? northWashroomView(i+1) : pose(ref, -k.bearing() - side * .685, .181),
        portrait: min ? northWashroomView(i+1) : pose(ref, -k.bearing() - side * sight, signPitch),
      };
      b.facilities.push(row);
      local(midpoint, i * b.step, top, 0, () => {
        const solid = (x, z, w, d, h, tone, finish = mat.base) => {
          box(x, h / 2, z, w, h, d, tone, finish, false);
          wall(x, z, w, d, 0, h);
        };
        const floorLift = i === 0 ? .021 : 0;
        box(0, 0.009 + floorLift, -depth / 2, width, 0.034, depth, 0xc7d5cd, mat.tile, false);
        // Frosted high windows above the splash tiles conceal the interior.
        solid(0, -depth, width, 0.115, cap, 0xebe8dc);
        box(0, 1.055, -depth + 0.067, width, 2.11, 0.035, 0xbccfc5, mat.tile, false);
        box(0, 2.415, -depth + 0.081, width - 0.25, 0.58, 0.046, 0x97b5b4, mat.base, false);
        for (const h of [2.124, 2.704])
          box(0, h, -depth + 0.094, width - 0.108, 0.046, 0.067, 0xf6f0da, mat.base, false);
        for (let n = 0; n <= 6; n++)
          box(((n - 3) * (width - 0.24)) / 6, 2.41, -depth + 0.11, 0.03, 0.55, 0.028, 0xefefdf, mat.base, false);
        if (closet) {
          solid(0, -depth / 2, closet, depth, cap, 0xe6e1cf);
          box(0, 1.121, 0.031, closet - 0.174, 2.242, 0.072, 0x817361, mat.base, false);
          box(0, 1.109, 0.071, closet - 0.263, 2.161, 0.053, 0x9faea8, mat.base, false);
          box(-0.317, 1.045, 0.106, 0.134, 0.043, 0.062, 0xae8a53, mat.base, false);
          board(0, 2.542, 0.097, 0.906, 0.302, utility);
        } else solid(0, -depth / 2, 0.113, depth, cap, 0xe1e6de);
        for (const s of [-1, 1]) {
          const male = s === men;
          const center = (s * (slot + closet)) / 2,
            tone = male ? 0x477285 : 0x97625a;
          solid(s * (width / 2 - 0.056), -depth / 2, 0.112, depth, cap, 0xe9e6dc);
          // Align the entrance with the walkable lane past the sink and stall jambs.
          const dx = center + s * doorShift;
          const compact = depth < 7;
          const viewU = min ? 2.055 : vestibule ? 1.797 : compact ? 1.78 : male ? .54 : slot - .815;
          const viewT = vestibule ? 3.173 : compact ? 1.29 : male ? 3.28 : 5.19;
          const viewTurn = min ? (male ? .177 : -.243) : vestibule ? (male ? .35 : -.594) : compact ? (male ? .068 : -.225) : male ? Math.atan2(slot - .91, 1.25) : -.659;
          const data = {
            ...footprint(center, -depth / 2, slot, depth),
            male,
            name: male ? '男卫生间' : '女卫生间',
            door: pose(at(dx, 0, 1.558), -k.bearing(), 0.04),
            entry: pose(at(dx, 0, -1.353), -k.bearing(), -0.095),
            // Floor picker shortcuts land in the aisle without changing
            // the front doorway used for continuous walking and the map.
            inside: pose(at(center + s * (viewU - slot / 2), 0, -viewT), -k.bearing() + s * viewTurn, min ? -.195 : -.362),
          };
          row.rooms.push(data);
          const doorWidth = 1.292;
          for (const side of [-1, 1]) {
            const j = dx + (side * doorWidth) / 2,
              e = center + (side * slot) / 2;
            const x = (j + e) / 2,
              w = Math.abs(e - j);
            solid(x, 0, w, 0.178, cap, 0xeee9dd);
            box(x, 0.618, 0.099, w, 1.211, 0.036, 0xbecfc7, mat.tile, false);
            box(x, 1.227, 0.114, w, 0.056, 0.034, tone, mat.base, false);
            box(x, 0.082, 0.114, w, 0.119, 0.037, 0x756e63, mat.granite, false);
            box(j, 1.155, 0.002, 0.069, 2.31, 0.207, 0xa39889, mat.granite, false);
          }
          box(dx, 2.308 + (cap - 2.308) / 2, 0, doorWidth, cap - 2.308, 0.168, 0xefeadb, mat.base, false);
          wall(dx, 0, doorWidth, 0.168, 2.308, cap);
          box(dx, 2.297, 0, doorWidth + 0.073, 0.075, 0.215, 0xbdb6a2, mat.base, false);
          box(dx, 0.031, 0, doorWidth, 0.042, 0.31, 0x8b8174, mat.granite, false);
          box(dx, signY, 0.115, 1.459, 0.482, 0.071, 0xd5cdb6, mat.base, false);
          board(dx, signY, 0.155, 1.417, 0.451, signs[Number(male)]);
          // Keep the corridor doorways open. Only the individual stalls have doors.
          const outer = center + s * (slot / 2 - 0.126);
          box(outer, 0.954, -depth / 2, 0.051, 1.909, depth - 0.147, 0xdce8dd, mat.tile, false);
          box(outer, 1.888, -depth / 2, 0.062, 0.069, depth - 0.149, tone, mat.base, false);
          buildCubicles(k, { ...data, facility: data, cap, floorLift }, s, center, slot, depth);
          const basin = outer - s * (compact ? .228 : .274);
          // In both Min wings, the sinks have their own anteroom.
          // Leave a clear opening in line with the existing cubicle aisle.
          if (vestibule) {
            const edge=center-s*slot/2;
            const opening=1.112, near=1.323, cut=near+opening;
            const atT=-2.69, head=2.264;
            for(const [a,b] of [[0,near],[cut,slot]]) {
              const u=edge+s*(a+b)/2;
              const septum=wall(u,atT,b-a,.115,0,cap);
              septum.pad=.135;
              box(u,cap/2,atT,b-a,cap,.112,0xe9e7db,mat.tile,false);
              box(u,.69,atT,b-a,1.38,.137,0xc2d4cc,mat.tile,false);
              box(u,1.395,atT,b-a,.045,.146,tone,mat.base,false);
              box(u,.074,atT,b-a,.148,.154,0x827e74,mat.granite,false);
            }
            const cross=edge+s*(near+opening/2);
            wall(cross,atT,opening,.118,head,cap).pad=.06;
            box(cross,(cap+head)/2,atT,opening,cap-head,.118,0xece7da,mat.base,false);
            box(cross,head,atT,opening+.063,.059,.159,0xaea697,mat.granite,false);
            for (const u of [near,cut]) box(edge+s*u,head/2,atT,.044,head,.157,0xc3b89e,mat.granite,false);
            box(cross,.016,atT,opening,.018,.176,0xb9ada0,mat.granite,false);
            box(center,cap-.147,-1.34,.68,.07,.179,0xfff9dd,light,false);
          }
          const length = vestibule ? 2.054 : compact ? 1.31 : 2.211;
          const z0 = vestibule ? -1.378 : compact ? -1.27 : -2.04;
          box(basin, 0.828, z0, compact ? .491 : .597, 0.182, length, 0xf3f2e7, mat.tile, false);
          box(basin, 0.916, z0, compact ? .365 : .439, 0.024, length - 0.112, 0xadbfb8, mat.base, false);
          box(outer - s * 0.061, 1.447, z0, 0.057, 0.75, length - 0.166, 0xa5c2c2, mat.glass, false);
          wall(basin, z0, compact ? .482 : .579, length, 0, 0.933).pad = .213;
          for (let j = 0; j < (length > 2 ? 2 : 1); j++) {
            const atZ = z0 + (length > 2 ? (j - 0.5) * 0.991 : 0);
            box(basin, 0.405, atZ, 0.109, 0.801, 0.108, 0xc3cac0, mat.base, false);
            box(basin + s * 0.193, 1.016, atZ, 0.044, 0.234, 0.051, 0x929b9f, mat.base, false);
            box(basin + s * 0.101, 1.138, atZ, 0.19, 0.041, 0.045, 0xb4bdbd, mat.base, false);
          }
          box(center, cap - 0.128, -depth * 0.48, 0.196, 0.058, 1.253, 0xffffff, light, false);
        }
      });
    }
  };
}
