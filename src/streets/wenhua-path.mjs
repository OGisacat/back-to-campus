// Local metres, +Z south. Based on OpenStreetMap ways 323412623 (alley)
// and 680027468 (hotel). © OpenStreetMap contributors, ODbL. Model ends
// just past the hotel frontage; no road joins across the blocks behind it.
export const wenhua = [
  [-149.35, 131.55],
  [-149.43, 144.02],
  [-148.44, 174.61],
  [-150.71, 210.04],
  [-152.34, 227.78],
  [-157.17, 257.73],
  [-158.86, 268.21],
];
export const WEN_WIDTH = 5.53;
export function segments(path) {
  let s = 0;
  return path.slice(1).map(([toX, toZ], i) => {
    const [x, z] = path[i],
      length = Math.hypot(toX - x, toZ - z),
      start = s;
    s += length;
    const dx = (toX - x) / length,
      dz = (toZ - z) / length;
    return { i, x, z, toX, toZ, dx, dz, start, end: s, length, angle: Math.atan2(dx, dz) };
  });
}
export const lanes = segments(wenhua);
export const wenLength = lanes.at(-1).end;
export function offset(segment, along, side = 0) {
  const { x, z, dx, dz } = segment;
  return [x + dx * along + dz * side, z + dz * along - dx * side];
}
export function lanePoint(s, side = 0) {
  const seg = lanes.find((a) => a.end >= s) || lanes.at(-1);
  return offset(seg, s - seg.start, side);
}
export function laneDistance(x, z) {
  let d = Infinity;
  for (const a of lanes) {
    const dot = (x - a.x) * a.dx + (z - a.z) * a.dz;
    const t = Math.max(0, Math.min(dot, a.length));
    const dx = x - a.x - t * a.dx,
      dz = z - a.z - t * a.dz;
    d = Math.min(d, dx * dx + dz * dz);
  }
  return Math.sqrt(d);
}
export function inWenhua(x, z, extra = 0) {
  return (
    z >= 130 &&
    x > -166 &&
    x < -142 &&
    z < 269 + extra &&
    laneDistance(x, z) <= WEN_WIDTH + extra &&
    (x + 158.86) * lanes[5].dx + (z - 268.21) * lanes[5].dz <= extra
  );
}
