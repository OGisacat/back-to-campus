// Model metres above the running track. The two ends of the gate stay fixed.
export const SOUTH = Object.freeze({
  field: 66.34,
  gateFoot: 71.034,
  gateTop: 75.21,
  hall: 1.78,
  landing: 0.48,
  westFloor: 1.12,
  front: 74.63,
  left: -8.768,
  right: 8.21,
  west: -50.03,
  eastRamp: -18.5,
  westRamp: -42.4,
  lowerCount: 3,
  tread: 0.57,
  upperCount: 8,
});
const s = SOUTH;
export const upperTread = (s.gateTop - s.gateFoot) / s.upperCount;
export const upperRise = (s.hall - s.landing) / s.upperCount;
export const edgeRun = s.tread * s.lowerCount;
export const apronTop = s.field + edgeRun;
const sat = (t) => Math.max(0, Math.min(1, t));
// One continuous sidewalk behind the wall. Both ends are graded.
export function pavementY(x) {
  if (x < s.westRamp) return s.westFloor * sat((x - s.west) / (s.westRamp - s.west));
  if (x <= s.eastRamp) return s.westFloor;
  return s.landing + (s.westFloor - s.landing) * sat((s.left - x) / (s.left - s.eastRamp));
}
export function southLevel(x, z) {
  if (x < s.west || x >= s.right + edgeRun || z < s.field) return 0;
  if (x < s.left) return z >= s.front ? s.westFloor : pavementY(x);
  if (x >= s.right && z >= s.front) return 0;
  // The three treads wrap round to face the volleyball court.
  return s.landing * sat(Math.min(z - s.field, s.right + edgeRun - x) / edgeRun);
}
export function isLowerStep(x, z) {
  return (
    x >= s.left && x <= s.right + edgeRun && z >= s.field && z < s.front && (z < apronTop || x > s.right)
  );
}


// The street photos show a level rail at the front pair of columns, then
// a shorter climb to the single rear column. Counts and depths are estimates.
// z increases towards the road. All flights below run from high to low.
function flight(start, end, top, bottom, count) {
  return Object.freeze({ start, end, top, bottom, count, run: (end - start) / count, rise: (top - bottom) / count });
}
const streetY = -1.04, upperCount = 7, lowerCount = 14;
const platformY = streetY + (s.hall - streetY) * lowerCount / (lowerCount + upperCount);
const upper = flight(91.75, 93.94, s.hall, platformY, upperCount);
const lower = flight(96.08, 100.04, platformY, streetY, lowerCount);
const frontZ = (upper.end + lower.start) / 2;
export const GATE = Object.freeze({
  upper, lower, frontZ, signExtension: 1.74, railX: 8.02, width: 16.39,
  platformY, platformDepth: lower.start - upper.end,
  hallZ: (s.gateTop + upper.start) / 2, hallDepth: upper.start - s.gateTop,
  // One group per side. The rear plinth straddles the top stair nosing.
  columns: [
    { x: 5.04, z: frontZ, y: platformY },
    { x: 6.98, z: frontZ, y: platformY },
    { x: 6.33, z: upper.start - 0.42, y: s.hall },
  ],
  // The recessed bookshop leaves the stair stringer exposed along the pavement.
  shop: { left: 9.46, right: 8.13 + (62.92 - 8.13) / 7, back: 90.15, front: 92.68 },
  // Two projecting bays and their east-facing louvres beside the sign.
  west: { left: s.west + 5 * 41.9 / 7, right: -9.36, back: 93.03, face: 99.61, shops: 97.33 },
});

// Continuous camera movement, with a truly flat pause between flights.
// Feet, planters and their shadows sit on the stepped surface instead.
export function gateHeight(z, stepped = false) {
  if (z < upper.start) return s.hall;
  if (z >= lower.end) return streetY;
  if (z >= upper.end && z < lower.start) return platformY;
  const f = z < upper.end ? upper : lower;
  const step = (z - f.start) / f.run;
  return f.top - f.rise * (stepped ? 1 + Math.floor(step) : step);
}
