// Recess is synchronized to the scene clock. Each rally uses the same contact
// positions for both players and the ball. The table has a real bounce on
// the receiver's half and a short second arc back to the receiving paddle.
import * as T from 'three';
const { sin, cos, hypot, atan2, PI } = Math;
const lift = (a, b, d, u) => a + (b - a) * u + 4.905 * d * d * u * (1 - u);
const mix = (a, b, t) => a + (b - a) * t;
const pulse = (v, r) => Math.exp((-v * v) / (r * r));
export const TABLE = { x: 15.92, z: 42.079, top: 1.589, net: 1.745 };
export function pairPlayers(cast, first, second, game, floor, period, offset) {
  const players = [cast[first], cast[second]];
  const pair = { game, period, floor, offset, points: [] };
  for (let i = 0; i < 2; i++) {
    const a = players[i],
      b = players[1 - i],
      table = game === 'table';
    a.game = pair;
    a.end = i;
    a.type = game;
    a.bag = -1;
    a.yaw = table ? (i ? -PI / 2 : PI / 2) : atan2(b.x - a.x, b.z - a.z);
    const reach = table ? 0.548 : 0.548 * a.scale,
      side = table ? -0.19 : 0;
    const height = table ? TABLE.top + 0.245 : floor + 1.19 * a.scale;
    const at = {
      x: a.x + sin(a.yaw) * reach + cos(a.yaw) * side,
      y: height,
      z: a.z + cos(a.yaw) * reach - sin(a.yaw) * side,
    };
    pair.points.push(at);
  }
}
export function rally(group, t) {
  const { points, period, offset, game } = group;
  const whole = (t + offset) / period,
    from = Math.floor(whole) % 2,
    u = whole % 1;
  const p = points[from],
    q = points[1 - from];
  let y,
    f = u;
  if (game === 'table') {
    const hit = 0.684;
    const contactY = TABLE.top + 0.021;
    if (u < hit) {
      y = lift(p.y, contactY, hit * period, u / hit);
      f = (0.705 * u) / hit;
    } else {
      y = lift(contactY, q.y, (1 - hit) * period, (u - hit) / (1 - hit));
      f = 0.705 + (0.295 * (u - hit)) / (1 - hit);
    }
  } else y = lift(p.y, q.y, period, u);
  return { x: mix(p.x, q.x, f), y, z: mix(p.z, q.z, f), from, u };
}
export function playPose(a, t, ground) {
  const pair = a.game,
    b = rally(pair, t);
  const age = a.end === b.from ? b.u : b.u - 1;
  const paddle = pair.game === 'table';
  const contact = pulse(age, paddle ? 0.19 : 0.153);
  const set = pulse(age + 0.167, 0.149);
  const after = pulse(age - 0.124, 0.145);
  const target = pair.points[a.end];
  const facing = atan2(b.y - ground - 1.49 * a.scale, Math.max(0.72, hypot(b.x - a.x, b.z - a.z)));
  const r = 1 / a.scale;
  const hand = paddle
    ? [
        (-0.19 - 0.116 * set + 0.09 * after) * r,
        (target.y - ground - 0.14 + 0.081 * after - 0.066 * set) * r,
        (0.326 + 0.191 * contact + 0.046 * after - 0.092 * set) * r,
      ]
    : [0, 0.812 + 0.258 * contact + 0.122 * after - 0.124 * set, 0.426 + 0.085 * contact];
  return { b, facing, hand, paddle, contact, after, set };
}

// Two-bone IK in the torso frame. Solve a real elbow, use the same transform
// to skin the sleeve and to place the fingers. The pole selects the bend plane.
export function armSolver() {
  const hand = new T.Vector3(),
    pole = new T.Vector3(),
    axisX = new T.Vector3(),
    axisY = new T.Vector3(),
    axisZ = new T.Vector3();
  const shoulder = new T.Vector3(),
    bend = new T.Vector3(),
    inverse = new T.Matrix4(),
    local = new T.Matrix4(),
    p = new T.Vector3();
  const X = new T.Vector3(1, 0, 0),
    scale = new T.Vector3(1, 1, 1);
  const length = 0.272,
    lower = 0.304;
  return (side, target, root, torso, arm, sleeve, turn) => {
    shoulder.set(0.183 * side, 0.436, 0);
    inverse.copy(torso).invert().multiply(root);
    hand.fromArray(target).applyMatrix4(inverse).sub(shoulder);
    const d = T.MathUtils.clamp(hand.length(), 0.07, length + lower - 0.0004);
    hand.normalize();
    pole
      .set(0.38 * side, -1, -0.55)
      .addScaledVector(hand, -pole.dot(hand))
      .normalize();
    const along = (length * length + d * d - lower * lower) / (2 * d);
    const across = Math.sqrt(Math.max(0, length * length - along * along));
    bend.copy(hand).multiplyScalar(along).addScaledVector(pole, across);
    axisY.copy(bend).normalize().negate();
    axisZ.copy(hand).multiplyScalar(d).sub(bend).normalize();
    const cosine = T.MathUtils.clamp(-axisZ.dot(axisY), -1, 1);
    axisZ.addScaledVector(axisY, cosine).normalize();
    axisX.crossVectors(axisY, axisZ).normalize();
    local.makeBasis(axisX, axisY, axisZ).setPosition(shoulder);
    arm.multiplyMatrices(torso, local);
    turn.setFromAxisAngle(X, -Math.acos(cosine));
    local.compose(p.set(0, -length, 0), turn, scale);
    sleeve.multiplyMatrices(arm, local);
  };
}
