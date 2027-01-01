import { constrained, recovering, firstScale } from './engine/viewport.mjs';
import { photoSheet } from './sharing/photo-share.js';
import { initShare } from './sharing/share-campus.js';
import { wenhuaWalk } from './walks/wenhua-walk.js';
import { westPose, westPhase, westSeconds, yardWalk } from './walks/west-walk.js';
import { minPose, minPhase, minRoutes, linkWalks, minFloorWalk } from './walks/min-walk.js';
import { parkingPart, atWestMouth, GARAGE, onSeniorCourt } from './grounds/terrain.js';
import { arrivalPose, arrivalPhase, arrivalSeconds } from './walks/arrival-walk.js';
import { intervalPose, intervalSeconds, intervalPhase } from './walks/interval-walk.js';
import { northPose, northSeconds, northPhase } from './walks/north-walk.js';
import { walkSeconds, walkPose } from './walks/class-walk.js';
import { finder } from './ui/finder.js';
import { ritual, schoolBells } from './ui/threshold.js';
import { photoTour } from './ui/tour.js';
import festivalViews from './grounds/festival-views.json';
import { world } from './engine/world.js';
import { renderQuality } from './engine/render-quality.mjs';
import { liftControls } from './ui/lift-panel.js';
import { streetMemory } from './streets/street-memory.js';
import { movement } from './engine/move.js';
import { makeMap } from './ui/map.js';
import { needsOpening } from './shared/entry-mode.mjs';
import { makeFoley, soundWanted, saveSoundPreference } from './engine/effects.js';
import { setIcon, icon } from './ui/icons.js';
import { findSpot, nearby } from './ui/spots.js';
import { clamp } from './engine/kit.js';
import { arrivalInfo, countArrival, onFirstGesture } from './alumni/arrival-count.js';
import { homecoming, warmBoard } from './alumni/homecoming.js';
import { readPose } from './shared/return-data.mjs';
const $ = (id) => document.getElementById(id),
  both = (zh, en) => (english ? en : zh);
const query = new URLSearchParams(location.search),
  reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const english = false;
const daylight = [
  { key: 'day', label: '白昼', icon: 'sun' },
  { key: 'sunset', label: '日落', icon: 'sunset' },
  { key: 'night', label: '夜晚', icon: 'moon' },
];
let clockIndex = Math.max(0, daylight.findIndex(d => d.key === query.get('time')));
let poster = query.get('style') === 'print',
  sound = soundWanted();
let toast,
  ready = false,
  travel = false;
const arena = $('main'),
  dialogs = [...document.querySelectorAll('dialog')];
const active = () => ready && !travel && !dialogs.some((d) => d.open);
for (let e of document.querySelectorAll('[data-icon]')) setIcon(e, e.dataset.icon);
function state(el, ic, label, pressed) {
  setIcon(el, ic);
  el.setAttribute('aria-label', label);
  el.setAttribute('aria-pressed', String(pressed));
}
let isFlying = false;
function motionLabels() {
  const flyText = isFlying ? both('落地', 'Land') : both('飞行', 'Fly');
  $('flight').setAttribute('aria-pressed', String(isFlying));
  $('flight').querySelector('b').textContent = flyText;
  $('airTouch').setAttribute('aria-pressed', String(isFlying));
  $('airTouch').querySelector('span').textContent = flyText;
  setIcon($('airTouch').querySelector('i'), isFlying ? 'land' : 'fly');
  setIcon($('rise').querySelector('i'), isFlying ? 'rise' : 'hop');
  $('rise').querySelector('span').textContent = isFlying ? both('升', 'Up') : both('跳', 'Jump');
  $('rise').setAttribute('aria-label', isFlying ? both('按住上升', 'Hold to ascend') : both('跳跃', 'Jump'));
  $('jumpKey').querySelector('kbd').textContent = isFlying
    ? both('空格 / C', 'Space / C')
    : both('空格', 'Space');
  $('jumpKey').querySelector('b').textContent = isFlying ? both('升降', 'Up / down') : both('跳跃', 'Jump');
  $('runKeys').querySelector('b').textContent = isFlying ? '加速' : '跑步';
  $('fall').hidden = !isFlying;
}
function motion(mode) {
  $('hud').dataset.motion = mode;
  if (isFlying !== (mode === 'flight')) {
    isFlying = mode === 'flight';
    motionLabels();
  }
}
function clockLabel() {
  const scene = daylight[clockIndex], button = $('day');
  const next = daylight[(clockIndex + 1) % daylight.length];
  button.dataset.light = scene.key;
  button.querySelector('span').textContent = scene.label;
  setIcon(button.querySelector('i'), scene.icon);
  button.setAttribute('aria-label', '切换昼夜，当前' + scene.label + '，切换到' + next.label);
  button.title = '切换到' + next.label + '（T）';
}
function labels() {
  motionLabels();
  document.documentElement.lang = english ? 'en' : 'zh-CN';
  document.title = window.__yussMenu?.title() ||
    both(document.querySelector('meta[property="og:title"]').content, 'Back to YUSS · 121 Campus');
  for (let e of document.querySelectorAll('[data-zh]')) {
    let v = both(e.dataset.zh, e.dataset.en);
    if (e.id === 'shareCampus') e.title = v;
    if (e.tagName === 'BUTTON') e.setAttribute('aria-label', v);
    else e.textContent = v;
  }
  const label = both('搜索地点', 'Search places');
  $('query').setAttribute('aria-label', label);
  $('query').placeholder = label;
  $('move').setAttribute('aria-label', both('单摇杆，前后移动，左右转向或横移', 'Single stick to walk, steer or strafe'));
  $('tools').setAttribute('aria-label', both('漫游工具', 'Campus tools'));
  $('main').setAttribute(
    'aria-label',
    both('云大附中一二一校区三维漫游', 'Yunnan University Secondary School · 121 Campus'),
  );
  clockLabel();
  state(
    $('audio'),
    sound ? 'sound' : 'mute',
    sound ? both('关闭音效', 'Sound off') : both('开启音效', 'Sound on'),
    sound,
  );
  $('style').setAttribute('aria-pressed', String(poster));
  if (poster) $('style').setAttribute('aria-label', both('切换为自然风格', 'Natural style'));
  document.body.dataset.style = poster ? 'print' : 'natural';
  let rows = matchMedia('(pointer:coarse)').matches
    ? [
        [both('左摇杆', 'Left stick'), both('移动，轻推慢走，点「跑」加速', 'Move gently, or tap Run')],
        [both('拖动画面', 'Drag scene'), both('环顾四周，双击回正', 'Look around · double tap to level')],
        [both('点「跳」', 'Jump'), both('点击跳起，自动落地', 'Tap to jump and land')],
        [both('飞行 / 落地', 'Fly / Land'), both('飞行时长按箭头升降', 'Hold arrows to fly up or down')],
        [both('点击小地图', 'Mini map'), both('搜索和传送', 'Search and travel')],
        [both('找班级 / 楼层', 'Class / Floors'), both('去教室，找楼梯', 'Rooms and stairs')],
        [both('选座位 / 推拉黑板', 'Seats / Slide board'), both('进教室后可用', 'Inside classrooms')],
        [both('卫生间隔间', 'Stall doors'), both('走近后，点门或开关按钮', 'Tap a door or its button nearby')],
        ['教室班牌','点班牌或下方的屏幕放大查看'],
        ['敏苑电梯','进大厅正面靠右有两部电梯。点一扇梯门或靠近后点「乘电梯」，再选楼层。'],
        ['昼夜按钮', '夜晚自动隐藏同学，白昼和日落保持原设置'],
        [both('画笔图标', 'Brush'), both('切换画风', 'Change style')],
      ]
    : [
        [
          '双击环顾 / Esc',
          '双击画面进入环顾，Esc 退出',
        ],
        [
          both('按住右键 / 滚轮 / 0', 'Right drag / Wheel / 0'),
          both('瞄准方向、拉近拉远、视角回正', 'Aim, zoom, reset view'),
        ],
        ['W A S D  /  ↑ ↓', '行走'],
        ['Shift', '按住跑步，松开恢复行走'],
        [both('拖动  /  ← →  /  Q E', 'Drag / ← → / Q E'), both('转动视角、俯仰', 'Look around')],
        [both('空格', 'Space'), both('单次跳跃，自动落地', 'Jump and land')],
        ['Enter', '对准班牌放大查看，走近隔间开关门'],
        ['X', both('飞行或落地，飞行时空格升、C 降', 'Fly / land. Space up, C down')],
        ['B  /  G  /  M', both('找班级、楼层、课铃', 'Classes, floors, class bells')],
        ['O / Z', both('沿坡去西门、走进敏苑', 'West gate / Min Yuan')],
        ['I / Y / J / K', both('上学、课间、初三、推拉黑板', 'Arrival, break, north, slide board')],
        ['N  /  F  /  P', both('地图、拍照、画风', 'Map, photo, style')],
        ['T / V / U', '切换昼夜、音效、同学'],
        ['H  /  R  /  Esc', both('帮助、回校门、关闭', 'Help, gate, close')],
      ];
  $('guide').innerHTML = rows.map(([a, b]) => '<div><b>' + a + '</b><span>' + b + '</span></div>').join('');
  $('atlas').setAttribute('aria-label', both('校园地图', 'Campus map'));
  $('album').setAttribute('aria-label', both('照片预览', 'Photo preview'));
  $('about').setAttribute('aria-label', both('漫游设置与帮助', 'Settings and help'));
}
function notify(s, duration = 2000) {
  clearTimeout(toast);
  $('notice').classList.remove('arrivalTip');
  $('notice').textContent = s;
  $('notice').classList.add('show');
  toast = setTimeout(() => $('notice').classList.remove('show'), duration);
}
// Count at the opening gesture. Only offer the roll call on the first
// crossing into the yard, never over the arrival, an invite or a tour.
function hideCourtInvitation() {
  const notice=$('notice');
  if(!notice.classList.contains('arrivalTip'))return;
  clearTimeout(toast);
  notice.classList.remove('show','arrivalTip');
  notice.replaceChildren();
}
function courtInvitation(move) {
  const board=$('rankDoor'), notice=$('notice');
  let inside=onSeniorCourt(move.p), enteredAt=null, done=false, visible=false;
  return function update(time, touring) {
    if(done&&!visible)return;
    if(board.dataset.seen){done=true;visible=false;hideCourtInvitation();return;}
    const inYard=onSeniorCourt(move.p);
    const eligible=inYard && !touring && move.mode()!=='flight';
    if (!eligible) {
      enteredAt=null;
      if(visible){visible=false;hideCourtInvitation();}
    } else if(!inside)enteredAt=time;
    inside=inYard;
    if(done){
      visible=visible && notice.classList.contains('arrivalTip');
      return;
    }
    if(enteredAt===null || time-enteredAt<420 || move.mode()!=='ground' ||
        notice.classList.contains('show'))return;
    done=true;
    const {number,total}=arrivalInfo();
    const text=document.createElement('span');
    text.textContent=number && total
      ? both('你是第 '+number.toLocaleString('en-US')+' 位 · 已有 '+total.toLocaleString('en-US')+' 位来过',
          'Visitor #'+number+' · '+total+' visited')
      : both('看看谁回来了','Who’s back?');
    const button=document.createElement('button');
    button.type='button';
    button.textContent=both('查看返校榜 ›','View rankings ›');
    button.onclick=()=>{hideCourtInvitation();board.click();};
    clearTimeout(toast);
    notice.replaceChildren(text,button);
    notice.classList.add('show','arrivalTip');
    visible=true;
    toast=setTimeout(hideCourtInvitation,6900);
  };
}
function closeAll() {
  for (let d of dialogs) if (d.open) d.close();
}
for (let d of dialogs) {
  d.querySelector('[data-close]').onclick = () => d.close();
  d.addEventListener('click', (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  });
}
function fatal(error) {
  console.error(error);
  $('loading').hidden = false;
  $('loading').classList.remove('hide');
  window.campusBoot.fail();
}
async function start() {
  labels();
  initShare(() => english, query);
  warmBoard();
  if (location.protocol === 'file:') $('notes').hidden = true;
  const boot = window.campusBoot;
  boot.phase(1);
  const fonts = Promise.race([
    document.fonts.load('180px Brush').catch(()=>{}),
    new Promise(resolve => setTimeout(resolve, 450)),
  ]);
  if (query.has('tour') || boot.mode==='album') {
    boot.done();
    boot.guard?.settle();
    photoTour(english, query, true);
    return;
  }
  const wake = needsOpening(query, location.pathname, document.documentElement.dataset.invite);
  let stage, foley;
  // Begin reading local recordings while fonts and scenery are being built.
  // Never await storage or the visit counter inside the activation event.
  const bells = schoolBells(
    () => english,
    sound,
    (enabled) => {
      sound = enabled;
      if (foley) foley.set(enabled);
      else saveSoundPreference(enabled);
      labels();
    },
    () => foley?.context,
  );
  function arriving() {
    boot.guard?.arm();
    if (sound) {
      foley?.unlock();
      bells.bell('end', false, true);
    }
    countArrival();
  }
  function galleryOpening(canvas, begin) {
    $('frontHaze').style.backgroundImage = 'url("' + $('scenePhoto').src + '")';
    ritual({ canvas, begin: () => {boot.guard?.settle(); begin();}, lang: () => english, reduced, arriving });
  }
  try {
    const checkpoint = (step) => {
      // Yield between actual construction phases. Network replies, touch
      // handling and the loading plate must not wait for the entire campus.
      boot.phase(step + 1);
      if (step === 1) return fonts;
      if (globalThis.scheduler?.yield) return globalThis.scheduler.yield();
      return new Promise(resolve => setTimeout(resolve, 0));
    };
    stage = await world(arena, checkpoint);
    if (stage.renderer.getContext().isContextLost()) throw Error('Graphics interrupted during startup');
    boot.phase(8);
  } catch (err) {
    const gl=arena.getContext('webgl2');
    if (!gl || gl.isContextLost?.()) {
      boot.done();
      boot.guard?.settle();
      photoTour(english, query, false, wake ? galleryOpening : null);
      return;
    }
    throw err;
  }
  foley = makeFoley(sound, stage.kit);
  $('ambience').value = Math.round(foley.ambience * 100);
  const muteAmbient=$('muteAmbience');
  let restoredLevel=foley.ambience||.35;
  function syncAmbience(){
    const audible=foley.ambience>0;
    if(audible)restoredLevel=foley.ambience;
    $('ambience').value=Math.round(foley.ambience*100);
    $('ambientValue').value=$('ambience').value+'%';
    muteAmbient.querySelector('span').textContent=audible?both('静音','Mute'):both('恢复','Restore');
    muteAmbient.setAttribute('aria-label',audible?both('关闭环境声','Mute ambience'):both('恢复环境声','Restore ambience'));
    setIcon(muteAmbient.querySelector('i'),audible?'mute':'sound');
  }
  $('ambience').oninput=()=>{
    foley.ambience=$('ambience').valueAsNumber/100;
    syncAmbience();
  };
  muteAmbient.onclick=()=>{
    foley.ambience=foley.ambience>0?0:restoredLevel;
    syncAmbience();
  };
  syncAmbience();
  const memory = streetMemory(foley);
  const move = movement(
    stage.kit.walls,
    active,
    foley.step,
    motion,
    foley.land,
    stage.traffic,
    hit => {
      clearTimeout(toast);
      $('notice').classList.remove('show', 'arrivalTip');
      $('notice').replaceChildren();
      memory.contact(hit);
    },
    foley.jump,
    tapScene,
    memory,
  );
  const lift=liftControls(move,jump,()=>guide<0,stage.kit.rooms);
  const stallAction = $('stallAction'), stallText = stallAction.querySelector('span');
  let lastSceneTap = -Infinity;
  // Mobile browsers may dispatch the compatibility click to the modal
  // that opened on pointerup. Never let that same press close it again
  // or activate a button that was not there at pointerdown.
  let fromCanvas = false;
  window.addEventListener('pointerdown', () => { fromCanvas = false; },true);
  for (const panel of [$('plaquePanel'), $('returns'), $('liftPanel')]) {
    panel.addEventListener('click',e=>{
      if (!fromCanvas || !e.detail || performance.now()-lastSceneTap>650) return;
      fromCanvas=false;
      e.preventDefault();
      e.stopImmediatePropagation();
    },true);
  }
  function showDoor() {
    lift.show();
    const d = guide < 0 && stage.cubicles.target(move.p);
    if (stallAction.hidden !== !d) stallAction.hidden = !d;
    if (!d) return;
    const text = both(d.index + ' 号 · ' + (d.goal ? '关门' : '开门'),
      (d.goal ? 'Close' : 'Open') + ' · ' + d.index);
    if (stallText.textContent !== text) {
      stallText.textContent = text;
      stallAction.setAttribute('aria-label', both((d.goal ? '关闭' : '打开') + d.index + ' 号隔间门',
        (d.goal ? 'Close' : 'Open') + ' stall ' + d.index));
    }
  }
  function useDoor(d) {
    if (!d || !active() || guide >= 0) return false;
    if (!stage.cubicles.activate(d, move.p)) {
      notify(both('请让开门口再试', 'Step clear of the doorway'), 1450);
    } else {
      redraw = true;
      showDoor();
    }
    return true;
  }
  function tapScene(e) {
    if (guide >= 0) return false;
    const locked = document.pointerLockElement === arena;
    const box = arena.getBoundingClientRect();
    const x = locked ? 0 : 2 * (e.clientX - box.left) / box.width - 1;
    const y = locked ? 0 : 1 - 2 * (e.clientY - box.top) / box.height;
    if (stage.kit.fieldRoll.hit(stage.camera, x, y)) {
      lastSceneTap = performance.now();
      fromCanvas=true;
      $('rankDoor').click();
      return true;
    }
    if (stage.mirror.hit(move.p, stage.camera, x, y)) {
      lastSceneTap = performance.now();
      fromCanvas = true;
      openBookLink('mirror');
      return true;
    }
    const sideDoor = stage.utility.hit(move.p, stage.camera, x, y);
    if (sideDoor) {
      lastSceneTap = performance.now();
      stage.utility.open(sideDoor);
      redraw = true;
      return true;
    }
    const car = stage.kit.minLift.hit(move.p, stage.camera, x, y);
    if (car) {
      lastSceneTap=performance.now();
      fromCanvas=true;
      lift.open(car);
      return true;
    }
    const sign=rooms.pickSign(stage.camera,x,y);
    if (sign) {
      lastSceneTap=performance.now();
      fromCanvas=true;
      rooms.showSign(sign);
      return true;
    }
    const door = stage.cubicles.pick(move.p, stage.camera, x, y);
    if (!door && performance.now() - lastSceneTap >= 340) return false;
    if (performance.now() - lastSceneTap < 275) return true;
    if (!useDoor(door)) return false;
    lastSceneTap = performance.now();
    return true;
  }
  arena.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || document.pointerLockElement === arena) return;
    let onBoard = false;
    if (!e.buttons && active() && guide < 0) {
      const b = arena.getBoundingClientRect();
      const x=(2*(e.clientX-b.left))/b.width-1, y=1-(2*(e.clientY-b.top))/b.height;
      onBoard = stage.mirror.hit(move.p,stage.camera,x,y) || !!stage.utility.hit(move.p,stage.camera,x,y) ||
        stage.kit.fieldRoll.hit(stage.camera,x,y) || !!stage.kit.minLift.hit(move.p,stage.camera,x,y) || !!rooms.pickSign(stage.camera,x,y);
    }
    arena.classList.toggle('overRoll', onBoard);
  });
  arena.addEventListener('pointerleave', () => arena.classList.remove('overRoll'));
  stallAction.onclick = () => useDoor(stage.cubicles.target(move.p));
  arena.addEventListener('pointerdown', e => {
    if (e.button === 0 && document.pointerLockElement === arena && active()) tapScene(e);
  });
  const volume=$('footLevel'), listen=$('playSteps');
  volume.value = Math.round(foley.footLevel * 100);
  function syncFootControls(){
    $('footValue').value=volume.value+'%';
    listen.disabled = !sound || !foley.footLevel;
    listen.querySelector('span').textContent = !sound ? both('已静音','Muted') : both('试听','Try');
    listen.title= !sound ? both('请先开启顶部音效','Turn sound on in the toolbar')
      : both('试听脚下的地面','Hear the surface underfoot');
  }
  volume.oninput=()=>{
    foley.footLevel=volume.valueAsNumber/100;
    syncFootControls();
  };
  syncFootControls();
  listen.onclick=()=>foley.previewSteps({...move.p});
  $('about').addEventListener('close',foley.cancelPreview);
  const preference = 'yuss121.walk-stick.1';
  function useStick(value, persist) {
    const mode = move.setStickMode(value);
    $('turnMode').setAttribute('aria-pressed', String(mode === 'turn'));
    $('strafeMode').setAttribute('aria-pressed', String(mode === 'strafe'));
    $('turnHint').hidden = mode !== 'turn';
    $('strafeHint').hidden = mode !== 'strafe';
    if (persist) {
      try { localStorage.setItem(preference, mode); } catch {}
    }
  }
  let savedMode = reduced ? 'strafe' : 'turn';
  try { savedMode = localStorage.getItem(preference) || savedMode; } catch {}
  useStick(savedMode, false);
  $('turnMode').onclick = () => useStick('turn', true);
  $('strafeMode').onclick = () => useStick('strafe', true);
  let zoom = 1,
    targetZoom = 1;
  function resetLens(level = false) {
    targetZoom = zoom = 1;
    stage.lens(1);
    move.setSensitivity(1);
    if (level) move.levelView();
  }
  $('resetLens').onclick = () => {
    freeWalk();
    resetLens(true);
  };
  function mouseHelp() {
    if(active() && document.pointerLockElement !== arena)notify('当前无法锁定鼠标，按住右键拖动也能环顾。');
  }
  function mouseLook() {
    if (!active()) return;
    freeWalk();
    if (document.pointerLockElement === arena) {
      document.exitPointerLock();
      return;
    }
    if (!arena.requestPointerLock) return mouseHelp();
    try {
      arena.requestPointerLock()?.catch(mouseHelp);
    } catch {
      mouseHelp();
    }
  }
  $('lookMode').onclick = e => { if(e.detail < 2)mouseLook(); };
  document.addEventListener('pointerlockerror',mouseHelp);
  arena.addEventListener('dblclick', (e) => {
    if (e.button === 0 && document.pointerLockElement !== arena &&
        performance.now() - lastSceneTap > 450 && !matchMedia('(pointer:coarse)').matches) mouseLook();
  });
  const lookHint = '移动鼠标环顾 · 滚轮缩放 · Esc 退出';
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === arena;
    const button=$('lookMode');
    button.setAttribute('aria-pressed', String(locked));
    button.querySelector('i').hidden=locked;
    button.querySelector('kbd').hidden=!locked;
    button.querySelector('b').textContent=locked?'退出环顾':'双击环顾';
    button.title=locked?'按 Esc 退出环顾':'双击校园画面，或点这里开启鼠标环顾';
    $('viewPoint').hidden=!locked;
    if (locked) {
      button.blur();
      notify(lookHint, 2200);
    } else if ($('notice').textContent === lookHint) {
      clearTimeout(toast);
      $('notice').classList.remove('show');
      $('notice').textContent = '';
    }
  });
  arena.addEventListener(
    'wheel',
    (e) => {
      if (!active() || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      freeWalk();
      const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      targetZoom = clamp(targetZoom * Math.exp(clamp(pixels, -155, 155) * 0.00169), 0.488, 1.263);
    },
    { passive: false },
  );
  const pace = (run) => {
    freeWalk();
    move.setPace(run);
    setIcon($('stick'),run?'runPad':'walkPad');
    $('move').dataset.pace=run ? 'run' : 'walk';
    $('paceWalk').setAttribute('aria-pressed', String(!run));
    $('paceRun').setAttribute('aria-pressed', String(run));
  };
  arena.addEventListener('recenter', () => {
    resetLens(true);
    notify(both('视角已回正', 'View levelled'), 1100);
  });
  $('paceWalk').onclick = () => pace(false);
  $('paceRun').onclick = () => pace(true);
  let populated = query.get('life') !== '0';
  let kitMode = ['blue', 'orange', 'yellow', 'black'].includes(query.get('uniform'))
    ? query.get('uniform')
    : 'mix';
  stage.wear?.(kitMode);
  // The user's daytime preference survives nightfall and night-time jumps.
  const syncPeople = () => {
    const night = daylight[clockIndex].key === 'night';
    const button = $('friends'), label = button.querySelector('span');
    stage.schoolmates(populated && !night);
    button.disabled = night;
    button.setAttribute('aria-pressed', String(populated && !night));
    button.title = night ? '夜晚不显示师生，白昼和日落沿用之前的设置' : '显示或隐藏老师和同学（U）';
    label.dataset.zh = night ? '夜间空景' : '显示师生';
    label.textContent = both(label.dataset.zh, night ? 'Quiet night' : 'People');
  };
  const setPeople = (on, announce) => {
    if (clockIndex === 2) return;
    populated = on;
    syncPeople();
    if (announce) notify(on ? both('显示老师和同学', 'People on') : both('空景 · 只看校园', 'Quiet campus'));
  };
  syncPeople();
  $('friends').onclick = () => setPeople(!populated, !$('about').open);
  let redraw=false;
  const surfaceBtn=$('courtEra');
  const alignCourtToggle=()=>{
    const mini=$('mini');
    surfaceBtn.style.top=mini.offsetTop+mini.offsetHeight+7+'px';
  };
  if(typeof ResizeObserver==='function')new ResizeObserver(alignCourtToggle).observe($('mini'));
  function courtyardSurface(newer,remember=true){
    const classroom=ready && rooms.room();
    stage.kit.setCourt(newer);
    if (classroom?.desks?.era) rooms.refreshSeat(classroom);
    stage.renderer.shadowMap.needsUpdate=true;
    if(newer && ready && move.p.z>41 && !move.limits(move.p.x,move.p.z,move.p.y)) {
      // An old viewpoint now inside the stonework goes to the open gate
      // approach. Keep the user's own bearing and leave the steps clear.
      clearObstacle(-3.08,63.64);
    }
    // An era change can bring back a tree well or put a new goalpost
    // under the visitor. Resolve just the overlap, keeping their bearing.
    if (ready && !classroom && move.p.z > -77 && move.p.z < -41 &&
        move.p.x > -45 && move.p.x < 2 && !move.limits(move.p.x,move.p.z,move.p.y)) {
      clearObstacle(move.p.x,move.p.z);
    }
    surfaceBtn.setAttribute('aria-pressed',String(newer));
    surfaceBtn.title=newer?'切回水泥院和敏苑四列八排':'看校训斜墙、红绿球场和敏苑五列六排';
    surfaceBtn.setAttribute('aria-label',surfaceBtn.title);
    $('concreteCourt').setAttribute('aria-pressed',String(!newer));
    $('rubberCourt').setAttribute('aria-pressed',String(newer));
    document.body.dataset.mottoBank=stage.kit.layers.get('mottoBank').visible?'visible':'hidden';
    document.body.dataset.court=newer?'2016':'concrete';
    redraw=true;
    if(remember){
      try {localStorage.setItem('yuss121.court.1',newer?'2016':'concrete')} catch{}
      map.update(true);
      const hint = classroom?.desks?.era
        ? (newer?'2016 年后 · 5 列 6 排 · 60 座':'2016 年前 · 4 列 8 排 · 64 座')
        : (newer?'2016 年后 · 校训斜墙和红绿球场':'2016 年前 · 旧操场和水泥院');
      notify(hint,1750);
    }
  }
  surfaceBtn.onclick=()=>courtyardSurface(!stage.kit.modernCourt);
  $('concreteCourt').onclick=()=>courtyardSurface(false);
  $('rubberCourt').onclick=()=>courtyardSurface(true);
  let choice=query.get('court');
  if(!choice)try{ choice=localStorage.getItem('yuss121.court.1') }catch{}
  courtyardSurface(choice==='2016',false);
  const bank = stage.kit.layers.get('bank');
  let celebration =
    query.get('event') === '1' || (query.get('spot') === 'anniversary' && query.get('event') !== '0');
  function ceremony(on, announce = true) {
    celebration = on;
    stage.ceremony(on);
    showBank(on);
    // Switching modes while standing in a row must not trap the player
    // inside a new seat. Keep the same direction and move into its aisle.
    const p = move.p;
    if (on && ready && !move.limits(p.x, p.z, p.y)) {
      const seat = stage.kit.layers.get('jubileeSeats').walls.find((s) =>
        Math.abs(p.x - s.x) <= s.w / 2 + s.pad && Math.abs(p.z - s.z) <= s.d / 2 + s.pad);
      if (seat) clearObstacle(seat.x + (p.x < seat.x ? -0.45 : 0.45), p.z);
    }
    redraw=true;
    document.body.classList.toggle('festival', on);
    stage.kit.refreshGate();
    $('fest').setAttribute('aria-pressed', String(on));
    $('plain').setAttribute('aria-pressed', String(!on));
    if (announce) notify(on ? both('校庆日 · 欢迎回家', 'Anniversary · Welcome home') : both('平日校园', 'School day'));
  }
  $('fest').onclick = () => ceremony(true);
  $('plain').onclick = () => ceremony(false);
  ceremony(celebration, false);
  const catalog = stage.kit.directory;
  stage.kit.greenDesks = query.get('desk') !== 'wood';
  const walks = {
    ...linkWalks,
    minfloor: minFloorWalk(Number(query.get('floor')),catalog),
    west: { pose: westPose, phase: westPhase, end: westSeconds },
    wenchang: yardWalk,
    wenhua: wenhuaWalk,
    class: {
      end: walkSeconds,
      pose: walkPose,
      phase: (t) =>
        t < 5.8
          ? ['诚苑 · 架空层', 'Arcade']
          : t < 14.6
            ? ['一号楼梯', 'Stair 1']
            : t < 22
              ? ['二楼走廊', 'Second floor']
              : ['回到教室', 'Classroom'],
    },
    arrival: { end: arrivalSeconds, pose: arrivalPose, phase: arrivalPhase },
    break: { end: intervalSeconds, pose: intervalPose, phase: intervalPhase },
    north: { end: northSeconds, pose: northPose, phase: northPhase },
  };
  for (const [name, { offset, end }] of Object.entries(minRoutes)) {
    walks[name] = {
      end: end - offset,
      pose: (t) => minPose(t + offset),
      phase: (t) => minPhase(t + offset),
      offset,
    };
  }
  const runWalk = Object.hasOwn(walks, query.get('walk')) ? query.get('walk') : null;
  const targetRoom = catalog.index.get(Number(query.get('class'))) || catalog.byId.get(query.get('room'));
  const replay = !targetRoom && !runWalk && readPose(query.get('view'));
  const original = runWalk
    ? { pose: walks[runWalk].pose(0) }
    : targetRoom
      ? { pose: query.has('door') ? (targetRoom.signedEntry ?? targetRoom.door) : targetRoom.enter }
      : findSpot(query.get('spot') || query.get('room')) || findSpot('gate');
  // Keep the actual flower bed in the anniversary scene and on its map bookmark.
  function clearObstacle(x, z) {
    const p = move.p, flying = move.mode() === 'flight';
    move.place([x, z, p.yaw, p.pitch], flying ? p.y : null);
    if (flying) move.setFlight(true);
  }
  function showBank(on) {
    if (bank.visible !== on) stage.bank(on);
    if (on && ready) {
      const p = move.p;
      // Either section of the flower bed can appear around a visitor.
      // Leave a visitor on the floor above or in flight where they are.
      const bed = bank.walls.find(w => {
        const pad = w.pad ?? .31;
        return Math.abs(p.x-w.x) <= w.w/2+pad && Math.abs(p.z-w.z) <= w.d/2+pad;
      });
      if (bed && !move.limits(p.x, p.z, p.y)) {
        clearObstacle(p.x, bed.z + bed.d/2 + .65);
      }
    }
    document.body.dataset.flowerBed = bank.visible ? 'visible' : 'hidden';
  }
  if (original.id === 'livingwall' || query.get('bank') === '2019') showBank(true);
  else if (query.get('bank') === '0') showBank(false);
  const rooms = finder({
    kit: stage.kit, move, jump, lang: () => english, notify, bell: bells.bell,
    initialClass: runWalk ? undefined : targetRoom?.code,
    walkFloor(f) {
      walks.minfloor=minFloorWalk(f,catalog);
      guided('minfloor');
    },
  });
  // Narrow screens need more distance to include the braced tree and the
  // complete canopy. Never move a visitor who has already begun walking.
  const atEntrances = (s) => s?.washrooms || s?.id === 'washroom' || s?.id === 'minwc';
  function destination(s) {
    if (s.id==='motto' && stage.kit.modernCourt) {
      // Keep the outer characters clear of the silver railing. A portrait
      // view needs a longer sight line from the east end of the steps.
      const aspect=innerWidth/Math.max(1,innerHeight);
      if (aspect<.75) return [11.6,67.69,-1.154,-.044,.052];
      if (aspect<1.26) return [5.71,66.5,-1.087,-.048,.093];
      return [.15,65.58,-.984,-.054,.058];
    }
    const view = celebration && festivalViews[s.id]?.pose ? festivalViews[s.id] : s;
    if (atEntrances(s) && s.portrait) {
      // Frame the sign below the entrance picker on short phones. Blend
      // into the wider gallery view once there is space beside the HUD.
      const [x, z, yaw, pitch, lift] = s.portrait;
      const aspect = innerWidth / Math.max(1, innerHeight);
      const wide = clamp((aspect - 1.1) / .8, 0, 1) * clamp((innerWidth - 530) / 840, 0, 1);
      const portrait = clamp((1.3 - aspect) / .4, 0, 1);
      const short = clamp((705 - innerHeight) / 1100, 0, .142) * portrait;
      // The walk/run toggle takes the lower left corner on the smallest
      // displays. Leave its space clear as well as the map at top right.
      const inset = clamp((534 - innerHeight) / 54, 0, 1) * .106 * portrait;
      const turn = clamp(wide * (s.pose[2] - yaw), -.29, .29);
      return [x, z, yaw + turn - inset, pitch - .025 * wide + short, lift];
    }
    return view.portrait && innerWidth / innerHeight < 0.8 ? view.portrait : view.pose;
  }
  if (replay) {
    const [x, z, y, yaw, pitch] = replay;
    move.place([x, z, yaw, pitch], y);
    if (rooms.room()?.kind === 'class') {
      if (query.has('seat')) {
        rooms.sit(query.get('seat'));
        Object.assign(move.p, { yaw, pitch });
      }
      if (query.get('board') === 'full') $('chalkSwitch').click();
    }
  } else move.place(destination(original));
  if (
    !replay &&
    original.id === 'classroom' &&
    rooms.room()?.kind === 'class' &&
    query.get('board') !== 'screen'
  ) {
    rooms.room().fullBoard = true;
  }
  if (targetRoom?.kind === 'class' && !runWalk && query.has('seat') && !query.has('door')) {
    rooms.sit(query.get('seat'));
    if (query.get('board') === 'full') $('chalkSwitch').click();
  }
  let dayFactor = clockIndex,
    seconds = 0,
    roadTime = 0,
    t0 = 0,
    lastFrame = 0,
    stopped = false,
    renderScale = firstScale;
  const chooseScale=renderQuality(firstScale,!recovering && (constrained || matchMedia('(pointer:coarse)').matches));
  const showPhoto = photoSheet();
  let focus = targetRoom || runWalk || replay ? null : original,
    base = { ...move.p };
  // Offer a choice only after a floor or map shortcut. The central
  // utility door is not one of the two restroom entrances.
  const washroomNav = $('washroomNav');
  const galleryRooms = (key) => stage.kit.blocks.find(b => b.key === key)?.facilities?.[0]?.rooms;
  const washroomSpots = { minwc: galleryRooms('mn'), washroom: galleryRooms('cn') };
  let shownRooms, roomLanguage;
  function showEntrances(p) {
    const pair = focus?.washrooms || washroomSpots[focus?.id];
    if (!pair || guide >= 0 || Math.hypot(p.x-base.x,p.z-base.z,p.y-base.y)>1.52) {
      if (!washroomNav.hidden) washroomNav.hidden = true;
      return;
    }
    if (shownRooms !== pair || roomLanguage !== english) {
      shownRooms = pair;
      roomLanguage = english;
      washroomNav.setAttribute('aria-label',both('选择卫生间','Choose a restroom'));
      pair.forEach((r,i)=>{
        const button = washroomNav.children[i];
        const en = r.male ? 'Men’s WC' : 'Women’s WC';
        button.dataset.side = r.male ? 'men' : 'women';
        button.textContent = both(r.name, en);
        button.onclick = () => jump({zh:r.name, en, pose:r.inside});
      });
    }
    if (washroomNav.hidden) washroomNav.hidden = false;
  }
  function here() {
    const p = move.p;
    if (
      focus &&
      (Math.hypot(p.x - base.x, p.z - base.z, p.y - base.y) > 4 ||
        Math.abs(p.yaw - base.yaw) > 0.97 ||
        Math.abs(p.pitch - base.pitch) > 0.65)
    )
      focus = null;
    const inside = rooms.update();
    const nearCourt=p.x>=-52 && p.x<13 && p.z>=GARAGE.door-2.3 && p.z<-36.5;
    const nearBend=p.x>=-43 && p.x<12 && p.z>=43 && p.z<83.7;
    const showEra=guide<0 && (((nearCourt||nearBend) && !inside) || !!rooms.room()?.desks?.era);
    if(surfaceBtn.hidden===showEra){
      surfaceBtn.hidden=!showEra;
      alignCourtToggle();
    }
    showEntrances(p);
    showDoor();
    const parking = parkingPart(p);
    const links = $('parkingNav');
    const westMouthView = focus?.id === 'westentry' || atWestMouth(p.x, p.z, p.y);
    const byEntrance = westMouthView || focus?.id !== 'access' && p.x > -31.694 && p.x < -22.514 && p.z > GARAGE.door-.14 && p.z < GARAGE.door+6.746 && p.y < 2.75;
    const hideLinks = guide >= 0 || (!parking && !byEntrance);
    if (links.hidden !== hideLinks) links.hidden = hideLinks;
    if (!links.hidden) {
      const active =
        parking === 'up' || parking === 'cycles' || parking === 'turn' || parking === 'west'
          ? 'racks'
          : parking === 'down' || parking === 'electric'
            ? 'motorbay'
            : '';
      const bikesOnly=parking==='cycles'||parking==='west'||parking==='turn'||parking==='up';
      const secondText=$('goSecond').querySelector('span');
      const stairText=both('去 2 号梯','Stair 2');
      if(secondText.textContent!==stairText)secondText.textContent=stairText;
      for (const btn of links.children) {
        const yes = btn.dataset.go === active;
        if (btn.getAttribute('aria-pressed') !== String(yes)) btn.setAttribute('aria-pressed', String(yes));
        const hidden = (westMouthView && btn.id==='goSecond') || (byEntrance && btn.dataset.go==='bikes') || (btn.id==='goThird'&&!bikesOnly) || (bikesOnly&&btn.dataset.go==='racks');
        if (btn.hidden !== hidden) btn.hidden = hidden;
      }
    }
    if (focus?.id === 'livingwall' && !bank.visible) focus = null;
    if (focus?.id === 'parkstairs' && (parking === 'cycles' || parking === 'turn')) return focus;
    if(westMouthView || (parking && p.x<GARAGE.l && (parking==='up'||parking==='down')))
      return findSpot('westentry');
    if (parking)
      return findSpot(
        { up: 'bikeramp', down: 'motorbay', cycles: 'racks', electric: 'motorbay', turn: 'parkstairs', west: 'westbike' }[parking],
      );
    if (byEntrance && !focus) return findSpot('bikes');
    const place=(focus?.id ? focus : inside) || focus || nearby(p.x, p.z, p.y, bank.visible);
    if(stage.kit.modernCourt && place?.id==='court')return {...place,zh:'初三院子 · 红绿球场',short:'初三院子'};
    return place;
  }
  function scenic(alt = poster) {
    stage.render(
      rooms.view(),
      seconds,
      0,
      dayFactor,
      alt,
      reduced ? 0 : guide >= 0 ? guide : seconds - actorOrigin,
      roadTime,
    );
  }
  let guide = -1,
    walkType = 'class',
    actorOrigin = 0;
  function freeWalk() {
    if (guide < 0) return;
    actorOrigin = seconds - guide;
    guide = -1;
    $('quitWalk').hidden = true;
    document.body.removeAttribute('data-walk');
  }
  function guided(type) {
    memory.clear();
    resetLens();
    clearTimeout(toast);
    $('notice').classList.remove('show');
    walkType = type;
    if (!celebration) showBank(false);
    closeAll();
    rooms.stand();
    move.reset();
    focus = null;
    guide = 0;
    actorOrigin = seconds;
    if (type in minRoutes || type in linkWalks || type === 'minfloor')
      stage.kit.refreshRooms = true;
    $('quitWalk').hidden = false;
    document.body.dataset.walk = walkType;
    startSegment(0);
    scenic();
    map.update(true);
  }
  function startSegment(delta) {
    const old = guide;
    const { end, pose, phase } = walks[walkType];
    const {x:gx,y:gy,z:gz}=move.p;
    guide = Math.min(end, guide + delta);
    move.place(pose(guide));
    if (
      Math.hypot(move.p.x-gx,move.p.z-gz) > delta*.21 &&
      Math.floor(old * 1.83) !== Math.floor(guide * 1.83) &&
      guide < end - 0.46 &&
      !(walkType === 'north' && guide > 16.15 && guide < 18.14) &&
      !(walkType in minRoutes && guide < 1.2 && walkType !== 'tower')
    )
      foley.step(false, .8, false, move.p, Math.abs(move.p.y-gy) > delta*.22 ? Math.sign(move.p.y-gy) : 0);
    const where = both(...phase(guide));
    if ($('walkPhase').textContent !== where) $('walkPhase').textContent = where;
    if (guide >= end) freeWalk();
  }
  $('quitWalk').onclick = freeWalk;
  $('goWalk').onclick = () => guided('class');
  $('goWest').onclick = () => guided('west');
  $('goWenchang').onclick = () => guided('wenchang');
  $('goWenhua').onclick = () => guided('wenhua');
  $('goMin').onclick = () => guided('min');
  $('goSecond').onclick = () => {
    const part = parkingPart(move.p);
    const bike = part==='cycles'||part==='up'||part==='turn'||part==='west';
    guided(bike ? 'cycle' : 'second');
  };
  $('goThird').onclick = () => guided('third');
  $('goTower').onclick = () => guided('tower');
  $('goStaff').onclick = () => guided('staff');
  $('goNorth').onclick = () => guided('north');
  $('goArrival').onclick = () => guided('arrival');
  $('goBreak').onclick = () => {
    guided('break');
    bells.bell('end');
  };
  for (const element of [
    arena,
    $('move'),
    $('rise'),
    $('fall'),
    $('sit'),
    $('seatChoice'),
    $('chalkSwitch'),
  ])
    element.addEventListener('pointerdown', freeWalk, true);
  function jump(s) {
    memory.clear();
    freeWalk();
    resetLens();
    closeAll();
    if (travel) return;
    if (s.id === 'anniversary') ceremony(true, false);
    if (s.id === 'uniform' || s.id === 'playball') setPeople(true, false);
    rooms.stand();

    travel = true;
    move.reset();
    const veil = $('transit');
    const duration = reduced ? 0 : s.ride ? lift.progress(s.ride) : 194;
    if (s.ride) $('hud').inert = true;
    veil.style.opacity = '1';
    setTimeout(
      () => {
        if (s.id === 'livingwall') showBank(true);
        else if (!celebration) showBank(false);
        // Use the same traffic gap as a direct visit to the street.
        // A collision or normal movement never restarts the road.
        if (s.id === 'gate' || s.id === 'traffic') roadTime = 0;
        move.place(destination(s));
        if (s.ride) stage.kit.minLift.arrive(s.ride.to, s.ride.car);
        focus = s.id || s.washrooms ? s : null;
        base = { ...move.p };
        scenic();
        map.update(true);
        if (s.ride) $('hud').inert = false;
        travel = false;
        syncFrames();
        requestAnimationFrame(() => {
          $('liftProgress').hidden = true;
          veil.style.opacity = '0';
        });
        if (!atEntrances(s)) notify(english ? s.en : s.zh, 1550);
      },
      duration,
    );
  }
  function walkTo(x, z, lift = 0) {
    jump({ zh: '已到达选定位置', en: 'Arrived', pose: [x, z, move.p.yaw, 0.09, lift] });
  }
  const map = makeMap(
    stage.kit,
    () => english,
    jump,
    walkTo,
    () => rooms.view(),
    here,
  );
  const openBookLink = homecoming({
    tr: both,
    enterMenu: () => move.reset(),
    onVisitorCount: info => {
      if (stage.kit.fieldRoll.update(info)) redraw = true;
    },
    appearance: (outfit, gender, face, status) => {
      stage.mirror.choose(outfit, gender, face);
      redraw = true;
      if(status)notify(status);
    },
    goToClass: (n) => {
      const room = catalog.index.get(300 + n);
      if (room)
        jump({
          zh: room.label + ' · 班牌位置为示意',
          en: 'Grade 9 · Class ' + n + ' (illustrative)',
          pose: room.enter,
        });
    },
    context: () => {
      const p = move.p;
      const pose = [p.x, p.z, p.y, Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw)), p.pitch].map((x) =>
        Number(x.toFixed(4)),
      );
      return {
        label: here().zh,
        pose,
        night: clockIndex > 0,
        ...(clockIndex === 2 ? { afterDark: true } : {}),
        plain: !celebration,
        empty: !populated,
        later: bank.visible,
        modernCourt: stage.kit.modernCourt,
        green: !!stage.kit.greenDesks,
        uniform: kitMode,
        seat: rooms.seat(),
        board: !!rooms.room()?.fullBoard,
      };
    },
  });
  // Reset held input and pointer lock when entering a menu. A native
  // dialog's queued close event can arrive after a new joystick or key
  // press, so never cancel movement there. Observe open for older WebViews.
  const inviteAtCourt=courtInvitation(move);
  const menuState = new MutationObserver((changes) => {
    if (changes.some(({ target }) => target.open)) {
      move.reset();
      hideCourtInvitation();
    }
    syncFrames();
  });
  for (const dialog of dialogs) menuState.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  function thumb() {
    const frame = $('miniArt'),
      c = frame.getContext('2d');
    const w = arena.width,
      h = arena.height,
      r = frame.width / frame.height;
    const u = Math.min(w, h * r),
      v = u / r;
    c.filter = poster ? 'none' : 'saturate(1.5) sepia(.3) contrast(1.1)';
    c.drawImage(arena, (w - u) * 0.5, (h - v) * 0.5, u, v, 0, 0, frame.width, frame.height);
  }
  function toggleStyle() {
    scenic();
    thumb();
    poster = !poster;
    labels();
    scenic();
    notify(poster ? both('画报风格', 'Poster style') : both('自然风格', 'Natural style'));
  }
  function toggleTime() {
    if (!active()) return;
    clockIndex = (clockIndex + 1) % daylight.length;
    syncPeople();
    clockLabel();
    redraw = true;
  }
  function toggleAudio() {
    sound = foley.toggle();
    bells.setMuted(!sound);
    labels();
    notify(
      sound ? both('音效已开启', 'Sound on') : both('音效已关闭', 'Sound off'),
    );
  }
  function photo() {
    if (!active()) return;
    foley.shutter();
    move.reset();
    const flash = $('flash');
    flash.style.transition = 'none';
    flash.style.opacity = reduced ? '0' : '.76';
    setTimeout(() => {
      flash.style.transition = 'opacity .26s';
      flash.style.opacity = '0';
    }, 45);
    if (renderScale < 1) stage.resize(1);
    scenic();
    const savedPhoto = document.createElement('canvas');
    savedPhoto.width = arena.width;
    savedPhoto.height = arena.height;
    savedPhoto.getContext('2d').drawImage(arena, 0, 0);
    if (renderScale < 1) stage.resize(renderScale);
    showPhoto(savedPhoto, here().zh);
  }
  $('camera').onclick = photo;
  $('audio').onclick = toggleAudio;
  $('day').onclick = toggleTime;
  $('flight').onclick = $('airTouch').onclick = () => {
    if (!active()) return;
    freeWalk();
    rooms.stand();
    move.setFlight(!isFlying);
    if (isFlying)
      notify(
        matchMedia('(pointer:coarse)').matches
          ? both('按住箭头升降，点「落地」回到地面', 'Hold arrows to fly. Tap Land to descend.')
          : both('空格上升，C 下降，X 落地', 'Space to rise, C to descend, X to land'),
        2400,
      );
  };
  $('jumpKey').onclick = () => {
    if (!active()) return;
    freeWalk();
    rooms.stand();
    if (isFlying) notify(both('按住空格上升，C 下降，X 落地', 'Hold Space to rise, C to descend, X to land'));
    else move.hop();
  };
  $('rise').addEventListener('pointerdown', () => rooms.stand(), true);
  $('style').onclick = toggleStyle;
  $('help').onclick = () => {
    move.reset();
    syncFootControls();
    syncAmbience();
    $('about').showModal();
    $('about').querySelector('.panelScroll').scrollTop=0;
  };
  for (const btn of document.querySelectorAll('[data-go]')) btn.onclick = () => {
    const key=btn.dataset.go;
    if (btn.parentElement.id==='parkingNav' && (focus?.id==='westentry'||move.p.x<-38.38 && move.p.z>GARAGE.door)) {
      if(key==='bikes')return jump(findSpot('westentry'));
      if(key==='racks'||key==='motorbay')return guided(key==='racks'?'weststore':'westmotor');
    }
    jump(findSpot(key));
  };
  $('home').onclick = () => jump(findSpot('gate'));
  $('over').onclick = () => jump(findSpot('aerial'));
  const shortcuts = {
    Digit0: $('resetLens'),
    Numpad0: $('resetLens'),
    KeyX: $('flight'),
    KeyU: $('friends'),
    KeyB: $('findClass'),
    KeyY: $('goBreak'),
    KeyI: $('goArrival'),
    KeyG: $('floors'),
    KeyJ: $('goNorth'),
    KeyZ: $('goMin'),
    KeyO: $('goWest'),
    KeyK: $('chalkSwitch'),
    KeyN: $('mini'),
    KeyM: $('bellControl'),
    KeyT: $('day'),
    KeyF: $('camera'),
    KeyP: $('style'),
    KeyV: $('audio'),
    KeyH: $('help'),
    KeyR: $('home'),
  };
  let keyboardFocus = false;
  window.addEventListener('pointerdown', () => (keyboardFocus = false));
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab') keyboardFocus = true;
    else if (e.code !== 'Space' && e.code !== 'Enter') keyboardFocus = false;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!ready) return;
    if (!active()) {
      if (
        ((e.code === 'KeyB' || e.code === 'KeyG') && $('roomsPanel').open && e.target.tagName !== 'SELECT') ||
        (e.code === 'KeyN' && $('atlas').open && e.target !== $('query')) ||
        (e.code === 'KeyH' && $('about').open) ||
        (e.code === 'KeyF' && $('album').open)
      ) {
        e.preventDefault();
        closeAll();
      }
      return;
    }
    if (e.code === 'Escape' && document.pointerLockElement === arena) {
      document.exitPointerLock?.();
      return;
    }
    if ((e.code === 'Space' || e.code === 'Enter') && e.target?.matches('button:focus-visible') && keyboardFocus) return;
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.isComposing && guide < 0) {
      if(stage.kit.fieldRoll.hit(stage.camera,0,0)){
        e.preventDefault();
        if(!e.repeat)$('rankDoor').click();
        return;
      }
      if (stage.mirror.hit(move.p,stage.camera,0,0)) {
        e.preventDefault();
        if (!e.repeat) openBookLink('mirror');
        return;
      }
      const sideDoor=stage.utility.hit(move.p,stage.camera,0,0);
      if (sideDoor) {
        e.preventDefault();
        if (!e.repeat) {
          stage.utility.open(sideDoor);
          redraw=true;
        }
        return;
      }
      if (!$('liftAction').hidden) {
        e.preventDefault();
        if (!e.repeat) lift.open();
        return;
      }
      const sign=rooms.pickSign(stage.camera,0,0);
      if(sign){
        e.preventDefault();
        if(!e.repeat)rooms.showSign(sign);
        return;
      }
      const door = stage.cubicles.target(move.p);
      if (door) {
        e.preventDefault();
        if (!e.repeat) useDoor(door);
        return;
      }
    }
    if (guide >= 0 && /^(Key[AWSDQEC]|Arrow.+|Escape|Space)$/.test(e.code)) freeWalk();
    if (e.code === 'Space' && !e.repeat) rooms.stand();
    if (move.kd(e) || e.repeat) return;
    if (shortcuts[e.code]) {
      e.preventDefault();
      shortcuts[e.code].click();
    }
  });
  window.addEventListener('resize', () => {
    if (
      focus?.portrait &&
      guide < 0 &&
      !travel &&
      Math.hypot(move.p.x - base.x, move.p.y - base.y, move.p.z - base.z) < 0.001 &&
      Math.abs(move.p.yaw - base.yaw) < 0.001 &&
      Math.abs(move.p.pitch - base.pitch) < 0.001
    ) {
      move.place(destination(focus));
      base = { ...move.p };
    }
    stage.resize();
    map.resize();
    alignCourtToggle();
    if (!stopped && !(constrained && !ready)) scenic();
  });
  const graphicsHelp=$('graphicsHelp');
  $('graphicsTour').href=$('bootTour').href;
  $('waitForScene').onclick=()=>{graphicsHelp.hidden=true;};
  let restoreWait=0, healthy=0;
  function confirmFirstFrame() {
    if (!boot.guard) return;
    clearTimeout(healthy);
    healthy=setTimeout(()=>{
      if (ready && !stopped) boot.guard.settle();
    }, 2800);
  }
  arena.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    stopped = true;
    clearTimeout(healthy);
    clearTimeout(restoreWait);
    syncFrames();
    notify(both('正在恢复画面…', 'Restoring the scene…'), 6000);
    restoreWait=setTimeout(()=>{
      if (stopped) graphicsHelp.hidden=false;
    },4600);
  });
  arena.addEventListener('webglcontextrestored', () => {
    clearTimeout(restoreWait);
    graphicsHelp.hidden=true;
    stage.mirror.invalidate();
    stage.renderer.shadowMap.needsUpdate = true;
    stopped = false;
    if (!document.hidden && (ready || !constrained)) scenic();
    syncFrames();
    if (ready) confirmFirstFrame();
    notify(both('画面已恢复', 'Scene restored'));
  });
  // One scheduler owns the campus. The paper map, portrait editor and
  // feedback form don't need a second render loop behind their dialogs.
  let pendingFrame = 0, parked = false, leaving = false;
  const running = () => active() && !stopped && !document.hidden && !leaving;
  function syncFrames() {
    if (!ready) return;
    if (!running()) {
      if (pendingFrame) cancelAnimationFrame(pendingFrame);
      pendingFrame = 0;
      if (!parked) foley.update(move.p, stage.kit, stage.traffic.cars, dayFactor, true);
      parked = true;
      return;
    }
    if (pendingFrame) return;
    t0 = lastFrame = performance.now();
    if (parked) {
      // On iOS an inactive webview may drop the offscreen image while
      // the camera stays put. Refresh it on the next visible frame.
      stage.mirror.invalidate();
      map.update(true);
    }
    parked = false;
    redraw = true;
    pendingFrame = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', syncFrames);
  window.addEventListener('pagehide', () => { leaving = true; syncFrames(); });
  window.addEventListener('pageshow', () => { leaving = false; syncFrames(); });
  function frame(t) {
    pendingFrame = 0;
    if (!running()) return syncFrames();
    pendingFrame = requestAnimationFrame(frame);
    // The first rAF timestamp can precede the time recorded after setup or
    // dialog close. Never let it push an active tour below its zero start.
    stage.kit.refreshGate();
    const delta = Math.max(0, t - t0);
    const stepTime = Math.min(delta * 0.001, 0.105);
    const zooming = Math.abs(zoom - targetZoom) > 0.0001;
    if (zooming) {
      zoom += (targetZoom - zoom) * (reduced ? 1 : 1 - Math.exp(-stepTime * 23));
      stage.lens(zoom);
      move.setSensitivity(zoom);
    }
    const doorsMoving = stage.cubicles.animating || stage.kit.minLift.moving || stage.utility.moving;
    const input = guide >= 0 || move.tick(stepTime, roadTime) || zooming || redraw || doorsMoving || stage.mirror.moving;
    redraw=false;
    roadTime += stepTime;
    if (guide >= 0) startSegment(Math.min(0.145, delta * 0.001));
    t0 = t;
    const target = clockIndex,
      shifting = Math.abs(dayFactor - target) > 0.0001;
    if (shifting)
      dayFactor +=
        Math.sign(target - dayFactor) *
        Math.min(Math.abs(target - dayFactor), reduced ? 2 : Math.min(0.27, 0.00155 * delta));
    inviteAtCourt(t,guide>=0);
    if (!input && !shifting && t - lastFrame < (reduced ? 120 : constrained ? 70 : 48)) return;
    const nextScale=chooseScale({time:t,delta,elapsed:t-lastFrame,moving:input,shifting,reduced});
    if(nextScale!==renderScale){
      renderScale=nextScale;
      stage.resize(renderScale);
    }
    const dt = Math.max(0, Math.min(0.135, (t - lastFrame) * 0.001));
    lastFrame = t;
    if (!reduced) seconds += dt;
    stage.render(
      rooms.view(),
      seconds,
      dt,
      dayFactor,
      poster,
      reduced ? 0 : guide >= 0 ? guide : seconds - actorOrigin,
      roadTime,
    );
    if (doorsMoving) showDoor();
    foley.update(move.p, stage.kit, stage.traffic.cars, Math.min(1, dayFactor));
    map.update();
  }
  const openingPhoto = $('openingPhoto');
  const openingStill = 'url("' + (openingPhoto.currentSrc || openingPhoto.src) + '")';
  function begin(roadStart = 0) {
    if (ready) return;
    roadTime = roadStart;
    // A deferred first draw runs in the opening callback, outside start().
    try {
      if (!stopped) scenic();
    } catch (err) {
      stopped = true;
      fatal(err);
      return;
    }
    ready = true;
    confirmFirstFrame();
    // Avoid the same GPU readback for the small style button on entry.
    if (constrained) $('miniArt').style.background = openingStill + ' center / cover';
    else thumb();
    document.body.dataset.ready = '1';
    $('hud').hidden = false;
    // The opening gesture already started the bell. Never queue a second
    // copy for a toolbar click, resuming the page or returning to the gate.
    map.update(true);
    boot.done();
    $('loading').classList.add('hide');
    setTimeout(() => ($('loading').hidden = true), 680);
    if (runWalk) guided(runWalk);
    else if (targetRoom)
      notify(
        both(
          targetRoom.label +
            ' · ' +
            (targetRoom.code && query.has('door') ? '轻点班牌放大' : targetRoom.custom ? '本机调整' : targetRoom.code ? '班牌位置为示意' : '室内推定'),
          'Illustrative reconstruction',
        ),
        3200,
      );
    else if (!replay && !atEntrances(original) && matchMedia('(pointer:coarse)').matches)
      notify(both(savedMode === 'strafe' ? '摇杆移动 · 滑屏环顾 · 双击回正' : '前后走，左右转 · 滑屏环顾 · 双击回正',
        savedMode === 'strafe' ? 'Stick to move · swipe to look · double tap to level' : 'Walk and steer · swipe to look · double tap to level'), 3500);
    openBookLink();
    syncFrames();
    if (!wake && !query.has("wxcheck")) onFirstGesture();
    if (query.has('bells') && !query.has('book') && !query.has('feedback')) bells.open();
  }
  function prepareCover() {
    const haze = $('frontHaze');
    // A WebGL -> 2D copy can synchronously wait for the entire first
    // frame. iOS WeChat already has the right still for this invitation.
    if (constrained) {
      haze.style.backgroundImage = openingStill;
      return;
    }
    scenic();
    const cover = document.createElement('canvas');
    const scale = Math.min(1, 960 / Math.max(arena.width, arena.height));
    cover.width = Math.max(1, Math.round(arena.width * scale));
    cover.height = Math.max(1, Math.round(arena.height * scale));
    try {
      const ctx=cover.getContext('2d',{alpha:false});
      ctx.drawImage(arena, 0, 0, cover.width, cover.height);
      haze.replaceChildren(cover);
    } catch {
      cover.width=cover.height=1;
      haze.style.backgroundImage = openingStill;
    }
  }
  if (wake) {
    prepareCover();
    boot.guard?.settle();
    boot.phase(9);
    boot.done();
    ritual({
      arriving,
      canvas: arena,
      lang: () => english,
      stage,
      sceneView: rooms.view,
      begin,
      seconds,
      day: dayFactor,
      poster,
      reduced,
    });
  } else begin();
}
start().catch(fatal);
