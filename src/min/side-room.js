import * as T from 'three';
import { MIN_SIDE_ROOM as room } from '../grounds/terrain.js';
import { half, clamp } from '../engine/kit.js';

const { left, right, door, width, front, back } = room;
const hinge = door + width / 2;
const jamb = door - width / 2;
const enamel = 0xf3f0e3;

// This is a separate room, not a numbered teaching space. The footage
// establishes the door and the tiled return. Furnishings are illustrative.
export function sideRoom(k, floor, cap) {
  const { box, mat, wall, at } = k;
  const panel = (a,b,base,h) => {
    box((a+b)/2, floor+base+h/2, front, b-a, h, .145, 0xf0eee8, mat.tile);
    wall((a+b)/2, front, b-a, .145, floor+base, floor+base+h).pad=.135;
    if (!base) box((a+b)/2,floor+.079,front-.072,b-a,.149,.05,0x837e72,mat.granite,false);
  };
  panel(left,jamb,0,cap-floor-.18);
  panel(hinge,right,0,cap-floor-.18);
  panel(jamb,hinge,2.37,cap-floor-2.55);
  for(const x of [jamb,hinge]) box(x,floor+1.187,front,.083,2.38,.211,enamel);
  box(door,floor+2.37,front,width+.09,.081,.219,enamel);
  box(door,floor+.021,front,width,.015,.322,0x9c958b,mat.granite,false);
  const lampX=(left+right)/2;
  box(lampX,cap-.327,(front+back)/2,1.082,.11,.287,0xd4cbbb,mat.base,false);
  box(lampX,cap-.389,(front+back)/2,.977,.026,.232,0xfffbe9,mat.base,false);
  // Storage is on the far and left walls. Leave a clear inward swing.
  const rack=left+.499, mid=(front+back)/2, run=back-front-.25;
  wall(rack,mid,.593,run,floor,floor+2.01).pad=.16;
  for(const u of [-1,1])for(const z of [mid-run/2+.036,mid+run/2-.036])
    box(rack+.25*u,floor+1,z,.043,1.99,.051,0x627372,mat.base,false);
  for(let i=0;i<5;i++) {
    const y=floor+.115+.45*i;
    box(rack,y,mid,.584,.049,run,0xbbc7c0,mat.base,false);
    for(let j=0;j<2;j++){
      if (i+j===3 || i===4) continue;
      const z=mid+(j-.5)*.54;
      const c=[0xdac496,0xa0b3b6,0xc2a77c][(i+j)%3];
      box(rack,y+.157,z,.443,.265,.45,c,mat.base,false);
      box(rack+.224,y+.173,z,.01,.074,.183,0xfbf5df,mat.base,false);
    }
  }
  const cx=left+2.38;
  wall(cx,back-.305,1.802,.45,floor,floor+1.19).pad=.149;
  box(cx,floor+.641,back-.305,1.797,1.135,.446,0xc2c7bf,mat.base,false);
  for(const u of [-.59,0,.59]){
    box(cx+u,floor+.65,back-.54,.569,1.059,.025,0xdbded2,mat.base,false);
    box(cx+u+.209,floor+.781,back-.586,.027,.192,.058,0x65645d,mat.base,false);
    for(let j=0;j<4;j++) box(cx+u,floor+.219+j*.044,back-.56,.323,.014,.01,0x8f9693,mat.base,false);
  }
  const base=at(door,floor,front).y;
  const leaf={ base, angle:0, goal:0, held:false };
  (k.sideDoors??=[]).push(leaf);
  // A single broad-phase cell covers the complete arc, with a precise
  // segment for the current position. Never block the corridor itself.
  const block=wall(door,front+width/2,width,width,floor,floor+2.36);
  block.pad=.209;
  block.blocks=(x,z)=>distance(x,z,leaf.angle)<.202;
}
function distance(x,z,angle) {
  const u=hinge-x, v=z-front, c=Math.cos(angle), s=Math.sin(angle);
  const at=clamp(u*c+v*s,0,width);
  return Math.hypot(u-c*at,v-s*at);
}

// All five leaves share one instanced panel. The white door in the still
// has six moulded panels, dark hinges and a lever, with no vision window.
export function sideDoors(k) {
  const parts=[[0,1.184,0,width-.075,2.311,.065,0xedeadf]];
  for(const s of [-1,1]) {
    for(const x of [-.226,.226])for(const [h,ht] of [[.438,.564],[1.288,.918],[2.017,.313]]){
      parts.push([x,h,s*.039,.35,ht,.021,0xd4d2c7],[x,h,s*.053,.299,ht-.054,.016,0xeeeada]);
    }
    for(const h of [.293,1.118,2.133])parts.push([width/2-.031,h,s*.045,.049,.119,.047,0x544a3c]);
    parts.push([-.382,1.068,s*.057,.069,.146,.048,0x574f43],[-.323,1.058,s*.103,.155,.035,.056,0x4c473f]);
  }
  const doors=k.sideDoors||[],count=parts.length;
  const mesh=new T.InstancedMesh(k.shapes.box, new T.MeshLambertMaterial(),count*doors.length);
  mesh.name='minSideDoors';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  const matrix=new T.Matrix4(),rotation=new T.Matrix4();
  function position(d,index,initial=false){
    rotation.makeRotationY(d.angle).setPosition(hinge,d.base,front);
    for(let j=0;j<count;j++){
      const [x,y,z,w,h,depth,tint]=parts[j],n=index*count+j;
      matrix.makeScale(w,h,depth).setPosition(x-width/2,y,z).premultiply(rotation);
      mesh.setMatrixAt(n,matrix);
      if(initial)mesh.setColorAt(n,new T.Color(tint));
    }
    mesh.instanceMatrix.needsUpdate=true;
  }
  doors.forEach((d,i)=>position(d,i,true));
  k.scene.add(mesh);
  const ray=new T.Raycaster(),mouse=new T.Vector2();
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let moving=false, active=null, anyOpen=false;
  return {
    get moving(){return moving},
    hit(p,camera,x,y){
      if(!active||Math.abs(p.x-door)>4.35||Math.abs(p.z-front)>3.31)return null;
      ray.setFromCamera(mouse.set(x,y),camera);
      const a=active.angle,c=Math.cos(a),s=Math.sin(a),dir=ray.ray.direction;
      const denom=s*dir.x+c*dir.z;
      if(Math.abs(denom)<.01)return null;
      const t=((hinge-p.x)*s+(front-p.z)*c)/denom;
      const along=(hinge-p.x-t*dir.x)*c+(p.z+t*dir.z-front)*s;
      const h=p.y+t*dir.y-active.base;
      if(t<=0||t>4.55||along<0||along>width||h<0||h>2.35)return null;
      if(p.z>front+.12 && (p.z>back || p.x<left || p.x>right))return null;
      return active;
    },
    open(d){d.held=true;d.goal=half;moving=true},
    update(p,dt){
      moving=false;active=null;
      const dx=Math.abs(p.x-door), dz=Math.abs(p.z-front);
      const inRange=dx<6 && dz<4.3;
      mesh.visible=dx<38 && dz<6.5 && p.y>doors[0]?.base;
      if(!inRange && !anyOpen)return;
      anyOpen=false;
      for(let i=0;i<doors.length;i++){
        const d=doors[i], same=inRange && p.y>d.base+.07 && p.y<d.base+3.87;
        if(same)active=d;
        if(!same||dx>3.9||dz>3.3)d.held=false;
        const within=same && dx<.804 && (dz<1.09 || (p.z>front && dz<width+.29 && d.angle>0));
        d.goal=within||d.held ? half : 0;
        if(d.angle || d.goal)anyOpen=true;
        if(d.angle===d.goal)continue;
        const step=reduced||!dt||!same ? half : dt*6.24;
        let next=d.angle+clamp(d.goal-d.angle,-step,step);
        if(d.goal && within && dz<.61)next=half;
        if(same && dx<1.5 && dz<1.52){
          // Do not sweep through someone standing just inside the room.
          if(!d.goal && [next,(next+d.angle)/2,0].some(a=>distance(p.x,p.z,a)<.325))continue;
          if(d.goal && distance(p.x,p.z,next)<.226 && p.z>front+.22)next=half;
        }
        d.angle=next;moving=true;
        position(d,i);
      }
    },
  };
}
