// Interior coordinates: u runs from the stall wall towards the basins,
// t runs away from the corridor. Both mirrored wings use this convention.
import * as T from 'three';
import { signSheets } from '../engine/sign-sheets.js';
import { fixtureModels } from './washroom-fixtures.js';

const front = 1.37;
const openAngle = Math.PI * 0.476;
const clamp = (n) => Math.max(0, Math.min(1, n));
const parts = ['pan', 'urinal', 'screen', 'fixedLeaf', 'movingLeaf', 'fittings'];
// u and t are perpendicular unit vectors in world X/Z. The west wing
// turns 90 degrees, so neither axis is tied to a single world coordinate.
const point=(r,u,t)=>({x:r.ox+r.ux*u+r.tx*t,y:r.y,z:r.oz+r.uz*u+r.tz*t});
const alongU=(r,x,z)=>x*r.ux+z*r.uz;
const alongT=(r,x,z)=>x*r.tx+z*r.tz;
const atU=(r,p)=>alongU(r,p.x-r.ox,p.z-r.oz);
const atT=(r,p)=>alongT(r,p.x-r.ox,p.z-r.oz);

function place(r, u, t, face = 1) {
  const p = point(r, u, t);
  return new T.Matrix4().makeRotationY(Math.atan2(face*r.ux,face*r.uz)).setPosition(p.x, p.y, p.z);
}

// The first leaf rotates about the jamb, the other runs on the top rail.
// At full opening the pair folds into the stall, clear of the aisle.
function angle(progress) {
  return openAngle * progress * progress * (3 - 2 * progress);
}
function segmentDistance2(a, b, x, z) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const f = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz));
  return (x - a.x - dx * f) ** 2 + (z - a.z - dz * f) ** 2;
}
function hits(d, x, z) {
  return Math.min(segmentDistance2(d.a, d.b, x, z), segmentDistance2(d.b, d.c, x, z)) < 0.172 ** 2;
}
function putLeaf(matrix, a, b) {
  matrix.makeRotationY(Math.atan2(a.z - b.z, b.x - a.x));
  const length = Math.hypot(a.x - b.x, a.z - b.z);
  matrix.elements[0] *= length;
  matrix.elements[2] *= length;
  matrix.setPosition(a.x, a.y, a.z);
}
function positionDoor(d, progress) {
  const h = d.gap / 2,
    a = angle(progress),
    r = d.room;
  const reach = h * Math.cos(a);
  d.progress = progress;
  const fold=h*Math.sin(a);
  d.b.x=d.a.x-r.ux*fold+r.tx*reach;
  d.b.z=d.a.z-r.uz*fold+r.tz*reach;
  d.c.x=d.a.x+r.tx*2*reach;
  d.c.z=d.a.z+r.tz*2*reach;
  putLeaf(d.fixedLeaf, d.a, d.b);
  putLeaf(d.movingLeaf, d.b, d.c);
}
function inSweep(d, p, goal) {
  if (p.y < d.room.y + 0.04 || p.y >= d.room.y + d.room.cap) return false;
  const start = d.progress,
    n = 16;
  let blocked = false;
  for (let i = 1; i <= n; i++) {
    positionDoor(d, start + ((goal - start) * i) / n);
    if (hits(d, p.x, p.z)) {
      blocked = true;
      break;
    }
  }
  positionDoor(d, start);
  return blocked;
}

export function buildCubicles(k, r, side, center, slot, depth) {
  const inside = center - (side * slot) / 2;
  const origin = k.at(inside, 0, 0);
  const cos=Math.round(Math.cos(k.bearing())),sin=Math.round(Math.sin(k.bearing()));
  Object.assign(r, {
    ox: origin.x,
    oz: origin.z,
    ux: side*cos, uz:-side*sin,tx:-sin,tz:-cos,
    depth,
    slot,
    front,
    stalls: [],
    urinals: [],
    screens: [],
    fittings: [],
  });
  (k.washrooms ??= []).push(r);
  const numbers = (k.stallNumbers ??= signSheets(k, 'stall-labels', 96, 120, 3, 1, 0.75, true));
  const border = 0.16,
    count = 3;
  const pitch = Math.min(1.29, (depth - 2.29) / count);
  const start = depth - border - pitch * count;
  const finish = r.male ? 0xadc7c4 : 0xd5bbae;
  const hardware = 0x697c7a;
  const X = (u) => inside + side * u;
  const box = (u, y, t, w, h, d, col, mat) => {
    if (mat) return k.box(X(u), y, -t, w, h, d, col, mat, false);
    // Fittings share a world-aligned instance batch. Swap width and depth
    // for a quarter-turn, just as the matching collision rectangles do.
    const p = point(r, u, t);
    r.fittings.push([p.x, p.y + y, p.z, sin?d:w, h, sin?w:d, col]);
  };
  const wall = (u, t, w, d, bottom, top, pad = 0.19) => {
    const w0 = k.wall(X(u), -t, w, d, bottom, top);
    w0.pad = pad;
    return w0;
  };
  // Continuous tiled cistern wall, individual partitions on raised feet.
  box(0.084, 1.032, start + (count * pitch) / 2, 0.088, 2.04, count * pitch, 0xdce8de, k.mat.tile);
  wall(0.084, start + (count * pitch) / 2, 0.088, count * pitch, 0, 2.05);
  box(front, 2.071, start + (count * pitch) / 2, 0.071, 0.085, count * pitch + 0.058, hardware);
  box(front, 2.106, start + (count * pitch) / 2, 0.081, 0.014, count * pitch + 0.065, 0xc1cdca);
  for (let i = 0; i <= count; i++) {
    const t = start + i * pitch;
    box(0.746, 1.094, t, 1.246, 1.894, 0.045, finish);
    box(0.744, 2.044, t, 1.251, 0.021, 0.056, hardware);
    for (const u of [0.29, 1.22]) {
      box(u, 0.101, t, 0.045, 0.15, 0.042, 0x788784);
      box(u, 0.044, t, 0.084, 0.034, 0.082, 0x465753);
    }
    wall(0.75, t, 1.27, 0.05, 0.12, 2.063);
  }
  for (let i = 0; i < count; i++) {
    const mid = start + (i + 0.5) * pitch;
    const gap = Math.min(0.952, pitch - 0.185);
    const a = point(r, front, mid - gap / 2);
    const door = {
      room: r,
      index: i + 1,
      mid,
      pitch,
      gap,
      a,
      b: { ...a },
      c: { ...a },
      fixedLeaf: new T.Matrix4(),
      movingLeaf: new T.Matrix4(),
      pan: place(r, 0.737, mid),
      goal: i === count - 1 ? 1 : 0,
    };
    door.pan.elements[13] += r.floorLift;
    positionDoor(door, door.goal);
    r.stalls.push(door);
    for (const dir of [-1, 1]) {
      // Adjacent jambs share a post but leave a full clear threshold.
      const w = (pitch - gap) / 2;
      const t = mid + (dir * (pitch + gap)) / 4;
      box(front, 1.082, t, 0.054, 1.915, w - 0.003, finish);
      box(front, 1.08, mid + dir * (gap / 2 + 0.009), 0.065, 1.914, 0.018, hardware);
      wall(front, t, 0.06, w, 0.12, 2.064, 0.157);
    }
    const plaqueT = mid + (pitch + gap) / 4;
    k.local(X(front + 0.034), 1.526, -plaqueT, (side * Math.PI) / 2, () => {
      numbers.add(
        0,
        0,
        0,
        0.08,
        0.1,
        '#305453',
        (ctx) => {
          ctx.strokeStyle = ctx.fillStyle = '#f5f0d6';
          ctx.lineWidth = 3;
          ctx.strokeRect(5, 5, 86, 110);
          ctx.font = 'bold 82px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(i + 1), 48, 89);
        },
        i,
      );
    });
    // A fixed broad-phase envelope covers the whole sweep. The movement
    // solver checks both actual leaf segments inside it on each stride.
    const sweep = wall(front - gap / 4, mid, gap / 2 + 0.052, gap + 0.05, 0.118, 2.018, 0.15);
    sweep.blocks = (x, z) => hits(door, x, z);
    // The low porcelain rim doesn't obstruct walking across the footrests.
    box(0.149, 1.01, mid, 0.041, 0.174, 0.216, 0x8b9e9e);
    box(0.173, 1.01, mid, 0.012, 0.132, 0.171, 0xc2d0ce);
    box(0.182, 1.02, mid, 0.013, 0.077, 0.063, 0x849e9f);
    box(0.15, 0.58, mid, 0.038, 0.74, 0.042, 0xbac8c9);
    box(0.205, 0.206, mid, 0.144, 0.054, 0.058, 0x879c9b);
  }
  if (!r.male) return;
  // The short reading-wing rooms have one basin and two urinals. On
  // the long runs keep the bank beside, not across, the entrance.
  const short = depth < 7,
    n = short ? 2 : 3;
  const first = short ? 2.94 : 3.84,
    step = short ? 1.04 : 0.919;
  for (let i = 0; i < n; i++) {
    const t = first + i * step;
    r.urinals.push(place(r, slot - 0.163, t, -1));
    wall(slot - 0.354, t, 0.417, 0.438, 0.18, 1.31, 0.178);
    if (i) {
      r.screens.push(place(r, slot - 0.163, t - step / 2, -1));
      wall(slot - 0.383, t - step / 2, 0.444, 0.042, 0.28, 1.48, 0.154);
    }
  }
}

// Cast only against the six leaves in the current washroom. A tap on the
// back face of a door works too, but never through a partition or floor.
function leafHit(ray, a, b) {
  const { origin: o, direction: d } = ray;
  const dx = b.x - a.x,
    dz = b.z - a.z,
    determinant = d.x * dz - d.z * dx;
  if (Math.abs(determinant) < 1e-7) return Infinity;
  const u = ((a.x - o.x) * d.z - (a.z - o.z) * d.x) / determinant;
  const dist = ((a.x - o.x) * dz - (a.z - o.z) * dx) / determinant;
  const h = o.y + d.y * dist - a.y;
  return u >= -0.021 && u <= 1.021 && dist > 0.04 && h > 0.13 && h < 2.04 ? dist : Infinity;
}
const inRoomHeight = (p, r) => p.y > r.y + 0.04 && p.y < r.y + r.cap;
function doorMeshes(k, rooms) {
  // Five shared prototypes plus a single instance buffer of frames, feet
  // and fittings. Distant indoor objects cost no exterior draw calls.
  let meshes, labels;
  const box = new T.Matrix4(),
    color = new T.Color();
  const near = [];
  let cacheX = Infinity,
    cacheY = Infinity,
    cacheZ = Infinity;
  function prepare() {
    const geometry = fixtureModels();
    const material = new T.MeshPhongMaterial({ vertexColors: true, shininess: 36, specular: 0x353c3d });
    k.stallNumbers?.bake();
    labels = k.scene.getObjectByName('stall-labels');
    meshes = {};
    const total = rooms.reduce((n, r) => n + r.fittings.length, 0);
    for (const key of parts) {
      const mesh =
        key === 'fittings'
          ? new T.InstancedMesh(k.shapes.box, k.mat.base, total)
          : new T.InstancedMesh(geometry[key], material, rooms.length * 3);
      mesh.name = 'washroom-' + key;
      mesh.count = 0;
      mesh.visible = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.receiveShadow = true;
      k.scene.add(mesh);
      meshes[key] = mesh;
    }
  }
  function draw(key) {
    const mesh = meshes[key];
    let n = 0;
    for (const r of near) {
      if (key === 'fittings') {
        for (const [x, y, z, w, h, d, tint] of r.fittings) {
          mesh.setColorAt(n, color.setHex(tint));
          mesh.setMatrixAt(n++, box.makeScale(w, h, d).setPosition(x, y, z));
        }
      } else if (key === 'urinal' || key === 'screen') {
        for (const matrix of key === 'urinal' ? r.urinals : r.screens) mesh.setMatrixAt(n++, matrix);
      } else {
        for (const door of r.stalls) mesh.setMatrixAt(n++, door[key]);
      }
    }
    mesh.count = n;
    mesh.visible = n > 0;
    if (n) {
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
  const pending = [];
  function refresh(p, changed) {
    // Include a margin on both sides of the floor. Thresholds must not
    // skip a room when moving between the storeys by stairs or by flight.
    if (Math.abs(p.x - cacheX) > 0.85 || Math.abs(p.z - cacheZ) > 0.85 || Math.abs(p.y - cacheY) > 0.45) {
      cacheX = p.x;
      cacheY = p.y;
      cacheZ = p.z;
      pending.length = 0;
      for (const r of rooms) {
        if (
          p.y > r.y - 0.8 &&
          p.y < r.y + r.cap + 0.8 &&
          Math.abs(p.x - r.x) < r.w / 2 + 13 &&
          Math.abs(p.z - r.z) < r.d / 2 + 15
        )
          pending.push(r);
      }
      if (pending.length !== near.length || pending.some((r, i) => r !== near[i])) {
        near.length = 0;
        near.push(...pending);
        if (!meshes) prepare();
        if (labels) labels.visible = near.length > 0;
        for (const key of parts) draw(key);
        return;
      }
    }
    if (changed && near.length) {
      draw('fixedLeaf');
      draw('movingLeaf');
    }
  }
  return refresh;
}

export function createCubicles(k) {
  const rooms = k.washrooms || [];
  const refresh = doorMeshes(k, rooms),
    moving = new Set();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const caster = new T.Raycaster();
  function roomAt(p) {
    for (const r of rooms) {
      if (Math.abs(p.x - r.x) < r.w / 2 && Math.abs(p.z - r.z) < r.d / 2 && inRoomHeight(p, r)) return r;
    }
    return null;
  }
  function target(p) {
    const r = roomAt(p);
    if (!r) return null;
    const u = atU(r, p),
      t = atT(r, p);
    let picked = null,
      score = Infinity;
    const dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw);
    const across=-alongU(r,dx,dz),along=alongT(r,dx,dz);
    for (const door of r.stalls) {
      const delta = door.mid - t;
      if (u < front) {
        if (Math.abs(delta) < door.pitch / 2) return door;
        continue;
      }
      const dist = Math.hypot(u - front, delta);
      if (dist > 2.07) continue;
      const aim = (across * (u - front) + along * delta) / Math.max(dist, 0.01);
      if (aim < -0.18 && dist > 0.77) continue;
      const rank = dist - 0.53 * aim;
      if (rank < score) {
        score = rank;
        picked = door;
      }
    }
    return picked;
  }
  function pick(p, camera, x, y) {
    const r = roomAt(p);
    if (!r) return null;
    caster.setFromCamera({ x, y }, camera);
    const ray = caster.ray,
      u = atU(r, p),
      t = atT(r, p);
    let choice = null,
      best = 2.65;
    for (const d of r.stalls) {
      if (u < front && Math.abs(t - d.mid) > d.pitch / 2) continue;
      const h = Math.min(leafHit(ray, d.a, d.b), leafHit(ray, d.b, d.c));
      if (h >= best) continue;
      if (u >= front) {
        // Folded leaves are behind the threshold. The line of sight must
        // cross this specific opening, not an adjacent partition.
        const forward=alongU(r,ray.direction.x,ray.direction.z);
        if(Math.abs(forward)<1e-6)continue;
        const enter=(front-u)/forward;
        if (enter < 0 || Math.abs(t + enter * alongT(r,ray.direction.x,ray.direction.z) - d.mid) > d.gap / 2 + 0.015) continue;
      }
      best = h;
      choice = d;
    }
    return choice;
  }
  function activate(d, p) {
    if (!d || d.room !== roomAt(p)) return false;
    const goal = 1 - d.goal;
    if (inSweep(d, p, goal)) return false;
    d.goal = goal;
    moving.add(d);
    return true;
  }
  function update(p, dt) {
    const changed = moving.size > 0;
    for (const door of moving) {
      const from = door.progress,
        goal = door.goal;
      const travel = Math.min(Math.abs(goal - from), reduced.matches ? 1 : dt / 0.42);
      const steps = Math.max(1, Math.ceil(travel / 0.03));
      for (let i = 1; i <= steps; i++) {
        const prev = door.progress;
        positionDoor(door, from + (Math.sign(goal - from) * travel * i) / steps);
        if (inRoomHeight(p, door.room) && hits(door, p.x, p.z)) {
          // Someone stepped into the sweep. Reverse from the last safe
          // position and leave the passage clear of the moving player.
          positionDoor(door, prev);
          door.goal = 1 - goal;
          break;
        }
      }
      if (Math.abs(door.progress - door.goal) < 1e-6) {
        positionDoor(door, door.goal);
        moving.delete(door);
      }
    }
    refresh(p, changed);
  }
  return {
    update,
    target,
    activate,
    pick,
    get animating() {
      return moving.size > 0;
    },
  };
}
