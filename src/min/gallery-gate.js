import { MIN_HALL as hall, MIN_LINK as link, MIN_NORTH as north, YI_NORTH as yi, LOW, minBase, MIN_RISE, level } from '../grounds/terrain.js';
import { half, surface, paintMat } from '../engine/kit.js';

// The landing by the staff rooms leads through a pair of doors into the lobby.
export function galleryPose(i) {
  // From the lobby show both folded leaves, the level and the office beyond.
  const x = hall.left + 3.41, z = hall.sideDoor;
  return [x, z, -half, .082, minBase + 4*i - level(x,z) + .026];
}

export function linkPose(floor = 2, fromYi = false) {
  if (floor===1) {
    const x=fromYi?2.959:.243, z=link.front+6.239;
    return [x,z,Math.atan2(.914-x,z-link.front),.117,LOW-level(x,z)+.027];
  }
  const x=fromYi?yi.axis:-4.63, z=(link.front+link.rear)/2;
  return [x,z,fromYi?-half:half,-.037,minBase+(floor-1)*link.step-level(x,z)+.026];
}

// Only the service gate at ground level is shut. The five upper floors
// share the same level landing and the retracted accordion gate.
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
  const daylight = frostedWindow();
  k.joinFloors = [];
  for (let i = 0; i < floors; i++) {
    const z = (link.front + link.rear) / 2;
    const y = i ? minBase + i * link.step : LOW;
    const height = i ? link.step : link.step + MIN_RISE;
    local(cx, y, z, 0, () => {
      // One horizontal floor plate from the runner right into Yi. There
      // is no outside deck along the gable beyond this short span.
      if(i)k.deck(0,0,w,d,.008);
      box(0,-.102,0,w+.03,.216,d+.16,0xbcb8ac,mat.granite);
      box(0,.012,0,w+.01,.018,d-.075,0xb97561,mat.tile,false);
      if(i===floors-1)box(0,3.878,0,w+.08,.226,d+.21,white,mat.facade);
      for(const s of [-1,1]){
        const v=s*d/2;
        box(0,height-.246,v,w,.352,.19,0xf2e9d6);
        box(0,.034,v-s*.26,w,.012,.057,0xeee4bf,mat.tile,false);
        if(s<0){
          box(0,.118,v,w,.241,.168,0xa9a394,mat.granite);
          for(let j=0;j<=21;j++){
            const thick=j%7===0;
            box(w*(j/21-.5),.617,v,thick ? .061 : .023,.951,thick ? .067 : .025,red,mat.base,false);
          }
          for (const h of [.289,.856,1.062])box(0,h,v,w,.055,.059,red);
          k.railing(0,v,w,.138,0,1.13).pad=.218;
        }
        for(const a of [-1,1]){
          const x=a*(w/2-.035);
          box(x,height/2,v,.153,height,.192,white,mat.facade);
          wall(x,v,.154,.19,0,height).pad=.109;
        }
      }
      box(0,height-.359,0,1.03,.054,.281,0xcec8b9);
      box(0,height-.394,0,.941,.031,.211,0xfcf8e1);
    });
    if (i) straightBay(k,z,y,d,i,daylight);
    local(link.gateX, y, z, half, () => {
      k.joinFloors.push({ x: link.gateX, y, z, width: d, open: i>0 });
      if(i) {
        // The transom stays overhead; the bottom track is flush. Both
        // the visible metalwork and the collision stop at the right jamb.
        for(const side of [-1,1]) box(side*(d/2-.054),1.64,0,.079,3.24,.116,white);
        for(const h of [2.53,3.231])box(0,h,0,d,.089,.123,white);
        box(0,2.879,0,.062,.676,.101,white);
        box(0,.024,0,d,.012,.13,0x968f80,mat.granite,false);
        const edge=-d/2+.128, gap=.059, height=2.46;
        for(let n=0;n<=6;n++) {
          const u=edge+n*gap;
          box(u,height/2+.024,0,.033,height,.067,steel,mat.base,false);
          if(n<6)for(const h of [.548,1.22,1.895])for(const sign of [-1,1])
            stick([u,h+.275*sign,.04],[u+gap,h-.275*sign,.04],.012,0x777a72,false);
        }
        box(edge+.395,1.24,0,.066,height,.094,0x85867d);
        box(edge+.456,1.077,-.069,.082,.223,.039,0x69685d);
        wall(edge+.18,0,.542,.154,0,2.496).pad=.148;
        wall(0,0,d,.123,2.49,3.28).pad=.051;
        return;
      }
      wall(0, 0, d + 0.13, 0.102, 0, height).pad = 0.173;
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
  const {centre, span, face} = stackedArches(k, floors);
  // The narrow grey arch at the end of the flower bank is set back
  // from the Yi façade. A mesh panel closes the court face below the
  // open-sided crossing. Above it are the stacked arched openings.
  local(centre,LOW,face,0,()=>{
    put('arch',0,2.608+MIN_RISE,-.19,span,1.16,1.14,0xa1a7a7,mat.gray);
    const top=3.644+MIN_RISE;
    for(const s of [-1,1]){
      box(span*s/2,top/2,0,.22,top,.411,0x9aa1a3,mat.gray);
      wall(span*s/2,0,.22,.415,0,top+.26).pad=.12;
      for(const y of [.105,1.206,2.609,top-.203])
        box(s*span*.232,y,-.277,span*.459,.047,.062,steel,mat.base,false);
      for(let n=0;n<3;n++)
        box(s*(.023+(span*.225)*n),(top-.226)/2,-.28,.039,top-.229,.057,steel,mat.base,false);
      box(s*.064,1.22,-.202,.023,.251,.031,0x716659);
    }
    for(let j=-9;j<=9;j++) box(j*(span-.232)/18,(top-.23)/2,-.293,.009,top-.35,.018,0x756f64,mat.base,false);
    for(let j=1;j<=29;j++) box(0,j*.147,-.294,span-.21,.01,.017,0x716f67,mat.base,false);
    wall(0,-.28,span-.192,.083,0,top+.08).pad=.131;
    box(0,top+.112,-.074,span,.283,.466,0x9fa5a4,mat.gray);
  });
  // At ground level the open court remains the route around the two buildings.
  // A narrow service fence closes the rear shortcut beneath the covered walk.
  const rear = -92.75;
  const len = link.rear - rear;
  wall(link.gateX, (link.rear + rear) / 2, 0.13, len, LOW - 0.06, LOW + 3.99);
  box(link.gateX, LOW + 0.61, (link.rear + rear) / 2, 0.177, 1.238, len, 0xa9a49c, mat.gray);
  for (let j = 0; j < 64; j++)
    box(link.gateX, LOW + 1.995, rear + ((j + 0.5) * len) / 64, 0.04, 1.643, 0.039, steel, mat.base, false);
  box(link.gateX, LOW + 2.813, (link.rear + rear) / 2, 0.082, 0.093, len, steel);
}

// From the court, only a narrow strip of arch and rail is visible
// between the last Min pier and Yi's solid gable. The screen below
// shares the same footprint so there is no projecting slab above it.
function stackedArches(k, floors) {
  const {box,put,wall,mat}=k;
  const west=link.gateX-.144, east=link.right-.061;
  const face=link.front+.243, centre=(west+east)/2, span=east-west;
  const side=link.left-.046, bay=west-side, mid=(side+west)/2;
  const stone=0xb3c2c7, cream=0xf4ecda, railing=0x8c4135;
  const height=link.step+MIN_RISE;
  box(mid,LOW+height/2,face+.093,bay+.122,height,.32,stone,mat.facade);
  wall(mid,face+.092,bay+.152,.334,LOW,LOW+height).pad=.132;
  box(link.gateX,minBase+link.step-.054,face+.093,link.right-link.left+.182,.13,.404,cream);
  const hydrant=west-.313;
  wall(hydrant,face+.433,.249,.278,LOW,LOW+.885).pad=.118;
  box(hydrant,LOW+.43,face+.421,.246,.804,.245,0x9a3e32);
  box(hydrant,LOW+.41,face+.549,.147,.117,.02,cream);
  for(let i=1;i<=floors;i++){
    const y=minBase+i*link.step, grey=i===1;
    const tone=grey?stone:i===floors-1?cream:0xb96c57;
    const m=grey||i===floors-1?mat.facade:mat.brick;
    const front=link.front+.059;
    box(centre,y-.134,front,span+.19,.27,.463,0xb4b6b0,mat.granite);
    box(centre,y-.025,front+.013,span+.222,.085,.548,cream);
    box(mid,y-.146,front+.261,bay+.187,.154,.41,cream);
    if(i===floors) break;
    box(mid,y+1.934,front+.15,bay+.109,3.945,.358,tone,m);
    wall(mid,front+.15,bay+.107,.356,y,y+link.step).pad=.12;
    box(side+.093,y+1.953,front+.3,.424,3.963,.233,grey?0xadbcc0:tone,m);
    // Continue Min's storey lines into the end panel without a step.
    const sill=i===1 ? .668 : .925;
    box(mid,y+sill/2,front+.368,bay+.096,sill,.186,
      i<3 ? 0xb3c2c7 : 0xc37b66,i<3 ? mat.facade : mat.brick);
    box(mid,y+sill+.039,front+.355,bay+.255,.122,.297,cream);
    if(grey){
      box(mid,y+2.376,front+.34,1.216,.021,.043,0xc9cac5,mat.base,false);
      box(mid+.602,y+2.324,front+.426,.092,.127,.169,cream,mat.base,false);
      put('ball2',mid+.602,y+2.241,front+.477,.108,.107,.111,0xe6e6de,mat.base,0,false);
    }
    put('arch',centre,y+2.695,front-.185,span,1.102,1.091,0xc3c6be,mat.granite);
    for(const x of [west,east])box(x,y+1.855,front,.17,3.719,.354,0xb2b9b7,mat.gray);
    box(centre,y+.068,front,span,.149,.373,0xbdbbb1,mat.granite);
    for(const h of [.157,.88,1.031,1.189])
      box(centre,y+h,front,span,.048,.058,railing,mat.base,false);
    for(let j=0;j<15;j++){
      const size=j%7===0 ? .054 : .023;
      box(west+.135+(span-.27)*j/14,y+.659,front,size,1.067,size,railing,mat.base,false);
    }
    k.railing(centre,front,span,.179,y-.12,y+1.217).pad=.207;
  }
  return {centre,span,face};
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
function straightBay(k,z,y,width,i,daylight){
  const {box,wall,mat,local}=k;
  const brick=0xbc755f, trim=0xeee9db;
  const opening=1.99, height=2.58;
  local(link.left,y,z,-half,()=>{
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
  // The movement surface is Yi's existing floor. A short passage inside
  // its west wall runs past the laboratory into the main corridor.
  const west=yi.wall, east=west+yi.entry;
  for(const [from,to] of [[yi.back,link.rear],[link.front,yi.front]]){
    const mid=(from+to)/2, len=to-from;
    const tone=i===5?trim:0xb76c58;
    box(west,y+1.95,mid,.261,3.927,len,tone,i===5?mat.facade:mat.brick);
    wall(west,mid,.261,len,y,y+link.step).pad=.156;
    box(west+.124,y+1.87,mid,.052,3.752,len,0xf0ede3,mat.facade,false);
    box(west+.158,y+.579,mid,.052,1.158,len,0xe2e0d7,mat.tile,false);
    box(west+.161,y+.062,mid,.064,.124,len,0x887c71,mat.granite,false);
    box(west-.017,y-.078,mid,.369,.159,len+.04,trim);
    if(i===1){
      box(west-.127,y+.528,mid,.138,1.071,len,0xabbac3,mat.facade);
      box(west-.145,y+1.104,mid,.201,.123,len+.052,trim);
    }
  }
  box(west,y+3.475,z,.21,.932,width,0xf2edde,mat.facade);
  wall(west,z,.21,width,y+3.021,y+3.986);
  const run=yi.lip-link.rear, bend=(yi.lip+link.rear)/2;
  box(yi.axis,y+.01,bend,yi.entry,.016,run,0xbe7c67,mat.tile,false);
  for(const s of [-1,1])box(yi.axis+s*(yi.entry/2-.297),y+.021,bend,.072,.009,run,trim,mat.tile,false);
  for(const v of [z,yi.lip-1.478]){
    box(yi.axis,y+3.513,v,.328,.056,.986,0xdddace);
    box(yi.axis,y+3.475,v,.245,.03,.915,0xfcfaf1);
  }
  box(yi.axis,y+1.925,link.rear,yi.entry,3.861,.165,0xf4f1e9,mat.facade);
  wall(yi.axis,link.rear,yi.entry,.165,y,y+link.step);
  wall(east-.062,z,.154,width,y,y+3.611).pad=.154;
  local(east-.018,y,z,-half,()=>{
    box(0,.518,.04,width,1.033,.128,0xb6c0b4,mat.tile,false);
    box(0,2.069,.074,width,2.042,.091,0xf9fff6,daylight,false,false);
    for(const u of [-1.16,-.58,0,.58,1.16])box(u,2.048,.134,.055,2.15,.084,trim,mat.base,false);
    for(const h of [1.026,2.534,3.086])box(0,h,.149,width,.068,.094,trim,mat.base,false);
  });
}
