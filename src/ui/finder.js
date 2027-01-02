import { rampEntrance, findSpot, roomPose } from './spots.js';
import { MIN_HALL as hall, YI_RETURN as elbow, LOW, minDeck, minViewPose, level as terrainHeight } from '../grounds/terrain.js';
import { facingClass, signCopy, signSize, paintClassSign, pickClassSign } from '../rooms/class-sign.js';
import { linkPose } from '../min/gallery-gate.js';
import { chairView, arrangement } from '../rooms/desk-layout.js';
import { gradeNames, className, where, placeName, facilityAt, lectureRoomId } from '../engine/directory.js';
const $ = (id) => document.getElementById(id);
const wingNames = {
  cc: 'Cheng · Centre',
  cn: 'Cheng · North',
  cs: 'Cheng · South',
  cm: 'Cheng · Multimedia hall',
  mn: 'Min · North',
  mw: 'Min · West',
  yn: 'Yi · North',
  ys: 'Yi · South',
  zw: 'Zheng · West',
  ze: 'Zheng · East',
  q: 'Qinxue',
};
const typeNames = {
  lecture: 'Lecture room',
  meeting: 'Meeting room',
  auditorium: 'Auditorium',
  class: 'Study room',
  reading: 'Reading room',
  lab: 'Science lab',
  office: 'Office',
};
const clsEn = (c) => 'Grade ' + (Math.floor(c / 100) + 6) + ' · Class ' + (c % 100);
export function finder({ kit, move, jump, lang, notify, initialClass, walkFloor, bell = () => {} }) {
  const dir = kit.directory,
    panel = $('roomsPanel'),
    contents = panel.querySelector('.panelScroll');
  // At a door bookmark the visitor stands in the gallery, outside the room.
  // Carry its class through until a different room or class is selected.
  let selected = dir.index.has(initialClass) ? initialClass : 103,
    wing = 'cc',
    level = 1,
    tab = 0,
    confirmReset = false,
    seated = null;
  const tr = (a, b) => (lang() ? b : a);
  const wingText = (b) => tr(b.name + ' · ' + b.wing, wingNames[b.key]);
  const classText = (code) => tr(className(code), clsEn(code));
  const label = (r) =>
    r.code ? classText(r.code) : tr(r.subject, r.subject === '多媒体教室' ? 'Media room' : typeNames[r.kind]);
  const place = (r) => tr(placeName(r), wingNames[r.block.key] + ' · ' + r.floor + 'F' +
    (r.kind === 'lecture' ? '' : ' · Room ' + r.number));
  const ordered = Object.keys(wingNames).map((key) => kit.blocks.find((b) => b.key === key));
  const button = (parent, text, press, selected) => {
    const el = document.createElement('button');
    el.textContent = text;
    if (selected !== undefined) el.setAttribute('aria-pressed', String(selected));
    el.onclick = press;
    parent.appendChild(el);
    return el;
  };
  function go(r, how = 'enter') {
    if (r.code) selected = r.code;
    const qualifier = r.code
      ? tr(r.custom ? ' · 已调整' : ' · 示意', r.custom ? ' · custom' : ' · illustrative')
      : '';
    jump({
      zh: r.block.name + ' ' + r.floor + 'F · ' + r.label + (how==='door' && r.code ? ' · 轻点班牌放大' : qualifier),
      en: place(r) + ' · ' + label(r) + qualifier,
      pose: roomPose(r, how),
    });
  }
  function pickSign(camera, x, y) {
    return pickClassSign(where(kit,move.p),camera,x,y);
  }
  function showSign(r) {
    if(!r?.code || $('plaquePanel').open)return;
    move.reset();
    if(document.pointerLockElement)document.exitPointerLock?.();
    selected=r.code;
    const panel=$('plaquePanel'), art=$('plaqueArt'), ctx=art.getContext('2d');
    const scale=art.width/signSize.w;
    ctx.setTransform(scale,0,0,scale,0,0);
    paintClassSign(ctx,r);
    art.setAttribute('aria-label',signCopy(r)[0]);
    $('plaqueRoom').textContent=place(r);
    $('plaqueEnter').onclick=()=>go(r);
    panel.showModal();
  }
  function bearings(r) {
    const key = r.block.key,
      slot = r.number % 100;
    const hints = {
      cc:
        slot % 2
          ? ['主操场侧 · 在 1、2 号楼梯之间', 'Track side · between stairs 1 and 2']
          : ['排球内院侧 · 在 1、2 号楼梯之间', 'Court side · between stairs 1 and 2'],
      cn: ['北翼 · 从 4 号楼梯往教师办公室走', 'North wing · stair 4 to staff room'],
      cs: ['南翼 · 沿 3 号楼梯旁的外廊走', 'South wing · gallery by stair 3'],
      mn: ['北楼 · 从转角沿外廊走向 2 号楼梯', 'North · from the corner to stair 2'],
      mw: ['西楼 · 从端头楼梯沿外廊走向办公室', 'West · from the end stair towards the office'],
      yn: ['北楼 · 靠蓝玻璃转角', 'North · blue glass corner'],
      ys: ['南楼 · 由圆弧窗向北', 'South · curved window end'],
    };
    return tr(...(hints[key] || ['按本机班牌显示', 'Local label']));
  }
  // A schematic of the same room objects used by the 3D doors. The model's
  // labels never derive from test-room or seat numbers in later notices.
  function visitFacility(key, f) {
    const row = facilityAt(ordered.find((u) => u.key === key), f);
    if (!row) return;
    jump({
      zh: wingText(row.block) + ' ' + f + 'F · 卫生间',
      en: wingText(row.block) + ' ' + f + 'F · Restrooms',
      pose: row.pose,
      portrait: row.portrait,
      washrooms: row.rooms,
    });
  }
  function visitGate(f, fromYi=false) {
    jump({zh:f===1?'敏苑与毅苑 · 一楼铁门':(fromYi?'毅苑通往敏苑':'敏苑通往毅苑')+' · '+f+'F 短廊',
      en:f===1?'Ground floor gate':fromYi?'Link to Min':'Link to Yi',pose:linkPose(f,fromYi)});
  }
  function visitCorner(f){
    const turn=findSpot('officeb');
    const onFloor=([x,z,yaw,pitch])=>minViewPose(f,x,z,yaw,pitch);
    jump({zh:'敏苑 '+f+'F · 办公二门口',en:'Min '+f+'F · Office B entrance',
      pose:onFloor(turn.pose),portrait:onFloor(turn.portrait)});
  }
  function visitOffice(f,number=1){
    if(f===3&&number===1)return jump(findSpot('minoffice'));
    go(dir.byId.get('mn-'+(f*100+6+number)));
  }
  function visitHall(f){
    const [x,z,yaw,pitch] = findSpot('minfoyer').pose;
    jump({zh:'敏苑 '+f+'F · 临窗大厅',en:'Min · Window lobby',
      pose:minViewPose(f,x,z,yaw,pitch)});
  }
  function visitLift(f,car=2) {
    const z=hall.back+(f===1?3.738:2.677), x=hall.liftXs[car-1];
    jump({zh:'敏苑 '+f+'F · 电梯厅',en:'Min · Lift lobby',
      pose:[x,z,0,.022, (f===1?LOW+hall.floor:minDeck(f))-terrainHeight(x,z)+.024]});
  }
  function sketch(current) {
    const el = $('roomSketch'),
      f = current.floor;
    const cheng = current.block.name === '诚苑',
      min = current.block.name === '敏苑';
    const plan = cheng ? 'cheng' : min ? 'min' : 'other';
    el.className = plan;
    el.replaceChildren();
    const part = (v, col, row, w = 1, h = 1) => {
      v.style.gridColumn = col + ' / span ' + w;
      v.style.gridRow = row + ' / span ' + h;
      return v;
    };
    const marker = (text, col, row, w, h = 1) => {
      const tag = document.createElement('span');
      tag.textContent = text;
      el.appendChild(tag);
      part(tag, col, row, w, h);
    };
    const room = (key, num, col, row, w = 1, h = 1, container = el) => {
      const r = dir.byId.get(key + '-' + (f * 100 + num));
      if (!r) return;
      let text = r.code
        ? Math.floor(r.code / 100) === Math.floor(selected / 100)
          ? String(r.code % 100)
          : String(r.code)
        : r.kind === 'office'
          ? tr('办公', 'Staff')
          : r.kind === 'lecture'
            ? tr('阶梯', 'Hall')
            : '–';
      const btn = button(
        container,
        text,
        () => {
          if (!r.code) {
            go(r, 'door');
            return;
          }
          selected = r.code;
          listClasses();
          const active = el.querySelector('[aria-pressed=true]');
          active?.focus({ preventScroll: true });
        },
        r === current,
      );
      btn.dataset.sketch = r.id;
      btn.title = place(r) + ' · ' + label(r);
      btn.setAttribute('aria-label', btn.title);
      if (!r.code) btn.classList.add('otherRoom');
      part(btn, col, row, w, h);
    };
    const stair = (num, x, y, w = 1) => {
      const stairs = ordered.filter((a) => a.name === current.block.name).flatMap((b) => b.stairs);
      const st = stairs.find((a) => a.number === num);
      if (!st) return;
      const title = tr(st.title, st.outside ? 'Stair 1' : 'Stairs ' + num);
      const node = button(el, min ? tr(num+'梯', '↗'+num) : '↗' + num, () => {
        jump({
          zh: current.block.name + ' ' + f + 'F · ' + st.title,
          en: f + 'F · ' + title,
          pose: st.levelPoses[f - 1],
          portrait: st.portraitPoses?.[f - 1],
        });
      });
      node.setAttribute('aria-label', title + ' ' + f + 'F');
      node.title = title;
      node.className = 'floorStair';
      part(node, x, y, w);
    };
    if (cheng) {
      // As on the school's published diagrams, north is to the left.
      marker(tr('北翼　←　排球内院　→　南翼', 'North ← Court → South'), 3, 1, 6, 2);
      for (const key of ['cn', 'cs']) {
        if (!facilityAt(ordered.find(u => u.key === key), f)) continue;
        const wc = button(el, tr('卫生间', 'WC'), () => visitFacility(key, f));
        wc.className = 'floorWC';
        wc.title = tr(
          (key === 'cn' ? '北翼 4' : '南翼 3') + ' 号楼梯旁 · 男卫生间、工具房、女卫生间',
          'Restrooms by stair ' + (key === 'cn' ? '4' : '3'),
        );
        wc.setAttribute('aria-label', wc.title);
        part(wc, key === 'cn' ? 1 : 9, 2, 2);
      }
      marker(tr('中楼 · 双面走廊', 'Central corridor'), 3, 3, 6);
      marker(tr('走 廊', 'Gallery'), 3, 5, 6);
      marker(tr('主 操 场', 'Athletics field'), 4, 7, 4);
      stair(4, 1, 1, 2);
      stair(3, 9, 1, 2);
      room('cn', 1, 1, 3, 2);
      room('cn', 2, 1, 4, 2);
      room('cn', 14, 1, 5, 2, 2);
      room('cs', 13, 9, 3, 2);
      room('cs', 12, 9, 4, 2);
      room('cs', 11, 9, 5, 2, 2);
      stair(2, 3, 4);
      stair(1, 8, 4);
      for (let i = 0; i < 4; i++) {
        room('cc', 4 + 2 * i, 4 + i, 4);
        room('cc', 3 + 2 * i, 4 + i, 6);
      }
      marker(tr('休息区', 'Rest'), 1, 7, 3);
      marker(tr('休息区', 'Rest'), 8, 7, 3);
    } else if (min) {
      for(const n of [1,2]){
        const tag=button(el,tr(n===1?'办公一':'办公二',n===1?'A':'B'),()=>visitOffice(f,n));
        tag.dataset.office=String(n);
        tag.setAttribute('aria-label',tr('教师办公室（'+(n===1?'一':'二')+'）','Staff office '+n));
        part(tag,1,n===1?3:1);
      }
      const turn=button(el,tr('转角','Turn'),()=>visitCorner(f));
      part(turn,1,2,2);
      turn.title=tr('办公二与北楼第一间教室门口','Office B and first classroom doors');
      turn.dataset.corner=String(f);
      stair(1,3,2);
      for (const car of [1,2]) {
        const lift=button(el,tr(car===1?'左梯':'右梯',car===1?'L':'R'),()=>visitLift(f,car));
        lift.dataset.lift=String(f);
        lift.dataset.car=String(car);
        lift.setAttribute('aria-label',tr(car===1?'左侧电梯':'右侧电梯',car===1?'Left lift':'Right lift'));
        part(lift,3+car,2);
      }
      // Divide the run from office B to stair 2 by the actual bay
      // lengths, independently of the stair and lift buttons below it.
      const north = document.createElement('div');
      north.className = 'northClassrooms';
      part(north,2,1,7);
      el.appendChild(north);
      const bays = [4,5,6];
      north.style.gridTemplateColumns = bays.map(n =>
        'minmax(0,' + dir.byId.get('mn-' + (f*100+n)).width + 'fr)'
      ).join(' ');
      bays.forEach((n,i)=>room('mn',n,i+1,1,1,1,north));
      stair(2,9,1);
      marker(tr('常开','Door'),2,3,1);
      const foyer=button(el,tr('电梯厅','Lobby'),()=>visitHall(f));
      foyer.dataset.foyer=String(f);
      part(foyer,3,3,3,1);
      marker(tr('北楼外廊','North'),6,2,3);
      const passage=button(el,tr('通毅苑','To Yi'),()=>visitGate(f));
      passage.className='floorGate';
      part(passage,9,2,2);
      for(let i=1;i<=3;i++)room('mw',i,1,7-i);
      stair(3,1,7);
      for(const [id,col,row,span] of [['mn',10,1,1],['mw',1,8,2]]) {
        if(!facilityAt(ordered.find(u=>u.key===id),f))continue;
        const wc=button(el,tr('卫生间','WC'),()=>visitFacility(id,f));
        wc.className='floorWC';
        wc.dataset.facility=id;
        wc.title=id==='mw'?'敏苑西楼端头卫生间':'敏苑北楼卫生间';
        wc.setAttribute('aria-label',wc.title);
        part(wc,col,row,span);
      }
      marker(tr('西楼外廊','West'),2,4,1,4);
      el.lastChild.className='westPassage';
      marker(tr('北 ↑','N ↑'),9,3,2);
      marker(tr('初三院子','Court'),3,4,8,2);
      const tour=button(el,tr('沿本层外廊走一遍','Walk this floor'),()=>walkFloor(f));
      tour.dataset.minfloor=String(f);
      part(tour,3,6,8,3);
    } else {
      let i = 0;
      for (const r of current.block.rooms.filter((r) => r.floor === f)) room(r.block.key, r.number % 100, ++i, 1);
    }
    $('planSource').textContent = tr(
      (cheng
        ? '诚苑二楼以上按校方图排布。由 3、4 号梯往教室依次是男卫生间、工具房、女卫生间。'
        : min
          ? '敏苑二至五楼每层 6 个班。从办公二往东走，依次是三间教室、2 号梯和卫生间。'
          : '按模型布局绘制。') + (min ? '点班号切换，点楼梯可前往。' : '点班号切换，点箭头到楼梯。'),
      (cheng
        ? 'Layout based on school plans from 2025–26. '
        : min
          ? 'The three north classrooms run from Office B to Stair 2. The restrooms are just beyond. '
          : 'Model layout. ') + 'Numbers are sample class labels. Tap to select a class or visit the stairs.',
    );
  }
  function result() {
    const current = dir.index.get(selected);
    $('chosenClass').textContent = classText(selected);
    $('statusClass').textContent = current.custom ? tr('本机调整', 'Adjusted') : tr('示意班牌', 'Illustrative');
    $('chosenDoor').textContent = place(current);
    $('classSide').textContent = bearings(current);
    sketch(current);
    for (const b of $('numberList').children)
      b.setAttribute('aria-pressed', String(+b.dataset.code === selected));
    const opts = $('chooseDoor');
    opts.setAttribute('aria-label', tr('选择教室', 'Choose a classroom'));
    opts.replaceChildren();
    for (const b of ordered) {
      const group = document.createElement('optgroup');
      group.label = wingText(b);
      for (const r of b.rooms.filter((a) => a.canAssign).sort((a, b) => a.number - b.number)) {
        // Native pickers have only one line. Keep both the room and class
        // readable, with the full building and floor in the confirmation.
        const wing = tr(b.name + b.wing, wingNames[b.key].replace(' · ', ' '));
        const target = lang() && r.code ? 'G' + (6 + Math.floor(r.code / 100)) + ' Class ' + (r.code % 100) : label(r);
        const option = new Option(wing + ' ' + r.number + ' · ' + target, r.id);
        option.title = place(r) + ' · ' + label(r);
        group.append(option);
      }
      if (group.children.length) opts.appendChild(group);
    }
    opts.value = current.id;
    editPrompt();
  }
  function editPrompt() {
    const target = dir.byId.get($('chooseDoor').value);
    confirmReset = false;
    $('restoreClass').textContent = tr('恢复全部默认班牌', 'Reset all');
    $('exchange').disabled = target.code === selected;
    $('exchange').textContent = tr('保存调整', 'Save');
    const summary = $('exchangeInfo');
    const room = document.createElement('b');
    room.textContent = place(target);
    summary.replaceChildren(room, document.createTextNode(
      target.code === selected
        ? tr(
            '选一间你记得的教室。如果已有班牌，两个班会互换。',
            'Select a room. Existing classes will trade places.',
          )
        : target.code
          ? tr(
              className(selected) + ' 和 ' + className(target.code) + ' 将互换教室。',
              clsEn(selected) + ' and ' + clsEn(target.code) + ' will trade rooms.',
            )
          : tr(className(selected) + ' 将移到这间空教室。', 'Move to this empty classroom.'),
    ));
  }
  function listClasses() {
    const grade = Math.floor(selected / 100);
    $('grades').replaceChildren();
    $('numberList').replaceChildren();
    for (let g = 1; g <= 3; g++)
      button(
        $('grades'),
        tr(gradeNames[g - 1], 'Grade ' + (g + 6)),
        () => {
          selected = g * 100 + (selected % 100);
          listClasses();
        },
        grade === g,
      );
    for (let i = 1; i <= 24; i++) {
      const code = grade * 100 + i;
      const b = button(
        $('numberList'),
        tr(i + ' 班', String(i)),
        () => {
          selected = code;
          result();
        },
        code === selected,
      );
      b.dataset.code = code;
      b.setAttribute('aria-label', classText(code));
    }
    result();
  }
  function listFloors() {
    const b = ordered.find((a) => a.key === wing);
    level = Math.max(1, Math.min(b.floors, level));
    $('wingList').setAttribute('aria-label', tr('选择楼栋', 'Choose a building'));
    $('wingList').replaceChildren(...ordered.map((a) => new Option(wingText(a), a.key)));
    $('wingList').value = b.key;
    for (let id of ['landingList', 'levels', 'doorList']) $(id).replaceChildren();
    for (let i = 1; i <= b.floors; i++)
      button(
        $('levels'),
        i + 'F',
        () => {
          level = i;
          listFloors();
        },
        level === i,
      );
    const groundPlan = level === 1 && b.name === '诚苑';
    const landings = $('landingList');
    landings.classList.toggle('minLandings',b.name==='敏苑');
    landings.classList.toggle('yiLandings',b.name==='毅苑');
    landings.classList.toggle('chengGround',groundPlan);
    landings.classList.toggle('chengUpper',b.name === '诚苑' && !groundPlan);
    landings.setAttribute('aria-label',groundPlan ? tr('诚苑一楼示意图，北在左','Cheng ground floor, north on the left') : tr('楼层地点','Floor destinations'));
    const west = b.key === 'mw';
    if(b.name==='敏苑'&&level===1){
      const step=button(landings,tr('无障碍通道','Access ramp'),()=>jump(rampEntrance));
      step.dataset.stepFree='1';
      button(landings,'西楼车棚坡口',()=>jump(findSpot('westentry'))).dataset.westRamp='1';
      button(landings,'北楼车棚坡口',()=>jump(findSpot('bikes'))).dataset.northRamp='1';
    }
    if(b.name==='敏苑') {
      const lift=button(landings,tr('电梯厅','Lift lobby'),()=>visitLift(level));
      lift.dataset.lift=String(level);
    }
    if((west||b.key==='mn')&&level>1) {
      button($('landingList'),'外廊转角',()=>visitCorner(level));
      for(const n of [1,2]){
        const choice=button(landings,tr('教师办公室'+(n===1?'一':'二'),'Staff office '+n),()=>visitOffice(level,n));
        choice.dataset.office=String(n);
      }
    }
    if(b.name==='毅苑'&&level>2) {
      const x=elbow.x-.882, z=elbow.bend+1.595;
      button(landings,'蓝玻璃转角',()=>jump({zh:'毅苑 '+level+'F · 蓝玻璃转角',en:'Yi · Glazed corner',
        pose:[x,z,-1.989,-.215,b.y+b.step*(level-1)-terrainHeight(x,z)+.029]}));
    }
    if(b.key==='mn'||b.key==='yn')button($('landingList'),level===1?'一楼铁门':b.key==='yn'?'短廊 · 通敏苑':'短廊 · 通毅苑',()=>visitGate(level,b.key==='yn'));
    // The four Cheng stairs serve one U-shaped building. Show each one
    // from its own floor landing, including both wings at ground level.
    const choices = b.name === '诚苑' || b.name==='敏苑'
      ? ordered.filter(u=>u.name===b.name).flatMap(u=>u.stairs.map(a=>[u,a])).sort((a,b)=>a[1].number-b[1].number)
      : b.stairs.map(a=>[b,a]);
    for (const [owner, a] of choices) {
      const title = tr(a.title + ' 入口', a.outside ? 'Portico stairs' : 'Stairs ' + a.number);
      const prefix = b.name === '诚苑'
        ? tr(owner.wing + ' · ', {cc:'Centre',cn:'North',cs:'South'}[owner.key] + ' · ')
        : b.name==='敏苑' ? owner.wing+' · ' : '';
      const step = button($('landingList'), '↗　' + prefix + title, () =>
        jump({
          zh: wingText(owner) + ' ' + level + 'F · ' + a.title,
          en: wingText(owner) + ' ' + level + 'F · ' + title,
          pose: a.levelPoses[level - 1],
          portrait: a.portraitPoses?.[level - 1],
        }),
      );
      step.dataset.stair = owner.key + '-' + a.number;
      if(b.name==='敏苑'){
        step.title=prefix+title;
        step.setAttribute('aria-label',step.title);
        step.textContent=a.outside ? '雨棚1号梯' : (owner.key==='mw'?'西楼':'北楼')+a.number+'号梯';
      }
      if (b.name === '诚苑') {
        step.title = prefix + title;
        step.setAttribute('aria-label',step.title);
        step.textContent = groundPlan ? tr(a.number+' 号楼梯', 'Stair '+a.number) : prefix+tr(a.number+' 号楼梯','Stair '+a.number);
      }
    }
    if (b.key==='cm') {
      button(landings,tr('球场看外墙','Court view'),()=>jump(findSpot('mediahall')));
    }
    const targets = b.name==='敏苑'?['mw','mn']:b.facilities ? [b.key] : { cc: ['cn', 'cs'], ys: ['yn'], mw: ['mn'] }[b.key] || [];
    if (groundPlan) {
      const counter = ordered.find(u => u.key === 'cn').counter;
      const windowLink = button($('landingList'),tr('售货窗','Counter'), () =>
        jump({ zh: '诚苑北翼 · 售货窗', en: 'Cheng · Snack window', short: '售货窗', pose:counter.pose }));
      windowLink.dataset.counter = 'cn';
      // Look back from the same court towards the open arches.
      const approach = [38.24,28.82,-2.844,.053,.012];
      const arcade = button(landings,tr('南翼拱廊','Arcade'),()=>jump({
        ...findSpot('basin'), zh:'诚苑南翼 · 一楼拱廊', en:'Cheng · South arcade',
        short:'南翼拱廊', pose:approach, portrait:approach,
        note:['从球场穿过拱廊，可以走到正苑一侧。','Walk through the arches towards Zheng Yuan.'],
      }));
      arcade.dataset.arcade = 'cs';
      const lecture = dir.byId.get(lectureRoomId);
      if (lecture) {
        const hall = button(landings,tr('阶梯教室','Lecture hall'),()=>go(lecture));
        hall.dataset.hall = lecture.block.key;
        hall.title = tr('内院东北角 · 多媒体楼一楼','Northeast of the court · Media building, 1F');
      }
      for (const [key,zh,en] of [
        ['north','北翼','North'], ['south','南翼','South'],
        ['yard','内院','Court'], ['mid','中楼','Centre'], ['track','主操场','Track'],
      ]) {
        const label = document.createElement('span');
        label.className = 'place-' + key;
        label.textContent = tr(zh,en);
        landings.append(label);
      }
    }
    for (const key of targets) {
      if (!facilityAt(ordered.find(u => u.key === key), level)) continue;
      const label =
        key === b.key && b.name!=='敏苑'
          ? tr('卫生间', 'Restrooms')
          : tr({ cn: '北翼', cs: '南翼', yn: '北楼', mn: '北楼', mw:'西楼' }[key] + '卫生间', wingNames[key] + ' WC');
      const wc = button($('landingList'), label, () => visitFacility(key, level));
      wc.dataset.facility = key;
    }
    const rooms = b.rooms.filter((r) => r.floor === level).sort((a, b) => a.number - b.number);
    if (groundPlan) {
      const tip = document.createElement('p');
      tip.textContent = tr('左边是北。南翼一楼可穿行。阶梯教室暂放在内院东北角的多媒体楼。',
        'North is on the left. The south arcade is open. The lecture hall location in the northeast annex is an estimate.');
      $('doorList').append(tip);
      return;
    }
    if (!rooms.length) {
      const p = document.createElement('p');
      p.textContent = west
        ? tr(
            '3 号楼梯通上层自行车棚。西楼中段和北楼都有坡口，上下两层各自相通。',
            'Stair 3 opens into the bike store. Exit via the west or north ramp.',
          )
        : b.key === 'mn'
          ? tr(
              '2 号楼梯连着上下两层车棚。自行车层可以向西去 3 号楼梯，也可以沿坡道回院子。',
              'Stair 2 serves both parking levels. From the upper deck walk west to Stair 3 or take the ramp back to the court.',
            )
          : tr(
              '一楼是架空层。去楼梯口，沿左边的台阶上半层，在平台右转再折返上楼。',
              'The ground floor is open. Take the left flight and turn right at the landing.',
            );
      $('doorList').append(p);
    }
    for (const r of rooms) {
      if (b.key==='mn' && r.kind==='office') continue; // both wings share the office buttons
      const el = button($('doorList'), '', () => go(r));
      const n = document.createElement('b');
      n.textContent = r.kind === 'lecture' ? r.floor+'F' : r.number;
      el.append(n, document.createTextNode(label(r)));
      el.dataset.room = r.id;
    }
  }
  function show(mode) {
    tab = mode;
    $('classMode').setAttribute('aria-pressed', String(!tab));
    $('wingMode').setAttribute('aria-pressed', String(!!tab));
    $('byClass').hidden = !!tab;
    $('byWing').hidden = !tab;
    $('swapStatus').textContent = '';
    if (tab) listFloors();
    else listClasses();
  }
  function open(mode) {
    move.reset();
    const pos = where(kit, move.p);
    if (pos) {
      const current = pos.room || facingClass(pos,move.p);
      if(current?.code) selected=current.code;
      wing = pos.block.key;
      level = pos.floor;
    }
    $('fixRoom').open = false;
    $('roomPlan').open = false;
    show(mode);
    panel.showModal();
    contents.scrollTop = 0;
  }
  $('chooseDoor').onchange = editPrompt;
  $('wingList').onchange = () => {
    wing = $('wingList').value;
    listFloors();
  };
  $('classMode').onclick = () => show(0);
  $('wingMode').onclick = () => {
    const chosen = dir.index.get(selected);
    wing = chosen.block.key;
    level = chosen.floor;
    show(1);
  };
  $('findClass').onclick = () => open(0);
  $('floors').onclick = () => open(1);
  $('atDoor').onclick = () => go(dir.index.get(selected), 'door');
  $('inRoom').onclick = () => go(dir.index.get(selected));
  const feedback = (ok) => {
    kit.refreshRooms = true;
    result();
    $('fixRoom').open = false;
    $('swapStatus').textContent = ok
      ? tr('已更新本机班牌。', 'Labels saved locally.')
      : tr('此浏览器无法保存，下次打开会重置。', 'Saved for this session only.');
    contents.scrollTop = contents.scrollHeight;
  };
  $('exchange').onclick = () => feedback(dir.exchange(selected, $('chooseDoor').value));
  $('restoreClass').onclick = () => {
    if (confirmReset) feedback(dir.restore());
    else {
      confirmReset = true;
      $('restoreClass').textContent = tr('再次点击确认恢复', 'Confirm reset');
    }
  };
  $('roomPlan').ontoggle = () => {
    if ($('roomPlan').open) $('planSource').scrollIntoView({ block: 'nearest' });
  };
  $('fixRoom').ontoggle = () => {
    const editor = $('fixRoom');
    if (!editor.open) return;
    const view = contents.getBoundingClientRect();
    const box = editor.getBoundingClientRect();
    if (box.top >= view.top && box.bottom <= view.bottom) return;
    // Keep the current class in view where possible, without scrolling
    // past the controls into the unrelated guided walks below the editor.
    const candidates = [panel.querySelector('.chosen'), panel.querySelector('.roomActions'), $('roomPlan')];
    const first = candidates.find((el) => box.bottom - el.getBoundingClientRect().top <= view.height - 12);
    (first || editor).scrollIntoView({ block: 'start' });
  };
  function update() {
    const p = where(kit, move.p),
      r = p?.room;
    const hide = r?.kind !== 'class';
    for (const id of ['seatChoice','classActions','chalkSwitch','sit']) {
      const el = $(id);
      if (el.hidden !== hide) el.hidden = hide;
    }
    if (r?.kind === 'class') {
      const cmd = r.fullBoard ? tr('拉开黑板', 'Show screen') : tr('合上黑板', 'Show chalkboard');
      const label = $('chalkSwitch').querySelector('span');
      if (label.textContent !== cmd) label.textContent = cmd;
      if ($('chalkSwitch').getAttribute('aria-pressed') !== String(!!r.fullBoard))
        $('chalkSwitch').setAttribute('aria-pressed', String(!!r.fullBoard));
    }
    const text = seated ? tr('起身', 'Stand up') : tr('坐下', 'Sit down');
    const l = $('sit').querySelector('span');
    if (l.textContent !== text) l.textContent = text;
    if (!p) return null;
    const signed = facingClass(p,move.p);
    if (signed) return {
      zh: signed.label + ' · ' + signed.number + ' 室',
      short: signed.label, en: clsEn(signed.code), note:[place(signed),clsEn(signed.code)]
    };
    if (p.counter) {
      const en = 'Cheng · Snack window';
      return {zh: p.name, en, short:'售货窗', compactEn:'Snack window', note:[p.name,en]};
    }
    if (p.stair && p.block.name === '诚苑') {
      const en = 'Cheng · Stair ' + p.stair.number + ' · ' + p.floor + 'F';
      return {zh:p.name, en, short:p.stair.number+' 号梯 · '+p.floor+'F',
        compactEn:'Stair '+p.stair.number+' · '+p.floor+'F', note:[p.name,en]};
    }
    if (p.facility) {
      const en =
        wingNames[p.block.key] +
        ' ' +
        p.floor +
        'F · ' +
        (p.facility.male ? 'Men’s restroom' : 'Women’s restroom');
      return {
        zh: p.name, en, short: p.facility.name,
        compactEn: wingNames[p.block.key].split(' · ')[0] + ' ' + p.floor + 'F · ' + (p.facility.male ? 'Men’s WC' : 'Women’s WC'),
        note: [p.name, en],
      };
    }
    const en = wingNames[p.block.key] + ' ' + p.floor + 'F' + (r ? ' · ' + label(r) : '');
    const short = r?.label || p.block.name + ' ' + p.floor + 'F';
    return {
      zh: p.name,
      en,
      compactEn: r
        ? wingNames[p.block.key].split(' · ')[0] + ' ' + p.floor + 'F · ' +
          (r.code ? 'G' + (Math.floor(r.code / 100) + 6) + ' Class ' + (r.code % 100) : typeNames[r.kind] || 'Room ' + r.number)
        : en,
      short,
      note: [r ? place(r) + ' · ' + r.label + (r.code ? '（班牌示意）' : '') : p.name, en],
    };
  }
  function stand() {
    if (seated) {
      move.p.yaw = seated.yaw;
      move.p.pitch = seated.pitch;
      seated = null;
      update();
    }
  }
  $('chalkSwitch').onclick = () => {
    const r = where(kit, move.p)?.room;
    if (!r || r.kind !== 'class') return;
    r.fullBoard = !r.fullBoard;
    update();
  };
  const chosenSeats = new Map();
  const seatKey = r => r.id+(r.desks?.era||'');
  function sit(key = null) {
    const r = where(kit, move.p)?.room;
    if (!r || r.kind !== 'class') return;
    const loc = chairView(r, key || chosenSeats.get(seatKey(r)));
    if (!seated) seated = { ...move.p };
    seated.loc = loc;
    chosenSeats.set(seatKey(r), loc.key);
    move.p.yaw = loc.yaw;
    move.p.pitch = loc.pitch;
    move.reset();
    update();
    notify(
      tr(
        '第' + loc.row + '排 · 靠窗数第' + loc.col + '座　移动时起身',
        'Row ' + loc.row + ' · Seat ' + loc.col + '　Move to stand up',
      ),
    );
  }
  $('sit').onclick = () => {
    if (seated) {
      stand();
      bell('end');
    } else {
      sit();
      if (seated) bell('begin');
    }
  };
  $('seatChoice').onclick = () => {
    const r = where(kit, move.p)?.room;
    if (!r || r.kind !== 'class') return;
    const {seats,rows:seatRows,era,pairs}=arrangement(r);
    const layout = [];
    const slots = seats.map((z, i) => {
      if (i > 0 && i % 2 === 0) layout.push((seats[i - 1] - z > 1.27 ? '.53' : '.36') + 'fr');
      layout.push('minmax(0,1fr)');
      return layout.length;
    });
    const modal = $('seatPanel'),
      grid = $('seatPlan');
    const selected = seated?.loc?.key || chosenSeats.get(seatKey(r));
    grid.style.setProperty('--columns', layout.join(' '));
    $('seatPlace').textContent = tr(
      r.label + ' · ' + (era ? (era==='early'?'2016 前':'2016 后')+' · '+pairs.length+' 列 '+seatRows+' 排' : r.block.name + ' ' + r.number + ' 室'),
      label(r) + ' · ' + r.number,
    );
    grid.replaceChildren();
    for (let i = 0; i < seatRows; i++)
      for (let j = 0; j < seats.length; j++) {
        const b = document.createElement('button');
        const row = i + 1,
          col = j + 1,
          id = row + '-' + col;
        b.dataset.seat = id;
        b.setAttribute('aria-label', tr('第' + row + '排，第' + col + '座', 'Row ' + row + ', seat ' + col));
        b.setAttribute('aria-pressed', String(id === selected));
        b.textContent = String(i * seats.length + col).padStart(2, '0');
        b.style.gridColumn = slots[j];
        b.style.gridRow = row;
        b.onclick = () => {
          modal.close();
          sit(id);
        };
        grid.append(b);
      }
    move.reset();
    modal.showModal();
    const pick = grid.querySelector('[aria-pressed=true]');
    modal.querySelector('.panelScroll').scrollTop = 0;
    if (pick) {
      pick.focus({ preventScroll: true });
      pick.scrollIntoView({ block: 'nearest' });
    }
  };
  function view() {
    const v = move.getView();
    if (!seated) return v;
    if (Math.hypot(move.p.x - seated.x, move.p.z - seated.z, move.p.y - seated.y) > 0.001) {
      stand();
      return move.getView();
    }
    const r = where(kit, move.p)?.room;
    if (!r) {
      stand();
      return v;
    }
    return { ...v, x: seated.loc.x, z: seated.loc.z, y: r.y + 1.196 };
  }
  function refreshSeat(r) {
    // The central aisle of a four-column room becomes a row of desks.
    // Keep the walker in this classroom, in the closest new open aisle.
    const { x, z, y, yaw, pitch } = move.p;
    if (!move.limits(x, z, y)) {
      const ca = Math.cos(r.angle),
        sa = Math.sin(r.angle);
      const u = (x - r.x) * ca - (z - r.z) * sa;
      const mid = (x - r.x) * sa + (z - r.z) * ca;
      const line = r.desks.pairs.map((pair) => (pair[0] + pair[1]) / 2);
      const aisles = line.slice(1).map((v, i) => (v + line[i]) / 2);
      for (const v of aisles.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))) {
        const px = r.x + ca * u + sa * v,
          pz = r.z - sa * u + ca * v;
        if (!move.limits(px, pz, y)) continue;
        move.place([px, pz, yaw, pitch], y, true);
        break;
      }
    }
    if (!seated) return;
    const loc = chairView(r, chosenSeats.get(seatKey(r)) || seated.loc.key);
    chosenSeats.set(seatKey(r), loc.key);
    seated.loc = loc;
    seated.x = move.p.x;
    seated.z = move.p.z;
    seated.y = move.p.y;
    move.p.yaw = loc.yaw;
    move.p.pitch = loc.pitch;
    update();
  }
  return { update, view, stand, sit, refreshSeat, pickSign, showSign, seat: () => seated?.loc?.key, room: () => where(kit, move.p)?.room };
}
