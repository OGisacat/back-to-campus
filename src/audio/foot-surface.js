import {hardCourt} from '../grounds/court-finish.js';
import { SOUTH, GATE, isLowerStep } from '../grounds/south-grade.mjs';
import { laneDistance } from '../streets/wenhua-path.mjs';
import { HALL, insideHall } from '../grounds/staff-hall.js';
import { onBridge, NORTH, YI_SOUTH, inYiReturn, minDeck, TRACK, CHENG, GARAGE, MIN_HALL as hall, parkingPart, onMinRamp } from '../grounds/terrain.js';
import { corner } from '../min/corner-stair.js';
import { pitches } from '../grounds/volleyball.js';
import { APRON } from '../grounds/courtyard.js';

const inSpan = (x, l, r) => x >= l && x <= r;
const inRect = (x, z, r) => Math.abs(x - r.x) <= r.w * 0.5 && Math.abs(z - r.z) <= r.d * 0.5;
export function sheltered(p, k) {
  if (p.z > 100.1) return false;
  return (
    (p.z > 75 && p.z <= GATE.frontZ + 1.5 && Math.abs(p.x) < 8.2) ||
    (inSpan(p.x, GATE.shop.left, GATE.shop.right) && inSpan(p.z, GATE.shop.back, GATE.shop.front + 1.2)) ||
    (p.y < HALL.roof && insideHall(p.x, p.z)) ||
    (p.y < minDeck(7) && inYiReturn(p.x,p.z)) ||
    k.blocks.some((b) => p.y < b.y + b.height && (inRect(p.x,p.z,b) || b.returns?.some(r=>inRect(p.x,p.z,r)) || (b.annex && inRect(p.x,p.z,b.annex))))
  );
}

// Resolve at sole contact, before the slower ambience mixer. Height separates a
// bridge from the road, the bike store from the return flight and the
// open red court from the indoor stairs.
export function footing(p, k) {
  const { x, z } = p,
    sole = p.y - 1.69;
  const deck = onBridge(x, z);
  if (deck !== null && Math.abs(sole - deck) < 0.31) return 'bridge';
  if (isLowerStep(x,z)) return 'granite';
  if (Math.abs(x) < SOUTH.right && inSpan(z, SOUTH.gateFoot, GATE.lower.end)) {
    if (Math.abs(x) <= 2.34 && k.layers.get('festival')?.visible) return 'carpet';
    return z < SOUTH.gateTop || z >= GATE.upper.start ? 'granite' : 'tile';
  }
  if (z >= 104.12 && z <= 129.4) return 'asphalt';
  if (z > 137) return laneDistance(x, z) < 3.18 ? 'asphalt' : 'paving';
  if (Math.abs(x - 12.04) < 3.92 && z >= 90.15 && z < 93.95) return 'tile';
  if (z > 90) return 'paving';
  if (inSpan(x, 2.34, 6.89) && inSpan(z, -33.436, -28.241) && sole > 0.38) return 'wood';
  if (inSpan(x, YI_SOUTH.stairX, YI_SOUTH.east-.09) && Math.abs(z - YI_SOUTH.stairZ) < 0.58 && sole > 0.03) return 'granite';
  if (sole < 0.1 && onMinRamp(x,z)) return 'granite';
  if (inSpan(x,hall.left,hall.right) && inSpan(z,hall.back,corner.toe) && sole> -1.62 && sole<1.9) return 'granite';
  if (inSpan(x, NORTH.steps[0], NORTH.steps[1]) && inSpan(z, NORTH.steps[2], NORTH.court)) return 'granite';
  if (
    inSpan(z, CHENG.north, CHENG.south) &&
    (inSpan(x, CHENG.track, CHENG.walk) || inSpan(x, CHENG.wall, CHENG.arcade))
  )
    return 'granite';
  if (x<GARAGE.l && sole<1.63 && parkingPart(p)) return 'garage';
  if (inSpan(z, GARAGE.back, GARAGE.door) && inSpan(x, GARAGE.l, GARAGE.r) && sole < 0.51) {
    if (parkingPart(p)) return 'garage';
  }
  if (k.rooms?.some(r=>r.kind==='office'&&Math.abs(sole-r.y)<.34&&inRect(x,z,r))) return 'wood';
  if (k.flights.some((s) => inRect(x, z, s) && sole >= s.y - 0.1)) return 'steps';
  if (inSpan(x, HALL.x+HALL.head, HALL.x+HALL.foot) && Math.abs(z-HALL.z-HALL.stairZ)<HALL.stairWidth/2 && sole<HALL.upper) return 'steps';
  if (sheltered(p, k)) return 'tile';
  if (inSpan(z, NORTH.right, NORTH.left) && inSpan(x, -69.5, NORTH.upperX)) return 'asphalt';
  if (k.modernCourt && inSpan(z,41,66) && inSpan(x,-30,-5) && Math.hypot(x+30,z-41)>25) return 'paving';
  if (inSpan(z, TRACK.north, TRACK.north+TRACK.length) && inSpan(x, TRACK.west, TRACK.east)) {
    if (k.jubileeRunner && k.layers.get('jubileeSeats')?.visible && inRect(x, z, k.jubileeRunner)) return 'carpet';
    return 'track';
  }
  if (k.modernCourt && inSpan(x,hardCourt.left,hardCourt.right) && inSpan(z,hardCourt.top,hardCourt.bottom)) return 'court';
  if (inSpan(x, APRON.left, APRON.right) && inSpan(z, APRON.start, APRON.end)) return 'court';
  for (const q of pitches) {
    if (Math.abs(x - q.x) < (q.a ? 5.79 : 10.225) && Math.abs(z - q.z) < (q.a ? 10.225 : 5.79)) return 'court';
  }
  return z < NORTH.court && x >= -61 && x < YI_SOUTH.east ? 'concrete' : 'paving';
}
