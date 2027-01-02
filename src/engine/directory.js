import { MIN_HALL as hall, MIN_ATRIUM as atrium, MIN_SIDE_ROOM as side, MIN_LINK as link, minBase, YI_RETURN as elbow, inYiReturn, parkingPart } from '../grounds/terrain.js';
import {inCabin} from '../min/min-lift.js';
// The room number identifies a doorway in the reconstruction. It is deliberately
// independent of class labels and of the school's later examination-seat codes.
export const gradeNames = ['初一', '初二', '初三'];
export const classNumbers = gradeNames.flatMap((_, i) =>
  Array.from({ length: 24 }, (_, j) => (i + 1) * 100 + j + 1),
);
export const className = (code) =>
  code ? gradeNames[Math.floor(code / 100) - 1] + '（' + (code % 100) + '）班' : '';
export const placeName = (room) =>
  room.block.name + ' · ' + room.block.wing + ' ' + room.floor + ' 楼' +
  (room.kind === 'lecture' ? '' : ' · ' + room.number + ' 室');

// Keep old room links working without adding a phantom room to the plan.
// Class codes (including first-year class 13) are a separate namespace.
export const lectureRoomId = 'cm-101';
export const linkedRoomId = id => id === 'cs-113' ? lectureRoomId : id;
const key = 'yuss2012.room-labels.2', legacy = 'yuss2012.room-labels.1';

// Each old class slot now has a different physical address. A class moved
// to an empty study bay must not cancel all the other saved swaps, even
// when its old fifth-floor room and the corresponding sixth-floor room
// were both occupied. Keep surviving rooms first and fill free slots last.
export function migrateLabels(stored, initial, available) {
  if (!Array.isArray(stored) || stored.length !== classNumbers.length ||
      !stored.every(id=>typeof id==='string') || new Set(stored).size!==stored.length) return null;
  const spare = new Set(available.filter(r=>!r.initial && /^m[nw]-6/.test(r.id)).map(r=>r.id));
  const free = new Set(initial.values());
  const data=stored.map(id=>{
    const m=id.match(/^m[nw]-([2-6])0([1-8])$/);
    if (!m) return id;
    const floor=Number(m[1]), slot=Number(m[2]);
    if (floor<=4) return initial.get(300+(floor-2)*8+slot);
    return spare.delete(id) ? id : null;
  });
  for (const id of data) free.delete(id);
  return data.map((id,i)=>{
    if (id!==null) return id;
    const own=initial.get(classNumbers[i]), wing=stored[i].slice(0,2);
    const next=[...spare].find(v=>v.startsWith(wing)) ?? spare.values().next().value ??
      (free.has(own) ? own : free.values().next().value);
    spare.delete(next);
    free.delete(next);
    return next;
  });
}
export function makeDirectory(rooms) {
  const available = rooms.filter((a) => a.canAssign);
  const initial = new Map(available.filter((a) => a.initial).map((a) => [a.initial, a.id]));
  const byId = new Map(rooms.map((a) => [a.id, a]));
  const index = new Map();
  let mapping = new Map(initial);
  const refresh = () => {
    index.clear();
    for (const a of rooms) a.code = 0;
    for (const [code, id] of mapping) {
      const a = byId.get(id);
      a.code = code;
      index.set(code, a);
    }
    for (const a of rooms) {
      a.label = className(a.code) || a.subject;
      a.custom = a.initial !== a.code;
      a.drawSign?.();
    }
  };
  try {
    const saved=localStorage.getItem(key);
    const stored=JSON.parse(saved ?? localStorage.getItem(legacy));
    const data=saved===null ? migrateLabels(stored,initial,available) : stored;
    if (
      Array.isArray(data) &&
      data.length === classNumbers.length &&
      data.every((id) => byId.get(id)?.canAssign) &&
      new Set(data).size === data.length
    )
      mapping = new Map(classNumbers.map((c, i) => [c, data[i]]));
  } catch {}
  function save() {
    refresh();
    try {
      if (classNumbers.some((c) => initial.get(c) !== mapping.get(c)))
        localStorage.setItem(key, JSON.stringify(classNumbers.map((c) => mapping.get(c))));
      else localStorage.removeItem(key);
      localStorage.removeItem(legacy);
      return true;
    } catch {
      return false;
    }
  }
  function exchange(code, id) {
    const target = byId.get(id),
      origin = index.get(code);
    if (!target?.canAssign || !origin) return false;
    if (target.code) mapping.set(target.code, origin.id);
    mapping.set(code, id);
    return save();
  }
  refresh();
  return {
    rooms,
    available,
    index,
    byId,
    exchange,
    restore: () => {
      mapping = new Map(initial);
      return save();
    },
  };
}
// Some wings have a walk-through ground level. Floor 2 must never be
// interpreted as floor 1 by array index after that level is omitted.
export const facilityAt = (block, floor) => block?.facilities?.find(row => row.floor === floor);

export function where(kit, p) {
  const b = kit.blocks.find(
    (b) =>
      ((Math.abs(p.x - b.x) <= b.w / 2 + 0.04 && Math.abs(p.z - b.z) <= b.d / 2 + 0.04) ||
        b.returns?.some(r=>Math.abs(p.x-r.x)<=r.w/2+.04 && Math.abs(p.z-r.z)<=r.d/2+.04) ||
        (b.apron && p.y<b.y+b.step && Math.abs(p.x-b.apron.x)<=b.apron.w/2 && Math.abs(p.z-b.apron.z)<=b.apron.d/2) ||
        (b.annex && Math.abs(p.x-b.annex.x)<b.annex.w/2 && Math.abs(p.z-b.annex.z)<b.annex.d/2)) &&
      p.y < b.y + b.height &&
      p.y > b.y - (b.rise||0) + 0.4,
  );
  if(!b && inYiReturn(p.x,p.z) && p.y>minBase+link.step+.398 && p.y<minBase+link.step*6){
    const block=kit.blocks.find(a=>a.key==='yn');
    const floor=Math.max(2,Math.min(block.floors,Math.round((p.y-block.y-1.69)/block.step)+1));
    return {block,floor,name:'毅苑 · '+floor+' 楼 · '+(p.z<elbow.bend?'窗边走廊':'蓝玻璃转角')};
  }
  if(!b && p.x>=link.left && p.x<=link.right && p.z>=link.rear &&
    p.z<=link.front && p.y>=-.99 && p.y<minBase+link.step*6){
    const block=kit.blocks.find(a=>a.key===(p.x<link.gateX?'mn':'yn'));
    const floor=Math.max(1,Math.min(block.floors,Math.round((p.y-block.y-1.69)/block.step)+1));
    return {block,floor,name:'敏苑与毅苑 · '+floor+' 楼 · '+(floor===1?'铁门':'连通短廊')};
  }
  if (!b) return null;
  const relative=p.y-b.y-1.69;
  const deck=(b.key==='mn'||b.key==='mw')&&parkingPart(p);
  const raisedLanding=(b.key==='mw'||b.key==='mn') && b.stairs.some(
    s=>(s.enclosed || s.outside) && Math.abs(p.x-s.x)<s.w/2 && Math.abs(p.z-s.z)<s.d/2);
  const floor = raisedLanding && relative<(b.step+hall.floor)/2 ? 1 :
    Math.max(1,Math.min(b.floors,Math.round(relative/b.step)+1));
  const r = b.rooms.find(
    (r) => r.floor === floor && Math.abs(p.x - r.x) < r.w / 2 - 0.015 && Math.abs(p.z - r.z) < r.d / 2 - 0.015,
  );
  const facility = facilityAt(b, floor)?.rooms.find(
    (r) => Math.abs(p.x - r.x) < r.w / 2 && Math.abs(p.z - r.z) < r.d / 2,
  );
  const atCounter = floor === 1 && b.counter && p.x <= b.counter.center.x &&
    b.counter.center.x - p.x < 4.99 && Math.abs(p.z - b.counter.center.z) < 2.8;
  const smallRoom = b.key === 'mn' && floor > 1 && p.x > side.left && p.x < side.right &&
    p.z > side.front && p.z < side.back;
  const cabin=b.key==='mn' && inCabin(p);
  const stair = b.stairs.find(s => {
    const bounds = floor > 1 && s.upper ? s.upper : s;
    return Math.abs(p.x-bounds.x)<bounds.w/2 && Math.abs(p.z-bounds.z)<bounds.d/2;
  });
  const lobby = !stair && b.key==='mn' && p.z<(floor===1?hall.entrance:atrium.front) && p.z>hall.back &&
    p.x>=hall.left && p.x<hall.right &&
    (floor!==1 || Math.abs(p.y-hall.floor-b.y+b.rise-1.69)<.75);
  return {
    block: b,
    floor,
    room: r,
    counter: atCounter ? b.counter : null,
    stair,
    facility,
    name:
      b.name +
      ' · ' +
      floor +
      ' 楼 · ' +
      (smallRoom ? '走廊小间' : cabin ? '电梯' : lobby ? (floor===1?'大厅':'电梯厅') : atCounter ? '售货窗' : r
        ? r.label
        : facility
          ? facility.name
          : stair
            ? stair.title
            : floor === 1
              ? (deck==='turn'||deck==='cycles') ? '自行车棚' : deck==='electric' ? '电动车棚' : b.groundName
              : b.wing + '走廊'),
  };
}
