import * as T from 'three';
import { half, PI, clamp, surface, labelTexture, paintMat } from '../engine/kit.js';
import { LOW, minBase, minDeck, MIN_HALL as hall, MIN_PASSAGE, level } from '../grounds/terrain.js';

const { back: front, liftXs: centres, liftDepth: depth, liftWidth } = hall;
const halfWidth = liftWidth / 2;
export const minFloor = n => n === 1 ? LOW + hall.floor : minDeck(n);

// Car numbers run left to right when facing the lift bank. A direct tap
// takes precedence over the nearest-car shortcut on the HUD.
export function nearestCar(p) {
  return p.x <= (centres[0] + centres[1]) / 2 ? 1 : 2;
}
export function inCabin(p) {
  return p.z < front && p.z > front - depth && Math.abs(p.x - centres[nearestCar(p) - 1]) < halfWidth;
}
export function liftLanding(p) {
  const dx = Math.abs(p.x - centres[nearestCar(p) - 1]);
  if (p.z < front - depth || p.z > front + 4.86 || dx > 1.84) return 0;
  const n = Math.round((p.y - 1.69 - minBase) / 4) + 1;
  if (n < 1 || n > 6 || Math.abs(p.y - minFloor(n) - 1.69) > .37) return 0;
  if (p.z < front && !inCabin(p)) return 0;
  if (p.z < front + .32 && dx > halfWidth) return 0;
  if (p.x > hall.right || p.x < hall.left) return 0;
  return n;
}
export function liftPose(floor, car = 2) {
  const x = centres[car - 1], z = front - 1.18;
  return [x, z, PI, -.016, minFloor(floor) - level(x,z) + .021];
}

// Each lift has a separate, walkable car on every floor. The opaque doors close for
// the transfer. There is no accessible void running through the six slabs.
export function makeMinLift(k, block) {
  const { local, box, wall, board, put, deck, mat } = k;
  const steel = 0xbabbb5, edge = 0x433e38;
  const lamp = new T.MeshBasicMaterial({color:0xfffbe9});
  const face = surface(96,128,(g,w,h)=>{
    const metal = g.createLinearGradient(0,0,w,7);
    for (const [a,b] of [[0,'#868c89'],[.21,'#c2c5c0'],[.53,'#a2a7a2'],[.88,'#c9cac3'],[1,'#838981']])
      metal.addColorStop(a,b);
    g.fillStyle=metal;g.fillRect(0,0,w,h);
    for(let j=0;j<h;j+=2){
      g.fillStyle='rgba(78,76,65,'+(.03+.043*Math.sin(11*j))+')';g.fillRect(0,j,w,1);
    }
    g.fillStyle='#434743';g.fillRect(0,0,1,h);g.fillRect(w-1,0,1,h);
  });
  const title = labelTexture('电 梯',{w:220,h:83,size:53,bg:'#28645e',ink:'#fff8e8',brush:false});
  const button = surface(90,288,(ctx,w,h) => {
    const grad=ctx.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,'#eceeea');grad.addColorStop(.6,'#aaaead');grad.addColorStop(1,'#dadbd5');
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#272c2e';ctx.fillRect(13,15,64,59);
    ctx.fillStyle='#ffc67b';ctx.font='bold 36px sans-serif';ctx.textAlign='center';ctx.fillText('↕',45,56);
    for (const d of [-1,1]) {
      const y=178+d*40;
      ctx.beginPath();ctx.arc(45,y,30,0,PI*2);ctx.fillStyle='#4b504e';ctx.fill();
      ctx.beginPath();ctx.arc(45,y,25,0,PI*2);ctx.fillStyle='#d6d7d4';ctx.fill();
      ctx.fillStyle='#2b4348';ctx.beginPath();ctx.moveTo(45,y+d*12);
      ctx.lineTo(31,y-d*7);ctx.lineTo(59,y-d*7);ctx.closePath();ctx.fill();
    }
  });
  const panel = surface(144,440,(g,w,h) => {
    g.fillStyle='#414948';g.fillRect(0,0,w,h);
    g.fillStyle='#cfdbd5';g.font='bold 23px sans-serif';g.textAlign='center';g.fillText('敏苑',72,41);
    g.fillStyle='#e9ce89';g.fillRect(19,58,106,3);
    for(let i=0;i<6;i++){
      const x=42+60*(i%2), y=124+Math.floor(i/2)*104;
      g.beginPath();g.arc(x,y,25,0,2*PI);g.fillStyle='#cfd2ca';g.fill();
      g.fillStyle='#1b302d';g.font='bold 29px sans-serif';g.fillText(String(5-2*Math.floor(i/2)+i%2),x,y+10);
    }
  });
  const doors = new T.InstancedMesh(k.shapes.box,paintMat(face,{emissive:0x191b1b}),2*centres.length*block.floors);
  doors.name='minLiftDoors';
  doors.instanceMatrix.setUsage(T.DynamicDrawUsage);
  k.scene.add(doors);
  const scratch = new T.Object3D(), states = [];
  const seal = (x,y,z,w,h,d,color,m=mat.base) => box(x,y,z,w,h,d,color,m,false);
  function leaves(i,open) {
    const centre = centres[i % centres.length], floor = Math.floor(i / centres.length) + 1;
    const width=Math.max(.001, .539*(1-open));
    for (const side of [-1,1]) {
      // Only the part of each leaf outside the pocket remains visible.
      scratch.position.set(centre+side*(.541-width/2),minFloor(floor)+1.092,front-.016);
      scratch.rotation.y=0;
      scratch.scale.set(width,2.154,.042);
      scratch.updateMatrix();
      doors.setMatrixAt(2*i+(side===1?1:0),scratch.matrix);
    }
    doors.instanceMatrix.needsUpdate=true;
  }
  for(let floor=1;floor<=block.floors;floor++) for(const centre of centres){
    const y=minFloor(floor), height=minFloor(floor+1)-y-.17;
    leaves(states.length,0);
    states.push(0);
    local(centre,y,front,0,()=>{
      const r=halfWidth-.045;
      // A tiled reveal, metal jambs, threshold tracks and a lit level display.
      for(const side of [-1,1]){
        seal(side*r,height/2,-depth/2,.092,height,depth,0xeeeae0,mat.facade);
        wall(side*r,-depth/2,.087,depth,0,height).pad=.12;
        seal(side*(r-.056),1.16,-depth/2,.029,2.31,depth-.15,steel);
        seal(side*(r-.082),.92,-depth/2,.045,.053,depth-.37,edge);
        seal(side*.647,height/2,0,.211,height,.179,0xe7e3d6,mat.facade);
        wall(side*.647,0,.211,.16,0,height).pad=.114;
        seal(side*.606,1.102,.09,.133,2.205,.105,edge,mat.granite);
        seal(side*.552,1.093,.146,.021,2.186,.012,steel);
      }
      seal(0,height/2,-depth+.043,hall.liftWidth,height,.094,0xece7db);
      wall(0,-depth+.04,hall.liftWidth,.097,0,height).pad=.133;
      seal(0,1.16,-depth+.108,1.323,2.32,.04,0xb5bab6);
      seal(0,1.535,-depth+.132,1.109,.925,.036,0x929e9f);
      seal(0,1.535,-depth+.151,1.052,.866,.011,0xb5c6c7);
      seal(0,.899,-depth+.176,1.22,.061,.059,0x656e69);
      seal(0,.101,-depth+.145,1.3,.178,.024,edge);
      seal(0,2.319,-depth/2,1.35,.145,depth-.1,0xe6e8de);
      seal(0,2.236,-depth/2,1.08,.028,1.202,0xffffff,lamp);
      wall(0,-depth/2,1.48,depth,2.23,height).pad=.009;
      seal(0,-.053,-depth/2,1.448,.134,depth,0xb8aea0,mat.granite);
      deck(0,-depth/2,1.47,depth+.041,.014);
      for (const z of [-.038,.011,.064]) seal(0,.019,z,1.109,.017,.028,edge);
      seal(0,2.242,.086,1.346,.131,.121,edge,mat.granite);
      seal(0,(height+2.26)/2,0,1.33,height-2.26,.157,0xe8e5dc,mat.facade);
      seal(0,2.397,.108,.427,.168,.059,edge);
    });
  }
  // Sliding the leaves only reduces their visible width, so the closed
  // doors give us a conservative bounding sphere for all six levels.
  doors.computeBoundingSphere();
  const controls=paintMat(panel), call=paintMat(button), legend=paintMat(title);
  k.detailLayer('liftDisplays',()=>{
    for(let floor=1;floor<=block.floors;floor++){
      const display=surface(248,88,(ctx,w,h)=>{
        ctx.fillStyle='#181d1f';ctx.fillRect(0,0,w,h);
        ctx.fillStyle='#ffb878';ctx.font='bold 57px monospace';
        ctx.fillText(String(floor).padStart(2,'0'),90,65);
        ctx.font='36px sans-serif';ctx.fillText(floor===6?'▼':'▲',32,54);ctx.fillText('F',169,60);
      });
      const levelDisplay = new T.MeshBasicMaterial({map:display});
      centres.forEach((centre,car) => local(centre,minFloor(floor),front,0,()=>{
        board(0,2.397,.143,.388,.139,levelDisplay);
        board(-halfWidth+.13,1.312,-.361,.232,.719,controls,half);
        board(car ? -.922 : .922,1.264,.108,.163,.542,call);
        if (floor === 1) board(car ? .433 : -.433,2.389,.112,.315,.117,legend);
      }));
    }
  });
  const cast=new T.Raycaster(),ndc=new T.Vector2();
  function hit(p,camera,x,y) {
    const n = liftLanding(p);
    if (!n) return 0;
    cast.setFromCamera(ndc.set(x,y),camera);
    const d = cast.ray.direction;
    if (inCabin(p)) {
      if (Math.abs(d.x) < .001) return 0;
      const car = nearestCar(p);
      const t = (centres[car-1]-halfWidth+.13-p.x)/d.x;
      return t>0 && p.z+t*d.z<front-.12 && p.z+t*d.z>front-.66 &&
        Math.abs(p.y+t*d.y-minFloor(n)-1.31)<.51 ? car : 0;
    }
    if (d.z > -.02) return 0;
    const t = (front+.108-p.z)/d.z;
    if (t<=0 || Math.abs(p.y+t*d.y-minFloor(n)-1.185)>1.288) return 0;
    const at = p.x + t*d.x, car = nearestCar({x:at});
    return Math.abs(at-centres[car-1]) <= 1.14 ? car : 0;
  }
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let moved = false, arriving = -1;
  return {
    hit,
    get moving(){return moved},
    arrive(floor,car) {
      arriving = (floor-1)*centres.length + car-1;
      states[arriving] = reduced ? 1 : 0;
      leaves(arriving,states[arriving]);
      if (reduced) arriving = -1;
      moved = true;
    },
    update(p,dt) {
      moved = false;
      const car = nearestCar(p), dx = Math.abs(centres[car-1]-p.x);
      k.setLayer('liftDisplays',dx < 16 && Math.abs(p.z-front) < 11);
      // Also keep the sight lines open down both long galleries.
      const nearPassage = (p.x > -67 && p.x < -30 && p.z < -63 && p.z > -102) ||
        (Math.abs(p.x - MIN_PASSAGE.westX)<2.1 && p.z < -41 && p.z > -79) ||
        (Math.abs(p.z - MIN_PASSAGE.alongZ)<2.1 && p.x > -40 && p.x < -2);
      for (let i=1; i<block.floors; i++)
        k.setLayer('minPassage'+i, nearPassage && Math.abs(p.y-minFloor(i+1)-1.69)<3.52);
      const floor = liftLanding(p);
      const current = floor ? (floor-1)*centres.length + car-1 : -1;
      if (arriving !== current) arriving = -1;
      const distance = Math.hypot(dx,front-p.z);
      for(let i=0;i<states.length;i++){
        const target = current===i && (inCabin(p) || (distance<1.86 && dx<.87)) ? 1 : 0;
        if (states[i]===target) continue;
        const opening = arriving===i;
        // Clear the threshold ahead of an early step, even at a low frame rate.
        const inc = reduced || (!dt && !opening) ? 1 : dt * (opening ? 1.88 : 2.3);
        const clearance=target ? clamp(opening ? (1.04-distance)/.57 : (1.86-distance)/1.03,0,1) : 0;
        states[i]=Math.max(clearance,clamp(states[i]+(target?inc:-inc),0,1));
        if (opening && states[i]===1) arriving=-1;
        moved=true;
        leaves(i,states[i]);
      }
    },
  };
}
