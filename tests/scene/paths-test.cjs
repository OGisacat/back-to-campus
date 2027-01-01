// Simulate continuous key holds at a fixed time step against the same collision
// volumes as the live scene. All pictures are produced by the actual renderer.
const { chromium } = require('playwright'),
  esbuild = require('esbuild'),
  fs = require('node:fs'),
  assert = require('node:assert/strict');
async function paths() {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1160, height: 707 } });
    p.on('pageerror', (e) => console.log('ERR', e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') console.log('GL error', m.text().slice(0, 325));
    });
    await p.setContent(
      '<!doctype html><meta charset="utf-8"><body style="margin:0"><canvas id="main"></canvas><div id="move"><i id="stick"></i></div><button id="rise"></button><button id="fall"></button>',
    );
    const entry = `
   import {westPose,westSeconds,wallView,laneView} from '../../src/walks/west-walk.js';
   import {routesAtSchool,atTime} from '../../src/people/recess.js';
   import {wenhua} from '../../src/streets/wenhua-path.mjs';
   import {SOUTH,GATE,gateHeight} from '../../src/grounds/south-grade.mjs';
   import {footing} from '../../src/audio/foot-surface.js';
   import {EAST} from '../../src/grounds/east-gate.js';
   import {HALL} from '../../src/grounds/staff-hall.js';
   import {treadFoot} from '../../src/engine/stair-gait.js';
   import {sweepVehicles} from '../../src/streets/traffic.js';
   import {world} from '../../src/engine/world.js';
   import {checkFestival,checkSeating} from './festival-check.mjs';
   import {clothMap} from '../../src/people/tailoring.js';
   import {movement} from '../../src/engine/move.js';
   import {spots} from '../../src/ui/spots.js';
   import {level,onBridge,BRIDGES,YI_SOUTH as south,GARAGE as area,parkingPart,WEST_BIKES as westBike,garageJoin,MIN_FIRST,MIN_SECOND as two,MIN_WEST,MIN_NORTH,minDeck} from '../../src/grounds/terrain.js';
   window.run=async()=>{
    const st=await world(document.querySelector('canvas'));
    const m=movement(st.kit.walls,()=>true,()=>{});
    const out=[];
    const walk=(key,len)=>{
      m.kd({code:key,preventDefault(){}});
      let distance=len;
      while(distance>.005){let d=Math.min(1/60,distance/5.9),x=m.p.x,z=m.p.z;m.tick(d);let dl=Math.hypot(m.p.x-x,m.p.z-z);if(dl<1e-6)break;distance-=dl}
      m.reset()
    };
    const record=(name,x,z,y)=>{
      const dx=Math.hypot(m.p.x-x,m.p.z-z),dy=Math.abs(m.p.y-1.69-y);
      out.push({name,actual:[m.p.x,m.p.z,m.p.y-1.69].map(v=>v.toFixed(2)),ok:dx<.32&&dy<.22})
    }
    for(const b of BRIDGES){
      m.place([b.x+b.ne+2,b.z1,-Math.PI/2,0,0]);
      walk('KeyW',b.ne+2);
      record(b.id+'-approach',b.x,b.z1,b.top);
      m.p.yaw=Math.PI;walk('KeyW',b.z2-b.z1);
      record(b.id+'-deck',b.x,b.z2,b.top);
      m.p.yaw=-Math.PI/2;walk('KeyW',b.sw+1);
      record(b.id+'-descent',b.x-b.sw-1,b.z2,-1.05);
      m.place([b.x+12,115,-Math.PI/2,0,0]);walk('KeyW',24);
      record(b.id+'-underpass',b.x-12,115,-1.22);
    }
    // Descend to the south-east end of the west bridge. Reach the hotel
    // by actual movement then retrace every bend, not a sequence of spawns.
    const faceAndWalk=(x,z)=>{
      const dx=x-m.p.x, dz=z-m.p.z;
      m.p.yaw=Math.atan2(dx,-dz);
      walk('KeyW',Math.hypot(dx,dz));
    };
    m.place([-173,127.4,Math.PI,0,0]);
    walk('KeyW',3.96);
    faceAndWalk(-146.87,131.36);
    record('south-landing-wenhua',-146.87,131.36,-1.05);
    faceAndWalk(-146.87,134.74);
    faceAndWalk(-149.37,134.99);
    record('wenhua-entry',-149.37,134.99,-1.05);
    const alley=wenhua.slice(1,-1).concat([[-158.20,264.10]]);
    for(const [x,z] of alley){faceAndWalk(x,z);record('alley-south-'+z,x,z,-1.05)}
    for(const [x,z] of alley.reverse().slice(1)){faceAndWalk(x,z);record('alley-north-'+z,x,z,-1.05)}
    faceAndWalk(-149.37,134.99);
    faceAndWalk(-146.87,134.74);
    faceAndWalk(-146.87,131.36);
    faceAndWalk(-173,131.36);
    record('hotel-back-to-bridge',-173,131.36,4.62);
    for(const [name,x,z,height] of [
      ['asphalt',-173,114,-1.22],['bridge',-173,114,4.62],['paving',-2,134,-1.05],
      ['tile',0,81,1.78],['granite',0,97,.44],['wood',3.17,-30.88,.513],
      ['garage',-26,area.stairZ,-2.934],['garage',-49,-57.247,-.81],['garage',-49,-60.753,-1.93],['steps',two.x+1.09,two.lip-1.62,3.03],['steps',two.x-1.09,two.lip-1.62,.598],
      ['garage',westBike.doorX+.55,westBike.stairZ,area.upper],
      ['steps',MIN_WEST.lip-1.74,westBike.stairZ+MIN_WEST.width/4,.653],
      ['track',-30,26,0],['court',34.22,26,.8],['court',28,61,0],
      ['granite',-32.655,-72,-.938],['granite',-34.103,-74,-.296],['concrete',-16,-54,-1.26],['court',53,36.97,.8],['steps',60.58,44,1.894],['steps',MIN_FIRST.upX,-82,.544],['asphalt',-157.17,257.73,-1.05],
    ]){
      const actual=footing({x,z,y:height+1.69},st.kit);
      out.push({name:'sole-'+name,actual:[x,z,actual],ok:name===actual});
    }
    // The same atlas is used by the 3D yearbook, the fitting room and the yard.
    const atlas=clothMap().image.getContext('2d');
    const patch=i=>atlas.getImageData(601,512*i+112,122,46).data;
    const example=patch(0);
    for(const i of [1,2]){
      const sample=patch(i);
      if(!sample.every((value,j)=>value===example[j]))throw new Error('Different tracksuit chest patch '+i);
    }
    const stripes=[0,1,2].map(i=>atlas.getImageData(1100,512*i+249,1,1).data.slice(0,3).join());
    if(new Set(stripes).size!==3)throw new Error('Lost a sleeve colour');
    const festivalErrors = checkFestival(st.kit);
    if (festivalErrors.length) throw new Error(festivalErrors.join(' | '));
    for(const on of [true,false,true,false]){
      st.ceremony(on);
      const surface=footing({x:0,z:97,y:2.13},st.kit);
      const festive=st.kit.layers.get('festival');
      const bank=st.kit.layers.get('bank');
      const aisle=footing({x:-10,z:13,y:1.69},st.kit);
      const beside=footing({x:-10,z:14.12,y:1.69},st.kit);
      const runner=st.kit.layers.get('jubileeSeats');
      out.push({name:'removable-runner',actual:[on,aisle,beside],
        ok:aisle===(on?'carpet':'track') && beside==='track' &&
        runner.meshes.some(o=>o.visible===on)&&runner.walls.every(w=>w.disabled===!on)});
      out.push({name:'jubilee-bed',actual:[on,bank.visible],ok:bank.visible===on &&
        bank.meshes.every(o=>o.visible===on) && bank.walls.every(w=>w.disabled===!on)});
      out.push({name:'reversible-festival',actual:[on,surface],ok:surface===(on?'carpet':'granite')&&
        festive.meshes.length>0&&festive.meshes.every(o=>o.visible===on)});
    }
    st.ceremony(true);
    const seatErrors=checkSeating(st.kit);
    if(seatErrors.length)throw new Error(seatErrors.slice(0,4).join(' | '));
    m.place([-16.5,13,Math.PI/2,0]);walk('KeyW',10.8);
    record('jubilee-centre-aisle',-5.7,13,0);
    m.place([-9.74,5.5,Math.PI,0]);walk('KeyW',15);
    record('jubilee-cross-aisle',-9.74,20.5,0);
    m.place([-15,14.41,Math.PI/2,0]);walk('KeyW',2);
    record('jubilee-seat-contact',-14.39,14.41,0);
    st.ceremony(false);
    walk('KeyW',2);
    record('plain-track-reopened',-12.39,14.41,0);
    // The road stays open along its length. The field wall is continuous
    // across the former western ramp, both on the ground and at jump height.
    for(let j=0;j<=12;j++){
      const x=-47.5+j*0.465;
      m.place([x,-29,0,0,0]);walk('KeyW',12);
      record('upper-mesh-'+j,x,-33.60,0);
      m.place([x,-38,Math.PI,0,0]);walk('KeyW',9);
      record('lower-wall-'+j,x,-34.42,level(x,-34.45));
    }
    m.place([-42.91,-38.51,0,0,0]);walk('KeyW',9.99);
    record('lane-to-court',-42.91,-48.50,-1.26);
    walk('KeyD',15.61);
    record('cross-concrete',-27.3,-48.5,-1.26);
    walk('KeyW',24.64);
    record('courts-to-bikes',-27.3,-73.14,-1.26);
    m.place([-.836,-37.92,0,0,0]);walk('KeyW',10);
    record('court-stairs-down',-.836,-47.92,-1.26);
    walk('KeyS',10);record('court-stairs-up',-.836,-37.92,0);
    m.place([.35,-31.1,0,0,0]);walk('KeyW',23.34);
    record('east-slope-down',.35,-54.44,-1.26);
    const exit=south.east+.63;
    walk('KeyD',exit-.35);record('through-yi',exit,-54.44,-1.26);
    walk('KeyD',31.38-exit);record('climb-above-yi',31.38,-54.44,level(31.38,-54.44));
    walk('KeyS',6.44); walk('KeyD',16.72);record('at-yi-approach',48.1,-48,0);
    walk('KeyW',15);record('yi-slope-through-left-door',48.1,-62.83,.055);
    walk('KeyD',1.81);walk('KeyS',14.83);record('exit-by-right-door',49.91,-48,0);
    m.place([33.08,21.6,0,0,0]);walk('KeyD',12);
    record('court-to-raised-garden',39.17,21.6,.8);
    // The two ends of the arcade, the court clearance, and the east path
    // behind the raised bed stay connected even when the sightline changes.
    for(const x of [30.36,34.38,38.36,60.48]){
      m.place([x,11.98,0,0,0]);walk('KeyS',20.44);
      record('yard-south-'+x,x,32.42,.8);
      walk('KeyW',20.44);record('yard-north-'+x,x,11.98,.8);
    }
    m.place([30.29,12.04,0,0,0]);walk('KeyD',30.31);
    record('courts-to-fence',60.60,12.04,.8);
    m.place([46,33.25,0,0,0]);walk('KeyW',10);
    record('south-apron-to-bed',46,28.56,.8);
    m.place([33.23,33.93,0,0,0]);walk('KeyD',21.38);
    record('clear-south-apron-both-sites',54.61,33.93,.8);
    walk('KeyA',21.38);record('apron-return',33.23,33.93,.8);
    m.place([-29.83,-32.4,0,0,0]);walk('KeyW',12);
    record('north-fence',-29.83,-33.60,0);
    m.place([-27.4,-37.84,Math.PI,0,0]);walk('KeyW',6);
    record('retaining-wall',-27.4,-34.46,level(-27.4,-34.46));
    // The entire length of the long steps at Cheng Yuan is open. Start
    // each walk just within the field so the edge is crossed both ways.
    for(const z of [-26.1,-24.4,-18,-12,-7,-2,3,24,29,35,41,44,51,53,57,61]){
      m.place([-6.92,z,0,0,0]);walk('KeyD',5.41);
      record('cheng-edge-to-steps-'+z,-1.51,z,level(-1.51,z));
      walk('KeyA',5.41);record('cheng-edge-to-track-'+z,-6.92,z,0);
    }
    m.place([.35,-54.44,0,0,0]);walk('KeyS',23.34);
    record('east-slope-up',.35,-31.1,0);
    // The gate shares a continuous front with the building. The west path
    // stays open to the trees, without the old rear wall or an open gate.
    m.place([36.28,-47.6,0,0,0]);
    walk('KeyW',30.7);record('west-of-east-building',36.28,-78.3,0);
    walk('KeyD',16.11);record('back-lane',52.39,-78.3,0);
    walk('KeyA',16.11);walk('KeyS',30.7);record('east-building-return',36.28,-47.6,0);
    for(const x of [EAST.left+.4,EAST.left+1.17,EAST.x,EAST.right-1.17]){
      const pier = x<EAST.left+.75;
      m.place([x,-47.6,0,0,0]);walk('KeyW',10);
      out.push({name:'east-gate-shut-'+x,actual:[m.p.x,m.p.z],
        ok: Math.abs(x-m.p.x)<.1 && Math.abs(m.p.z-EAST.z-(pier?.67:.39))<.11});
      walk('KeyS',-47.6-m.p.z);record('east-gate-return-'+x,x,-47.6,0);
    }
    for(let x=EAST.left-.1;x<65.34;x+=.07){
      if(m.limits(x,EAST.z,1.69,true)) throw Error('Passable iron gate at '+x);
    }
    m.place([49,-48,0,0,0]);
    walk('KeyW',11.8);record('canteen-in',49,-59.8,.055);
    walk('KeyW',7);record('canteen-counter',49,-62.83,.055);
    walk('KeyS',14.83);record('canteen-out',49,-48,0);
    m.place([49,-60.33,0,0,0]);
    walk('KeyA',6);record('canteen-table-stop',47.32,-60.33,.055);
    const upperX=HALL.x+HALL.head-.79, stairZ=HALL.z+HALL.stairZ;
    m.place([upperX,stairZ,0,0,.055]);walk('KeyD',4);
    out.push({name:'solid-under-stairs',actual:[m.p.x,m.p.z],
      ok:m.p.x>upperX+.48 && m.p.x<HALL.x+HALL.head+.07});
    m.place([HALL.x,-48,0,0,0]);walk('KeyW',-48-stairZ);
    walk('KeyA',HALL.x-upperX);record('low-building-top',upperX,stairZ,HALL.upper);
    walk('KeyW',2.7);record('upper-window',upperX,stairZ-2.7,HALL.upper);
    walk('KeyS',2.7);walk('KeyD',HALL.x-upperX);record('low-building-foot',HALL.x,stairZ,.055);
    walk('KeyS',-48-stairZ);record('low-building-exit',HALL.x,-48,0);
    m.place([-42.91,-48.5,0,0,0]);walk('KeyS',19.5);
    record('court-to-lane-stops-at-wall',-42.91,-34.42,level(-42.91,-34.45));
    // Turn away from the wall and cross the centre of the shaded lane.
    // Multiple lines of travel would catch either of the old transverse ramps.
    for(const z of [-36.616,-37.099,-38.073,-39.054,-39.74]){
      m.place([3.305,z,-Math.PI/2,-.12,0]);
      walk('KeyW',52.1);record('clear-west-'+z,-48.795,z,-1.26);
      walk('KeyS',52.1);record('return-from-west-'+z,3.305,z,0);
    }
    m.place(laneView);walk('KeyW',64.13);
    record('street-via-west-gate',-63.876,laneView[1],-1.26);
    walk('KeyS',64.13);record('west-gate-to-turn',laneView[0],laneView[1],0);
    m.place([-56,-38.073,0,0,0]);
    walk('KeyA',9.48);record('school-west-gate',-65.48,-38.073,-1.26);
    walk('KeyW',49.727);record('north-yard-elbow',-65.48,-87.8,-1.26);
    walk('KeyA',71.9);record('north-yard-gate',-137.38,-87.8,-1.05);
    const incline=Math.atan2(12.66,125.02);
    m.p.yaw=incline;
    walk('KeyS',Math.hypot(12.66,125.02));record('wenchang-south',-150.04,37.22,-1.05);
    m.p.yaw=0;
    walk('KeyS',58.18);record('wenchang-to-121',-150.04,95.4,-1.05);
    walk('KeyW',58.18);m.p.yaw=incline;
    walk('KeyW',Math.hypot(12.66,125.02));m.p.yaw=0;
    walk('KeyD',71.9);walk('KeyS',49.727);walk('KeyD',9.48);record('wenchang-return',-56,-38.073,-1.26);
    m.place([3.305,-37.099,-1.553,-.094,0]);walk('KeyW',66.66);
    record('slope-button-to-side-lane',-63.344,-38.285,-1.26);
    m.place(wallView);const before={...m.p};walk('KeyW',6.1);
    record('old-screenshot-position',before.x+Math.sin(wallView[2])*6.1,before.z-Math.cos(wallView[2])*6.1,level(m.p.x,m.p.z));
    m.place([5.23,-38.071,-Math.PI/2,0,0]);walk('KeyW',6.21);
    m.p.yaw=0;walk('KeyW',12.6);record('turn-right-for-court',-.98,-50.671,-1.26);
    walk('KeyS',12.6);record('court-up-to-junction',-.98,-38.071,0);
    m.place([-21.12,-38,0,0,0]);walk('KeyW',14);
    record('court-rail',-21.12,-40.1,level(-21.12,-40.1));
    m.place([-13.54,-37.813,Math.PI,0,0]);walk('KeyW',12);
    record('continuous-field-wall',-13.54,-34.452,level(-13.54,-34.452));
    const beforeSteps=south.stairX-.653;
    m.place([beforeSteps,-37.65,0,0,0]);walk('KeyW',4.913);
    record('yi-exterior-stair-foot',beforeSteps,south.stairZ,0);
    walk('KeyD',7.16);record('yi-exterior-stair-top',beforeSteps+7.16,south.stairZ,3.207);
    walk('KeyA',7.16);walk('KeyS',4.913);record('yi-exterior-stair-return',beforeSteps,-37.65,0);
    // There should be no footprint or room catalog entry for the removed hall.
    out.push({name:'garden-replaces-hall',actual:[st.kit.rooms.length,st.kit.blocks.length],ok: !st.kit.blocks.some(b=>b.key==='d'||b.key==='q')&&st.kit.rooms.length===185&&st.kit.blocks.find(b=>b.key==='cm')?.rooms.length===2&&st.kit.directory.index.size===72});
    m.place([-49,-38.36,-Math.PI/2,0,0]);walk('KeyW',14);
    record('little-gate',-63,-38.36,-1.26);
    // Walk up and back, with a lateral traverse between the two front pairs.
    const {upper,lower,frontZ,platformY,railX,columns,west} = GATE;
    m.place([0,102,0,0,0]);
    faceAndWalk(0,frontZ);record('gate-half-landing',0,frontZ,platformY);
    for (const x of [-3.72,3.72,0]) {
      faceAndWalk(x,frontZ);record('gate-flat-'+x,x,frontZ,platformY);
    }
    faceAndWalk(0,upper.start-.62);record('gate-top',0,upper.start-.62,SOUTH.hall);
    faceAndWalk(0,frontZ);record('gate-back-to-landing',0,frontZ,platformY);
    faceAndWalk(0,102);record('gate-down-to-street',0,102,-1.05);
    const piers=st.kit.walls.filter(w=>Math.abs(w.x)<8 && Math.abs(w.x)>4.2 &&
      w.z>89.8 && w.z<96.5 && w.top>8.8 && w.w>1 && w.w<1.6 && w.d>1 && w.d<1.6);
    const pair=columns.filter(c=>c.z===frontZ && c.y===platformY);
    const rear=columns.find(c=>c.z<upper.start && c.y===SOUTH.hall);
    out.push({name:'two-long-one-short-per-side',actual:[piers.length,pair.length,platformY],
      ok:piers.length===6 && pair.length===2 && !!rear && rear.x>pair[0].x && rear.x<pair[1].x &&
        lower.start-upper.end>1.5 && platformY>lower.bottom && platformY<upper.top-.55 &&
        [-1,1].every(side=>columns.every(c=>piers.some(w=>Math.abs(w.x-c.x*side)<.001 &&
          Math.abs(w.z-c.z)<.001) && !m.limits(c.x*side,c.z,c.y+1.69)))});
    const sections=[upper,lower];
    const onStep=(z)=>footing({x:0,y:1.69+level(0,z),z},st.kit);
    out.push({name:'gate-steps-rail-and-shoes',actual:sections.map(r=>r.count),
      ok:sections.every(f=>Array.from({length:f.count},(_,i)=>{
        const z=f.start+f.run*(i+.5), y=f.top-f.rise*(i+1);
        return Math.abs(gateHeight(z,true)-y)<.001 && Math.abs(level(0,z)-y)<f.rise &&
          !m.limits(railX,z,y+1.69) && !m.limits(-railX,z,y+1.69) && onStep(z)==='granite';
      }).every(Boolean)) && onStep(frontZ)==='granite' && onStep(upper.start-.15)==='tile' &&
        [-.79,0,.79].every(d=>level(0,frontZ+d)===platformY)});
    out.push({name:'gate-west-bay-and-bookshop-setback',actual:[west.face,GATE.shop.front],
      ok:west.face>lower.start && GATE.shop.front<upper.end &&
      !m.limits(west.right-.5,west.face-1,7.5) && m.limits(8.83,upper.end,.74)!=null});
    m.place([0,104,0,0,0]);walk('KeyW',18);record('street-to-portico',0,86,1.78);walk('KeyW',20);record('portico-to-campus',0,66,0);
    m.place(spots[0].pose);m.kd({code:"KeyW",preventDefault(){}});for(let i=0;i<1038;i++)m.tick(1/60);m.reset();
    out.push({name:'opening-straight-walk',actual:[m.p.x,m.p.z,m.p.y].map(v=>v.toFixed(2)),ok:m.p.z<70&&m.p.y<2.31});
    m.place([7.7,14.7,Math.PI/2,0,0]);walk('KeyW',24);
    record('through-arches',31.7,14.7,.8);
    // Start on the court and visit both stair doors entirely by walking.
    // The lower landing continues into the bicycle deck without using a ramp.
    const A=area, aisle=A.stairZ, lobby=garageJoin.lobby;
    m.place([A.motorX,-73,0,0,0]);
    faceAndWalk(A.motorX,aisle);record('electric-ramp-down',A.motorX,aisle,A.lower);
    const stair2=st.kit.blocks.find(b=>b.key==='mn').stairs.find(s=>s.number===2);
    const approach2=[[garageJoin.laneX,aisle],[garageJoin.laneX,lobby],[two.x,lobby],[two.x,two.lip+two.turn]];
    const trace2=[...approach2.map(([x,z])=>({x,z,y:A.lower})), ...stair2.lowerPath,
      ...stair2.paths[0],{x:two.x,y:stair2.paths[0][3].y,z:two.lip+two.turn},
      {x:two.x,y:stair2.paths[0][3].y,z:lobby}];
    for(const [i,q]of [...trace2,...trace2.slice(0,-1).reverse()].entries()){
      faceAndWalk(q.x,q.z);record('electric-two-storeys-'+i,q.x,q.z,q.y);
    }
    faceAndWalk(A.motorX,aisle);
    faceAndWalk(A.motorX,-73);record('electric-ramp-return',A.motorX,-73,-1.26);
    faceAndWalk(A.cycleX,-73);faceAndWalk(A.cycleX,aisle);
    record('upper-bicycle-aisle',A.cycleX,aisle,A.upper);
    const route=(name,pairs,y=A.upper)=>{
      for(const [i,[x,z]] of pairs.entries()){faceAndWalk(x,z);record(name+'-'+i,x,z,y)}
    }
    const northRoute=[[garageJoin.laneX,aisle],[garageJoin.laneX,lobby],[two.x,lobby]];
    route('north-cycle-deck',northRoute);
    const westRoute=[[westBike.laneX,aisle],[westBike.laneX,westBike.turnZ],
      [westBike.apronX,westBike.turnZ],[westBike.apronX,westBike.stairZ]];
    for (const [name,id,n,access] of [['north','mn',2,northRoute],['west','mw',3,westRoute]]){
      if(id==='mw')route('west-cycle-deck',access);
      const stair=st.kit.blocks.find(b=>b.key===id).stairs.find(s=>s.number===n);
      const legs=stair.paths[0];
      const start=id==='mw'?[MIN_WEST.lip+MIN_WEST.turn,westBike.stairZ]:[two.x,two.lip+two.turn];
      route(name+'-inside',[start]);
      for(const dir of [1,-1]){
        for(const [i,q]of(dir===1?legs:[...legs].reverse()).entries()){
          faceAndWalk(q.x,q.z);record(name+'-stair-'+dir+'-'+i,q.x,q.z,q.y);
        }
      }
      route(name+'-return',[start,...access.slice().reverse(),[A.cycleX,aisle]]);
    }
    faceAndWalk(A.cycleX,-73);record('back-to-court',A.cycleX,-73,-1.26);
    for(const dx of [-1,0,1]){
      m.place([two.x+dx,A.door+4.2,0,0,0]);walk('KeyW',8.2);
      out.push({name:'blocked-court-2-'+dx,actual:[m.p.z],ok:m.p.z>A.door-.02&&m.p.z<A.door+.79});
      m.place([-43,westBike.stairZ+dx,-Math.PI/2,0,0]);walk('KeyW',8.2);
      out.push({name:'blocked-court-3-'+dx,actual:[m.p.x],ok:m.p.x>-45.8&&m.p.x< -44.53});
    }
    m.place([-56.38,-38,0,0,0]);walk('KeyW',13.5);
    out.push({name:'west-end-is-parking',actual:[m.p.z],ok:m.p.z<-40.5&&m.p.z>-41.55});
    for(let floor of [A.lower,A.upper]){
      m.place([-34,A.stairZ,0,0,floor-A.lower]);walk('KeyA',5);walk('KeyD',16);
      record(floor===A.upper?'full-bike-aisle':'full-motor-aisle',-23,A.stairZ,floor);
      out.push({name:'parking-level',actual:[parkingPart(m.p)],ok:parkingPart(m.p)===(floor===A.upper?'cycles':'electric')});
    }
    m.place([-34,A.stairZ,0,0,0]);m.setFlight(true);
    m.kd({code:'Space',preventDefault(){}});for(let n=0;n<66;n++)m.tick(1/60);
    m.setFlight(false);for(let n=0;n<112;n++)m.tick(1/60);
    record('solid-cycle-deck-above-scooters',-34,A.stairZ,A.lower);
    m.place([-6.18,20.41,0,0,0]);walk('KeyD',7.3);
    record('track-steps',1.12,20.41,.48);
    walk('KeyW',5.71);walk('KeyD',12.2);record('arcade-steps',13.32,14.7,.8);
    m.place([-6.18,18.84,0,0,0]);walk('KeyD',4);
    record('flag-platform',-2.18,18.84,.594);
    walk('KeyA',4);record('flag-platform-return',-6.18,18.84,0);
    m.place([19.04,62,0,0,0]);walk('KeyD',14);
    record('south-court-net',27.59,62,0);
    walk('KeyS',6);walk('KeyD',7);record('around-net',34.59,68,0);
    m.place([37.03,6,0,0,0]);walk('KeyW',12);
    record('inner-court-net',37.03,-.16,.8);
    m.place([-16,A.door+6.2,0,0,0]);walk('KeyW',5);
    record('early-arcade-clear',-16,A.door+1.2,-1.26);
    st.ceremony(true);
    for (const x of [area.cycleX,area.motorX,area.motorX+0.72]) {
      m.place([x,A.door+5.2,0,0,0]);
      walk('KeyW',7);
      record('jubilee-ramp-'+x,x,A.door-1.8,level(x,A.door-1.8));
    }
    m.place([-16,A.door+6.2,0,0,0]);walk('KeyW',5);
    record('later-planting-solid',-16,A.door+2.65,-1.26);
    st.ceremony(false);
    walk('KeyW',1.5);record('early-arcade-reopened',-16,A.door+1.2,-1.26);
    // A tap must survive keyup before the first rendered frame. Holding
    // Space or attempting a second takeoff in mid-air cannot generate thrust.
    const press=(code,repeat=false)=>m.kd({code,repeat,preventDefault(){}});
    const liftKey=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
    for(const [name,pose,fps] of [
      ['gate-tap',spots[0].pose,60],['slow-phone',[-25,-52,0,0],10],
      ['high-refresh',[7.7,14.7,0,0],120],['on-bridge',[-173,117,0,0],30],
      ['in-class',st.kit.directory.index.get(103).enter,60],
      ['west-bend',[-42.91,-33.328,0,0],24],['arcade',[19.18,14.7,0,0],60],
      ['hold-space',[-27.3,-48.5,0,0],60]]){
        m.place(pose);
        const origin=m.limits(m.p.x,m.p.z,m.p.y).min;
        let peak=m.p.y, landedAt=0,cycles=0,prev=m.mode();
        press('Space');
        if(name!=='hold-space')liftKey('Space');
        for(let i=0;i<fps*1.9;i++){
          if(i===Math.round(fps*.21)){press('Space');if(name!=='hold-space')liftKey('Space')}
          if(name==='hold-space')press('Space',true);
          m.tick(1/fps);
          if(prev!=='ground'&&m.mode()==='ground'){landedAt=(i+1)/fps;cycles++}
          peak=Math.max(peak,m.p.y);prev=m.mode();
        }
        liftKey('Space');
        out.push({name:'hop-'+name,actual:[(peak-origin).toFixed(3),landedAt.toFixed(3),cycles],ok:
          peak-origin>.48&&peak-origin<.573&&landedAt>.58&&landedAt<.77&&cycles===1&&
          Math.abs(origin-m.p.y)<.0001&&m.mode()==='ground'});
    }
    m.place([-42.91,-32.07,0,0,0]);press('KeyW');press('Space');liftKey('Space');
    for(let i=0;i<61;i++)m.tick(1/60);
    liftKey('KeyW');
    record('hop-stays-on-upper-field',-42.91,-33.60,0);
    m.place([-44.456,-37.96,Math.PI,0,0]);press('ShiftLeft');press('KeyW');press('Space');liftKey('Space');
    for(let i=0;i<65;i++)m.tick(1/60);
    liftKey('KeyW');liftKey('ShiftLeft');
    record('running-hop-below-wall',-44.456,-34.42,level(-44.456,-34.45));
    m.place([-.74,-44.96,Math.PI,0,0]);press('KeyW');press('Space');liftKey('Space');
    for(let i=0;i<52;i++)m.tick(1/60);
    liftKey('KeyW');record('hop-up-steps',-.74,-41.294,level(-.74,-41.294));
    // Walkers still stop at the gallery rail. At the same height flight
    // crosses it both ways, without losing the piers or the deck.
    for(let f=2;f<=6;f++){
      const x=-20.1,z=MIN_NORTH.front,y=minDeck(f);
      const start=[x,z-1.45,Math.PI,0,y-level(x,z-1.45)+.024];
      m.place(start);walk('KeyW',2.55);
      out.push({name:'walk-rail-'+f,actual:[m.p.z],ok:m.p.z<z-.2 && m.p.z>z-.8});
      m.place(start);m.setFlight(true);
      out.push({name:'flight-pier-'+f,actual:[m.p.y],ok:!m.limits(-23,z,m.p.y) && !!m.limits(x,z,m.p.y)});
      walk('KeyW',2.66);
      record('fly-through-rail-'+f,x,z+1.21,y);
      walk('KeyS',1.205);
      out.push({name:'over-rail-'+f,actual:[m.p.z],ok:Math.abs(m.p.z-z)<.24});
      m.setFlight(false);
      for(let j=0;j<48;j++)m.tick(1/60);
      out.push({name:'land-clear-of-rail-'+f,actual:[m.p.z,m.p.y],ok:m.mode()==='ground' &&
        m.p.z<z-.2 && Math.abs(m.p.y-y-1.69)<.09 && !m.limits(x,z,m.p.y)});
      walk('KeyW',2);
      out.push({name:'landing-restores-rails-'+f,actual:[m.p.z],ok:m.p.z<z-.2});
    }
    m.place([-25,-52,0,0]);m.setFlight(true);press('Space');
    for(let i=0;i<112;i++)m.tick(1/60);
    liftKey('Space');m.setFlight(false);
    for(let i=0;i<160;i++)m.tick(1/60);
    record('land-from-flight',-25,-52,-1.26);
    m.place([-25,-52,0,0]);press('Space');m.tick(.092);m.reset();
    for(let i=0;i<65;i++)m.tick(1/60);
    record('land-after-reset',-25,-52,-1.26);
    m.place([-25,-52,0,0]);press('Space');m.tick(.195);
    m.place(st.kit.directory.index.get(103).enter);
    const newY=m.p.y;
    for(let i=0;i<55;i++)m.tick(1/60);
    out.push({name:'teleport-mid-jump',actual:[newY,m.p.y],ok:Math.abs(m.p.y-newY)<.012&&m.mode()==='ground'});
    m.place([12.242,99.8,0,0,0]);
    walk('KeyW',7.113);record('enter-bookshop',12.242,92.687,-.938);
    walk('KeyA',1.57);record('browse-shelves',10.672,92.687,-.938);
    walk('KeyD',1.57);
    walk('KeyW',1.18);record('inside-recessed-bookshop',12.242,91.507,-.938);
    walk('KeyS',8.293);record('leave-bookshop',12.242,99.8,-1.05);
    // Sample the paths of the background schoolmates using the same
    // walls, play equipment and bridge supports as the walkable scene.
    const actors=routesAtSchool(st.kit),errors=[];
    out.push({name:'six-indoor-stair-routes',actual:[actors.filter(a=>a.stairs).length],ok:actors.filter(a=>a.stairs).length===6});
    const minWalks=actors.filter(a=>a.stairName?.startsWith('m')).map(a=>a.stairName);
    out.push({name:'pupil-keeps-inside-west-stair',actual:minWalks,ok:minWalks.includes('mw-3') && !minWalks.includes('mn-2')});
    for(const [id,a]of actors.entries()){
      const end=a.roundTrip||(a.length?2*(a.length/a.speed+1.24):0);
      let first=null,last,prev=null;
      if(a.stairs){
        const n=a.stairs.points.length;
        for(let j=2;j<n-2;j++){
          const side=j%2===0?-1:1;
          const contacts=[.17,.38,.65,.87].map(f=>treadFoot(a,atTime(a,(j+f)*a.period+a.roundTrip-a.delay),side));
          const [anchor,...rest]=contacts;
          if(!rest.every(q=>q.contact&&Math.hypot(q.fx-anchor.fx,q.fz-anchor.fz)<.00001))errors.push([id,'slip',j]);
        }
      }
      for(let i=0;i<=Math.ceil(end*12);i++){
        const {x,y,z}=atTime(a,i/12);
        const l=m.limits(x,z,y+1.701);
        const fail=!l||Math.abs(l.min-y-1.69)>.198;
        if(fail){
          let detail=[i,x.toFixed(2),z.toFixed(2),y.toFixed(3),l?.min.toFixed(3)];
          if(!first)first=detail;last=detail;
        }
        if(prev&&Math.hypot(x-prev.x,z-prev.z)>.17)errors.push([id,'jump',i]);
        prev={x,z};
      }
      if(first)errors.push([id,first,last]);
    }
    out.push({name:'schoolmate-clearance',actual:[actors.length,errors.length,JSON.stringify(errors)],ok:!errors.length});
    let presetChecks=[];
    for(let a of spots){
     for(const pose of [a.pose,a.portrait].filter(Boolean)){
      m.place(pose);
      let offset=Math.hypot(m.p.x-pose[0],m.p.z-pose[1]);
      if(offset>.1)presetChecks.push([a.id,offset.toFixed(1)]);
     }
    }
    function verifyGravity(){
    const errors=[],count={},cases=[],capped=[],stats={min:99,max:0};
    const add=(type,id,pose)=>cases.push({type,id,pose});
    // Every room entry, door and stair landing is a separate vertical volume.
    for(const r of st.kit.rooms){add('classroom',r.id+'-in',r.enter);add('door',r.id+'-outside',r.door)}
    for(const block of st.kit.blocks)for(const [j,core]of block.stairs.entries()){
     for(const [f,pose]of core.levelPoses.entries())add('stair-entry',block.key+j+'-'+f,pose);
     for(const [f,pose]of (core.portraitPoses||[]).entries())if(pose)add('stair-phone',block.key+j+'-'+f,pose);
     for(const [f,legs]of core.paths.entries())for(const [u,point]of legs.entries())add('landing',block.key+j+'-'+f+'-'+u,[point.x,point.z,0,0,point.y-level(point.x,point.z)+.004]);
    }
    for(const b of BRIDGES)for(let z=b.z1;z<=b.z2;z+=.75)add('bridge',b.id+z,[b.x,z,0,0,b.top-level(b.x,z)]);
    for(let z=-31;z>=-49;z-=.35)for(const x of [-42.45,.03,-12.8])add('grade',x+'-'+z,[x,z,0,0,0]);
    for(const y of [area.lower,area.upper])for(let i=0;i<37;i++){
      add('parking-aisles',y+'-'+i,[-40.936+i*.524,area.stairZ,0,0,y-area.lower]);
      for(const x of [area.cycleX,area.motorX])if(y===area.lower)add('parking-entry',x+'-'+i,[x,area.door-.12-i*.219,0,0,0]);
    }
    for(let i=0;i<=124;i++)add('west-gate-walk',i,westPose(i/4));
    for(let i=0;i<=55;i++)for(let x of [-3.213,.211,1.434])
      add('court-stair',x+'-'+i,[x,-40-i*.117,0,0,0]);
    for(let i=0;i<=65;i++)add('yi-stair',i,[south.stairX+.012+i*.092,south.stairZ,1.57,0,Math.min(1,(.012+i*.092)/5.319)*3.207]);
    for(const d of spots)add('bookmark',d.id,d.pose);
    const key=(code)=>m.kd({code,preventDefault(){}}),release=(code)=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
    for(const {type,id,pose} of cases){
      m.place(pose);const start={...m.p};
      const bb=m.limits(start.x,start.z,start.y);
      if(!bb){errors.push([type,id,'bad spawn']);continue;}
      const elevated=start.y-bb.min>.552;
      if(m.mode()==='flight')m.setFlight(false);else {key('Space');release('Space')}
      let peak=start.y,ascends=0,sign=false,hit=false;
      const check=(code)=>errors.push([type,id,code,Math.round(start.y*100)/100,m.p.y,bb.min]);
      for(let i=0;i<136;i++){
        const prevY=m.p.y;
        m.tick([1/60,1/120,.077,.044,1/12,.101][i%6]);
        const now=m.p.y;
        if(now>bb.max+.0001||now<bb.min-.001||!Number.isFinite(now)){check('outside floor');break}
        if(now>prevY+.0001&&!sign)ascends++;
        sign=now>prevY+.0001;
        if(now>peak)peak=now;
        if(i===2&&m.mode()==='rising'){key('Space');release('Space')}
        if(i>6&&m.mode()==='ground'){hit=true;break}
      }
      if(!hit||Math.abs(m.p.y-bb.min)>.002)check('not landed');
      if(!elevated&&bb.max-start.y>.022&&peak<=start.y)check('no hop');
      if(ascends>1)check('double jump');
      if(!elevated&&peak-start.y>.523)check('height');
      if(bb.max-start.y<.5)capped.push(id);
      if(!elevated&&bb.max-start.y>.53){stats.min=Math.min(stats.min,peak-start.y);stats.max=Math.max(stats.max,peak-start.y)}
      count[type]=(count[type]||0)+1;
    }
    // In a synthetic low ceiling the apex must be capped without going
    // through the floor above. A free edge must start gravity with no key.
    const sim=(decks=[],walls=[])=>movement(Object.assign(walls,{decks}),()=>true,()=>{});
    const low=sim([{x:0,z:35,w:6,d:4,y:2.771}]);
    low.place([0,35,0,0,0]);const head=low.limits(0,35,low.p.y);
    low.hop();let top=-10;
    for(let i=0;i<65;i++){low.tick(1/60);top=Math.max(top,low.p.y)}
    if(Math.abs(top-head.max)>.002||low.mode()!=='ground')errors.push(['low ceiling',top,head]);
    const drop=sim([{x:0,z:35,w:2,d:3,y:4.48}]);drop.place([0,35,0,0,4]);
    drop.kd({code:'KeyD',preventDefault(){}});
    for(let i=0;i<25;i++)drop.tick(1/60);
    drop.reset();
    if(drop.mode()!=='falling')errors.push(['step off ledge',drop.mode()]);
    for(let i=0;i<90;i++)drop.tick(1/60);
    if(Math.abs(drop.p.y-(1.69+level(drop.p.x,drop.p.z)))>.001)errors.push(['missed floor',drop.p.y]);
    return {sequences:cases.length,count,capped:capped.length,stats,errors:errors.slice(0,11),totalErrors:errors.length,drop:drop.mode(),lowCeiling:top};}
    function testCars(){
      const street=st.traffic,cars=street.cars;
      let events=[],lands=[],running=true;
      const rider=movement(st.kit.walls,()=>running,()=>{},()=>{},v=>lands.push(v),street,h=>events.push(h));
      const results=[],diffs=[],kinds=new Set();
      const assert=(yes,id,detail)=>{if(!yes)diffs.push([id,detail])};
      const approach=(car,x,gap=.733)=>{
        const center=x-Math.sign(car.speed)*(gap+car.halfLength+.296);
        const raw=center+248-car.start;
        return (((raw*Math.sign(car.speed))%496)+496)%496/Math.abs(car.speed);
      };
      function run(car,mode,fps){
        const x=.5,start=approach(car,x),z=car.z,b=car.kind;
        kinds.add(b);
        const id=b+' '+mode+' '+fps+' '+car.z;
        rider.place([x,z,0,0,0]);
        if(mode==='leap')rider.hop();
        if(mode==='side'){
          const t=start+(.733+car.halfLength+.296)/Math.abs(car.speed);
          rider.place([x,z+car.halfWidth+.345,0,0,0]);
          rider.kd({code:'KeyW',preventDefault(){}});
          // Aim at the middle of the door as the vehicle passes.
          advance(t);
        }else advance(start);
        function advance(t){
          events=[];lands=[];const y=rider.p.y;
          let top=y;
          for(let i=0;i<Math.ceil(fps*1.904);i++){
            rider.tick(1/fps,t+i/fps);
            if(events.length)rider.reset();
            top=Math.max(top,rider.p.y);
          }
          assert(events.length===1&&events[0].front===(mode!=='side'),id,['count',events.length,events[0]]);
          assert(events[0]?.count===Math.min(3,results.length+1),id,['order',events[0]]);
          assert(top-y<.54,id,['unexpected launch',top-y]);
          const contact=rider.limits(rider.p.x,rider.p.z,rider.p.y);
          assert(!!contact&&Math.abs(rider.p.y-contact.min)<.00001&&rider.mode()==='ground',id,['landing',rider.mode(),rider.p.y]);
          assert(!lands.length&&Math.abs(rider.getView().pitch-rider.p.pitch)<1e-7,id,['impact',lands]);
          assert(rider.p.z>100.05 && rider.p.z<104.1,id,['school-side pavement',rider.p]);
          results.push([rider.p.x,rider.p.z,top-y]);
        }
      }
      for(const v of cars)for(const fps of [12,30,60,120]){
        run(v,'front',fps);run(v,'leap',fps);run(v,'side',fps);
      }
      for(const b of BRIDGES)for(const car of cars){
        const z=car.z;
        events=[];
        rider.place([b.x,z,0,0,b.top-level(b.x,z)]);
        const from=approach(car,b.x);
        for(let n=0;n<80;n++)rider.tick(1/40,from+n/40);
        assert(!events.length&&Math.abs(rider.p.x-b.x)<.01&&Math.abs(rider.p.y-b.top-1.69)<.01,'bridge',[b.id,car.kind]);
      }
      const car=cars[0],t=approach(car,0);
      for(const mode of ['pause','flight','walkway','wrap','teleport']){
        events=[];rider.place([0,mode==='walkway'?103.3:car.z,0,0,0]);
        if(mode==='pause')running=false;
        if(mode==='flight')rider.setFlight(true);
        if(mode==='wrap'){
          const at=(496-car.start)/Math.abs(car.speed);
          const trueWrap=car.speed<0?car.start/-car.speed:at;
          const hit=sweepVehicles([car],trueWrap-.045,.091,rider.p,rider.p.x,rider.p.z);
          assert(hit===null,'return from far side',hit);continue;
        }
        if(mode==='teleport'){
          rider.tick(.1,t);rider.tick(.1,t+.1);
          assert(events.length===1,'before teleport',events);events=[];
          rider.place([5,101.9,0,0,0]);
        }
        for(let n=0;n<80;n++)rider.tick(1/40,t+n/40);
        assert(!events.length&&Math.abs(rider.p.x-(mode==='teleport'?5:0))<.001,mode,rider.p);
        running=true;
      }
      // Four lanes and one held input must not turn one sweep into a
      // cascade of hits. Releasing, then pressing again is a new crossing.
      let contacts=0;
      const reports=[];
      const fake={sweep:(t,dt,p)=>Math.abs(p.z-116.7)<.21?{front:true,kind:'taxi'}:null};
      const crossings=movement(st.kit.walls,()=>true,()=>{},()=>{},()=>{},fake,
        v=>{contacts++;assert(v.count===Math.min(3,contacts),'count per crossing',v)},undefined,undefined,
        {returned:n=>reports.push(n)});
      const forward=(m,repeat=false)=>m.kd({code:'KeyW',repeat,preventDefault(){}});
      for(const [side,x] of [['south',0],['north',0],['south',1.63],['north',-149]]){
        const south=side==='south';
        crossings.place([x,south?132.28:102.61,south?0:Math.PI,0]);
        const before=contacts;
        forward(crossings);
        for(let i=0;i<64;i++){
          crossings.tick(.1,i*.1);forward(crossings,true);
        }
        const p=crossings.p;
        assert(contacts===before+1 && reports.length===contacts,'one encounter',[contacts,side,x,{...p}]);
        if(contacts<3)assert(south?p.z>129.5:p.z<104.04,'retained origin side',{side,...p});
        else assert(Math.abs(p.x)<.4 && p.z>100.04 && p.z<104.06 && Math.abs(p.yaw)<.05,'at stairs',p);
      }
      forward(crossings);
      for(let i=0;i<100;i++)crossings.tick(1/40,i/40);
      assert(crossings.p.z<94&&crossings.p.y>2.9,'walk into school after third hit',crossings.p);
      // The actual cars also leave time for the introductory animation,
      // a short look around and a normal walk or run to the entrance.
      let gaps=0;
      for(const pose of [spots[0].pose,spots[0].portrait])
        for(const delay of [0,1.22,2.22,3.22])
          for(const run of [false,true])for(const hz of [12,60]){
            rider.place(pose);
            events=[];forward(rider);
            if(run)rider.kd({code:'ShiftLeft',preventDefault(){}});
            for(let i=0;i<Math.ceil((run?5:9)*hz);i++)rider.tick(1/hz,delay+i/hz);
            assert(!events.length&&rider.p.z<100,'natural opening',[pose,delay,run,hz,rider.p.z,events.length]);
            gaps++;
          }
      for (const b of BRIDGES) {
        let memories=0;
        const visitor=movement(st.kit.walls,()=>true,()=>{},()=>{},()=>{},street,
          ()=>assert(false,'hit on bridge',b.id),undefined,undefined,{bridge:()=>memories++});
        const center=(b.z1+b.z2)/2;
        const deck=(z,yaw=0)=>[b.x,z,yaw,-.1,b.top-level(b.x,z)];
        visitor.place(deck(center));
        for(let i=0;i<4;i++)visitor.tick(.05);
        assert(!memories,'bookmark must not show memory',b.id);
        visitor.place(deck(center+6));visitor.setFlight(true);forward(visitor);
        for(let i=0;i<22;i++)visitor.tick(1/30);
        assert(!memories,'flying through bridge centre',b.id);
        for(const sign of [1,-1]){
          visitor.place(deck(center+6*sign,sign===1?0:Math.PI));forward(visitor);
          for(let i=0;i<75;i++)visitor.tick(1/30);
          assert(memories===1 && sign*(visitor.p.z-center)<-3 && Math.abs(visitor.p.pitch+.1)<.001,
            'nonblocking bridge memory once per visit',[b.id,sign,memories,visitor.p]);
        }
      }
      const ranges=[0,1,2].map(j=>[Math.min(...results.map(p=>p[j])),Math.max(...results.map(p=>p[j]))]);
      return {cars:cars.length,gaps,reports,types:[...kinds],samples:results.length,bridgeChecks:cars.length*BRIDGES.length,ranges,errors:diffs.length,examples:diffs.slice(0,8)};
    }
    return {out,presetChecks,gravity:verifyGravity(),traffic:testCars()}
   }
  `;
    let r = esbuild.buildSync({
      stdin: { contents: entry, resolveDir: __dirname },
      bundle: true,
      minify: true,
      write: false,
      format: 'iife',
    });
    await p.addScriptTag({ content: r.outputFiles[0].text });
    const s = await p.evaluate(() => window.run());
    console.log('Landing checks', s.gravity);
    console.dir(s.traffic, { depth: 5 });
    assert.equal(s.traffic.errors, 0);
    assert.equal(s.traffic.types.length, 4);
    assert.equal(s.gravity.totalErrors, 0);
    assert(s.gravity.sequences >= 1000, 'Missing elevation samples');
    if (!s.out.find((u) => u.name === 'schoolmate-clearance').ok)
      console.log('Blocked schoolmate paths', s.out.find((u) => u.name === 'schoolmate-clearance').actual[2]);
    console.table(s.out.map((o) => ({ test: o.name, position: o.actual.join(', ').slice(0, 35), pass: o.ok })));
    console.log('Off-center presets', s.presetChecks);
    assert.deepEqual(s.presetChecks, []);
    assert(
      s.out.every((o) => o.ok),
      'One or more walk-throughs did not reach their destination',
    );
  } finally {
    await browser.close();
  }
}
paths().catch((e) => {
  console.log(e.message);
  process.exitCode = 1;
});
