import { Raycaster } from 'three';
import { wallTile } from './inner-passage.js';
import { paintMat, surface } from '../engine/kit.js';

// All 72 class labels share the existing atlas. Keep the physical room
// number separate so changing the occupants never changes the door number.
export const signSize = { w: 368, h: 152, width: .942, height: .389 };
export function signCopy(room) {
  if (!room.code) return [room.subject, ''];
  const grade = Math.floor(room.code / 100), n = room.code % 100;
  return ['初' + '一二三'[grade - 1] + '年级（' + n + '）班', 'Grade ' + grade + '–Class (' + n + ')'];
}
export function paintClassSign(g, room) {
  const { w, h } = signSize;
  const [main, sub] = signCopy(room);
  const white = g.createLinearGradient(0, 0, w, h);
  white.addColorStop(0, '#f6f7f6');
  white.addColorStop(.7, '#fffefa');
  white.addColorStop(1, '#eceff2');
  g.fillStyle = white;
  g.fillRect(0,0,w,h);
  for (const [colour,y,p,q,r] of [
    ['#acd9e9',120,142,134,100], ['#6db3d8',130,146,144,113],
    ['#2979bc',134,141,158,128], ['#104c9a',144,149,161,139]
  ]) {
    g.beginPath();
    g.moveTo(0,y);
    g.bezierCurveTo(w*.27,p,w*.63,q,w,r);
    g.lineTo(w,h);g.lineTo(0,h);g.closePath();
    g.fillStyle=colour;g.fill();
  }
  g.fillStyle='#214b86';
  g.fillRect(0,0,5,h);g.fillRect(w-5,0,5,h);
  // A small blue crest in the corner, drawn at atlas resolution.
  g.fillStyle='#b9dbe8';g.beginPath();g.ellipse(38,20,19,8.5,-.13,0,2*Math.PI);g.fill();
  g.fillStyle='#165394';g.beginPath();g.moveTo(20,22);
  g.quadraticCurveTo(34,24,42,14);g.quadraticCurveTo(53,14,56,23);
  g.quadraticCurveTo(44,30,20,22);g.fill();
  g.beginPath();g.arc(35,15,3.1,0,2*Math.PI);g.fill();
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#141a22';
  g.font='600 42px "PingFang SC","Microsoft YaHei",sans-serif';
  g.fillText(main,w/2,sub?59:71,w-53);
  if(sub){
    g.fillStyle='#23344a';
    g.font='500 24px Arial,sans-serif';
    g.fillText(sub,w/2,99,w-96);
  }
}

let screen;
function glassDisplay() {
  return screen ??= paintMat(surface(160,274,(g,w,h)=>{
    g.fillStyle='#171a1f';g.fillRect(0,0,w,h);
    const glass=g.createLinearGradient(0,0,w,h);
    glass.addColorStop(0,'#536271');
    glass.addColorStop(.43,'#293549');
    glass.addColorStop(1,'#16212e');
    g.fillStyle=glass;g.fillRect(7,13,w-14,h-23);
    g.beginPath();g.moveTo(7,13);g.lineTo(w-7,13);g.lineTo(w-7,74);g.lineTo(7,148);
    g.fillStyle='#aebcd015';g.fill();
    g.fillStyle='#717e84';g.beginPath();g.arc(w/2,6,4,0,2*Math.PI);g.fill();
    g.fillStyle='#080e19';g.beginPath();g.arc(w/2,6,2.4,0,2*Math.PI);g.fill();
    g.fillStyle='#a9c7a7';g.fillRect(w/2-1,h-6,3,2);
  }));
}

// Reuse the same dark panel at the junction of the north gallery.
export function wallScreen(k,x,y,z) {
  k.box(x,y,z,.735,1.235,.06,0x191f26,k.mat.base,false);
  k.board(x,y,z+.034,.727,1.224,glassDisplay());
}

export function classroomMarker(k, names, numbers, room, a, edge, h, pose) {
  const {box,mat,put,at} = k;
  const x=a-1.234, y=2.441;
  const {width,height} = signSize;
  const post = (x,y,z,w,h,d,c,m=mat.base) => box(x,y,edge+z,w,h,d,c,m,false);
  // The plaque is on the tiled pier left of the right-hinged leaf. In
  // particular it does not swing away with the door or cover the fanlight.
  post(x, h/2,.084,1.081,h-.064,.166,0xf4f3eb,wallTile());
  post(x,.091,.164,1.078,.182,.053,0x999c95);
  post(x,y,.186,width+.021,height+.016,.049,0x183d72);
  const repaint=names.add(x,y,edge+.213,width,height,'#174881',g=>paintClassSign(g,room));
  let previous;
  room.drawSign=()=>{
    if (previous===room.label) return;
    previous=room.label;
    repaint();
  };
  wallScreen(k,x,1.458,edge+.191);
  // The two small emergency lamps are beside the sign, never over the letters.
  if (room.block.key==='mw'||room.block.key==='mn'){
    const l=x-.895;
    post(l,2.018,.211,.47,.241,.16,0xe9e6dc);
    post(l+.117,2.018,.296,.112,.05,.015,0xbdb49a);
    for(const s of [-1,1]){
      post(l+s*.146,2.143,.232,.032,.11,.044,0xa49e8e);
      put('cyl',l+s*.146,2.236,edge+.257,.153,.077,.153,0x9c978f,mat.base,[1.36,0,0],false);
      put('cyl',l+s*.146,2.244,edge+.295,.124,.016,.124,0xf4f1d8,mat.base,[1.36,0,0],false);
    }
  }
  const number=String(room.number);
  for (const door of [a,-a]) {
    post(door,2.397,.139,.307,.117,.038,0x204779);
    numbers.add(door,2.397,edge+.161,.294,.106,'#195581',g=>{
      g.font='bold 56px Arial,sans-serif';
      g.fillStyle='#ffffff';g.textAlign='center';g.textBaseline='middle';
      g.fillText(number,96,41,165);
    },number);
  }
  // Keep both old rear-door waypoints. The signed entrance gets its own
  // direct link, lined up so a forward step still goes through the opening.
  room.signCenter=at(x,y,edge+.213);
  room.classDoor=at(a,0,edge);
  room.signedEntry=pose(at(a+.82,0,edge+2.515),-k.bearing()-.495,.221);
}

// Pick only the plaque the visitor is facing, on this side and this floor.
// The existing minimap caption doubles as the readable mobile label.
export function facingClass(location, p) {
  if (!location || location.room || location.facility || location.stair) return;
  const sx=Math.sin(p.yaw), sz=-Math.cos(p.yaw);
  let best, score=-1;
  for (const room of location.block.rooms) {
    if(!room.code || !room.signCenter || room.floor!==location.floor)continue;
    const dx=room.signCenter.x-p.x, dz=room.signCenter.z-p.z;
    const d2=dx*dx+dz*dz;
    if(d2>15.21 || d2<.011 || dx*Math.sin(room.angle)+dz*Math.cos(room.angle)>=0)continue;
    const alignment=(dx*sx+dz*sz)/Math.sqrt(d2);
    const rank=alignment-.018*d2;
    if(alignment>.841 && rank>score){score=rank;best=room}
  }
  return best;
}

// Hit only the face of a plaque or its vertical display. A tap on
// glazing, a door leaf or the reverse of the wall is not a sign tap.
const cast = new Raycaster();
export function pickClassSign(location, camera, x, y) {
  if(!location || location.room || location.stair || location.facility)return;
  const eye=camera.position;
  let ready=false;
  for(const r of location.block.rooms) {
    const v=r.signCenter;
    if(!r.code || !v || r.floor!==location.floor) continue;
    const dx=v.x-eye.x,dz=v.z-eye.z;
    if(dx*dx+dz*dz>23.04) continue;
    const sx=Math.sin(r.angle),sz=Math.cos(r.angle);
    const along=sx*dx+sz*dz;
    if(along>=-.01)continue;
    if(!ready){cast.setFromCamera({x,y},camera);ready=true}
    const d=cast.ray.direction, normal=d.x*sx+d.z*sz;
    if(normal>=-.02)continue;
    const t=along/normal;
    if(t>4.85)continue;
    const u=Math.abs((d.x*t-dx)*sz-(d.z*t-dz)*sx), height=eye.y+d.y*t-r.y;
    if((u<.516 && Math.abs(height-2.441)<.252) || (u<.388 && height>.793 && height<2.123))return r;
  }
}
