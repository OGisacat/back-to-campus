// Stair routes and shadow receivers use the very same landings and tread
// count as the building. The camera can approach from either floor.
const { floor, atan2, hypot, cos, sin, max, min, PI } = Math;
const clamp = (x, a, b) => max(a, min(b, x));
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, f) => a + (b - a) * f;

export function stairRoute(stair, floorIndex = 0) {
  const [a, b, c, d] = stair.paths[floorIndex];
  const risers = Math.round((b.y-a.y)/.167),
    stride = stair.run / risers, rise = (b.y-a.y)/risers;
  const lip = stair.landingOffset ?? .84;
  const approachSteps = stair.enclosed ? 1 : 4;
  const dx = b.x - a.x,
    dz = b.z - a.z,
    dist = hypot(dx, dz);
  const fx = dx / dist,
    fz = dz / dist;
  const wx = c.x - b.x,
    wz = c.z - b.z,
    r = hypot(wx, wz) * 0.5;
  const ex = wx / (2 * r),
    ez = wz / (2 * r);
  const points = [],
    patches = [];
  const at = (s, l, y) => ({ x: a.x + fx * (s + lip) + ex * l, y, z: a.z + fz * (s + lip) + ez * l });
  const patch = (s, l, y, w, h) => {
    const p = at(s, l, y);
    patches.push({ ...p, w: Math.abs(ex) * w + Math.abs(fx) * h, d: Math.abs(ez) * w + Math.abs(fz) * h });
  };
  // No long strides on a short flight. Centre each planted shoe on the
  // flat of the step, with the toe set just behind the nosing.
  for (let j = approachSteps; j > 0; j--) points.push(at(-(j - 0.5) * stride, 0, a.y + (floorIndex ? 0.013 : 0.04)));
  const apron=stair.enclosed?.85:2.45;
  patch(-apron/2,0,a.y+(floorIndex?.015:.049),r*2,apron);
  for (let j = 0; j < risers; j++) {
    const z = (j + 0.5) * stride,
      y = a.y + rise * (j + 1);
    points.push(at(z - 0.023, 0, y + 0.009));
    patch(z, 0, y + 0.01, r * 2 - 0.07, stride);
  }
  // The first point turns only after clearing the end of the handrail.
  const start = stair.run + 0.19;
  for (let j = 0; j <= 9; j++) {
    const rad = (j * PI) / 9;
    points.push(at(start + r * sin(rad), r - r * cos(rad), b.y + 0.014));
  }
  patch(stair.run + 0.789, r, b.y + 0.016, r * 4 - 0.06, 1.57);
  for (let j = 0; j < risers; j++) {
    const z = stair.run - (j + 0.5) * stride,
      y = b.y + rise * (j + 1);
    points.push(at(z + 0.023, 2 * r, y + 0.009));
    patch(z, 2 * r, y + 0.01, r * 2 - 0.07, stride);
  }
  for (let j = 0; j < approachSteps; j++) points.push(at(-(j + 0.5) * stride, 2 * r, d.y + 0.013));
  patch(-apron/2, 2*r, d.y+.015, r*2, apron);
  for (let j = 0; j < points.length; j++) {
    const left = points[max(0, j - 1)],
      right = points[min(j + 1, points.length - 1)];
    const yaw = atan2(right.x - left.x, right.z - left.z),
      prev = points[j - 1]?.yaw ?? yaw;
    points[j].yaw = prev + atan2(sin(yaw - prev), cos(yaw - prev));
  }
  return { points, patches, stride };
}

function sample(points, phase) {
  const c = clamp(phase, 0, points.length - 1),
    i = min(points.length - 2, floor(c));
  const a = points[i],
    b = points[i + 1],
    f = c - i;
  return { x: mix(a.x, b.x, f), y: mix(a.y, b.y, f), z: mix(a.z, b.z, f), yaw: mix(a.yaw, b.yaw, f) };
}

export function stairPose(actor, t) {
  const { points, patches, stride } = actor.stairs;
  const n = points.length - 1;
  const duration = (n + 1) * actor.period,
    rest = 1.65;
  const time = (t + actor.delay) % (2 * (duration + rest)),
    reverse = time >= duration + rest;
  const moment = time % (duration + rest);
  const beat = min(moment / actor.period, n + 1);
  const turn = ease(clamp((moment - duration) / rest, 0, 1));
  const direction = reverse ? -1 : 1;
  const phase = (reverse ? n : 0) + direction * clamp(beat - 0.5, 0, n);
  const center = sample(points, phase);
  const amp = ease(clamp(min(beat, n + 1 - beat), 0, 1));
  // The U-turn changes facing by half a turn. Reverse it continuously,
  // and let the feet settle as the pupil pauses on each landing.
  const yaw = center.yaw + (reverse ? PI : 0) + turn * PI;
  const step = sample(points, phase + direction * 0.52),
    last = sample(points, phase - direction * 0.52);
  const grade = clamp((step.y - last.y) * 5.7, -1, 1);
  return { ...center, yaw, amp, stride, cycle: beat * PI, beat, direction, grade, patches };
}

// A supporting foot is stationary in world space for the whole loading
// phase. Swing has earlier lift on ascent and a later drop on descent.
export function treadFoot(actor, frame, side) {
  const { beat, direction, amp, x, y, z, yaw } = frame;
  const points = actor.stairs.points;
  const step = floor(beat);
  const stance = (step % 2 === 0 ? -1 : 1) === side;
  const u = stance ? 0 : beat - step;
  const size = actor.scale;
  const pos = (j) => points[clamp(direction === 1 ? j : points.length - 1 - j, 0, points.length - 1)];
  const a = pos(stance ? step : step - 1),
    b = pos(stance ? step : step + 1);
  const f = ease(u),
    normal = mix(a.yaw, b.yaw, f) + (direction === 1 ? 0 : PI);
  const offset = side * 0.099 * size;
  const fx = mix(x + cos(yaw) * offset, mix(a.x, b.x, f) + cos(normal) * offset, amp);
  const fz = mix(z - sin(yaw) * offset, mix(a.z, b.z, f) - sin(normal) * offset, amp);
  const dx = fx - x,
    dz = fz - z;
  const footY = mix(a.y, b.y, b.y > a.y ? ease(min(1, u * 1.55)) : ease(max(0, u * 1.55 - 0.55)));
  const lift = amp * sin(PI * u) * (0.094 + 0.109 * Math.abs(b.y - a.y));
  const dzFloor = (mix(a.y, b.y, u < 0.5 ? 0 : 1) - y) / size;
  return {
    s: side,
    u,
    fx,
    fz,
    xf: (dx * cos(yaw) - dz * sin(yaw)) / size,
    zf: (dx * sin(yaw) + dz * cos(yaw)) / size,
    ankle: 0.077 + (footY + lift - y) / size,
    dz: dzFloor,
    contact: stance || u < 0.06 || u > 0.94,
    turn: atan2(sin(normal - yaw), cos(normal - yaw)) * amp,
  };
}
