import { capture, release, touchGuard } from './touch-guard.js';
import { reachedBridge, returnPose } from '../streets/street-memory.js';
import { steering } from './view-stick.js';
import { GATE, gateHeight } from '../grounds/south-grade.mjs';
import { level, onBridge, withinBounds, inYiReturn, minDeck } from '../grounds/terrain.js';
import { clamp, PI } from './kit.js';
const $ = (id) => document.getElementById(id);
const EYE = 1.69;
// Eye coordinates are always in world metres. A jump is an impulse, not
// a velocity applied each frame that Space is held.
const GRAVITY = 9.81,
  LAUNCH = 3.18,
  TERMINAL = 24,
  MAX_STEP = 0.31;
export function movement(
  walls,
  active,
  step,
  changed = () => {},
  land = () => {},
  traffic = null,
  bump = () => {},
  takeoff = () => {},
  onTap = () => false,
  memory = {},
) {
  const p = { x: 0, y: 2, z: 117, yaw: 0, pitch: 0.2 };
  const directionKeys = new Map(
    [...document.querySelectorAll('#walkKeys kbd')].map(el => ['Key'+el.textContent, el])
  );
  const shiftHint = $('runKeys');
  function lightKey(code) {
    if (code === 'ShiftLeft' || code === 'ShiftRight')
      shiftHint?.toggleAttribute('data-held', keys.has('ShiftLeft') || keys.has('ShiftRight'));
    directionKeys.get(code)?.toggleAttribute('data-held', keys.has(code));
  }
  function releaseKeys() {
    keys.clear();
    for (const el of directionKeys.values()) el.removeAttribute('data-held');
    shiftHint?.removeAttribute('data-held');
  }
  let running = false, steer = true;
  let lastTap = null;
  const keys = new Set(),
    drag = { id: null, x: 0, y: 0 },
    joystick = { id: null, x: 0, y: 0 },
    steeringInput = steering(),
    resets = [];
  let photoHold = false,
    flying = false,
    airborne = false,
    velocity = 0,
    previousMode = '',
    impact = 0,
    autoLook = true,
    basePitch = 0,
    up = 0,
    down = 0,
    distance = 0,
    walked = 0,
    bob = 0,
    clearance = 0;
  // This is visit-local state. Map jumps and guided walks do not consume
  // the first two warnings or the one memory at the top of a footbridge.
  let contacts = 0, returning = null, crossedBridge = false;
  const approach = { south:true, x:0 };
  const road = z => z >= 109.3 && z <= 124.08;
  function finishReturn() {
    const pose = returning.pose;
    returning = null;
    place(pose, null, true);
    memory.returned?.(contacts);
  }
  function contact(hit) {
    contacts = Math.min(3, contacts + 1);
    const pose = returnPose(contacts, approach, p, limits);
    returning = { pose, wait: .125 };
    // Clear the walking thumb and any held key before the next substep.
    reset(true);
    impact = bob = velocity = 0;
    airborne = false;
    broadcast();
    bump({ ...hit, count:contacts });
    if (reduced) finishReturn();
  }
  const main = $('main'),
    handle = $('move');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const touchScreen = matchMedia('(pointer:coarse)').matches;
  const downkeys = new Set([
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'Space',
    'KeyC',
    'ShiftLeft',
    'ShiftRight',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'KeyQ',
    'KeyE',
  ]);
  // 8 m cells keep stair, corridor and desk collisions local. Horizontal
  // decks can be above or below the visitor at the same map coordinate.
  const cells = new Map();
  const cell = (x, z) => Math.floor(x / 8) * 512 + Math.floor(z / 8);
  for (const v of [...walls, ...(walls.decks || [])]) {
    const mx = v.w / 2 + 0.34,
      mz = v.d / 2 + 0.34;
    for (let xx = Math.floor((v.x - mx) / 8); xx <= Math.floor((v.x + mx) / 8); xx++)
      for (let zz = Math.floor((v.z - mz) / 8); zz <= Math.floor((v.z + mz) / 8); zz++) {
        const key = xx * 512 + zz;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(v);
      }
  }
  const empty = [];
  function indoors(x, z, y) {
    if (y < minDeck(7) && inYiReturn(x, z)) return true;
    return walls.blocks?.some(
      (a) =>
        y < a.y + a.height &&
        ((Math.abs(x - a.x) < a.w / 2 && Math.abs(z - a.z) < a.d / 2) ||
          a.returns?.some(r=>Math.abs(x-r.x)<=r.w/2 && Math.abs(z-r.z)<=r.d/2) ||
          (a.annex && Math.abs(x-a.annex.x)<a.annex.w/2 && Math.abs(z-a.annex.z)<a.annex.d/2)),
    );
  }
  function limits(x, z, y, flyingNow = flying) {
    if (!withinBounds(x, z)) return null;
    let floor = level(x, z),
      ceil = 116;
    const deck = onBridge(x, z);
    if (deck !== null) {
      if (y - EYE > deck - 0.39) floor = Math.max(floor, deck);
      else if (y < deck - 0.84) ceil = deck - 0.85;
      else return null;
    }
    for (let v of cells.get(cell(x, z)) || empty) {
      if (v.disabled) continue;
      if (v.bottom === undefined) {
        if (Math.abs(x - v.x) > v.w / 2 + 0.003 || Math.abs(z - v.z) > v.d / 2 + 0.003) continue;
        const h = v.y + (v.dx || 0) * (x - v.x) + (v.dz || 0) * (z - v.z);
        if (h <= y - EYE + 0.29) floor = Math.max(floor, h);
        else if (h >= y + 0.33) ceil = Math.min(ceil, h - 0.37);
        else return null;
        continue;
      }
      // Use the same footprint for falling and horizontal contact. A wider
      // side test than top test can strand a descending player on a corner.
      const pad = v.pad ?? 0.31;
      if (Math.abs(x - v.x) > v.w * 0.5 + pad || Math.abs(z - v.z) > v.d * 0.5 + pad) continue;
      if (v.blocks && !v.blocks(x, z)) continue;
      const top = flyingNow && v.railing ? v.footing : v.top;
      if (top === undefined) continue;
      if (top <= y - EYE + 0.26) {
        floor = Math.max(floor, top + 0.014);
      } else if (v.bottom >= y + 0.14) {
        ceil = Math.min(ceil, v.bottom - 0.19);
      } else return null;
    }
    // The rail runs level between the two flights, even when approached
    // from the shop pavement or while landing from flight.
    if (!flyingNow && z >= GATE.upper.start && z < GATE.lower.end && Math.abs(Math.abs(x) - GATE.railX) < 0.34) {
      const rail = gateHeight(z) + 0.96;
      if (y - EYE + 0.26 < rail) return null;
      floor = Math.max(floor, rail + 0.016);
    }
    return ceil < floor + EYE ? null : { min: floor + EYE, max: ceil };
  }
  function seek(x, z, y) {
    let good = limits(x, z, y);
    if (good) return { x, z, y: clamp(y, good.min, good.max) };
    // A shared viewpoint may predate a newly modelled fixture or land
    // in a closed door. Try the same storey before falling back to ground.
    for (let r = .18; r <= 1.1; r += .18) {
      for (let a = 0; a < 2 * PI; a += PI / 8) {
        const X = x + r * Math.cos(a), Z = z + r * Math.sin(a);
        const q = limits(X, Z, y);
        if (q && Math.abs(q.min - y) < .34) return { x: X, z: Z, y: q.min };
      }
    }
    for (let r = 0.5; r <= 18; r += 0.5)
      for (let a = 0; a < 2 * PI; a += PI / 8) {
        let X = clamp(x + r * Math.cos(a), -221.4, 188.4),
          Z = clamp(z + r * Math.sin(a), -96.6, 269);
        let q = limits(X, Z, level(X, Z) + EYE);
        if (q) return { x: X, z: Z, y: q.min };
      }
    return { x: 0, z: 113, y: EYE - 1.22 };
  }
  function place(pose, exactHeight = null, keepLook = false) {
    if (returning) memory.clear?.();
    returning = null;
    let [x, z, yaw, pitch, lift = 0] = pose;
    if (exactHeight === null && lift > 90 && innerWidth / innerHeight < 0.85) {
      x = -12;
      z = 125;
      lift = 113;
      yaw = 0.105;
      pitch = -0.86;
    }
    if (exactHeight === null && x === -33 && z === 47 && innerWidth / innerHeight < 0.85) {
      x = -49.5;
      z = 48.6;
      pitch = 0.188;
      yaw = 1.288;
    }
    if (
      z === 102.28 ||
      z === 103.1 ||
      z === 131.36 ||
      z === 130.95 ||
      Math.abs(x + 173) < 1.6 ||
      Math.abs(x - 143) < 1.6
    ) {
      const top = onBridge(x, z);
      if (top !== null && lift < 3) lift = top - level(x, z) + 0.035;
    }
    if (exactHeight !== null) lift = exactHeight - level(x, z) - EYE;
    autoLook = exactHeight === null && lift < 10;
    basePitch = pitch;
    flying = lift > 90;
    const dest = seek(x, z, level(x, z) + EYE + lift);
    Object.assign(p, dest, { yaw, pitch });
    clearance = Math.max(0, p.y - (limits(p.x, p.z, p.y)?.min ?? p.y));
    distance = 0;
    walked = 0;
    bob = 0;
    velocity = 0;
    impact = 0;
    // Explicit aerial views remain at their photographic vantage until taken
    // over. Ground-level waypoints never silently switch to flying.
    photoHold = !flying && clearance > 0.031;
    airborne = false;
    approach.south = p.z >= 116.7;
    approach.x = p.x;
    reset(keepLook);
    broadcast();
  }
  function reset(keepLook = false) {
    if (keepLook !== true && document.pointerLockElement === main) document.exitPointerLock?.();
    releaseKeys();
    clearDrag();
    lastTap = null;
    steeringInput.reset();
    for (const clear of resets) clear();
    up = 0;
    down = 0;
  }
  function mode() {
    return flying ? 'flight' : airborne ? (velocity > 0 ? 'rising' : 'falling') : photoHold ? 'view' : 'ground';
  }
  function broadcast() {
    const m = mode();
    if (previousMode !== m) {
      previousMode = m;
      changed(m);
    }
  }
  function clearRailing() {
    const air = limits(p.x,p.z,p.y,true);
    const ground = limits(p.x,p.z,p.y,false);
    if (ground && (!air || ground.min <= air.min+.03)) return true;
    // If the player lands in a railing, favour the adjacent deck over a
    // drop into the yard. Never snap to a remote ground-level spawn.
    let best = null, score = Infinity;
    for (let r=.1; r<=1.4; r+=.1) {
      for (let j=0; j<16; j++) {
        const a=j*PI/8, x=p.x+r*Math.cos(a), z=p.z+r*Math.sin(a);
        const q=limits(x,z,p.y,false);
        if (!q || q.max<p.y || q.min>p.y+.06) continue;
        const open=limits(x,z,p.y,true);
        if (!open || q.min>open.min+.03) continue;
        // A narrow exterior cornice can be just as level as the
        // corridor. Prefer the interior when both sides support a foot.
        const cost = r + Math.min(2,Math.max(0,p.y-q.min)) + (indoors(x,z,p.y) ? 0 : .65);
        if (cost<score) {score=cost;best={x,z};}
      }
      if (score <= r+.09) break;
    }
    if (!best) return false;
    p.x=best.x; p.z=best.z;
    return true;
  }
  function setFlight(value) {
    if (returning || value === flying) return;
    if (!value && !clearRailing()) return;
    flying = value;
    photoHold = false;
    up = down = 0;
    keys.delete('Space');
    keys.delete('KeyC');
    velocity = 0;
    impact = 0;
    bob = 0;
    const l = limits(p.x, p.z, p.y);
    clearance = l ? Math.max(0, p.y - l.min) : 0;
    airborne = !flying && clearance > 0.001;
    if (flying && autoLook) basePitch = p.pitch;
    broadcast();
  }
  function hop() {
    if (!active() || returning || airborne || flying) return false;
    const l = limits(p.x, p.z, p.y);
    if (!l) return false;
    const off = p.y - l.min;
    photoHold = false;
    // Deliberately elevated camera bookmarks return to the floor on takeover.
    if (off > 0.55) {
      airborne = true;
      velocity = 0;
      broadcast();
      return false;
    }
    if (l.max - p.y < 0.012) return false;
    airborne = true;
    velocity = LAUNCH;
    takeoff();
    bob = 0;
    impact = 0;
    distance = 0;
    broadcast();
    return true;
  }
  function kd(e) {
    if (!downkeys.has(e.code) || e.metaKey || e.ctrlKey || e.altKey) return false;
    if (active()) {
      e.preventDefault();
      // Native key repeat can continue until keyup after a reset.
      if (returning || (e.repeat && !keys.has(e.code))) return true;
      if (e.code === 'Space' && !flying && !e.repeat && !keys.has('Space')) hop();
      keys.add(e.code);
      if (!e.repeat) lightKey(e.code);
    }
    return true;
  }
  window.addEventListener('keyup', (e) => {
    if (keys.delete(e.code)) lightKey(e.code);
  });
  window.addEventListener('blur', reset);
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', reset);
  window.addEventListener('orientationchange', reset);
  document.addEventListener('visibilitychange', reset);
  // Direct navigation is optional. Drag as before, hold right mouse to
  // aim, or capture the mouse for continuous turns without a screen edge.
  let sensitivity = 1, viewChanged=false;
  function look(dx, dy, k) {
    if (!active() || returning || !Number.isFinite(dx + dy) || !(dx || dy)) return;
    viewChanged=true;
    if (Math.abs(dy) > 0.5) autoLook = false;
    p.yaw += dx * k * sensitivity;
    p.pitch = clamp(p.pitch - dy * k * sensitivity, -1.474, 1.458);
  }
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === main) look(e.movementX, e.movementY, 0.00252);
  });
  document.addEventListener('pointerlockchange', () => {
    drag.id = null;
    if (document.pointerLockElement !== main) releaseKeys();
  });
  main.oncontextmenu = (e) => {
    if (active()) e.preventDefault();
  };
  const watch = touchGuard(active, reset);
  const clearDrag = watch(main, () => drag.id, () => {
    const id = drag.id;
    drag.id = null;
    lastTap = null;
    release(main,id);
  });
  main.onpointerdown = e => {
    if (!active() || returning || drag.id !== null || document.pointerLockElement === main || ![0, 2].includes(e.button)) return;
    capture(main, e.pointerId);
    drag.id = e.pointerId;
    drag.aim = e.button === 2;
    drag.touch = e.pointerType === 'touch';
    drag.time = e.timeStamp;
    drag.moved = false;
    drag.startX = drag.x = e.clientX;
    drag.startY = drag.y = e.clientY;
    if (drag.touch) steeringInput.reset();
  };
  main.onpointermove = e => {
    if (!active() || drag.id !== e.pointerId || document.pointerLockElement === main) return;
    let x = e.clientX - drag.x, y = e.clientY - drag.y;
    if (drag.touch) {
      if (!drag.moved && Math.hypot(x,y) <= 4) return;
      // Drag the scene under the finger. No momentum, frame clock or
      // synthetic joystick remains active after the finger stops.
      drag.moved = true;
      const amount = -2.04 / Math.max(450, innerWidth);
      if (Math.abs(y) <= .16 * Math.abs(x)) y = 0;
      if (Math.abs(x) <= .10 * Math.abs(y)) x = 0;
      look(x, y * .70, amount);
    } else {
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) drag.moved = true;
      look(x, y, drag.aim ? .00304 : -.00353);
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  main.onlostpointercapture = main.onpointercancel = main.onpointerup = e => {
    if (e.pointerId !== drag.id) return;
    drag.id = null;
    if (!drag.aim && !drag.moved && e.type === 'pointerup' && e.timeStamp - drag.time < 460 &&
        Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 9 && active() && onTap(e)) {
      lastTap = null;
      return;
    }
    const tap = drag.touch && e.type === 'pointerup' && !drag.moved &&
      e.timeStamp - drag.time < 245 && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9;
    if (tap && lastTap && active() && e.timeStamp-lastTap.t < 345 &&
        Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<34) {
      lastTap = null;
      p.pitch = 0;
      autoLook = false;
      viewChanged=true;
      main.dispatchEvent(new Event('recenter'));
    } else lastTap = tap ? {x:e.clientX,y:e.clientY,t:e.timeStamp} : null;
  };
  // The walking thumb and a free-look swipe have independent capture IDs.
  function bindStick(pad, thumb, axis) {
    if (!pad || !thumb) return;
    // Sample geometry once per gesture. An off-centre thumb landing near
    // the hub becomes neutral. The outer ring still reacts on first touch.
    const hud = pad.closest('#hud');
    let cx, cy, width, straight = false, lastDirection = '';
    function apply(e) {
      if (axis.id !== e.pointerId) return;
      const dx = e.clientX - cx, dy = e.clientY - cy;
      const size = Math.hypot(dx,dy);
      const fraction = Math.min(1, size / (width * .32));
      const power = Math.pow(Math.max(0, (fraction - .13)/.87), 1.16);
      let nx = size ? dx/size : 0, ny = size ? dy/size : 0;
      // Hysteresis holds the current heading along a corridor, even
      // through small left/right corrections. Sideways turns stay in place.
      straight = Math.abs(nx) < (straight ? .304 : .234);
      if (straight) { nx=0; ny=Math.sign(ny); }
      else if (Math.abs(ny) < (steer ? .215 : .135)) { ny=0; nx=Math.sign(nx); }
      axis.x = nx * power;
      axis.y = -ny * power;
      const direction = !power ? '' : Math.abs(nx)>Math.abs(ny)
        ? (nx>0 ? 'right':'left') : (ny<0 ? 'up':'down');
      if (direction !== lastDirection) {
        lastDirection = direction;
        pad.dataset.direction = direction;
        hud?.toggleAttribute('data-moving', !!direction);
      }
      const draw = power ? (.06+.94*power)*width*.257 : 0;
      thumb.style.transform = 'translate3d('+(nx*draw)+'px,'+(ny*draw)+'px,0)';
      if (direction) pad.style.setProperty('--heading',Math.atan2(nx,-ny)+'rad');
    }
    const clear = watch(pad, () => axis.id, () => {
      const id = axis.id;
      axis.id = null;
      steeringInput.reset();
      axis.x = axis.y = 0;
      thumb.style.transform = '';
      straight = false;
      lastDirection = '';
      delete pad.dataset.direction;
      hud?.removeAttribute('data-moving');
      pad.style.removeProperty('--heading');
      pad.classList.remove('engaged');
      release(pad, id);
    });
    pad.onpointerdown = e => {
      if (!active() || returning || axis.id !== null || e.button !== 0) return;
      e.preventDefault();
      axis.id = e.pointerId;
      capture(pad, e.pointerId);
      const box = pad.getBoundingClientRect();
      width=Math.max(1,box.width);
      cx=box.left+box.width/2;
      cy=box.top+box.height/2;
      if (Math.hypot(e.clientX-cx, e.clientY-cy) < width*.092) {
        cx=e.clientX;
        cy=e.clientY;
      }
      pad.classList.add('engaged');
      apply(e);
    };
    pad.onpointermove = apply;
    pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => {
      if (e.pointerId === axis.id) clear();
    };
    pad.oncontextmenu = e => e.preventDefault();
    resets.push(clear);
  }
  bindStick(handle, $('stick'), joystick);
  for (let name of ['rise', 'fall']) {
    const btn = $(name);
    let id = null;
    const clear = watch(btn, () => id, () => {
      const previous = id;
      id = null;
      if (name === 'rise') up = 0;
      else down = 0;
      release(btn, previous);
    });
    resets.push(clear);
    btn.onpointerdown = (e) => {
      if (!active() || returning || id !== null) return;
      id = e.pointerId;
      capture(btn, id);
      if (name === 'rise' && !flying) hop();
      else if (flying) name === 'rise' ? (up = 1) : (down = 1);
    };
    btn.onpointerup =
      btn.onpointercancel =
      btn.onlostpointercapture =
        (e) => {
          if (id === e.pointerId) clear();
        };
  }
  // Accessible activation from a keyboard or assistive device has no
  // pointer-down. A real pointer already fired its one impulse above.
  $('rise').onclick = (e) => {
    if (e.detail === 0 && !flying) hop();
  };
  function tick(dt, streetTime = 0) {
    if (!active()) return false;
    if (returning) {
      returning.wait -= dt;
      if (returning.wait <= 0) finishReturn();
      return true;
    }
    // A swipe can change the camera while the visitor stands completely
    // still. Let the renderer consume that input on the next frame.
    const looked = viewChanged;
    viewChanged=false;
    const K = (key) => +keys.has(key);
    let a = (steer ? 0 : joystick.x) + K('KeyD') - K('KeyA'),
      f = joystick.y + K('KeyW') - K('KeyS') + K('ArrowUp') - K('ArrowDown');
    const turning = steer && !(drag.touch && drag.id !== null) ? joystick.x : 0;
    const rot = (K('ArrowRight') - K('ArrowLeft')) * 1.65 * dt +
      steeringInput.turn(turning, dt) * Math.min(1, sensitivity);
    const pitch = (K('KeyE') - K('KeyQ')) * 1.34 * dt;
    const vertical = flying ? clamp(up - down + K('Space') - K('KeyC'), -1, 1) : 0;
    const boost = K('ShiftLeft') || K('ShiftRight') || (running && !flying);
    if (photoHold && (a || f || K('KeyC'))) {
      photoHold = false;
      airborne = true;
      velocity = 0;
    }
    const inBuilding = !flying && indoors(p.x, p.z, p.y);
    const speed = (boost ? 1.87 : 1) * (flying ? 12 + Math.min(clearance * 0.25, 12) : inBuilding ? 2.88 : 4.23);
    if (traffic && !flying && !airborne && !photoHold && p.z >= 97 && p.z <= 138 &&
        p.y < 1.2 && (p.z < 107.27 || p.z > 126.13)) {
      approach.south = p.z > 126.13;
      approach.x = p.x;
    }
    // A stationary visitor is still a possible contact. Freeze both clocks
    // while a modal, a photo transition or a guided route owns the camera.
    const onRoad = !!traffic && !flying && !photoHold && road(p.z) && p.y < 3.63;
    if (!a && !f && !vertical && !rot && !pitch && !airborne && impact === 0 && !onRoad) {
      const settling = bob !== 0;
      bob *= Math.exp(-dt*26);
      if(Math.abs(bob)<.00031)bob=0;
      return looked || settling;
    }
    if (rot) p.yaw += rot;
    if (pitch) {
      autoLook = false;
      p.pitch = clamp(p.pitch + pitch, -1.52, 1.49);
    }
    const dx = (f * Math.sin(p.yaw) + a * Math.cos(p.yaw)) / Math.max(1, Math.hypot(a, f)),
      dz = (a * Math.sin(p.yaw) - f * Math.cos(p.yaw)) / Math.max(1, Math.hypot(a, f));
    // Sample even when horizontal input stops. On low-refresh phones we must
    // still hit a ceiling or the first deck below us, not tunnel through it.
    const n = Math.max(
      1,
      Math.ceil(
        dt * Math.max(onRoad ? 144 : airborne ? 100 : 60, speed / 0.115, Math.abs(velocity) / 0.109),
      ),
    );
    const delta = dt / n;
    const prevX = p.x,
      prevY = p.y,
      prevZ = p.z;
    for (let i = 0; i < n; i++) {
      if (impact) impact = Math.max(0, impact - delta);
      if (traffic && !flying && !photoHold && road(p.z) && p.y < 3.63) {
        const hit = traffic.sweep(
          streetTime + i * delta,
          delta,
          p,
          p.x + dx * speed * delta,
          p.z + dz * speed * delta,
        );
        if (hit) {
          contact(hit);
          return true;
        }
      }
      const x = clamp(p.x + dx * speed * delta, -221.4, 188.4),
        z = clamp(p.z + dz * speed * delta, -96.62, 269);
      const safe = (xx, zz) => {
        const l = limits(xx, zz, p.y);
        if (!l || l.max + 0.001 < p.y) return false;
        // The thin coping beyond the 2F rail is 5 cm above the paving.
        // Flight clears that seam without using the walker's stair snap.
        return l.min - p.y <= (flying ? .07 : airborne ? .029 : MAX_STEP);
      };
      if (x !== p.x && safe(x, p.z)) p.x = x;
      if (z !== p.z && safe(p.x, z)) p.z = z;
      const l = limits(p.x, p.z, p.y);
      if (!l) continue;
      if (flying) {
        p.y = clamp(p.y + (boost ? 19 : 10.4) * delta * vertical, l.min, l.max);
        if (vertical < 0 && p.y <= l.min + 0.002) {
          p.y = l.min;
          setFlight(false);
        }
      } else if (!photoHold) {
        if (!airborne) {
          if (p.y - l.min > MAX_STEP) {
            airborne = true;
            velocity = 0;
          } else p.y = l.min;
        }
        if (airborne) {
          const v2 = Math.max(-TERMINAL, velocity - GRAVITY * delta);
          let y = p.y + (velocity + v2) * 0.5 * delta;
          velocity = v2;
          if (y >= l.max && velocity > 0) {
            y = l.max;
            velocity = 0;
          }
          if (y <= l.min + 0.00001 && velocity <= 0) {
            const v = -velocity;
            y = l.min;
            airborne = false;
            velocity = 0;
            walked = 0;
            distance = 0;
            if (v > 1.65) {
              if (!reduced) impact = 0.164;
              land(Math.min(v, 9), { x: p.x, y, z: p.z });
            }
          }
          p.y = clamp(y, l.min, l.max);
        }
      }
      clearance = Math.max(0, p.y - l.min);
    }
    if (autoLook && ((flying && vertical) || (airborne && p.pitch < -0.45))) {
      const height = clamp((p.y - 1.68) / 32, 0, 1);
      const aim = (flying ? basePitch : 0.054) * (1 - height) - Math.atan2(Math.max(p.y - 7, 0), 78);
      p.pitch += (aim - p.pitch) * (1 - Math.exp(-dt * 6));
    }
    const change = Math.hypot(p.x - prevX, p.z - prevZ);
    bob = 0;
    if (!flying && !airborne && !photoHold && change > 0.001) {
      if (!crossedBridge && !vertical && Math.abs(p.y-prevY)<.04 && reachedBridge(p,prevZ)) {
        crossedBridge = true;
        memory.bridge?.();
      }
      // Advance the foot cycle by actual travel. Running lengthens the
      // stride, and short thumbstick motions produce quiet, shorter steps.
      const effort = clamp(change / Math.max(dt * speed, 0.001), 0, 1);
      const stride =
        (inBuilding ? (boost ? 1.76 : 1.51) : boost ? 2.48 : 2.135) * (0.47 + 0.53 * Math.sqrt(effort));
      const incline = (p.y - prevY) / change;
      const grade = Math.abs(incline) > .20 ? Math.sign(incline) : 0;
      const cycles = change / (stride * (grade ? .83 : 1));
      if (!walked) distance = 0.81;
      distance += cycles;
      walked += cycles;
      if (distance >= 1) {
        distance %= 1;
        step(!!boost, 0.52 + 0.48 * effort, false, p, grade);
      }
      if (!reduced && !touchScreen) bob = Math.sin(walked * PI) * (boost ? 0.017 : 0.011) * (grade ? .42 : 1);
    }
    if (!touchScreen && impact > 0) bob -= 0.019 * Math.sin((PI * impact) / 0.164);
    broadcast();
    return true;
  }
  return {
    tick,
    setStickMode(value) {
      steeringInput.reset();
      steer = value !== 'strafe';
      return steer ? 'turn' : 'strafe';
    },
    setPace(on) {
      running = !!on;
    },
    setSensitivity(k) {
      sensitivity = clamp(k, 0.35, 1.4);
    },
    levelView() {
      viewChanged=true;
      p.pitch = 0;
      autoLook = false;
    },
    kd,
    reset,
    place,
    p,
    limits,
    hop,
    mode,
    setFlight,
    getView: () => ({
      ...p,
      // Feet follow the physical floor, never the camera's walking bob.
      feetY: p.y - EYE,
      motion: mode(),
      y: p.y + bob,
    }),
  };
}
