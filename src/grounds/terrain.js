import { SOUTH, GATE, gateHeight, southLevel, edgeRun } from './south-grade.mjs';
// Local model coordinates. Heights are inferred from photographs and walking
// sequences, not surveyed elevations. The physical deck and walker use the
// same dimensions, including the clear path below each bridge.
import { inWenhua } from '../streets/wenhua-path.mjs';
import { clamp } from '../engine/kit.js';
export const LOW = -1.26;
// West of the school, the lane makes an L through the North Yard. The
// intersection at Min Yuan and the gate by Wenchang Alley are distinct
// points on OSM ways 301463077 and 301463071. Units are local model metres.
export const YARD = Object.freeze({
  laneX: -65.48,
  turnZ: -87.8,
  outerX: -127.55,
  alleyX: -137.38,
  joinX: -150.04,
  joinZ: 37.22,
  halfLane: 4.16,
});
export function wenchangX(z) {
  const a = YARD;
  return a.alleyX + (a.joinX - a.alleyX) * clamp((z - a.turnZ) / (a.joinZ - a.turnZ), 0, 1);
}
export const yardLevel = (x) => LOW + 0.21 * clamp((-x - 71) / 50, 0, 1);
export const BRIDGES = [
  {
    id: 'west',
    x: -173,
    top: 4.62,
    z1: 102.28,
    z2: 131.36,
    nw: 30,
    ne: 52,
    sw: 32,
    se: 25,
    north: '文昌巷',
    south: '文化巷',
  },
  {
    id: 'east',
    x: 143,
    top: 4.52,
    z1: 103.1,
    z2: 130.95,
    nw: 18,
    ne: 18,
    sw: 18,
    se: 18,
    north: '一二一大街',
    south: '云大东陆园',
  },
];
export const HALF_WIDTH = 1.72;
export const routes = [];
for (const b of BRIDGES) {
  const { x, z1, z2, top } = b;
  routes.push({
    x0: x,
    z0: z1 - HALF_WIDTH,
    x1: x,
    z1: z2 + HALF_WIDTH,
    y0: top,
    y1: top,
    width: HALF_WIDTH * 2,
    deck: true,
    b,
  });
  for (const side of [-1, 1])
    for (const end of ['n', 's']) {
      let length = b[end + (side === -1 ? 'w' : 'e')],
        z = end === 'n' ? z1 : z2;
      const bend = b.id === 'west' && side > 0 && end === 'n';
      const lead = bend ? 27 : 0;
      let join = x + side * HALF_WIDTH;
      if (lead) {
        routes.push({
          x0: join,
          z0: z,
          x1: join + side * lead,
          z1: z,
          y0: top,
          y1: top,
          width: 3.2,
          deck: true,
          b,
        });
        join += side * lead;
      }
      routes.push({
        x0: join,
        z0: z,
        x1: x + side * length,
        z1: z,
        y0: top,
        y1: -1.05,
        width: 3.2,
        deck: false,
        b,
      });
    }
}
export function onBridge(x, z, margin = 0) {
  if (z < 99 || z > 135 || x < -207 || x > 163 || (x > -120 && x < 124)) return null;
  for (const r of routes) {
    const hx = r.x1 - r.x0,
      hz = r.z1 - r.z0,
      len = Math.hypot(hx, hz);
    const t = ((x - r.x0) * hx + (z - r.z0) * hz) / len;
    if (t < -0.013 || t > len + 0.013) continue;
    const lateral = ((x - r.x0) * hz - (z - r.z0) * hx) / len;
    if (Math.abs(lateral) > r.width * 0.5 + margin) continue;
    return r.y0 + (r.y1 - r.y0) * clamp(t / len, 0, 1);
  }
  return null;
}
// The older courtyard photo shows two window groups between Min's
// link and the blue corner. Use one of the six arcade bays for this
// return, keeping the west bridge landing and the east labs fixed.
const yiWest = 2.012, yiEast = 34, yiBays = 6, yiFront = -77.2, yiHall = 3.18, yiEntry = 2.202;
export const YI_NORTH = Object.freeze({
  wall: yiWest, east: yiEast, front: yiFront, back: -92.8, bays: yiBays,
  hall: yiHall, entry: yiEntry, axis: yiWest + yiEntry / 2,
  lip: yiFront - yiHall, alongZ: yiFront - yiHall / 2,
});
const returnWest = yiWest + (yiEast - yiWest) / yiBays, radius = 3.238;
const wingWest = returnWest + radius, depth = 15.5, northEnd = -77.05, southEnd = -46.89;
export const YI_RETURN = Object.freeze({
  west: returnWest, mid: returnWest + radius / 2, x: wingWest, radius,
  back: yiFront, bend: northEnd + (southEnd - northEnd) / 6,
});
export function inYiReturn(x, z) {
  const r = YI_RETURN;
  if (x < r.west || x > r.x || z < r.back) return false;
  const dz = Math.max(0, z - r.bend);
  return (x-r.x)**2 + dz*dz <= r.radius**2;
}
export const YI_SOUTH = Object.freeze({
  west: wingWest, east: wingWest + depth, x: wingWest + depth / 2, depth,
  north: northEnd, south: southEnd, z: (northEnd+southEnd)/2, length: southEnd-northEnd, hall: yiHall,
  // Tangent of the curved low wing and the foot of the service steps.
  tangent: wingWest + 3.759, stairX: wingWest + 6.068, stairZ: -42.563,
});
// Model metres. The west gate walk runs between two different levels.
// Grade, pavement mesh, gate openings and camera paths all use these stations.
export const NORTH = {
  track: -34,
  north: -99,
  lowerX: YI_SOUTH.east + .81,
  upperX: 34.45,
  northWall: YI_SOUTH.north,
  // Continuous field boundary, from the west gatehouse to the white wall.
  fieldWall: [-61, -5.355],
  steps: [-3.854, 1.958, -44.712],
  // East junction, outer edge of the field footway, drive and court planting.
  left: -35.692,
  axis: -38.073,
  right: -40.454,
  court: -41.958,
  eastFoot: -46.59,
  lowAt: -21.963,
  highAt: -3.854,
  hedgeEnd: -3.854,
  gateX: -60,
  // One L-shaped net on the edge of the raised playing field. The
  // roof sits fully on the lower side, clear of both runs of netting.
  fenceX: -60.65, fenceZ: 78.12, meshTop: 3.5,
  lodge: Object.freeze({ x: -55.948, z: -35.946, roofW: 5.457, roofD: 3.307 }),
  curbX: -3.128,
  curbZ: -32.242,
  radius: 3.45,
  fieldTrees: [-49.614, -39.202, -34.553, -29.678, -24.674, -19.382, -14.264, -9.104, -5.842, -2.479],
  courtTrees: [-38.389, -34.451, -30.183, -26.45, -22.551, -18.813, -16.219, -11.123, -7.786, -4.632],
  beds: [[-39.826, -3.854]],
  stairBeds: [[1.958, YI_SOUTH.stairX-1.469], [YI_SOUTH.stairX+.434, YI_SOUTH.east-.778]],
};
// Keep the court centres fixed as the outer lanes follow the west net.
// The straight continues past the bend up to the gatehouse.
export const TRACK = Object.freeze({
  west: NORTH.fenceX + 2.053, east: -5, north: NORTH.track, length: 100,
  inset: 1, lanes: 5, pitch: 1.135,
});
// On the west lane both sides of the road descend together. Its raised
// field edge gets higher as the visible stone base of the court rail shrinks.
export function laneHeight(x, z = NORTH.axis) {
  const n = NORTH;
  const grade = LOW * clamp((n.highAt - x) / (n.highAt - n.lowAt), 0, 1);
  const landing = clamp((z + 36.7) / 2.7, 0, 1) * clamp((x + 6.446) / 1.06, 0, 1);
  return grade * (1 - landing);
}
export function gardenLink(x, z) {
  const n = NORTH;
  return (
    LOW *
    clamp((n.upperX - x) / (n.upperX - n.lowerX), 0, 1) *
    clamp((n.court - z) / (n.court - n.eastFoot), 0, 1)
  );
}
// Section of the rounded kerb facing a visitor turning left past the notices.
export const curbLimit = (z) => {
  const n = NORTH;
  if (z >= n.curbZ) return n.curbX + n.radius;
  return n.curbX + Math.sqrt(Math.max(0, n.radius ** 2 - (z - n.curbZ) ** 2));
};
export const onFootway = (x, z) => {
  const n = NORTH;
  return z >= n.left && z < -29.174 && x >= -59.86 && x <= curbLimit(z) && (z <= n.track || x >= -5.943);
};
export const curbLift = (x, z) => (onFootway(x, z) ? 0.149 * clamp((-29.174 - z) / 0.875, 0, 1) : 0);
// The taller arcade and portico share a raised second-floor slab.
// Keep the original spacing upstairs and the terrain and both parking
// levels below it. Distances are estimates from the courtyard elevations.
export const MIN_RISE = 1.04;
export const minBase = LOW + MIN_RISE;
export const minDeck = floor => minBase + (floor - 1) * 4;
// The surface below a room can now be either of the two slopes.
export function minViewPose(floor,x,z,yaw,pitch=0) {
  return [x,z,yaw,pitch,minDeck(floor)-level(x,z)+.022];
}
export const isMin = key => key === 'mn' || key === 'mw';
// Depth runs from the gallery to the outside windows. The west rooms
// set the size of the desks, independent of the longer north classrooms.
export const MIN_ROOM = Object.freeze({ depth: 7.56, length: 8.42, inset: 1.001 });
export const MIN_HALL = Object.freeze({
  entrance: -73.614, back: -79.48, left: -45.26, right: -35.06,
  entry: -39.67, opening: 2.96, transom: 2.462, floor: 1.106,
  // The two cars face the south windows. The public corridor runs behind them.
  mirror: Object.freeze({ x: -37.61, z: -75.435 }),
  liftXs: Object.freeze([-38.57, -36.31]), liftDepth: 1.61, liftWidth: 1.49,
  sideDoor: -78.265, openingWest: 2.116,
});
// Facing the doors, both runs follow the depth of the building (Z).
// From the court: up the outer lane, across the rear landing, back by
// the lobby window. The bicycle entrance remains east of both rails.
const laneWidth = 1.448,
  wallX = MIN_HALL.right + 0.233;
const startZ = -69.618,
  finishZ = -72.89,
  turnZ = -75.523;
const low = 0.018;
const grade = (MIN_HALL.floor - low) / (startZ + finishZ - 2 * turnZ);
export const MIN_ACCESS = Object.freeze({
  wallX,
  laneWidth,
  dividerX: wallX + laneWidth,
  railX: wallX + laneWidth * 2,
  upX: wallX + laneWidth * 1.5,
  returnX: wallX + laneWidth / 2,
  startZ,
  finishZ,
  turnZ,
  rearZ: turnZ - 1.51,
  landingZ: turnZ - 0.755,
  frontZ: finishZ + 1.558,
  jointX: -35.936,
  stepX: -36.641,
  low,
  rest: low + grade * (startZ - turnZ),
  high: MIN_HALL.floor,
});
export function onMinRamp(x, z) {
  const r = MIN_ACCESS;
  const apron = x >= r.stepX && x < r.wallX && z >= MIN_HALL.entrance && z <= r.frontZ;
  return (
    apron || (x >= r.wallX && x <= r.railX && z >= r.rearZ && z <= (x <= r.dividerX ? r.frontZ : r.startZ))
  );
}

// Both flights turn inside the tower. Leave a continuous passage behind
// the landing and keep the original window bay clear on its courtyard side.
const stairRight = -40.43, span = stairRight - MIN_HALL.left;
// The gallery passes behind this enclosed return. Both stair mouths now
// meet the same wall and the existing upper hall keeps its window inlays.
const stairRun = 2.56, landingDepth = 1.23;
const upperFront = MIN_HALL.back;
export const MIN_FIRST = Object.freeze({
  left: MIN_HALL.left, right: stairRight,
  upX: stairRight - span / 4,
  splitX: stairRight - span / 2,
  downX: MIN_HALL.left + span / 4,
  front: MIN_HALL.back, back: MIN_HALL.back - stairRun - landingDepth,
  endZ: MIN_HALL.back - stairRun,
  turnZ: MIN_HALL.back - stairRun - landingDepth / 2,
  landingZ: MIN_HALL.back + .884,
  upperFront, upperLandingZ: upperFront + .884,
});
// Retain the courtyard window bay and two complete 田 inlays in front
// of it. The width of the strip by stair 1 is estimated from the walk.
export const MIN_ATRIUM = Object.freeze({
  left: MIN_HALL.left, right: MIN_HALL.right, back: -77.2, front: -71.04,
});
// The columns of the ground arcade continue directly into the upper
// parapet. One set-out controls every floor, the parking ramps and the map.
const northFront = -82.42;
const northLip = northFront - 3.18;
// Office 1 faces the lift lobby. Office 2 opens south across the short
// return, on the same line as the three classrooms. The west end of the
// first classroom is its party wall with office 2.
const officeSplit = MIN_FIRST.back - .08;
export const MIN_STAFF = Object.freeze({
  west: -58, east: -48.68, secondInset: 1.276,
  split: officeSplit, firstZ: (MIN_ATRIUM.back + officeSplit)/2, span: MIN_ATRIUM.back - officeSplit,
  secondZ: northLip - MIN_ROOM.depth / 2,
});
// Keep the middle room's rear door behind the tower. The two open
// bays now reach the actual stair partition, with no unused room between.
const firstEnd = MIN_HALL.right - 2.07;
const northClassLength = 10.5;
const roomEdges = Object.freeze([
  MIN_STAFF.east, firstEnd, firstEnd + northClassLength, firstEnd + 2 * northClassLength,
]);
const stairWidth = 4.36, jamb = .13;
const eastStair = roomEdges[3] + jamb + stairWidth / 2;
const linkStart = -2;
export const MIN_NORTH = Object.freeze({
  roomEdges, rooms: roomEdges[0], roomsEnd: roomEdges[3], middle: (roomEdges[1]+roomEdges[2])/2,
  firstDoor: roomEdges[0] + MIN_ROOM.inset,
  // Both entrances move west. Widen the paired wash areas instead of
  // leaving a new blind bay between the washrooms and the straight link.
  wc0: eastStair + stairWidth/2 + .2, wc1: linkStart - 2.32,
  lip: northLip, front: northFront, rear: northLip - MIN_ROOM.depth,
  hall: northFront - northLip,
  shift: northLip - MIN_HALL.back,
});
// A diagonal approach from the stair end keeps both signs and their
// thresholds visible when the two door choices appear on a phone.
export function northWashroomView(floor) {
  return minViewPose(floor, MIN_NORTH.wc0-1.56, MIN_NORTH.lip+2.445, 1.06, .154);
}
// White single door on the courtyard side, between stair 1 and the
// first open bay. It uses the pocket behind the two lift shafts.
export const MIN_SIDE_ROOM = Object.freeze({
  left: MIN_FIRST.right + .138, right: MIN_HALL.right - .086,
  front: northFront - .155, back: MIN_HALL.back - MIN_HALL.liftDepth - .16,
  door: -36.53, width: 1.08,
});
export const MIN_PASSAGE = Object.freeze({
  westX: -47.09, alongZ: northLip + 1.50, band: 1.565, terrazzo: 0xcf927f,
});
export const minStaff = r => r?.kind === 'office' && r.block.key === 'mn';
export const mainStaff = r => minStaff(r) && r.number % 100 === 7;
export const MIN_TURN = { x: -47.09, z: -76.93, width: 3.18 };
// The gate in the ground arcade is independent of the upper link.
// From class 4 the runner goes straight through the end portal by stair 2.
const linkZ = MIN_PASSAGE.alongZ;
export const MIN_LINK = Object.freeze({
  left: linkStart, right: YI_NORTH.wall, gateX: 0, front: linkZ+1.23, rear: linkZ-1.23, step: 4,
});
// Stairs 2 and 3 both turn behind the classroom wall. The lip is the
// first riser, set back from the door along Z in North and X in West.
const minStair = {width:stairWidth, run:4.24, length:6.14, front:.75, turn:.391, opening:2.16};
export const MIN_WEST = {
  ...minStair, stair:-9.67, lip:MIN_STAFF.east-minStair.front,
  wc0:-17.96, wc1:-12.022, rooms:18-3*MIN_ROOM.length,
};
export const MIN_SECOND = {
  ...minStair, x:eastStair, lip:northLip-minStair.front,
};
// The two parking decks occupy the same footprint. Terrain is the bottom
// surface. The upper lane and concrete slab are independently walkable meshes.
// Coordinates are estimates using the centre lines between Min Yuan's arches.
const garageMouth = northFront;
export const GARAGE = {
  l: -42.834,
  r: -2.243,
  // Retain the existing rear parking row and the two continuous aisles.
  back: garageMouth - 12.36,
  door: garageMouth,
  lip: garageMouth - 8.14,
  cycleX: -28.27,
  motorX: -24.764,
  lane: 2.462,
  court: LOW + 0.028,
  upper: LOW + 1.106,
  lower: LOW - 1.674,
  stairZ: garageMouth - 9.44,
};
// Bounds of the paved court, including the strip under the south trees.
export const SENIOR_COURT = Object.freeze({ x0:-45.49, x1:5.13, z0:-77.13, z1:-36.21 });
export function onSeniorCourt(p) {
  const a=SENIOR_COURT;
  // The lane, the steps leading down from the field, the parking decks
  // and the raised lobby are outside the walkable yard.
  return p.x>=a.x0 && p.x<a.x1 && p.z>a.z0 && p.z<NORTH.court &&
    Math.abs(p.y-(LOW+1.69))<.21;
}
// The rails visible under the west arches are the outer edge of the same
// stack. Both levels turn the corner and run right up to the end stair bay.
export const WEST_STORE = {
  left: -58.06, front: -45.815, end: -41.27,
  edge: GARAGE.cycleX - GARAGE.lane / 2,
};
// Facing the west arcade, the left lane rises to the cycle deck and
// the right lane descends. Use exactly the spacing and run of the north pair.
const halfGap = (GARAGE.motorX - GARAGE.cycleX) / 2;
export const WEST_MOUTH = Object.freeze({
  z: -59,
  door: WEST_STORE.front,
  lip: WEST_STORE.front - (GARAGE.door - GARAGE.lip),
  cycleZ: -59 + halfGap,
  motorZ: -59 - halfGap,
  half: halfGap + GARAGE.lane / 2,
  lane: GARAGE.lane,
});
export const WEST_PIERS = [-18, -14.1, -10.2, -6.71, -3.5, 3.5, 7.13, 10.75, 14.37, 18];
export const WEST_BIKES = Object.freeze({
  laneX: -55.728,
  turnZ: -53.96,
  apronX: -46.554,
  stairZ: -59 - MIN_WEST.stair,
  doorX: MIN_WEST.lip + MIN_WEST.front,
});
// Behind the grades a shared spine on each level joins the north
// parking aisles. Only the upper aisle can turn towards stair 3.
const spine = WEST_BIKES.laneX, aisleRear = GARAGE.stairZ - .92, aisleFront = GARAGE.stairZ + .91;
export const westBikeAisles = [
  [spine - 0.91, spine + 0.91, aisleRear, -53.15],
  [spine - 0.91, GARAGE.l + 0.41, aisleRear, aisleFront],
  [spine - 0.91, -46.035, -54.74, -53.15],
  [-47.32, -46.035, -54.74, -46.858],
  [MIN_WEST.lip - MIN_WEST.length - .12, -46.035, -51.636, -47.024],
];
export function westCycleAisle(x, z) {
  if (x >= spine && x <= WEST_MOUTH.lip + 0.28 && Math.abs(z - WEST_MOUTH.cycleZ) < 0.961) return true;
  return westBikeAisles.some(([l, r, b, f]) => x >= l && x <= r && z >= b && z <= f);
}
export function westMotorAisle(x, z) {
  if (x >= spine && x <= WEST_MOUTH.lip + 0.28 && Math.abs(z - WEST_MOUTH.motorZ) < 0.961) return true;
  return (
    (Math.abs(x - spine) <= 0.91 && z >= aisleRear && z <= -52.46) ||
    (z >= aisleRear && z <= aisleFront && x >= spine - 0.91 && x <= GARAGE.l + 0.41)
  );
}
// Keep the court-side approach aligned with the two physical lanes.
// The viewpoint for the main entrance is just past the north jamb.
export function atWestMouth(x, z, eyeY) {
  const w = WEST_MOUTH;
  return eyeY < 2.638 && x >= w.door - .05 && x < -38.38 && Math.abs(z - w.z) < w.half;
}
export function westRampPart(x, z) {
  const w = WEST_MOUTH;
  if (x < w.lip || x > w.door + 0.05) return '';
  return Math.abs(z - w.cycleZ) <= w.lane / 2 ? 'up' : Math.abs(z - w.motorZ) <= w.lane / 2 ? 'down' : '';
}

// One broad arch frames the two grades of the same push-bike entrance.
// The landing, classroom band and celebration decorations share these piers.
export const MIN_PIERS = Object.freeze([
  -58,-53.29,-48.68,MIN_ATRIUM.left,MIN_HALL.right,
  -30,-23,
  // Keep the last class door and stair sign clear from the yard.
  MIN_NORTH.roomsEnd + jamb/2, eastStair + stairWidth/2,
  (MIN_NORTH.wc0 + MIN_NORTH.wc1)/2, linkStart,
]);
const cuts = [
  [WEST_STORE.left, GARAGE.r, GARAGE.back, GARAGE.door],
  [WEST_STORE.left, MIN_HALL.left, GARAGE.door, MIN_ATRIUM.back],
  [WEST_STORE.left, WEST_STORE.front, MIN_ATRIUM.back, WEST_STORE.end],
  [MIN_HALL.left, MIN_HALL.right, GARAGE.door, MIN_HALL.entrance],
];
// Both decks reach stair 2 through this lane. The stair is internal,
// with no opening from its landings into the courtyard.
const divider = MIN_SECOND.x - MIN_SECOND.width / 2 - .12;
export const garageJoin = Object.freeze({
  left: divider-2.534, divider, laneX:divider-1.267, lobby:MIN_SECOND.lip+1.959,
});
// Subdivide every wide horizontal surface crossing the excavation, including
// the base plane and the ground-floor slab. No hidden floor crosses the pit.
export function withoutParking(x0, x1, z0, z1, draw) {
  function clip(a, b, c, d, at) {
    if (b <= a || d <= c) return;
    if (at === cuts.length) return draw(a, b, c, d);
    const [l, r, n, s] = cuts[at++];
    if (b <= l || a >= r || c >= s || d <= n) return clip(a, b, c, d, at);
    const left = Math.max(a, l), right = Math.min(b, r);
    clip(a, left, c, d, at);
    clip(right, b, c, d, at);
    clip(left, right, c, n, at);
    clip(left, right, s, d, at);
  }
  clip(x0, x1, z0, z1, 0);
}
export function parkingBase(x, z) {
  const g = GARAGE;
  if (x < g.l) {
    const w=WEST_MOUTH, side=westRampPart(x,z);
    if(side) return g.court + (side==='up'?g.upper-g.court:g.lower-g.court)*clamp((w.door-x)/(w.door-w.lip),0,1);
    if (westMotorAisle(x,z)) return g.lower;
    return null;
  }
  if (x > g.r || z < g.back || z > g.door) return null;
  if (z <= g.lip || x>=g.motorX+g.lane/2) return g.lower;
  const t = (g.door - z) / (g.door - g.lip);
  if (Math.abs(x - g.motorX) < g.lane / 2) return g.court + t * (g.lower - g.court);
  if (Math.abs(x - g.cycleX) < g.lane / 2) return g.court + t * (g.upper - g.court);
  return g.court;
}
export function parkingPart(p) {
  const g=GARAGE;
  const onBikeDeck=Math.abs(p.y-1.69-g.upper)<.405;
  if(p.x<g.l && p.y<LOW+3.888) {
    const side=westRampPart(p.x,p.z);
    if(side)return side;
    if(p.y<g.upper+.211 && westMotorAisle(p.x,p.z))return 'electric';
  }
  if(onBikeDeck && westCycleAisle(p.x,p.z) && p.x<g.l &&
    (p.z < -51.69 || p.x > WEST_BIKES.doorX-.12))return 'west';
  if(p.x<g.l || p.x>g.r || p.z<g.back || p.z>g.door+.09 || p.y>LOW+3.888)return '';
  if(p.x>=garageJoin.left && p.z>g.lip &&
    (p.x<garageJoin.divider || p.z>=MIN_SECOND.lip+MIN_SECOND.front-.25)) {
    if(onBikeDeck)return 'turn';
    if(p.y<g.upper+.211)return 'electric';
  }
  if(p.z>g.lip){
    if(Math.abs(p.x-g.motorX)<g.lane*.524)return 'down';
    if(Math.abs(p.x-g.cycleX)<g.lane*.524)return 'up';
    return '';
  }
  return p.y<g.upper+.211?'electric':'cycles';
}
export function northLevel(x, z) {
  const under = parkingBase(x, z);
  if (under !== null) return under;
  const n = NORTH;
  if (x >= n.upperX) return 0;
  if (z >= n.track) return 0;
  if (z >= n.court) return laneHeight(x, z) + curbLift(x, z);
  if (x >= n.steps[0] && x <= n.steps[1] && z >= n.steps[2])
    return LOW * clamp((n.court - z) / (n.court - n.steps[2]), 0, 1);
  if (x >= YI_SOUTH.east && z >= n.northWall) return gardenLink(x, z);
  if (x >= YI_SOUTH.tangent && x < YI_SOUTH.east && z >= -43.224) return 0;
  return LOW;
}
// The field, the paved walk and the arcade form three separate levels.
// Three broad track-side risers and two shallow ones at the colonnade.
export const CHENG = {
  track: -4.42,
  walk: -2.71,
  wall: 11.81,
  arcade: 12.86,
  north: -28.92,
  south: 55.37,
  walkY: 0.48,
  top: 0.8,
  dz: 0.525,
};
export function chengGrade(x, z) {
  const c = CHENG;
  const a =
    c.walkY * clamp((x - c.track) / (c.walk - c.track), 0, 1) +
    (c.top - c.walkY) * clamp((x - c.wall) / (c.arcade - c.wall), 0, 1);
  const b = clamp(Math.min(z - c.north, c.south - z) / (5 * c.dz), 0, 1) * c.top;
  return Math.min(a, b);
}
export function level(x, z) {
  if (Math.abs(x) <= SOUTH.right && z >= SOUTH.gateFoot && z <= GATE.lower.end) {
    if (z < SOUTH.gateTop) return SOUTH.landing + (SOUTH.hall-SOUTH.landing)*(z-SOUTH.gateFoot)/(SOUTH.gateTop-SOUTH.gateFoot);
    return gateHeight(z);
  }
  if (x < SOUTH.west && x >= -61.02 && z > 78.93) return -1.05;
  if(z>=SOUTH.field && z<89.5 && x>=SOUTH.west && x<SOUTH.right+edgeRun) return southLevel(x,z);
  if (x >= -61 && x <= 67 && z >= -99 && z < 89.5) {
    return z >= NORTH.track ? chengGrade(x, z) + curbLift(x, z) : northLevel(x, z);
  }
  if (x < -61 && z <= -31.8 && z >= -100) return yardLevel(x);
  if (x >= -71 && x < -61 && z > -31.8 && z < 90) return z > 87 ? LOW + (z - 87) * 0.07 : LOW;
  if (z >= 104.12 && z < 129.4) return -1.22;
  return -1.05;
}
export function withinBounds(x, z) {
  if (z > 137) return inWenhua(x,z);
  if (z > 89.5) return x >= -221.4 && x <= 188.4;
  if (x >= -69.5 && x <= 65.34) return z >= -96.7;
  if (x < -69.5 && z >= -96.7) {
    if (x >= YARD.alleyX && Math.abs(z - YARD.turnZ) <= YARD.halfLane) return true;
    if (Math.abs(x - wenchangX(z)) <= 5.97) return true;
  }
  return false;
}
