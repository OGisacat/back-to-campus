import { constrained, recovering } from '../engine/viewport.mjs';
import * as T from 'three';
import { half, PI, surface } from '../engine/kit.js';
import { LOW, MIN_FIRST as stair, MIN_HALL as hall, minDeck } from '../grounds/terrain.js';
import { portraitParts, dressPortrait } from '../people/uniform.js';
import { cutMaterial } from '../people/tailoring.js';
import { mirrorMotion } from '../people/mirror-motion.js';

// Freestanding, parallel with the east windows. Keep the mirror, the
// reflected camera and the touch plane aligned with the same frame.
const base = LOW + hall.floor;
const { x, z } = hall.mirror;
const w = 2.399, h = 1.752, sill = .486;
const center = base + sill + h / 2;
const front = -half;
const nx=Math.sin(front), nz=Math.cos(front);
const faceX=x+nx*.034, faceZ=z+nz*.034;
const depthAt = p => (p.x-faceX)*nx + (p.z-faceZ)*nz;
const along = p => (p.x-faceX)*nz - (p.z-faceZ)*nx;

function etching() {
  return surface(768,560,(g,W,H)=>{
    const sheen=g.createLinearGradient(0,0,W,H);
    sheen.addColorStop(0,'#fffaeb43');
    sheen.addColorStop(.29,'#ffeccd08');
    sheen.addColorStop(.71,'#d8eeef05');
    sheen.addColorStop(1,'#e6edef32');
    g.fillStyle=sheen;g.fillRect(0,0,W,H);
    g.strokeStyle='#4237298e';g.lineWidth=2.6;
    for(const a of [-1,1])for(const b of [-1,1]){
      g.save();g.translate(a<0?W:0,b<0?H:0);g.scale(a,b);
      g.beginPath();g.moveTo(14,114);g.lineTo(14,53);
      g.bezierCurveTo(13,22,54,22,45,48);g.bezierCurveTo(30,71,18,34,35,43);
      g.moveTo(32,25);g.bezierCurveTo(33,2,74,12,59,30);g.bezierCurveTo(42,46,37,17,51,23);
      g.moveTo(66,15);g.lineTo(142,15);g.stroke();
      g.fillStyle='#59493592';g.beginPath();g.ellipse(18,17,4.3,11,-.82,0,2*PI);g.fill();
      g.restore();
    }
    g.fillStyle='#5144389e';g.font='bold 25px "Kaiti SC","Songti SC",serif';g.textAlign='center';
    g.fillText('云  大  附  中',W/2,52);
  });
}
export function mirrorFrame(k) {
  const {local,box,wall,mat,pole,put}=k;
  const wood=0x3c221c, trim=0x603a29, dark=0x281917;
  local(x,base,z,front,()=>{
    const bar=(u,y,d,a,b,c,col=wood)=>box(u,y,d,a,b,c,col,mat.base,false);
    bar(0,sill+h/2,-.033,w+.143,h+.161,.083,dark);
    // The return path from the right lift now passes behind the stand.
    // Recessed wood panels distinguish the back from the reflective face.
    for (let i=-1; i<=1; i++)
      bar(i*w/3,sill+h/2,-.078,w/3-.024,h-.054,.017,0x714735);
    for (const y of [sill+.18,sill+h-.18]) {
      bar(0,y,-.094,w+.04,.069,.035,trim);
      for (const u of [-1,1]) bar(u*(w/2-.068),y,-.116,.028,.028,.012,0xc2a475);
    }
    for(const s of [-1,1]){
      const post=s*(w/2+.092);
      bar(s*(w/2+.042),sill+h/2,0,.102,h+.192,.154);
      bar(s*(w/2+.007),sill+h/2,.057,.026,h,.038,trim);
      bar(0,sill+h/2+s*(h/2+.044),0,w+.192,.106,.155);
      bar(0,sill+h/2+s*(h/2+.006),.056,w,.022,.038,trim);
      bar(post,.707,0,.103,1.281,.183);
      for(const y of [.153,.291,1.293,1.39])bar(post,y,0,.158,.06,.216,trim);
      pole(post,1.43,0,.078,.08,wood,12);
      put('ball2',post,1.482,0,.07,.066,.07,trim,mat.base,0,false);
      for(const dir of [-1,1]){
        bar(post,.062,dir*.235,.218,.101,.288,dark);
        put('box',post,.143,dir*.164,.153,.113,.384,wood,mat.base,[dir*.271,0,0],false);
      }
    }
    bar(0,.355,0,w+.11,.124,.118);
    for(let i=0;i<10;i++) put('cyl',(i-4.5)*w/10,.31,0,.244,.091,.246,wood,mat.base,[half,0,0],false);
    wall(0,0,w+.312,.227,0,sill+h+.126).pad=.149;
    for(const s of [-1,1])wall(s*(w/2+.092),0,.217,.751,0,.334).pad=.124;
    k.contact(0,0,3.19,1.063,.021);
  });
}

// Keep a compact copy of only the lobby masonry. Drawing the entire world
// again for a reflection would double the campus cost on phones. The
// source instance buffers retain all transforms even when a batch is culled.
function reflectedRoom(k) {
  const room=new T.Scene();
  room.background=new T.Color(0xc6d7d3);
  const color=new T.Color(),m=new T.Matrix4();
  const finish=new T.MeshLambertMaterial();
  for(const shape of [k.shapes.box,k.shapes.pole]){
    const parts=[];
    for(const mesh of k.scene.children){
      if(!mesh.isInstancedMesh || mesh.geometry!==shape || !mesh.instanceColor || mesh.matrixAutoUpdate)continue;
      const a=mesh.instanceMatrix.array;
      for(let n=0;n<mesh.instanceMatrix.count;n++){
        const i=16*n, cx=a[i+12], cy=a[i+13], cz=a[i+14];
        // The view from the steps goes past the lifts to the stair return.
        if(cx<hall.left-.28 || cx>x+.07 || cz<stair.back-.19 || cz>hall.entrance+.47 ||
           cy<base-.31 || cy>minDeck(2)+.08)continue;
        parts.push([mesh,n]);
      }
    }
    if(!parts.length)continue;
    const batch=new T.InstancedMesh(shape,finish,parts.length);
    parts.forEach(([source,n],i)=>{
      source.getMatrixAt(n,m);
      source.getColorAt(n,color);
      batch.setMatrixAt(i,m);
      batch.setColorAt(i,color);
    });
    room.add(batch);
  }
  // The two pairs of leaves on level one come first in this shared
  // buffer. Their real positions follow the opening and closing doors.
  const doors=k.scene.getObjectByName('minLiftDoors');
  const reflectedDoors=new T.InstancedMesh(doors.geometry,doors.material,2*hall.liftXs.length);
  reflectedDoors.instanceMatrix=doors.instanceMatrix;
  reflectedDoors.frustumCulled=false;
  room.add(reflectedDoors);
  return room;
}

function reflection(k,clothing,mobile) {
  const scene=reflectedRoom(k),camera=new T.PerspectiveCamera();
  const model=new T.Group(),light=new T.HemisphereLight(0xfffaf4,0xdbc4a2,1.85);
  const sun=new T.DirectionalLight(0xfff8ef,1.63);
  sun.position.set(4,3,3);
  model.name='Mirror student';
  scene.add(model,light,sun);
  const material=new T.MeshLambertMaterial({vertexColors:true}),fabric=cutMaterial(null);
  const motion=mirrorMotion(model,base+.031);
  // Allocate only when the glass actually comes into view. Give the
  // avatar enough pixels to keep its face legible after the hall move.
  const width=recovering ? 400 : constrained ? 532 : mobile ? 608 : 704;
  const target=new T.WebGLRenderTarget(width,Math.round(width*h/w),{depthBuffer:true});
  target.texture.repeat.x=-1;target.texture.offset.x=1;
  const person={},mesh=(name,px,py,pz,rx=0,ry=0,rz=0)=>{
    const geometry=person[name]||clothing[name];
    const obj=new T.Mesh(geometry,geometry.userData.tailored?fabric:material);
    obj.name=name;
    obj.position.set(px,py,pz);obj.rotation.set(rx,ry,rz,'YXZ');
    model.add(obj);
    return obj;
  };
  camera.rotation.y=front+PI;
  const shade=new T.Mesh(k.shapes.plane,new T.MeshBasicMaterial({
    map:surface(96,96,(g)=>{
      const fall=g.createRadialGradient(48,48,0,48,48,47);
      fall.addColorStop(0,'#190e0787');fall.addColorStop(1,'#190e0700');g.fillStyle=fall;g.fillRect(0,0,96,96);
    }),transparent:true,depthWrite:false,
  }));
  shade.rotation.x=-half;shade.scale.set(.63,1.06,1);
  scene.add(shade);
  return {
    target, motion,
    dress({outfit,gender,face}){
      model.clear();
      for(const geo of Object.values(person))geo.dispose();
      if(face)Object.assign(person,portraitParts(face));
      motion.bind(dressPortrait(mesh,outfit,gender==='girl',face));
    },
    draw(renderer,p,day){
      const depth=depthAt(p),u=along(p),top=base+sill+h-p.y;
      // The physical glass is the off-axis near plane. Moving along it
      // changes the parallax without stretching the image when turning.
      camera.position.set(p.x-2*depth*nx,p.y,p.z-2*depth*nz);
      camera.projectionMatrix.makePerspective(u-w/2,u+w/2,top,top-h,depth,depth+18);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      motion.pose(p);
      shade.material.opacity=1/(1+2.6*Math.max(0,model.position.y-base-.04));
      shade.position.set(p.x,base+.022,p.z);
      light.intensity=1.77-.34*day;
      sun.intensity=1.23-.33*day;
      const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
      try {
        renderer.shadowMap.enabled=false;
        renderer.setRenderTarget(target);
        renderer.render(scene,camera);
      } finally {
        renderer.setRenderTarget(old);
        renderer.shadowMap.enabled=shadows;
      }
    },
  };
}

export function lobbyMirror(k,renderer,clothing,mobile){
  // The front of the mirror is glass even when the lobby is too far
  // away to warrant a second render. Never uncover the wooden backing.
  const silver=new T.MeshBasicMaterial({color:0xb8ccc8});
  const plate = new T.Mesh(k.shapes.plane,silver);
  plate.name='minMirror';plate.position.set(faceX,center,faceZ);plate.rotation.y=front;plate.scale.set(w,h,1);
  const glass=new T.Mesh(k.shapes.plane,new T.MeshBasicMaterial({map:etching(),transparent:true,depthWrite:false}));
  glass.position.copy(plate.position);glass.position.x+=nx*.006;glass.position.z+=nz*.006;glass.rotation.y=front;glass.scale.copy(plate.scale);
  k.scene.add(plate,glass);
  const bounds=new T.Box3().setFromObject(plate);
  const ray=new T.Raycaster(),mouse=new T.Vector2();
  let look={outfit:'blue',gender:'girl',face:null},buffer=null,live=null,dirty=true;
  const last={x:Infinity,y:0,z:0,yaw:0,day:0};
  function nearLobby(p) {
    // Include the foot of the steps and the whole portico. Their floor is
    // over a metre lower than the lobby floor. The camera can already see
    // the glass through the open doors before it climbs the first riser.
    const dx=p.x-faceX, dz=p.z-faceZ;
    return p.y>LOW && p.y<minDeck(2) && p.z>hall.back &&
      (p.z>hall.entrance || p.x>hall.left) &&
      depthAt(p)>.09 && dx*dx+dz*dz < 14*14;
  }
  return {
    // The reflection lives in an off-screen target. After context loss
    // its pixels are gone even if the visitor has not moved at all.
    invalidate() { last.x = Infinity; buffer?.motion.reset(); },
    get moving() { return plate.visible && !!buffer?.motion.moving; },
    choose(outfit,gender,face){
      if(look.outfit===outfit && look.gender===gender && look.face===face)return;
      look={outfit,gender,face};dirty=true;
    },
    hit(p,camera,mx,my){
      if(!nearLobby(p))return false;
      ray.setFromCamera(mouse.set(mx,my),camera);
      const {direction:d,origin:o}=ray.ray;
      const dot=d.x*nx+d.z*nz;
      if(dot>=-.001)return false;
      // An approaching visitor can see the mirror through the open
      // doorway. Do not accept taps through the adjacent masonry.
      if(o.z>hall.entrance){
        if(d.z>=-.001)return false;
        const toDoor=(hall.entrance-o.z)/d.z;
        const doorX=o.x+d.x*toDoor, doorY=o.y+d.y*toDoor;
        if(Math.abs(doorX-hall.entry)>hall.opening/2-.075 ||
          doorY<base || doorY>base+hall.transom)return false;
      }
      const t=-depthAt(o)/dot;
      return t>0 && t<8.1 && Math.abs(along(o)+t*(d.x*nz-d.z*nx))<w/2+.12 &&
        Math.abs(o.y+t*d.y-center)<h/2+.105;
    },
    update(p,frustum,day,dt=0){
      const visible=depthAt(p)>0 && frustum.intersectsBox(bounds);
      plate.visible=glass.visible=visible;
      if(!visible || !nearLobby(p)){
        if(plate.material!==silver){
          buffer.motion.reset();
          last.x=Infinity;
          plate.material=silver;
        }
        if(visible) silver.color.setHex(0xb8ccc8).multiplyScalar(1-.34*day);
        return;
      }
      if(!buffer){
        buffer=reflection(k,clothing,mobile);
        live=new T.MeshBasicMaterial({map:buffer.target.texture,color:0xebece5});
      }
      plate.material=live;
      const stepping=buffer.motion.advance(p,dt);
      if(dirty){buffer.dress(look);dirty=false;}
      else if(!stepping && !k.minLift.moving && Math.abs(p.x-last.x)+Math.abs(p.y-last.y)+Math.abs(p.z-last.z)<.009 &&
        Math.abs(p.yaw-last.yaw)<.01 && Math.abs(last.day-day)<.033)return;
      buffer.draw(renderer,p,day);
      last.x=p.x;last.y=p.y;last.z=p.z;last.yaw=p.yaw;last.day=day;
    },
  };
}
