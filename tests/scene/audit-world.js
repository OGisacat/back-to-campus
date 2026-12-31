import { MIN_TURN, minDeck } from '../../src/grounds/terrain.js';
// Walk the connected component of the campus on a 16.7 cm grid. Compare
// body and eye samples with opaque world solids, independently of navigation
// blockers. Door leaves and the time-dependent activities are checked below.
import { classroomDoors } from '../../src/rooms/classroom-doors.js';
import { rally, TABLE } from '../../src/people/yard-play.js';
import { world } from '../../src/engine/world.js';
import { level, onBridge } from '../../src/grounds/terrain.js';
import { movement } from '../../src/engine/move.js';
import { spots } from '../../src/ui/spots.js';
import * as T from 'three';
import { routesAtSchool, atTime } from '../../src/people/recess.js';
window.scan = async (step = 0.167, celebration = false, modern = false) => {
  const st = await world(document.querySelector('canvas')),
    k = st.kit;
  k.streetFocus({x:-150,y:.64,z:178});
  st.ceremony(celebration);
  k.setCourt(modern);
  const move = movement(
    k.walls,
    () => true,
    () => {},
  );
  console.log('scene ' + [k.blocks.length, k.rooms.length, k.walls.length, k.walls.decks.length]);
  // Explore connected elevations starting at the outer face of the school.
  const X0 = -222,
    Z0 = -97,
    W = Math.ceil(412 / step),
    H = Math.ceil(368 / step),
    N = W * H;
  const seen = new Uint32Array(N);
  // The long alley adds a narrow corridor, not an entire second campus.
  let cells = new Int32Array(4_000_000), heights = new Float32Array(cells.length);
  const ix = (x, z) => Math.round((z - Z0) / step) * W + Math.round((x - X0) / step);
  const bit = (y) => 1 << Math.max(0, Math.min(30, Math.floor((y + 4) * 0.772)));
  let start = 0,
    end = 0;
  function queue(id, y) {
    let b = bit(y);
    if (seen[id] & b) return;
    seen[id] |= b;
    if(end===cells.length){
      const nextIds=new Int32Array(end+2_000_000),nextY=new Float32Array(nextIds.length);
      nextIds.set(cells);nextY.set(heights);cells=nextIds;heights=nextY;
    }
    cells[end] = id;
    heights[end++] = y;
  }
  queue(ix(0, 102), level(0, 102) + 1.69);
  const shifts = [-1, 1, -W, W];
  let minY = 10,
    maxY = -10,
    falls = [];
  while (start < end) {
    const id = cells[start],
      y = heights[start++];
    minY = Math.min(y, minY);
    maxY = Math.max(y, maxY);
    for (const inc of shifts) {
      const i = id + inc;
      const x = X0 + (i % W) * step,
        z = Z0 + ((i / W) | 0) * step;
      const l = move.limits(x, z, y);
      if (!l || l.max < y - 0.0001) continue;
      const h = l.min - y;
      if (h > 0.31 || h < -0.31) {
        if (h < -1.25 && falls.length < 3000) falls.push([x, z, y, h]);
        continue;
      }
      queue(i, l.min);
    }
  }
  console.log('reachable ' + start + ' ' + minY + ' ' + maxY);
  function connected(x, z, h) {
    let i = ix(x, z),
      b = bit(h - 0.21) | bit(h) | bit(h + 0.21);
    let best = 1e3;
    for (let n = -2; n <= 2; n++)
      for (let m = -2; m <= 2; m++) {
        let j = i + n * W + m;
        if (seen[j] & b)
          best = Math.min(best, Math.hypot(x - (X0 + (j % W) * step), z - (Z0 + ((j / W) | 0) * step)));
      }
    return best < step * 1.7;
  }
  const spotsErr = [],
    roomErr = [],
    stairErr = [],
    viewErr = [];
  function check(pose, name, errors) {
    const [x, z] = pose;
    move.place(pose);
    const py = move.p.y;
    const h = move.limits(move.p.x, move.p.z, py);
    if (!h || Math.hypot(x - move.p.x, z - move.p.z) > 0.1)
      errors.push([name, 'spawn', pose.slice(0, 5), move.p.x, move.p.z]);
    else if (py - h.min > 0.146) viewErr.push([name, x, z, +(py - h.min).toFixed(2)]);
    else if (!connected(x, z, h.min)) errors.push([name, 'unconnected', x, z, h.min]);
  }
  for (const block of k.blocks)
    for (const row of block.facilities || []) {
      const key = block.key + '-WC-' + row.floor;
      check(row.pose, key, roomErr);
      for (const r of row.rooms) {
        check(r.door, key + '-' + r.name + '-door', roomErr);
        check(r.entry, key + '-' + r.name + '-entry', roomErr);
      }
    }
  for (let d of spots) {
    check(d.pose, d.id, spotsErr);
    if (d.portrait) check(d.portrait, d.id + '-portrait', spotsErr);
  }
  for (let r of k.rooms) for (let t of ['enter', 'door', 'front']) check(r[t], r.id + '-' + t, roomErr);
  for (const room of k.rooms)if(room.signedEntry)check(room.signedEntry,room.id+'-plaque',roomErr);
  for (let b of k.blocks)
    for (let stair of b.stairs)
      for (let [j, pose] of stair.levelPoses.entries())
        check(pose, b.key + '-' + stair.number + '-' + (j + 1), stairErr);
  const cast = routesAtSchool(k),
    hits = new Map();
  for (let f = 0; f < 1200; f++) {
    const t = f * 0.1,
      at = cast.map((a) => atTime(a, t));
    for (let i = 0; i < at.length; i++)
      for (let j = i + 1; j < at.length; j++) {
        const a = at[i],
          b = at[j],
          dx = a.x - b.x,
          dz = a.z - b.z;
        if (Math.abs(dx) + Math.abs(dz) > 1.1 || Math.abs(a.y - b.y) > 0.65) continue;
        const d = Math.hypot(dx, dz);
        if (d > 0.55) continue;
        const key = i + '-' + j,
          prev = hits.get(key);
        if (!prev || prev.d > d) hits.set(key, { i, j, d, x: a.x, z: a.z, t });
      }
  }
  const activityErrors = [],
    doorErrors = [];
  // A closed door shares space with the visitor only while nobody is near it.
  // Drive each real front door from both approaches, including a fast runner.
  const phantom = new T.Scene();
  const simulated = { shapes: k.shapes, doors: k.doors.map((d) => ({ ...d })) };
  const openDoors = classroomDoors(phantom, simulated);
  const probe = new T.Vector3(),
    moving = new T.Matrix4(),
    direction = new T.Vector3(),
    vLocal = new T.Vector3();
  let approaches = 0,
    netChecks = 0;
  // Sweep both sides of the open upper passages and the closed ground
  // gate. The folded grille still blocks the narrow strip at its jamb.
  let grilleApproaches=0;
  const turn=MIN_TURN;
  for(let f=1;f<=5;f++)for(const side of [-1,1])for(const dx of [-.92,0,.92]){
    const y=minDeck(f+1)+1.69;
    for(let d=1.525;d>=-1.6;d-=.13)if(!move.limits(turn.x+dx,turn.z+side*d,y)){
      doorErrors.push({key:'blocked-west-turn',f,dx,side,d});break;
    }
  }
  for(const [index,d] of k.joinFloors.entries()){
    for(const side of [-1,1])
      for(const lift of (index?[0,.24,.48]:[0,.48,1.07]))
        for(const offset of (index?[-.55,-.29,0,.23,.41]:[-.91,-.53,0,.53,.91])){
          grilleApproaches++;
          const h=d.y+1.69+lift, z=d.z+offset;
          if(!!move.limits(d.x,z,h)!==!!index)doorErrors.push({key:'grille-state',index,lift,offset});
          if(lift===0 && !move.limits(d.x+side*.89,z,h))doorErrors.push({key:'link-approach',index,side,z});
        }
    if(index && move.limits(d.x,d.z+.866,d.y+1.69))doorErrors.push({key:'folded-grille',index});
  }
  const leaves = phantom.children[0],
    parts = leaves.count / simulated.doors.length;
  // Every west-lobby door must start open, even when the first frame
  // shows the opposite wing. Keep checking the actual panel matrices.
  const held = simulated.doors.flatMap((d,i) => {
    const lobby = d.id?.startsWith('mn-hall-') ?? false;
    if (lobby !== !!d.alwaysOpen) doorErrors.push({id:d.id, expectedOpen:lobby});
    if (!lobby) return [];
    const panel = new T.Matrix4();
    leaves.getMatrixAt(i*parts, panel);
    const {x, z} = new T.Vector3().setFromMatrixPosition(panel);
    if (d.position !== 1 || Math.abs(z - d.center.z) < 1.15)
      doorErrors.push({id:d.id,initial:'leaf in opening'});
    if (move.limits(x, z, d.center.y + 1.69))
      doorErrors.push({id:d.id,initial:'walk-through leaf'});
    return [{d,i,panel}];
  });
  for(const [x,z,y] of [[-34,-78.46,minDeck(2)],[-45.24,-78.7,minDeck(3)],[-47,-78.7,minDeck(6)],[0,113,0]]){
    probe.set(x,y+1.69,z);
    for(let n=0;n<16;n++)openDoors(probe,1/24);
    for(const {d,i,panel} of held){
      leaves.getMatrixAt(i*parts,moving);
      if(d.position!==1 || !moving.equals(panel))doorErrors.push({id:d.id,closedAt:[x,z,y]});
    }
  }
  for (const [i, d] of simulated.doors.entries())
    for (const side of [1, -1])
      for (const hz of [12, 32, 60]) {
        direction.set(Math.sin(d.yaw) * side, 0, Math.cos(d.yaw) * side);
        if (!d.alwaysOpen) d.position = 0;
        approaches++;
        const delta = 1 / hz;
        for (let z = 3.16; z >= -0.38; z -= delta * 7.54) {
          probe.copy(d.center).addScaledVector(direction, z);
          probe.y += 1.69;
          openDoors(probe, delta);
          leaves.getMatrixAt(i * parts, moving);
          vLocal.copy(probe).applyMatrix4(moving.invert());
          if (Math.abs(vLocal.x) < 0.5 && Math.abs(vLocal.z) < 0.5) {
            doorErrors.push({ id: d.id, side, hz, z });
            break;
          }
          if (Math.abs(z) < 1 && d.position < 0.9999) {
            doorErrors.push({ id: d.id, side, hz, z, open: d.position });
            break;
          }
        }
      }
  // Examine two consecutive rallies in both directions. A table bounce must
  // be in play, and the entire ball has to clear the tape on each net.
  for (const a of cast.filter((a) => a.game && a.end === 0)) {
    const group = a.game,
      table = group.game === 'table';
    for (let j = 0; j < 2000; j++) {
      const b = rally(group, group.period * (j / 1000 + 2) - group.offset);
      const line = table ? b.x - TABLE.x : group.floor < 0.3 ? b.x - 27.895 : b.z + 0.47;
      const course = table ? TABLE.net : group.floor + 2.303;
      const radius = table ? 0.021 : 0.105;
      if (Math.abs(line) < radius) {
        netChecks++;
        if (b.y - radius <= course) activityErrors.push(['net', group.game, j, b.y]);
      }
      if (table) {
        if (b.y < TABLE.top + 0.0208 || Math.abs(b.z - TABLE.z) > 0.75)
          activityErrors.push(['table', j, b.y, b.z]);
        if (j % 1000 === 684 && Math.abs(b.y - TABLE.top - 0.021) > 0.0001)
          activityErrors.push(['bounce', j, b.y]);
      }
    }
  }
  const shapes = new Map(Object.keys(k.shapes).map((name) => [k.shapes[name], name]));
  const matName = new Map(Object.keys(k.mat).map((name) => [k.mat[name], name]));
  // Intersections between actual reachable body/eye positions and opaque,
  // static geometry for which there is no corresponding collision volume.
  const issues = [],
    m = new T.Matrix4(),
    p = new T.Vector3(),
    sz = new T.Vector3(),
    q = new T.Quaternion();
  const inv = new T.Matrix4(),
    v = new T.Vector3(),
    color = new T.Color();
  let count = 0;
  for (const mesh of k.scene.children) {
    if (mesh.name === 'classroomDoors') continue; // dynamic leaves have separate sweep tests
    if (!mesh.visible || !mesh.isInstancedMesh || mesh.material?.transparent || !mesh.count) continue;
    const key = shapes.get(mesh.geometry);
    if (!['box', 'pole', 'cyl'].includes(key)) continue;
    for (let j = 0; j < mesh.count; j++) {
      mesh.getMatrixAt(j, m);
      m.decompose(p, q, sz);
      if (
        p.x < X0 - 15 ||
        p.x > 201 ||
        p.z < Z0 - 8 ||
        p.z > 278 ||
        p.y < -3.1 ||
        p.y > 24 ||
        (Math.max(sz.x, sz.z) < 0.24 && sz.y < 0.52) ||
        Math.min(sz.x, sz.y, sz.z) < 0.04
      )
        continue;
      const e = m.elements;
      const ex = (Math.abs(e[0]) + Math.abs(e[4]) + Math.abs(e[8])) * 0.5,
        ez = (Math.abs(e[2]) + Math.abs(e[6]) + Math.abs(e[10])) * 0.5,
        ey = (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) * 0.5;
      if (ey < 0.064 || ex * ez > 680) continue;
      inv.copy(m).invert();
      let n = 0,
        hitEye = 0,
        first = null;
      for (let a = Math.max(0, Math.ceil((p.x - ex - X0) / step)); a < Math.min(W, (p.x + ex - X0) / step); a++)
        for (
          let b = Math.max(0, Math.ceil((p.z - ez - Z0) / step));
          b < Math.min(H, (p.z + ez - Z0) / step);
          b++
        ) {
          let bits = seen[b * W + a];
          if (!bits) continue;
          const x = X0 + a * step,
            z = Z0 + b * step;
          while (bits) {
            let flag = bits & -bits;
            bits -= flag;
            const eye = (31 - Math.clz32(flag) + 0.5) / 0.772 - 4;
            if (p.y + ey < eye - 2.18 || p.y - ey > eye + 0.76) continue;
            const guess = eye + 0.246;
            const l = move.limits(x, z, guess);
            if (!l || Math.abs(l.min - eye) > 0.692 || !(bit(l.min) & flag)) continue;
            let hit = false;
            for (const h of [0, -0.455, -1.136]) {
              v.set(x, l.min + h, z).applyMatrix4(inv);
              if (Math.abs(v.x) > 0.499 || Math.abs(v.y) > 0.499 || Math.abs(v.z) > 0.499) continue;
              if (key !== 'box' && Math.hypot(v.x, v.z) > 0.5) continue;
              if (!h) hitEye++;
              if (!first || !h) first = [x, z, l.min, h];
              n++;
              hit = true;
              break;
            }
            if (hit) break;
          }
        }
      count++;
      if (n) {
        const a = (t) => t.map((u) => +u.toFixed(2));
        if (mesh.instanceColor) mesh.getColorAt(j, color);
        issues.push({
          key,
          mat: matName.get(mesh.material) || 'custom',
          col: color.getHexString(),
          p: a(p.toArray()),
          sz: a(sz.toArray()),
          n,
          hitEye,
          first: a(first),
        });
      }
    }
  }
  issues.sort((a, b) => b.hitEye - a.hitEye || b.n - a.n);
  console.log('tested ' + count + ' observed ' + issues.length);
  return {
    step,
    approaches,
    doorErrors,
    grilleApproaches,
    netChecks,
    activityErrors,
    total: start,
    minY,
    maxY,
    spots: spotsErr,
    rooms: roomErr,
    stairs: stairErr,
    elevated: viewErr,
    people: [...hits.values()],
    falls,
    errors: issues,
    count,
  };
};
