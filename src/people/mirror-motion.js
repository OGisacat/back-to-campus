import * as T from 'three';
import { clamp, PI, TAU } from '../engine/kit.js';
import { cutMaterial } from './tailoring.js';

const size = 1.092, thigh = .409, shin = .405;
const smooth = u => u * u * (3 - 2 * u);
const relax = (a, b, time) => a + (b - a) * -Math.expm1(-time);
const axis = new T.Vector3(1, 0, 0);

function hinge(pivot) {
  const turn = new T.Quaternion();
  return { turn, cloth: cutMaterial(pivot, turn) };
}

// The camera already contains the result of sliding against walls. Use
// that actual displacement for step length, never the held key or joystick.
export function mirrorMotion(model, floor) {
  const chest = new T.Group();
  const joints = [-1, 1].map(() => ({ knee: hinge(-thigh), elbow: hinge(-.272) }));
  let figure, headTurn, px, pz;
  let phase = 0, step = .76, weight = 0, run = 0, side = 0, forward = 1, heading = 0;
  model.scale.setScalar(size);

  function bind(portrait) {
    figure = portrait;
    headTurn = figure.head.rotation.y;
    chest.clear();
    model.add(chest);
    for (const item of [figure.body, figure.jacket, figure.head]) {
      chest.add(item);
      item.position.y -= figure.hip;
    }
    for (const [i, pair] of figure.limbs.entries()) {
      pair.arm.material = joints[i].elbow.cloth;
      pair.leg.material = joints[i].knee.cloth;
      chest.add(pair.arm);
      pair.arm.position.y -= figure.hip;
    }
  }

  function reset() {
    px = pz = undefined;
    weight = phase = run = side = heading = 0;
    forward = 1;
  }

  function advance(p, dt) {
    const dx = p.x - px, dz = p.z - pz, distance = Math.hypot(dx, dz);
    const old = weight;
    if (px === undefined || distance > 1 || (!dt && distance > .001)) {
      reset();
    } else if (dt > 0) {
      const speed = distance / dt;
      const moving = speed > .035 && p.motion !== 'flight' &&
        p.motion !== 'rising' && p.motion !== 'falling';
      weight = relax(weight, moving ? clamp(speed / .94, .22, 1) : 0, dt * (moving ? 28 : 19));
      if (moving) {
        // In model space +Z is the face and -X is the wearer's right.
        const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
        const f = (dx * s - dz * c) / distance;
        const lateral = -(dx * c + dz * s) / distance;
        const turn = old > .05 ? 1 - Math.exp(-dt * 19) : 1;
        forward += (f - forward) * turn;
        side += (lateral - side) * turn;
        // Ease the hips through a sideways step when changing direction.
        const aim = .98 * side * (2 * smooth(clamp((forward + .4) / .46, 0, 1)) - 1);
        heading = relax(heading, aim, dt * 16);
        run = relax(run, clamp((speed - 3) / 2, 0, 1), dt * 16);
        const length = .52 + .163 * Math.min(speed, 5.4);
        step += (length - step) * turn;
        phase = (phase + distance / (step * 2)) % 1;
      } else if (weight < .009) {
        weight = run = phase = side = heading = 0;
        forward = 1;
      }
    }
    px = p.x;
    pz = p.z;
    return old > 0 || weight > 0;
  }

  function pose(p) {
    const feet = Math.max(floor, p.feetY ?? p.y - 1.69);
    const jump = clamp((feet - floor - .045) / .38, 0, 1);
    const angle = phase * TAU;
    const turn = heading * weight;
    const c = Math.cos(turn), s = Math.sin(turn);
    const along = forward * c + side * s, across = side * c - forward * s;
    // During contact the shoe travels backwards at the same rate as
    // the ground in model coordinates. Faster strides shorten contact.
    const stance = Math.min(.541, .413 / step);
    const stride = 2 * step * stance / size;
    const lean = (.053 + .131 * run) * weight * along + jump * .12;
    const sway = .026 * weight * Math.sin(angle);
    const twist = .13 * weight * Math.cos(angle) * along - turn * .44;
    let hip = figure.hip - weight * (.032 + .025 * run + .016 * Math.cos(2 * angle)) - jump * .067;

    // Fold the knee during recovery. During support the shoe moves in
    // the opposite direction to the body. Shorten side steps to prevent
    // the legs crossing when strafing or reversing in front of the mirror.
    for (const pair of figure.limbs) {
      const sign = pair.side;
      const t = (phase + (sign > 0 ? .5 : 0)) % 1;
      const u = clamp((t - stance) / (1 - stance), 0, 1);
      // Match the ground velocity at toe-off and at heel strike.
      const tangent = (1 - stance) / stance;
      const reach = t < stance ? .5 - t / stance :
        smooth(u) - .5 - tangent * u * (1 - u) * (1 - 2 * u);
      const lift = Math.sin(PI * u) ** 2;
      pair.z = weight * reach * stride * along + jump * (sign * .105 - .066);
      pair.x = sign * (.135 - .032 * weight + .146 * weight * Math.abs(across)) +
        weight * reach * Math.min(.403, stride) * across;
      pair.pitch = weight * along * lift * Math.sin(u * TAU) * (.25 + run * .32) + jump * .14;
      pair.y = .078 + lift * weight * (.129 + .113 * run) + jump * (sign > 0 ? .115 : .045);
      pair.armSwing = reach * weight * along;
      const lateral = pair.x - sign * .089;
      const extension = Math.sqrt(Math.max(0, .812 ** 2 - lateral ** 2 - pair.z ** 2));
      hip = Math.min(hip, pair.y + extension);
    }
    model.position.set(p.x, feet, p.z);
    model.rotation.y = PI - p.yaw + turn;
    chest.position.set(sway, hip, 0);
    chest.rotation.set(lean, twist, -sway, 'YXZ');
    figure.head.rotation.set(-lean * .74, headTurn - turn - twist, sway * .64, 'YXZ');

    const blend = Math.min(1, 3 * (weight + jump));
    for (let i = 0; i < 2; i++) {
      const { leg, foot, arm, hand, x, y, z, pitch, armSwing, side: sign } = figure.limbs[i];
      const { knee, elbow } = joints[i];
      const dx = x - sign * .089, dy = hip - y;
      const vertical = Math.hypot(dx, dy), d = Math.hypot(vertical, z);
      const bend = Math.acos(clamp((thigh ** 2 + d ** 2 - shin ** 2) / (2 * d * thigh), -1, 1));
      const flex = Math.acos(clamp((thigh ** 2 + shin ** 2 - d ** 2) / (2 * thigh * shin), -1, 1));
      leg.position.y = hip;
      leg.rotation.set((1 - blend) * sign * .048 - blend * (Math.atan2(z, vertical) + bend), 0,
        (1 - blend) * sign * .058 + blend * Math.atan2(dx, dy), 'ZXY');
      knee.turn.setFromAxisAngle(axis, blend * (PI - flex));
      // Match the cuff to the ankle at every pose, including the last
      // fraction of a step when the standing portrait returns.
      foot.position.set(0, -shin, 0).applyQuaternion(knee.turn);
      foot.position.y -= thigh;
      foot.position.applyQuaternion(leg.quaternion).add(leg.position);
      foot.rotation.set(pitch, sign * .107 + .146 * across * weight, 0, 'YXZ');
      const elbowAngle = -weight * (.29 + .85 * run) - jump * .62;
      const swing = armSwing * (1.13 + .42 * run);
      arm.rotation.set(-.022 + swing - elbowAngle * .43, 0,
        sign * (.13 + .047 * weight + jump * .53) + .133 * side * weight, 'YXZ');
      elbow.turn.setFromAxisAngle(axis, elbowAngle);
      hand.quaternion.copy(elbow.turn);
    }
  }

  return { bind, reset, advance, pose, get moving() { return weight > 0; } };
}
