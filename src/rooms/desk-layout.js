// Coordinates are measured in the furniture group's own axes. The board
// is at -X, the windows at +Z. The room and its paired desk rows are
// rotated together, so the board is on the right when seen from the hall.
const seatRows = 6;
const layouts = new Map();
export function deskLayout(depth, era = '', endSpace = 0) {
  const key = depth.toFixed(3) + ':' + era + ':' + endSpace.toFixed(3);
  if (layouts.has(key)) return layouts.get(key);
  const early = era === 'early',
    later = era === 'later',
    narrow = depth < 8.35;
  const rows = early ? 8 : seatRows;
  const count = early ? 4 : later ? 5 : narrow ? 4 : 5;
  const half = later ? 0.232 : narrow ? 0.273 : 0.288;
  const span = later ? 0.934 : 2 * half + 0.542;
  // Preserve the size of each paired desktop. Share the added depth
  // between the inner aisles and the paths by the windows and doors.
  const pitch = early ? (depth - 2*.83 - span)/(count-1)
    : later ? (depth - 2*.73 - span)/(count-1)
    : narrow ? 1.448 : depth < 10.6 ? 1.774 : 2.085;
  const pairs = Array.from({ length: count }, (_, i) => {
    const center = ((count - 1) / 2 - i) * pitch;
    return [center + half, center - half];
  });
  // Distribute part of each longer bay between the existing rows.
  // Keep the rest free for the blackboards, lectern and door swings.
  const spread = Math.min(endSpace*.62, rows * (early ? .094 : .081));
  const rowPitch = (early ? .728 : .857) + 2*spread/rows;
  const desk = (i) => (early ? -2.524 : -2.184) - spread + i*rowPitch;
  const bench = (i) => desk(i + 1) - (early ? 0.38 : 0.454);
  const front = desk(0) - 0.227,
    end = bench(rows - 1) + 0.214;
  const plan = {
    era,
    rows,
    pairs,
    seats: pairs.flat(),
    span,
    desk,
    bench,
    front,
    end,
    aisle: count % 2 ? pitch / 2 : 0,
  };
  layouts.set(key, plan);
  return plan;
}
export const arrangement = (room) => room.desks ?? deskLayout(room.depth);
export const classroomAisle = (room) => arrangement(room).aisle;

// The world keeps one set of collision cells. Swap only their active
// furniture when the era changes, including off-screen classrooms.
export function registerDesks(kit, room, wall, facing) {
  const min = room.block.key === 'mn' || room.block.key === 'mw';
  const scale = room.furnitureScale;
  const setup = (era) => {
    const plan = deskLayout(room.depth, era, room.endSpace / scale);
    const sections = plan.pairs.map(([a, b]) => {
      const centre = min ? (plan.front + plan.end) / 2 : 0.187;
      const length = min ? plan.end - plan.front : 5.121;
      const barrier = wall(
        facing * centre * scale,
        (a + b) / 2,
        length * scale,
        plan.span - 0.006,
        0.021,
        0.995
      );
      barrier.pad = min ? 0.086 : room.depth < 8.35 ? 0.125 : 0.218;
      return barrier;
    });
    return { plan, sections };
  };
  if (!min) {
    room.desks = setup('').plan;
    return;
  }
  const old = setup('early'),
    recent = setup('later');
  const set = (modern) => {
    for (const w of old.sections) w.disabled = modern;
    for (const w of recent.sections) w.disabled = !modern;
    room.desks = modern ? recent.plan : old.plan;
  };
  set(!!kit.modernCourt);
  (kit.minDeskSwitches ??= []).push(set);
}

// Keep old shared seat links useful, including seats 9–10 in the
// eight-seat layout or the two rear rows in the six-row layout.
export function chairView(room, key) {
  const { rows, seats, bench } = arrangement(room);
  const at = String(key || '').match(/^([1-8])-(10|[1-9])$/);
  const valid = at && (room.desks?.era || (+at[1] <= rows && +at[2] <= seats.length));
  const row = valid ? Math.min(+at[1], rows) : 5;
  const col = valid ? Math.min(+at[2], seats.length) : seats.length / 2 + 2;
  const z = seats[col - 1],
    scale = room.furnitureScale;
  const x = bench(row - 1) * scale;
  const ca = Math.cos(room.angle),
    sa = Math.sin(room.angle),
    forward = x + 3.956 * scale + room.endSpace;
  return {
    row,
    col,
    key: row + '-' + col,
    x: room.x - ca * x - sa * z,
    z: room.z + sa * x - ca * z,
    yaw: Math.PI / 2 - room.angle + Math.atan2(z, forward),
    pitch: Math.atan2(0.553, Math.hypot(forward, z)),
  };
}
