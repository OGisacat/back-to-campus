import { hardCourt } from '../grounds/court-finish.js';
import { SOUTH, GATE, gateHeight, apronTop, upperTread, upperRise, isLowerStep } from "../grounds/south-grade.mjs";
import { stairPose, stairRoute, treadFoot } from '../engine/stair-gait.js';
import { cutMaterial } from './tailoring.js';
import { pairPlayers, playPose, armSolver, TABLE } from './yard-play.js';
import * as T from 'three';
import { makeUniformParts, portraitParts } from './uniform.js';
import { teachers } from './teachers.js';
import { castShadows } from './footlight.js';
import { uploadInstances } from '../engine/static-visibility.js';
import { level, onBridge, routes } from '../grounds/terrain.js';
import { PI, TAU, half, clamp, surface } from '../engine/kit.js';
const { abs, cos, sin, hypot, max, min, sqrt, acos, atan2 } = Math;
const soft = (t) => t * t * (3 - 2 * t);
const height = (x, z, bridge) => (bridge ? onBridge(x, z) : null) ?? level(x, z);
// A handful of passing schoolmates to convey the scale of the building.
// They are invented and are never blockers on the walking routes.
// Smooth the pelvis over the designed grade but plant each sole on a real
// tread. Both inner flights share the landing and step heights in south-grade.mjs.
function sole(x, z, bridge, carpet = false) {
  if (bridge) {
    const top = onBridge(x, z);
    for (const r of routes) {
      if (r.deck || Math.abs(r.z0 - z) > r.width * 0.5) continue;
      const t = (x - r.x0) / (r.x1 - r.x0);
      if (t >= 0 && t < 1) return r.y0 + ((r.y1 - r.y0) * (Math.floor(36 * t) + 0.5)) / 36 + 0.039;
    }
    return (top ?? level(x, z)) + 0.014;
  }
  if (isLowerStep(x,z) && x<=SOUTH.right) {
    const n=Math.round((z-SOUTH.field)/SOUTH.tread);
    return n ? n*SOUTH.landing/SOUTH.lowerCount+.012 : .027;
  }
  if (Math.abs(x) < 8.17 && z >= SOUTH.gateFoot && z < GATE.lower.end) {
    const runner = carpet && abs(x) < 2.34 ? 0.022 : 0;
    if (z >= GATE.upper.start) return gateHeight(z, true) + 0.006 + runner;
    if(z<=SOUTH.gateTop)return SOUTH.hall - upperRise*min(SOUTH.upperCount,1+Math.floor((SOUTH.gateTop-z)/upperTread))+.006+runner;
    return 1.805 + runner * 0.8;
  }
  if (z > 100 || (z > 94 && Math.abs(x) > 8.22)) return level(x, z) + 0.011;
  if (z < -39.4) return level(x, z) + 0.016;
  if (z > 55.4 && z < 69 && x > 16) return 0.057;
  if (x < -5 && z > -30 && z<SOUTH.field) return 0.047;
  if (x > 13 && z < 51 && z > -25) return level(x, z) + 0.052;
  return level(x, z) + 0.019;
}
// A sloped shadow plane cuts through the risers, especially when the
// visitor views the school from below. Project onto the tread tops instead.
function entranceReceivers(carpet) {
  const out = [];
  for (const [start, dir, depth, count] of [
    ...[GATE.upper, GATE.lower].map(f => [f.start, 1, f.run, f.count]),
    [GATE.upper.end, 1, GATE.platformDepth, 1],
    [SOUTH.gateTop,-1,upperTread,SOUTH.upperCount],
  ]) {
    for (let i = 0; i < count; i++) {
      const z = start + dir * (i + 0.5) * depth;
      out.push({ x: 0, z, w: 16.36, d: depth, y: sole(0, z, false, carpet) });
    }
  }
  out.push({ x: 0, z: GATE.hallZ, w: 16.31, d: GATE.hallDepth, y: sole(0, GATE.hallZ, false, carpet) });
  out.push({ x: 0, z: 102.04, w: 16.36, d: 4, y: -1.036 });
  out.push({x:0,z:(SOUTH.gateFoot+apronTop)/2,w:16.36,d:SOUTH.gateFoot-apronTop+.1,y:SOUTH.landing+.022});
  for(let j=0;j<=SOUTH.lowerCount;j++){
    const z=SOUTH.field+j*SOUTH.tread;
    out.push({x:0,z,w:16.36,d:SOUTH.tread,y:sole(0,z,false,false)});
  }
  return out;
}
const entrance = [entranceReceivers(false), entranceReceivers(true)];
const bridgeTreads = routes
  .filter((r) => !r.deck)
  .map((r) => {
    const dx = (r.x1 - r.x0) / 36;
    const patches = Array.from({ length: 36 }, (_, i) => ({
      x: r.x0 + (i + 0.5) * dx,
      z: r.z0,
      w: abs(dx),
      d: r.width - 0.72,
      y: r.y0 + ((r.y1 - r.y0) * (i + 0.5)) / 36 + 0.041,
    }));
    patches.push({ x: r.x0 - 2 * Math.sign(dx), z: r.z0, w: 4, d: r.width, y: r.y0 + 0.015 });
    return { ...r, patches };
  });
function stairSurface(actor, x, z, carpet) {
  if (actor.stairs) return actor.stairs.patches;
  if (actor.bridge)
    return bridgeTreads.find(
      (r) => abs(z - r.z0) < r.width * 0.5 && x > min(r.x0, r.x1) - 0.61 && x < max(r.x0, r.x1) + 0.61,
    )?.patches;
  if (abs(x) < 8.17 && z >= SOUTH.field && z <= 101.04) return entrance[+carpet];
}
export function routesAtSchool(kit) {
  const a = [];
  const add = (x, z, yaw, type = 'talk', bag = -1, female = false, scale = 1, bridge = false) => {
    a.push({ x, z, yaw, type, bag, female, scale, bridge, phase: a.length * 1.813 });
  };
  const pair = (x, z, yaw, dist = 1.174, bags = false) => {
    add(x - sin(yaw) * dist * 0.5, z - cos(yaw) * dist * 0.5, yaw, 'talk', bags ? 1 : -1, true, 0.942);
    add(
      x + sin(yaw) * dist * 0.5,
      z + cos(yaw) * dist * 0.5,
      yaw + PI - 0.168,
      'rest',
      bags ? 0 : -1,
      false,
      1.019,
    );
  };
  const walk = (x, z, tx, tz, delay, bag, scale, female, bridge = false, speed = 1.248) => {
    const yaw = atan2(tx - x, tz - z),
      length = hypot(tx - x, tz - z);
    add(x, z, yaw, 'walk', bag, female, scale, bridge);
    Object.assign(a.at(-1), { length, speed, delay });
  };
  // Sidewalk, open entrance and the inner landing.
  pair(-5.18, 100.293, 1.042, 1.031, true);
  add(10.35, 95.37, -PI + 0.065, 'rest', 2, false, 0.969);
  walk(3.16, 102.72, 3.16, 64.27, 2.16, 0, 0.973, true);
  walk(2.24, 102.72, 2.24, 64.27, 2.42, 1, 1.032, false);
  walk(-39.69, 100.83, -12.58, 100.83, 10.1, 1, 1.03, false);
  walk(-39.69, 99.99, -12.58, 99.99, 10.574, 0, 0.942, true);
  walk(17.39, 99.747, 51.34, 99.747, 33.832, 2, 0.991, true);
  pair(-3.717, 68.111, 0.132, 1.169, true);
  // The old photograph shows a group to the left of the movable goal.
  // Several friends face the photographer between the hoop and the canopy.
  add(-33.726, -66.426, 0.495, 'rest', -1, true, 0.974);
  add(-32.956, -66.706, 0.208, 'rest', -1, false, 1.043);
  add(-32.19, -66.657, -0.157, 'rest', -1, true, 0.941);
  add(-31.457, -66.384, -0.394, 'rest', -1, false, 1.018);
  walk(-42.912, -65.41, -34.993, -65.41, 1.275, -1, 1.047, false, false, 1.147);
  walk(-42.912, -66.678, -34.993, -66.678, 0.696, -1, 0.94, true, false, 1.147);
  // Stay on the shaded lane below the continuous field wall.
  walk(-54.34, -38.473, -25.205, -38.473, 3.93, 2, 0.958, false, false, 1.034);
  add(-30.336, -62.584, -2.997, 'dribble', -1, false, 1.019);
  a[a.length-1].resurfaced = { x: hardCourt.fullX-.196, z: hardCourt.north+6.01 };
  // Walk along the covered entrance, two people at the ping-pong table and
  // a group on the paved strip with a view of the main playing field.
  pair(6.337, 34.39, 0.814, 1.064);
  walk(9.765, -19.78, 9.765, 49.44, 31.51, -1, 1.011, true);
  walk(7.475, -19.78, 7.475, 49.44, 31.789, -1, 0.925, true);
  walk(14.051, 15.946, 31.824, 15.946, 1.803, -1, 0.995, false);
  add(14.059, 42.128, half, 'rest', -1, false, 0.978);
  add(17.79, 42.025, -half, 'talk', -1, false, 0.939);
  pairPlayers(a, a.length - 2, a.length - 1, 'table', 0.8, 0.582, 0.227);
  pair(60.475, 20.701, 0.158, 1.093);
  add(38.688, 7.09, -2.829, 'rest', -1, true, 0.947);
  add(42.628, -6.364, -0.344, 'rest', -1, true, 1.014);
  pairPlayers(a, a.length - 2, a.length - 1, 'volley', 0.84, 1.694, 0.43);
  pair(34.69, 55.986, 1.16, 0.984);
  add(24.712, 63.924, 1.91, 'talk', -1, false, 1.031);
  add(29.64, 60.069, -0.876, 'rest', -1, false, 0.934);
  pairPlayers(a, a.length - 2, a.length - 1, 'volley', 0.04, 1.343, 0.293);
  add(-22.37, 26.55, -PI - 0.341, 'dribble', -1, true, 1.008);
  add(-21.11, 24.367, 0.152, 'rest', -1, false, 0.988);
  add(-38.064, 39.61, 0.343, 'dribble', -1, false, 1.057);
  add(-41.28, 36.565, 0.236, 'talk', -1, false, 0.991);
  walk(-51.65, -8.885, -51.65, 42.941, 11.171, -1, 0.997, false, false, 1.53);
  walk(-50.707, -8.885, -50.707, 42.941, 11.122, -1, 0.967, true, false, 1.53);
  // On the 121 Street bridge. Feet follow the same inclined access path as
  // the player; the surrounding streets are not valid substitutes for a deck.
  walk(-122.83, 101.381, -168.723, 101.381, 5.113, 1, 1.042, false, true, 1.066);
  walk(-122.83, 102.117, -168.723, 102.117, 5.629, 0, 0.971, true, true, 1.066);
  walk(-122.83, 102.872, -168.723, 102.872, 9.713, 2, 0.93, true, true, 1.066);
  walk(-173.784, 104.12, -173.784, 129.12, 6.481, 0, 1.027, false, true);
  walk(-172.945, 104.12, -172.97, 129.12, 6.225, 1, 0.95, true, true);
  // After school, head from the bridge towards the university hotel.
  // Follow the bend instead of crossing a line through the corner shops.
  walk(-148.18, 145.83, -147.44, 172.01, 6.31, 1, 0.952, true, false, 1.13);
  walk(-149.2, 145.86, -148.47, 172.04, 6.46, 0, 1.004, false, false, 1.13);
  walk(-151.78, 201.78, -150.13, 177.33, 17.12, 0, 1.03, false, false, 1.204);
  walk(-154.38, 230.43, -158.79, 258.37, 3.68, 1, 0.961, true, false, 1.161);
  pair(-153.37, 251.9, 0.791, 1.158, true);
  // One pupil per stair, staggered to keep the entrances clear. These
  // flights use the actual coordinates emitted by teaching.js.
  for (const [key, num, start, delay, period, girl] of [
    // Stay on the teaching floors inside the west stair, clear of
    // both door leaves and the bicycle store below the second floor.
    ['mw', 3, 1, 1.09, 0.469, true],
    ['yn', 1, 1, 14.72, 0.455, false],
    ['cc', 1, 0, 3.28, 0.471, false],
    ['cc', 2, 0, 24.51, 0.494, true],
    ['cn', 4, 0, 34.96, 0.485, false],
    ['cs', 3, 1, 2.76, 0.452, true],
  ]) {
    const core = kit?.blocks.find((b) => b.key === key)?.stairs.find((s) => s.number === num);
    if (!core) continue;
    const stairs = stairRoute(core, start);
    const origin = stairs.points[0];
    add(origin.x, origin.z, origin.yaw, 'stairs', girl ? 1 : 0, girl, girl ? 0.961 : 1.024);
    Object.assign(a.at(-1), {
      stairs,
      period,
      delay,
      stairName: key + '-' + num,
      roundTrip: 2 * (stairs.points.length * period + 1.65),
    });
  }
  // A mix of neckerchiefs in the lower-grade courtyards and at the gate.
  // No class, name or likeness from the reference images is encoded here.
  a.forEach((actor, n) => {
    actor.scarf = actor.z < 137 && actor.z > -27 && actor.type !== 'dribble' && [0, 3, 4].includes(n % 7);
    // No fixed year-to-colour assignment is assumed.
    actor.kit = ['blue', 'orange', 'yellow'][Math.floor((n + 1) / 2) % 3];
    if ([1, 2, 7, 11, 17, 23, 33, 39, 42].includes(n) && actor.type !== 'dribble') actor.kit = 'black';
    if (actor.game || actor.type === 'dribble') {
      actor.scarf = false;
      if (actor.kit === 'black') actor.kit = 'orange';
    }
    if (n >= 10 && n <= 13) {
      actor.kit = ['yellow', 'orange', 'blue', 'black'][n - 10];
      actor.photo = n - 9;
    }
    actor.glasses = [1, 5, 10, 15, 18, 29, 36, 41].includes(n);
    actor.lightShoe = n % 3 === 0 || n % 7 === 2;
  });
  return a;
}
export function atTime(a, t, modernCourt = false) {
  if (a.stairs) return stairPose(a, t);
  const { yaw, bridge } = a;
  const { x, z } = modernCourt && a.resurfaced ? a.resurfaced : a;
  if (!a.length) return { x, z, yaw, amp: 0, stride: 0, cycle: 0, y: height(x, z, bridge) };
  const duration = a.length / a.speed,
    rest = 1.24,
    halfCycle = duration + rest;
  const time = (t + a.delay) % (2 * halfCycle),
    elapsed = time % halfCycle;
  const walk = min(duration, elapsed),
    reverse = time >= halfCycle;
  const along = (reverse ? duration - walk : walk) * a.speed;
  const px = x + along * sin(yaw),
    pz = z + along * cos(yaw);
  const turn = soft(clamp((elapsed - duration) / rest, 0, 1));
  const amp = soft(clamp(min(elapsed, duration - elapsed) / 0.32, 0, 1));
  const stride = (bridge ? 0.498 : z > 97 && z < 107 ? 0.423 : x < -42 && z < -30 ? 0.536 : 0.602) * a.scale;
  return {
    x: px,
    z: pz,
    yaw: yaw + (reverse ? 1 : 0) * PI + PI * turn,
    cycle: (TAU * walk * a.speed) / (2 * stride) + a.phase,
    amp,
    stride,
    y: height(px, pz, bridge),
  };
}
function shadow() {
  const map = surface(128, 128, (g, w, h) => {
    const a = g.createRadialGradient(64, 64, 0.1, 64, 64, 64);
    a.addColorStop(0, '#271f21ac');
    a.addColorStop(0.34, '#261e2856');
    a.addColorStop(1, '#2a213000');
    g.fillStyle = a;
    g.fillRect(0, 0, w, h);
  });
  return new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    opacity: 0.69,
    polygonOffset: true,
    polygonOffsetFactor: -1.5,
  });
}
export function recess(scene, kit) {
  const cast = routesAtSchool(kit),
    n = cast.length;
  const group = new T.Group();
  group.name = 'Schoolmates';
  scene.add(group);
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  // Use a short ordered fade at close range to avoid a player seeing the inside
  // of a model. No exact faces, recognisable portraits or student identifiers.
  const fade = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `
    #include <clipping_planes_fragment>
    float visitorDistance=length(vViewPosition);
    if(visitorDistance<.862){
      float mask=fract(52.982*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y));
      if(mask>smoothstep(.38,.862,visitorDistance))discard;
    }`,
    );
  };
  material.onBeforeCompile = fade;
  const clothes = new Map();
  function cloth(geometry) {
    const pivot = geometry.userData.hinge;
    if (pivot)
      geometry.setAttribute(
        'jointTurn',
        new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage),
      );
    if (!clothes.has(pivot)) {
      const m = cutMaterial(pivot),
        compile = m.onBeforeCompile.bind(m);
      m.onBeforeCompile = (s) => {
        compile(s);
        fade(s);
      };
      m.customProgramCacheKey = () => 'cloth-' + (pivot || 0);
      clothes.set(pivot, m);
    }
    return clothes.get(pivot);
  }
  const pools = {};
  const geometry = {
    ...makeUniformParts(),
    ...portraitParts({ jaw: 0, eye: 0, brow: 0, gap: 0, smile: 25, hair: 'tail', tone: 1 }),
  };
  const castLight = castShadows(group, n);
  for (const [key, geo] of Object.entries({ ...geometry, shade: new T.PlaneGeometry(1, 1) })) {
    const m = new T.InstancedMesh(
      geo,
      key === 'shade' ? shadow() : geo.userData.tailored ? cloth(geo) : material,
      key === 'shade' ? n * 4 : key.startsWith('trainer') ? n * 2 : n,
    );
    m.name = key;
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = key !== 'shade';
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    pools[key] = m;
    group.add(m);
  }
  const parts = Object.values(pools);
  const updateTeachers = teachers(group, kit, material, pools.shade.material);
  const matrices = Array.from({ length: 8 }, () => new T.Matrix4());
  const [root, torso, temp, point, thigh, shin, arm, sleeve] = matrices;
  const rot = new T.Euler(),
    q = new T.Quaternion(),
    p0 = new T.Vector3(),
    s0 = new T.Vector3();
  function set(m, parent, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    m.compose(p0.set(x, y, z), q.setFromEuler(rot.set(rx, ry, rz, 'YXZ')), s0.set(sx, sy, sz));
    if (parent) m.premultiply(parent);
    return m;
  }
  const hinge = new T.Quaternion(),
    jointEuler = new T.Euler(),
    reach = armSolver();
  function draw(name, m, turn = null) {
    castLight.part(
      name === 'avatarHead' ? 'head' : name === 'avatarLeft' || name === 'avatarRight' ? 'hand' : name,
      m,
    );
    const pool = pools[name];
    if (turn) turn.toArray(pool.geometry.attributes.jointTurn.array, pool.count * 4);
    pool.setMatrixAt(pool.count++, m);
  }
  let visible = true,
    costume = 'mix',
    portraitModel = null;
  const actorBounds = new T.Sphere();
  const update = (visitor, t, dusk, frustum, afterDark = false) => {
    // All uniforms, feet, shadows and balls share this parent. A render
    // for a night photo must not resurrect anyone, even without the HUD.
    group.visible = visible && !afterDark;
    if (!group.visible) return;
    // A schoolmate's sleeve, shadow and ball are all dynamic. Cull them as
    // a unit, keeping room for long sunset shadows and the entire rally.
    updateTeachers(visitor, t, frustum);
    let changed = false, inFrame = 0;
    for (const actor of cast) {
      const current = atTime(actor, t, kit.modernCourt);
      actorBounds.center.set(current.x, current.y + 0.81, current.z);
      actorBounds.radius = actor.type === 'volley' ? 15.1 : 4.25;
      const inView =
        hypot(current.x - visitor.x, current.z - visitor.z) <= 119 &&
        visitor.y <= current.y + 59 &&
        frustum.intersectsSphere(actorBounds);
      if (!!actor.frame !== inView) changed = true;
      if (inView) inFrame++;
      actor.frame = inView ? current : null;
    }
    castLight.begin(t, dusk, visitor, changed, inFrame);
    for (const pool of parts) pool.count = 0;
    for (const a of cast) {
      if (!a.frame) continue;
      const outfit = costume === 'mix' ? a.kit : costume;
      const formal = outfit === 'black';
      const custom = !!portraitModel && a.photo === 3;
      const female = custom ? portraitModel === 'girl' : a.female;
      const cut = formal && female ? 'blackGirl' : outfit;
      const { x, z, y, yaw, cycle, amp, stride } = a.frame;
      const size = a.scale,
        theta = t * 1.984 + a.phase,
        forward = sin(yaw),
        south = cos(yaw);
      const walk = amp,
        dribble = a.type === 'dribble',
        chat = a.type === 'talk';
      const spin = sin(theta * 0.735);
      const f = (t * 1.19 + a.phase) % 1;
      const bounce = 0.123 + 0.866 * 4 * f * (1 - f);
      const staircase = !!a.stairs;
      const carpet = !!kit?.layers.get('festival')?.visible;
      const patches = stairSurface(a, x, z, carpet);
      const ground = staircase ? y : patches ? y + 0.022 : sole(x, z, a.bridge) + 0.002;
      const play = a.game ? playPose(a, t, ground) : null;
      const slopeX = height(x + 0.5, z, a.bridge) - height(x - 0.5, z, a.bridge);
      const slopeZ = height(x, z + 0.5, a.bridge) - height(x, z - 0.5, a.bridge);
      const sheltered =
        (z > 74.74 && z < GATE.frontZ && abs(x) < 8.28) || (x > 13 && x < 29 && z > -24 && z < 51) || z < -76;
      castLight.start(x, z, ground, slopeX, slopeZ, sheltered || staircase, patches);
      const feet = [];
      let hip = 0.882 - 0.036 * walk * cos(cycle) ** 2 - (dribble ? 0.052 + 0.03 * (1 - bounce) : 0);
      if (play) hip -= play.paddle ? 0.082 + 0.023 * play.set : 0.046 + 0.086 * play.set - 0.023 * play.after;
      for (const s of [-1, 1]) {
        if (staircase) {
          const planted = treadFoot(a, a.frame, s);
          hip = min(hip, planted.ankle + sqrt(max(0, 0.811 ** 2 - planted.zf ** 2)));
          feet.push(planted);
          continue;
        }
        const phase = (cycle / TAU + (s > 0 ? 0.5 : 0)) % 1;
        const scale = stride / size;
        const u = clamp((phase - 0.5) * 2, 0, 1);
        const zf =
          walk * scale * (phase < 0.5 ? 0.5 - phase * 2 : soft(u) - 0.5) +
          (1 - walk) * s * (dribble ? 0.164 : 0.053);
        const xf = s * (0.097 + (a.photo ? 0.029 : 0.057) * (1 - walk) + (dribble || play ? 0.043 : 0));
        const fx = x + size * (xf * south + zf * forward),
          fz = z + size * (zf * south - xf * forward);
        const dz = (sole(fx, fz, a.bridge, carpet) - ground + 0.002) / size;
        let lift = dz;
        if (patches && u > 0 && walk > 0.99) {
          const shift = (u + soft(u)) * stride;
          const prev = sole(fx - shift * forward, fz - shift * south, a.bridge, carpet);
          const next = sole(
            fx + (2 * stride - shift) * forward,
            fz + (2 * stride - shift) * south,
            a.bridge,
            carpet,
          );
          const f = soft(next > prev ? min(1, u * 1.55) : max(0, u * 1.55 - 0.55));
          lift = (prev + (next - prev) * f - ground + 0.002) / size;
        }
        const ankle = 0.077 + lift + walk * (patches ? 0.144 : 0.109) * sin(PI * u);
        hip = min(hip, ankle + sqrt(max(0, 0.812 ** 2 - zf * zf)));
        feet.push({ s, zf, xf, ankle, u, fx, fz, dz, contact: !patches || u < 0.08 || u > 0.92 });
      }
      set(root, null, x, ground, z, 0, yaw, 0, size);
      const forwardLean = play?.paddle
        ? 0.233
        : play
          ? 0.14 + 0.131 * play.set
          : dribble
            ? 0.18
            : walk * (0.047 + (staircase ? max(0, a.frame.grade) * 0.095 : 0)) + 0.006 * spin;
      const sway = 0.026 * walk * sin(cycle) + 0.013 * (1 - walk) * spin;
      set(torso, root, sway, hip, 0, forwardLean, 0.091 * cos(cycle) * walk + 0.044 * spin, -sway);
      draw(custom ? 'avatarBody' : 'under', torso);
      draw('jacket' + cut, torso);
      if (a.scarf) draw('scarf', torso);
      draw(
        custom ? 'avatarHead' : female ? 'tie' : 'head',
        set(
          point,
          torso,
          0,
          0.538,
          0.015,
          play
            ? -forwardLean - clamp(play.facing, -0.41, 0.48)
            : a.photo
              ? -0.078 + 0.02 * spin
              : 0.053 + 0.043 * spin + (dribble ? 0.199 : 0),
          sin(theta * 0.469) * (a.photo || play ? 0.056 : walk ? 0.133 : 0.285),
          0.029 * spin,
        ),
      );
      if (!custom && a.glasses) draw('glasses', point);
      if (a.bag >= 0) draw('bag' + a.bag, torso);
      for (const { s, zf, xf, ankle, u, fx, fz, dz, contact = true, turn: shoeYaw = 0 } of feet) {
        // Two-link inverse kinematics. During the supporting half of a stride
        // the foot stays fixed in world space, including on both inclines.
        const upper = 0.409,
          lower = 0.405,
          dy = hip - ankle,
          d = hypot(dy, zf);
        const axis = atan2(zf, dy);
        const alpha = acos(clamp((upper * upper + d * d - lower * lower) / (2 * d * upper), -1, 1));
        const beta = acos(clamp((lower * lower + d * d - upper * upper) / (2 * d * lower), -1, 1));
        const rx = -axis - alpha;
        set(thigh, root, s * 0.089, hip, 0, rx, 0, (xf - s * 0.089) / max(0.45, d));
        hinge.setFromEuler(jointEuler.set(beta - axis - rx, 0, 0));
        draw('leg' + s + (formal ? cut : ''), thigh, hinge);
        castLight.part('calf', set(shin, thigh, 0, -upper, 0, beta - axis - rx));
        draw(
          a.lightShoe ? 'trainerWhite' : 'trainer',
          set(
            point,
            root,
            xf,
            ankle,
            zf,
            (staircase ? 0.095 : 0.17) * sin(TAU * u) * walk,
            s * 0.079 + shoeYaw,
            0,
          ),
        );
        if (contact)
          draw(
            'shade',
            set(temp, null, fx, ground + dz * size + 0.003, fz, -half, yaw, 0, 0.254, patches ? 0.3 : 0.44, 1),
          );
        let swing =
          -walk * s * (staircase ? 0.26 : 0.437) * cos(cycle) + (1 - walk) * (0.118 + 0.049 * sin(theta + s));
        let elbow = -0.19 - walk * 0.21;
        let spread = 0.147 + 0.025 * cos(theta + s),
          turn = 0;
        if (chat && s === -1) {
          swing = -0.167 - 0.104 * spin;
          elbow = -1.238 + 0.185 * sin(theta * 1.422);
          turn = 0.386;
        }
        let target = null;
        if (dribble && s === 1) target = [0.319, 0.793 + Math.max(0, bounce - 0.652), 0.421];
        else if (play?.paddle && s === -1) target = play.hand;
        else if (play && !play.paddle) target = [s * 0.038, play.hand[1], play.hand[2]];
        else if (a.photo === 1 && s === -1)
          target = [-0.375 - 0.048 * Math.sin(t * 4.12), 1.466 + 0.042 * spin, 0.196];
        else if (a.photo === 3 && s === 1) target = [0.201, 1.331 + 0.015 * spin, 0.213];
        else if (a.photo === 4 && s === 1) target = [0.201, 0.894, 0.132];
        if (target) reach(s, target, root, torso, arm, sleeve, q);
        else {
          set(arm, torso, s * 0.183, 0.436, 0, swing, turn, s * spread);
          set(sleeve, arm, 0, -0.272, 0, elbow, 0, -s * 0.132);
        }
        draw('sleeve' + s + outfit, arm, q);
        const wave = a.photo === 1 && s === -1;
        if (wave || (a.photo === 3 && s === 1)) {
          const wrist = p0.set(0, -0.254, 0).applyMatrix4(sleeve);
          draw(
            wave ? 'wave' : 'peace',
            set(
              point,
              null,
              wrist.x,
              wrist.y,
              wrist.z,
              -0.116,
              yaw,
              wave ? 0.29 * sin(4.12 * t) : -0.106,
              size,
            ),
          );
        } else draw(custom ? (s < 0 ? 'avatarLeft' : 'avatarRight') : 'hand' + s, sleeve);
      }
      if (dribble) {
        draw('ball', set(point, root, 0.318, bounce, 0.421, t * 4.12, theta, 0));
        draw('shade', set(point, root, 0.318, 0.004, 0.421, -half, 0, 0, 0.37, 0.36, 1));
      }
      if (play) {
        const { b, paddle, hand } = play;
        if (paddle)
          draw(
            'paddle',
            set(
              point,
              root,
              hand[0],
              hand[1] + 0.14 / size,
              hand[2],
              0.15 * (play.after - play.set),
              0,
              0.037 * spin,
              1 / size,
            ),
          );
        if (a.end === 0) {
          const radius = paddle ? 0.108 : 0.349;
          draw(paddle ? 'ping' : 'volley', set(point, null, b.x, b.y, b.z, t * 6.34, t * 1.292, t * 0.11));
          draw(
            'shade',
            set(
              point,
              null,
              b.x,
              paddle ? TABLE.top + 0.004 : ground + 0.007,
              b.z,
              -half,
              0,
              0,
              radius,
              radius,
              1,
            ),
          );
        }
      }
      castLight.stop();
      if (patches) continue;
      const angle = 0.71 + dusk * 0.66;
      const gx = -(0.227 + 0.183 * dusk) * 0.8,
        gz = -0.287 + 0.187 * dusk;
      const sy = height(x + gx, z + gz, a.bridge) - y;
      draw(
        'shade',
        set(temp, null, x + gx, ground + 0.003 + sy, z + gz, -half, angle, 0, 0.72, 1.87 + 0.83 * dusk, 1),
      );
    }
    castLight.finish();
    for (const m of parts) {
      m.visible = m.count > 0;
      if (!m.visible) continue;
      uploadInstances(m.instanceMatrix, 0, m.count);
      const turn = m.geometry.attributes.jointTurn;
      if (turn) uploadInstances(turn, 0, m.count);
    }
  };
  return {
    update,
    // The mirror borrows only immutable garment geometry. Personal face
    // parts are separate and are never assigned to background pupils.
    clothing: geometry,
    wear(code, model = null, face = null) {
      portraitModel = face ? model : null;
      if (face)
        for (const [key, geo] of Object.entries(portraitParts(face))) {
          const m = pools[key];
          m.geometry.dispose();
          m.geometry = geo;
        }
      costume = ['yellow', 'orange', 'blue', 'black'].includes(code) ? code : 'mix';
    },
    set(on) {
      visible = on;
      if (!on) group.visible = false;
    },
  };
}
