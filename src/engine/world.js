import { constrained, firstScale, pixelRatio } from './viewport.mjs';
import { mirrorFrame, lobbyMirror } from '../min/lobby-mirror.js';
import { sideDoors } from '../min/side-room.js';
import { recess } from '../people/recess.js';
import { createCubicles } from '../rooms/cubicles.js';
import { classroomDoors } from '../rooms/classroom-doors.js';
import { connectingGallery } from '../min/gallery-gate.js';
import { roomLife } from '../rooms/classroom.js';
import { streetTraffic } from '../streets/traffic.js';
import { anniversary, eventSwitch } from '../grounds/ceremony.js';
import { loadFinishes } from './finish.js';
import { wenhuaStreet } from '../streets/wenhua.js';
import { laneDistance } from '../streets/wenhua-path.mjs';
import { district } from '../grounds/district.js';
import { paperLook } from './effects.js';
import * as T from 'three';
import { makeKit, rand, pick, PI, half, TAU, paintMat, surface, clamp, night } from './kit.js';
import { buildings } from '../grounds/buildings.js';
import { skyKit } from '../grounds/nature.js';
import { grounds } from '../grounds/grounds.js';
import { wenchangX, YARD } from '../grounds/terrain.js';

function surroundings(k) {
  const { mat, box, put, local, scene } = k;
  // Painted repeating window grids keep the surrounding blocks cheap to draw.
  const windowTex = surface(512, 512, (c) => {
    c.fillStyle = '#fbf9f4';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 7; j++) {
        let x = 64 * i,
          y = (512 / 7) * j;
        c.fillStyle = '#ded9cf';
        c.fillRect(x, y, 64, 6);
        c.fillStyle = pick(['#6c8695', '#7c9aaa', '#58788a', '#b1cbdb', '#879398']);
        c.fillRect(x + 12, y + 18, 40, 34);
        c.fillStyle = '#dddcd8';
        c.fillRect(x + 31, y + 18, 2, 34);
        c.fillRect(x + 12, y + 44, 40, 2);
        c.fillRect(x + 6, y + 52, 52, 4);
      }
  });
  const outer = paintMat(windowTex);
  for (let i = -9; i <= 9; i++)
    for (let j = -7; j <= 7; j++) {
      let x = i * 32 + rand(-2, 2),
        z = j * 36 + rand(-3, 3);
      if (Math.abs(i) <= 2 && j >= -3 && j <= 3) continue;
      if (j === 2 || j === 3 || j === 4) continue;
      if (i === -3 && j >= -3 && j < 2) continue;
      let h = rand(9, 23) + (Math.abs(i) > 4 || Math.abs(j) > 5 ? rand(1, 31) : 0);
      let w = rand(15, 28),
        d = rand(12, 23),
        color = pick([0xe9d7b6, 0xb5b9c1, 0xcaa992, 0xd5c6bc, 0xfff9dc]);
      if (i === 0 && j === -5) {
        h = 63;
        w = 23;
        d = 21.7;
        color = 0xf4f2ea;
      }
      if (i === 3 && j === -2) {
        h = 59;
        w = 19;
        d = 21;
        color = 0xe5dfce;
      }
      if (i === 4 && j === -3) {
        h = 54;
        w = 21;
        d = 19;
        color = 0xe8e6de;
      }
      if (i < -3 && j >= -3 && j <= 2) h = Math.min(h, 14.731);
      // Leave the North Yard connector and the angled alley clear.
      if (z > -131 && z < 94 && x < -71) {
        const line = wenchangX(z);
        if (Math.abs(x - line) < 9.66 + w * 0.5) x = line + (x < line ? -1 : 1) * (10.05 + w * 0.5);
        if (x + w * 0.5 > YARD.alleyX && Math.abs(z - YARD.turnZ) < d * 0.5 + 5.55)
          z = YARD.turnZ + (z < YARD.turnZ ? -1 : 1) * (d * 0.5 + 5.9);
      }
      if(z>155 && laneDistance(x,z) < 14+Math.hypot(w,d)*.5)continue;
      let n = Math.ceil(h / 27);
      for (let a = 0; a < n; a++) box(x, -2 + ((a + 0.5) * h) / n, z, w, h / n, d, color, outer, false, false);
      box(x, h - 1.8, z, w + 0.55, 0.52, d + 0.55, 0x7d8d94, mat.base, false, false);
      box(x, h - 0.5, z, w * 0.63, 2.5, d * 0.51, 0xc6c4bc, mat.base, false, false);
    }
  district(k);
}
function motion(k) {
  const { scene } = k;
  const birds = [];
  for (let i = 0; i < 9; i++) {
    const mesh = new T.Mesh(
      new T.BufferGeometry(),
      new T.MeshBasicMaterial({ color: 0x445362, side: T.DoubleSide }),
    );
    mesh.geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [0, 0, -0.19, -0.63, 0.23, 0.22, -0.12, 0, 0.17, 0, 0, -0.19, 0.63, 0.23, 0.22, 0.12, 0, 0.17],
        3,
      ),
    );
    scene.add(mesh);
    birds.push(mesh);
  }
  const count = 195,
    pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) pos.set([rand(-58, 59), rand(0.27, 14), rand(-83, 111)], i * 3);
  const gp = new T.BufferGeometry();
  gp.setAttribute('position', new T.BufferAttribute(pos, 3));
  const petal = surface(32, 32, (ctx) => {
    ctx.fillStyle = '#fff2d3';
    ctx.beginPath();
    ctx.ellipse(16, 16, 6, 14, 0.63, 0, TAU);
    ctx.fill();
  });
  const dust = new T.Points(
    gp,
    new T.PointsMaterial({
      map: petal,
      size: 0.081,
      color: 0xfff1b8,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  return (t, dt) => {
    for (let n = 0; n < birds.length; n++) {
      const a = 0.085 * t + n * 0.058;
      const b = birds[n];
      b.rotation.y = half - a;
      b.position.set(
        (45 + (n % 3) * 4) * Math.sin(a),
        31 + (n % 4) * 1.64 + Math.sin(a * 2.5),
        -25 + (48 + (n % 3) * 3) * Math.cos(a),
      );
      const p = b.geometry.attributes.position;
      p.setY(1, Math.sin(t * 6 + n) * 0.24 + 0.12);
      p.setY(4, p.getY(1));
      p.needsUpdate = true;
    }
    for (let i = 0; i < count; i++) {
      pos[i * 3] += dt * (0.32 + Math.sin(t + 2.54 * i) * 0.55);
      pos[i * 3 + 1] -= dt * (0.24 + 0.14 * Math.sin(t * 2 + i));
      if (pos[i * 3 + 1] < 0) {
        pos[i * 3 + 1] = rand(7, 14);
        pos[i * 3] = rand(-55, 55);
      }
    }
    gp.attributes.position.needsUpdate = true;
  };
}
export async function world(canvas, checkpoint) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: constrained ? 'default' : 'high-performance',
    preserveDrawingBuffer: false,
  });
  await loadFinishes();
  if (checkpoint) await checkpoint(1);
  renderer.shadowMap.enabled = true;
  // The broad mobile projection needs interpolated edges. Raw PCF
  // steps left diagonal patches on the red terrazzo and on white walls.
  const coarse = matchMedia('(pointer:coarse)').matches;
  renderer.shadowMap.type = constrained || coarse ? T.PCFSoftShadowMap : T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(62, 1, .12, 900);
  const weather = skyKit(scene, renderer),
    kit = makeKit(scene);
  buildings(kit);
  if (checkpoint) await checkpoint(2);
  const flag = await grounds(kit, checkpoint);
  kit.porchPlants();
  surroundings(kit);
  anniversary(kit);
  wenhuaStreet(kit);
  kit.greenDesks ??= true;
  connectingGallery(kit);
  mirrorFrame(kit);
  if (checkpoint) await checkpoint(6);
  kit.bake();
  kit.setLayer('cementPits',true);
  const cubicles = createCubicles(kit);
  const ceremony = eventSwitch(scene, renderer, kit);
  ceremony(false);
  const classmates = recess(scene, kit);
  const moveDoors = classroomDoors(scene, kit);
  const updateRooms = roomLife(kit);
  const animate = motion(kit),
    traffic = streetTraffic(scene);
  const mirror=lobbyMirror(kit,renderer,classmates.clothing,coarse);
  const utility=sideDoors(kit);
  let normalFov,
    zoom = 1;
  let viewportW, viewportH, pixels,
    quality = firstScale;
  function resize(scale = quality) {
    quality = scale;
    const w = Math.max(1, innerWidth),
      h = Math.max(1, innerHeight);
    const next=pixelRatio(w,h,devicePixelRatio,coarse,scale);
    if (viewportW===w && viewportH===h && next===pixels) return;
    viewportW=w; viewportH=h; pixels=next;
    renderer.setDrawingBufferSize(w,h,pixels);
    camera.aspect = w / h;
    normalFov = clamp(57 + Math.max(0, 1.34 - w / h) * 25.8, 57, 82);
    camera.fov = normalFov * zoom;
    camera.updateProjectionMatrix();
  }
  resize();
  if (checkpoint) await checkpoint(7);
  const paper = paperLook(renderer);
  function render(p, sec, dt, timeOfDay, poster = false, actorTime = sec, roadTime = sec, blur = 0) {
    // The existing window and shadow materials interpolate from day to
    // sunset. At night those lights stay on while the sky grows cooler.
    const dusk = Math.min(timeOfDay, 1);
    weather.lightTime(timeOfDay, p);
    if (kit.streetFocus(p)) renderer.shadowMap.needsUpdate = true;
    kit.westVehicles(p);
    kit.fieldRoll.refreshDay(p, sec, dusk);
    updateRooms(p, dt);
    kit.minLift.update(p, dt);
    cubicles.update(p, dt);
    utility.update(p,dt);
    camera.position.set(p.x, p.y, p.z);
    // Above the roofs, spend depth precision on the distant buildings
    // instead of on the first few centimetres in front of the lens.
    const near = .12 + clamp((p.y - 30) * .04, 0, 1.88);
    if (camera.near !== near) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    // Moderate lens rise at the matching photograph: keep the horizon
    // steady and reduce convergence on the tall corner windows. Fade this
    // projection smoothly as the visitor walks away or looks elsewhere.
    const fade = (d, r) => {
      const a = 1 - clamp(Math.abs(d) / r, 0, 1);
      return a * a * (3 - 2 * a);
    };
    const weight =
      fade(p.x + 18.362, 5.8) *
      fade(p.z + 55.434, 6.7) *
      fade(p.y - 0.442, 1.8) *
      fade(p.pitch - 0.314, 0.49) *
      fade(Math.sin((p.yaw + 0.518) / 2), 0.83);
    const pitch = p.pitch * (1 - weight * 0.578);
    const rise = weight > 0 ? (Math.tan(p.pitch) - Math.tan(pitch)) * camera.projectionMatrix.elements[5] : 0;
    if (camera.projectionMatrix.elements[9] !== rise) {
      camera.projectionMatrix.elements[9] = rise;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    camera.rotation.set(pitch, -p.yaw, 0, 'YXZ');
    weather.update(camera, sec);
    flag(sec);
    kit.festivalTime(sec);
    kit.updateJubileeSeats(p, dusk, weather.sunVector);
    kit.fenceTime?.(sec);
    animate(sec, dt);
    traffic.draw(roadTime, p);
    const viewChanged = kit.visibility.update(camera, renderer.shadowMap.needsUpdate, viewportH);
    classmates.update(p, actorTime, dusk, kit.visibility.frustum, timeOfDay >= 1.5);
    moveDoors(p, dt, kit.visibility.frustum, viewChanged);
    mirror.update(p,kit.visibility.frustum,timeOfDay,dt);
    paper.draw(scene, camera, poster, timeOfDay < 1.38 ? weather.sunVector : null, dusk, blur);
  }
  function bank(on) {
    kit.setLayer('bank', on);
    renderer.shadowMap.needsUpdate = true;
  }
  return {
    render,
    focusOpening: paper.focus,
    mirror,
    utility,
    cubicles,
    resize,
    lens(factor) {
      if (Math.abs(factor - zoom) < 0.00001) return;
      zoom = factor;
      camera.fov = normalFov * zoom;
      camera.updateProjectionMatrix();
    },
    kit,
    renderer,
    camera,
    ceremony,
    bank,
    traffic,
    schoolmates: classmates.set,
    wear: classmates.wear,
  };
}
