// Datum is the running surface. The chairman's side and the approach from
// 121 Street keep their existing heights. All figures are in model metres.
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
