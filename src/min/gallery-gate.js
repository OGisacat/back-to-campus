import * as T from 'three';
import { MIN_HALL as hall, MIN_LINK as link, ARCADE_LINK as ground, MIN_NORTH as north, LOW, minBase, MIN_RISE, level } from '../grounds/terrain.js';
import { half, surface, paintMat } from '../engine/kit.js';

// The landing by the staff rooms leads through a pair of doors into the lobby.
export function galleryPose(i) {
  // From the lobby show both folded leaves, the level and the office beyond.
  const x = hall.left + 3.41, z = hall.sideDoor;
  return [x, z, -half, .082, minBase + 4*i - level(x,z) + .026];
}

export function linkPose(floor = 2, fromYi = false) {
  const passage = floor===1 ? ground : link;
  const z = (passage.front + passage.rear) / 2;
  const x = fromYi ? (floor===1 ? 4.4 : 1.41) : -4.63;
  const rise = !fromYi ? MIN_RISE : MIN_RISE*(link.right-x)/(link.right-link.left);
  return [x,z,fromYi ? -half : half,-.037,LOW+(floor===1?0:rise)+(floor-1)*link.step-level(x,z)+.026];
}

// The steel gate spans the short covered passage, without obstructing the
// stair doors, the bicycle ramps or the western return. No per-frame work.
export function connectingGallery(k) {
  const { box, wall, local, mat, put, stick } = k;
  const white = 0xeeeadd,
    enamel = 0xf5f4eb,
    steel = 0x999e99,
    red = 0x8a4333;
  const w = link.right - link.left,
    d = link.front - link.rear;
  const cx = (link.right + link.left) / 2;
  const floors = k.blocks.find((b) => b.key === 'mn').floors;
  const grilleGlass = new T.MeshPhongMaterial({color:0xb5d4db,transparent:true,opacity:.17,depthWrite:false});
  const daylight = frostedWindow();
  k.joinFloors = [];
  for (let i = 0; i < floors; i++) {
    // The short locked link absorbs the difference between the taller
    // Min arcade and Yi. Each end meets its gallery at the exact floor.
    const passage = i ? link : ground;
    const z = (passage.front + passage.rear)/2;
    const delta = i ? MIN_RISE : 0;
    const pitch=-Math.atan2(delta,w);
    const length=Math.hypot(w,delta);
    const y = LOW + i * link.step + delta/2;
    local(cx, y, z, 0, () => {
      if(i) local(0,0,0,half,()=>k.ramp(0,-w/2,w/2,d,delta/2+.008,-delta/2+.008));
      const beam=(h,v,l,a,b,tone,m=mat.base,casts=true)=>put('box',0,h,v,l+(length-w),a,b,tone,m,[0,0,pitch],casts);
      beam(-0.102, 0, w + 0.03, 0.216, d + 0.16, 0xbcb8ac, mat.granite);
      beam(0.012, 0, w + 0.01, 0.018, d - 0.075, 0xb97561, mat.tile, false);
      if(i===floors-1)beam(3.878,0,w+.08,.226,d+.21,white,mat.facade);
      for (const s of [-1, 1]) {
        const v = (s * d) / 2;
        beam(3.754, v, w, 0.352, 0.19, 0xf2e9d6);
        beam(0.034, v - s * 0.26, w, 0.012, 0.057, 0xeee4bf, mat.tile, false);
        if (i && s>0) {
          // On the far side of the locked screen, only Yi has a return.
          const span = w/2;
          box(-w/4, .55+delta/4, v, span,1.12,.138,0xe8e2d3,mat.facade,false);
          k.railing(-w/4,v,span,.15,-.06,1.2+delta/2).pad=.126;
        } else if (s < 0) {
          beam(0.118, v, w, 0.241, 0.168, 0xa9a394, mat.granite);
          for (let j = 0; j <= 21; j++)
            box(
              w * (j / 21 - 0.5),
              0.617-delta*(j/21-.5),
              v,
              j % 7 === 0 ? 0.061 : 0.023,
              0.951,
              j % 7 === 0 ? 0.067 : 0.025,
              red,
              mat.base,
              false,
            );
          for (const h of [0.289, 0.856, 1.062]) beam(h, v, w, 0.055, 0.059, red);
          k.railing(0, v, w, 0.138, -delta/2, 1.13+delta/2).pad = 0.218;
        }
      }
      for (const a of [-1, 1]) {
        const x = a * (w / 2 - 0.035);
        for (const s of [-1, 1]) {
          box(x, 1.955-a*delta/2, (s * d) / 2, 0.153, 3.91, 0.192, white, mat.facade);
          wall(x, (s * d) / 2, 0.154, 0.19, 0, 3.98).pad = 0.109;
        }
      }
      beam(3.641, 0, 1.03, 0.054, 0.281, 0xcec8b9);
      beam(3.606, 0, 0.941, 0.031, 0.211, 0xfcf8e1);
    });
    if (i) straightBay(k,z,y,d,i===floors-1,daylight);
    local(link.gateX, y, z, half, () => {
      // Keep the existing inter-building lock on both approaches.
      wall(0, 0, d + 0.13, 0.102, 0, link.step).pad = 0.173;
      k.joinFloors.push({ x: link.gateX, y, z, width: d });
      if(i) {
        // A glazed half and the folded lattice catch light from the
        // window beyond, as seen looking east along the north wing.
        for(const u of [-1,0,1]) box(u*(d/2-.054),1.64,0,.079,3.24,.116,white);
        for(const v of [.059,2.44,3.231])box(0,v,0,d,.089,.123,white);
        box(.555,1.24,0,1.04,2.34,.037,0xadd5d4,grilleGlass,false);
        box(.56,.35,0,1.04,.62,.061,0xacc2be,mat.base,false);
        box(.092,1.18,-.075,.11,.27,.082,steel);
        for(let n=0;n<7;n++) {
          const a=-(n+.5)*.171;
          box(a,1.237,0,.041,2.37,.052,steel,mat.base,false);
          if(n<6)for(const h of [.655,1.831])for(const side of [-1,1])
            stick([a,h+.265*side,.024],[a-.171,h-.265*side,.024],.012,steel,false);
        }
        return;
      }
      for (const s of [-1, 1]) {
        const edge = s * (d / 2 - 0.041);
        box(edge, 1.85, 0, 0.106, 3.66, 0.144, white);
        for (const h of [0.29, 1.23, 2.33]) box(edge - s * 0.062, h, 0, 0.072, 0.119, 0.132, steel);
        box(s * 0.039, 1.324, 0, 0.06, 2.584, 0.082, enamel);
        for (let j = 1; j <= 7; j++)
          box((s * j * (d / 2 - 0.063)) / 8, 1.303, 0, 0.031, 2.487, 0.034, enamel, mat.base, false);
        for (const h of [0.071, 0.297, 1.078, 1.174, 2.248, 2.553])
          box((s * d) / 4, h, 0, d / 2 - 0.054, 0.046, 0.06, enamel);
        for (let j = 0; j < 4; j++) {
          const u = ((j + 0.5) * s * (d / 2 - 0.18)) / 4;
          put('ring', u, 2.419, 0, 0.099, 0.107, 0.107, enamel, mat.base, 0, false);
        }
      }
      box(0, 2.642, 0, d, 0.093, 0.119, white);
      for (let i = -7; i <= 7; i++)
        box((i * (d - 0.297)) / 14, 3.112, 0, 0.028, 0.893, 0.034, enamel, mat.base, false);
      for (const side of [-1, 1]) {
        box(0, 1.129, 0.064 * side, 0.299, 0.092, 0.05, 0x737670);
        for (const h of [-1, 1]) box(0.081 * h, 1.127, 0.102 * side, 0.029, 0.096, 0.108, 0xa2a59b);
        for (const a of [-1, 1])
          stick([a * 0.042, 1.02, side * 0.142], [a * 0.042, 1.137, side * 0.142], 0.011, 0x45483f, false);
        box(0, 1.154, side * 0.142, 0.084, 0.018, 0.02, 0x45483f);
        box(0, 1.006, side * 0.142, 0.138, 0.125, 0.066, 0xc79950);
        box(0, 1, side * 0.18, 0.022, 0.044, 0.015, 0x574831, mat.base, false);
      }
    });
  }
  // The narrow grey arch at the end of the flower bank is set back
  // from the Yi façade. A mesh panel closes the court face below the
  // open-sided crossing. The crosswise gate still divides the two wings.
  local(cx,LOW,-77.289,0,()=>{
    put('arch',0,2.548,-.21,w-.246,1.219,1.26,0xa1a7a7,mat.gray);
    for(const s of [-1,1]){
      box((w/2-.128)*s,1.82,0,.313,3.644,.439,0x9aa1a3,mat.gray);
      box((w/2-.128)*s,1.741,.22,.061,1.661,.026,0xe3e2d8);
      wall((w/2-.128)*s,0,.322,.44,0,3.993).pad=.12;
      const x=s*w*.215;
      for(const y of [.101,1.206,2.609,3.414])
        box(x,y,-.277,w*.431,.051,.071,steel,mat.base,false);
      for(let n=0;n<=2;n++)
        box(s*(.028+(w*.414)*n/2),1.722,-.28,.052,3.434,.067,steel,mat.base,false);
      box(s*.097,1.22,-.202,.026,.27,.031,0x716659);
    }
    for(let j=-16;j<=16;j++)box(j*.103,1.693,-.293,.011,3.216,.018,0x756f64,mat.base,false);
    for(let j=1;j<=22;j++)box(0,j*.147,-.294,w-.49,.011,.017,0x716f67,mat.base,false);
    wall(0,-.28,w-.192,.083,0,3.733).pad=.131;
    // Upper reveal, projecting sill and red guard above the narrow arch.
    box(0,3.751,-.171,w+.029,.356,.642,0x9fa5a4,mat.gray);
    box(0,3.946,-.125,w+.066,.115,.745,white);
    box(0,3.84,-.119,w+.012,.293,.819,0xadaea6,mat.granite);
    box(0,3.995,-.17,w+.077,.061,.878,white,mat.facade);
    box(-1.681,.45,.297,.222,.72,.24,0x97352a);
    box(-1.68,.438,.432,.175,.161,.023,white);
  });
  // At ground level the open court remains the route around the two buildings.
  // A narrow service fence closes the rear shortcut beneath the covered walk.
  const rear = -92.75;
  const len = ground.rear - rear;
  wall(link.gateX, (ground.rear + rear) / 2, 0.13, len, LOW - 0.06, LOW + 3.99);
  box(link.gateX, LOW + 0.61, (ground.rear + rear) / 2, 0.177, 1.238, len, 0xa9a49c, mat.gray);
  for (let j = 0; j < 64; j++)
    box(link.gateX, LOW + 1.995, rear + ((j + 0.5) * len) / 64, 0.04, 1.643, 0.039, steel, mat.base, false);
  box(link.gateX, LOW + 2.813, (ground.rear + rear) / 2, 0.082, 0.093, len, steel);
}

// A single low-resolution pane lets light through at the end of the hall.
// Paint blurred foliage into the glass without duplicating the exterior trees.
function frostedWindow(){
  const map=surface(192,160,(g,w,h)=>{
    const light=g.createLinearGradient(0,0,0,h);
    light.addColorStop(0,'#cce8ed');
    light.addColorStop(.58,'#fffee6');
    light.addColorStop(1,'#9ead86');
    g.fillStyle=light;g.fillRect(0,0,w,h);
    for(let i=0;i<86;i++){
      const x=w*(i*89%193)/193,y=110+48*Math.sin(i*2.642)+31*Math.cos(x*.055+i*.03);
      const radius=12+10*Math.sin(i*.44);
      const cloud=g.createRadialGradient(x,y,0,x,y,radius);
      cloud.addColorStop(0,['#5b8048b0','#a3c987c9','#fafbceac'][i%3]);
      cloud.addColorStop(1,'#98b78500');
      g.fillStyle=cloud;g.fillRect(x-radius,y-radius,2*radius,2*radius);
    }
  });
  return paintMat(map,{emissive:0x859381});
}

// Standing at class 4, the runner, the opening and the grille have one
// centre line. Do not put a corridor behind the parking level's arch.
function straightBay(k,z,y,width,roof,daylight){
  const {box,wall,mat,local}=k;
  const minY=y+MIN_RISE/2, yiY=y-MIN_RISE/2;
  const brick=0xbc755f, trim=0xeee9db;
  const opening=1.99, height=2.58;
  local(link.left,minY,z,-half,()=>{
    const cheek=(north.hall-opening)/2;
    for(const s of [-1,1]){
      const cx=s*(opening+cheek)/2;
      box(cx,1.94,0,cheek,3.88,.187,brick,mat.brick);
      wall(cx,0,cheek,.178,0,3.86).pad=.109;
      box(s*opening/2,1.29,.038,.068,height,.235,trim,mat.base,false);
    }
    box(0,(height+3.89)/2,0,north.hall,3.89-height,.187,brick,mat.brick);
    wall(0,0,opening,.187,height,3.88).pad=.09;
    box(0,height,.038,opening+.109,.095,.235,trim,mat.base,false);
    box(0,.029,.013,opening,.024,.287,0x968c7b,mat.granite,false);
    // One pale open leaf against the left reveal.
    box(-opening/2+.078,1.237,-.506,.063,2.453,.917,0xdddaca,mat.base,false);
    wall(-opening/2+.078,-.506,.063,.917,0,2.423).pad=.089;
    box(-opening/2+.143,1.057,-.809,.071,.066,.122,0x71695a,mat.base,false);
  });
  // Continue Yi's gallery to its side of the grille. The short cross-span
  // already follows the small level difference between the two buildings.
  const east=link.right, west=link.gateX, depth=ground.front-link.front;
  const mid=(west+east)/2, dz=(link.front+ground.front)/2;
  box(mid,yiY-.122,dz,east-west,.242,depth+.013,0xe4dac4,mat.granite);
  k.deck(mid,dz,east-west,depth,yiY+.006);
  for(const u of [west, east]) {
    const end=u===east?ground.rear:ground.front;
    const len=end-link.front;
    if(u===west){
      box(u,yiY+.493,dz,.155,.979,len,0xe1d8c5,mat.facade);
      box(u,yiY+1.105,dz,.071,.063,len,0x904337,mat.base,false);
      k.railing(u,dz,.15,len,yiY,yiY+1.14).pad=.171;
    }else{
      box(u-.022,yiY+1.54,(end+link.front)/2,.164,3.08,len,0xe6dfcc,mat.facade,false);
    }
  }
  box(mid,yiY+.495,ground.front,east-west,.978,.126,0xe1d8c5,mat.facade,false);
  k.railing(mid,ground.front,east-west,.128,yiY,yiY+1.116).pad=.135;
  if(roof)box(mid,yiY+3.91,dz,east-west+.142,.211,depth+.105,trim,mat.facade);
  local(east-.15,yiY,z,-half,()=>{
    box(0,.518,.04,width,1.033,.128,0xb6c0b4,mat.tile,false);
    box(0,2.069,.074,width,2.042,.091,0xf9fff6,daylight,false,false);
    for(const u of [-1.16,-.58,0,.58,1.16])box(u,2.048,.134,.055,2.15,.084,trim,mat.base,false);
    for(const h of [1.026,2.534,3.086])box(0,h,.149,width,.068,.094,trim,mat.base,false);
  });
}
