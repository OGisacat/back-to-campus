// Runs on the same world and movement adapter as the application.
// Each flight is climbed on foot, turned at the landing and retraced.
const { chromium } = require('playwright'),
  esbuild = require('esbuild'),
  assert = require('node:assert/strict');
async function test() {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(
      '<canvas id="main"></canvas><div id="move"></div><i id="stick"></i><b id="rise"></b><b id="fall"></b>',
    );
    const entry = `
      import {footing} from '../../src/audio/foot-surface.js';
      import {MEDIA} from '../../src/grounds/media-hall.js';
      import {NORTH as field,TRACK} from '../../src/grounds/terrain.js';
      import {fieldLines} from '../../src/grounds/field-edge.js';
      import {PRACTICE, onBadminton} from '../../src/grounds/courtyard.js';
      import {pitches} from '../../src/grounds/volleyball.js';
      import {westPose,westSeconds,yardWalk} from '../../src/walks/west-walk.js';
      import {MIN_SIDE_ROOM as sideRoom,MIN_LINK as straight,YI_NORTH as yi,YI_RETURN as bend,YI_SOUTH as south} from '../../src/grounds/terrain.js';
      import {minPose,minSeconds,linkWalks,minFloorWalk} from '../../src/walks/min-walk.js';
      import {faceOfBend} from '../../src/grounds/motto-bank.js';
      import {paintedHoops,hardCourt} from '../../src/grounds/court-finish.js';
      import {corner as g, stepFree as access} from '../../src/min/corner-stair.js';
      import {world} from '../../src/engine/world.js';
      import {signCopy,facingClass} from '../../src/rooms/class-sign.js';
      import {movement} from '../../src/engine/move.js';
      import {level, MIN_HALL as lobby, MIN_ATRIUM as bay, MIN_NORTH as northWing, MIN_PASSAGE as pass, WEST_BIKES as west, GARAGE as garage, garageJoin as join, MIN_SECOND as east, westCycleAisle, westMotorAisle, WEST_MOUTH as wm, MIN_RISE, MIN_STAFF, MIN_WEST, MIN_ROOM} from '../../src/grounds/terrain.js';
      import {inCabin, nearestCar, liftLanding, minFloor, liftPose} from '../../src/min/min-lift.js';
      import {intervalPose,intervalSeconds} from '../../src/walks/interval-walk.js';
      import {northPose,northSeconds} from '../../src/walks/north-walk.js';
      import {arrivalPose,arrivalSeconds} from '../../src/walks/arrival-walk.js';
      import {walkPose,walkSeconds} from '../../src/walks/class-walk.js';
      import {chairView,arrangement,classroomAisle} from '../../src/rooms/desk-layout.js';
      import {wenhuaWalk} from '../../src/walks/wenhua-walk.js';
      import {where,facilityAt,classNumbers,migrateLabels} from '../../src/engine/directory.js';
      window.run=async()=>{
        const stage=await world(document.getElementById('main')), k=stage.kit;
        const m=movement(k.walls,()=>true,()=>{}), errors=[], count={};
        const snap=()=>[m.p.x,m.p.z,m.p.y-1.69].map(n=>+n.toFixed(2));
        function check(pass,group,name,expected){
          count[group]=(count[group]||0)+1;
          if(!pass)errors.push({group,name,expected,pos:snap()});
        }
        function aim(x,z){
          let d=Math.hypot(m.p.x-x,m.p.z-z);
          m.p.yaw=Math.atan2(x-m.p.x,m.p.z-z);
          m.kd({code:'KeyW',preventDefault(){}});
          let safety=d*22+80;
          while(d>.028&&safety-->0){
            const old=d;m.tick(Math.min(d/3.35,1/40));
            d=Math.hypot(m.p.x-x,m.p.z-z);
            if(old-d<.0001)break;
          }
          m.reset();
        }
        const near=(x,z,y)=>Math.hypot(m.p.x-x,m.p.z-z)<.13&&Math.abs(m.p.y-1.69-y)<.13;
        for(let i=0; i<=walkSeconds*40;i++){
          const [x,z,yaw,pitch,lift]=walkPose(i/40);
          m.place([x,z,yaw,pitch,lift]);
          const y=level(x,z)+lift;const limits=m.limits(x,z,1.69+y);
          check(near(x,z,y)&&!!limits&&Math.abs(limits.min-y-1.69)<.07,'guided-walk',i/40,[x,z,y]);
        }
        let westY;
        for(let i=0;i<=westSeconds*40;i++){
          const [x,z,yaw,pitch,lift]=westPose(i/40);
          const y=level(x,z)+lift;
          m.place([x,z,yaw,pitch,lift]);
          const l=m.limits(x,z,1.69+y);
          check(near(x,z,y)&&l&&Math.abs(l.min-y-1.69)<.047,'west-route',i/40,[x,z,y]);
          if(i>0)check(Math.abs(westY-y)<.071,'west-rise',i/40,[westY,y]);
          westY=y;
        }
        for(let i=0;i<=yardWalk.end*40;i++){
          const pose=yardWalk.pose(i/40),[x,z,yaw,pitch,lift]=pose;
          const y=level(x,z)+lift;
          m.place(pose);
          const l=m.limits(x,z,1.69+y);
          check(near(x,z,y)&&l&&Math.abs(l.min-y-1.69)<.047,'wenchang-route',i/40,[x,z,y]);
        }
        let previousLane;
        for(let i=0;i<=wenhuaWalk.end*40;i++){
          const point=wenhuaWalk.pose(i/40);const [x,z,yaw]=point;
          m.place(point);
          const expected=level(x,z);
          check(near(x,z,expected)&&!!m.limits(x,z,expected+1.69),'wenhua-hotel',i/40,point);
          if(previousLane){
            const step=Math.hypot(x-previousLane[0],z-previousLane[1]);
            check(step<=.09&&Math.abs(Math.sin((yaw-previousLane[2])/2))<.018,'wenhua-turn',i/40,point);
          }
          previousLane=point;
        }
        let minY;
        for(let i=0;i<=minSeconds*40;i++){
          const [x,z,yaw,pitch,lift]=minPose(i/40);
          const y=level(x,z)+lift;
          m.place([x,z,yaw,pitch,lift]);
          const l=m.limits(x,z,1.69+y);
          check(near(x,z,y)&&l&&Math.abs(l.min-y-1.69)<.069,'min-route',i/40,[x,z,y]);
          if(i>0)check(Math.abs(minY-y)<.095,'min-rise',i/40,[minY,y]);
          minY=y;
        }
        for(const [id,walk] of Object.entries(linkWalks)){
          let previous;
          for(let i=0;i<=walk.end*40;i++){
            const pose=walk.pose(i/40),[x,z,yaw,pitch,lift]=pose,y=level(x,z)+lift;
            m.place(pose);const l=m.limits(x,z,1.69+y);
            check(near(x,z,y)&&l&&Math.abs(l.min-y-1.69)<.068,id+'-guide',i/40,[x,z,y]);
            if(previous!==undefined)check(Math.abs(y-previous)<.064,id+'-rise',i/40,[y,previous]);
            previous=y;
          }
        }
        // In reverse, from the north gallery, stay outside the lift hall too.
        for(let j=0;j<=linkWalks.gallery.end*40;j++){
          const [x,z,,,lift]=linkWalks.gallery.pose(j/40);
          const loc=where(k,{x,z,y:level(x,z)+lift+1.69});
          check(loc?.floor===2 && !loc.room && !loc.stair && !loc.name.includes('电梯'),
            'outside-westbound',j,[x,z]);
        }
        // The three West and three North doors must appear on a single
        // through-walk. Sample the route on every level AND traverse it
        // on foot below, so a fallback teleport cannot hide a blockage.
        for(let f=2; f<=6; f++){
          const r=minFloorWalk(f,k.directory), labels=new Set();
          let last;
          for(let j=0;j<=r.end*40;j++){
            const t=j/40, [x,z,yaw,pitch,lift]=r.pose(t),y=level(x,z)+lift;
            const range=m.limits(x,z,y+1.69);
            check(range && Math.abs(range.min-y-1.69)<.045 && Math.abs(y-minFloor(f))<.05,
              'floor-tour',f+'-'+j,[x,z,y]);
            if(last)check(Math.hypot(x-last[0],z-last[1])<.096 && Math.abs(yaw-last[2])<.059,
              'floor-motion',f+'-'+j,last);
            last=[x,z,yaw];
            const place=where(k,{x,z,y:y+1.69});
            check(place?.block?.name==='敏苑' && place.floor===f && !place.room && !place.facility &&
              !place.name.includes('电梯') && !place.stair,
              'through-gallery',f+'-'+j,[x,z]);
            if(j%8===0 && f<6){
              const label=r.phase(t)[0].match(/（([0-9]+)）/);
              if(label)labels.add(+label[1]);
            }
          }
          if(f<6)check([...labels].join()===Array.from({length:6},(_,i)=>1+i+(f-2)*6).join(),
            'floor-order',f,[...labels]);
        }
        stage.ceremony(true);
        for (const [id,route] of Object.entries({min:{pose:minPose,end:minSeconds},...linkWalks,
          north:{pose:northPose,end:northSeconds},recess:{pose:intervalPose,end:intervalSeconds}})) {
          for (let i=0; i<=route.end*40; i++) {
            const pose=route.pose(i/40), [x,z]=pose;
            if (z < garage.door-1.8 || z > -70 || x < -32 || x > -3) continue;
            m.place(pose);
            check(Math.hypot(m.p.x-x,m.p.z-z)<.04,'jubilee-'+id,i/40,[x,z]);
          }
        }
        stage.ceremony(false);
        const westEnd=k.blocks.find(b=>b.key==='mw');
        check(westEnd.stairs.length===1 && westEnd.stairs[0].number===3,'west-stairs','second-bay',1);
        check(k.joinFloors.length===6,'min-link','screens',6);
        const wing = k.blocks.find(b=>b.key==='ys');
        const offset=bend.west-straight.right, southAxis=south.west+south.hall/2;
        check(offset>5 && offset<6 && Math.abs(wing.x-wing.w/2-bend.west-bend.radius)<.01,
          'yi-setback','one whole arcade bay between link and glass',offset);
        // Solid at ground level only. Walk the two adjacent arches
        // in both directions and probe the outside of the curved masonry.
        for(let i=1;i<12;i++){
          const a=Math.PI*i/24;
          const test=(dr,flying)=>m.limits(bend.x-(bend.radius+dr)*Math.cos(a),
            bend.bend+(bend.radius+dr)*Math.sin(a),.456,flying);
          check(!test(-.82,false) && !test(.02,true) && test(.78,false),'yi-curved-plinth',i,a);
        }
        for(const [from,to] of [[[bend.mid,-74.36],[13.52,-74.36]],[[southAxis,-66.86],[southAxis,-74.205]]]){
          m.place([from[0],from[1],0,0,.026]);
          aim(...to);
          check(near(...to,-1.26),'yi-open-arcades','out',to);
          aim(...from);
          check(near(...from,-1.26),'yi-open-arcades','back',from);
        }
        for(const [i,d] of k.joinFloors.entries()) {
          for(const side of [-1,1]){
            const start=d.x+side*1.22, end=d.x-side*1.22;
            const deck=d.y;
            check(d.open===!!i,'grille-state',i,d.open);
            m.place([start,d.z,0,0,deck-level(start,d.z)+.013]);
            aim(end,d.z);
            if(!i){
              check((m.p.x-d.x)*side>.18&&Math.abs(m.p.x-d.x)<.456,'locked-service-gate',side,d.x);
              continue;
            }
            check(near(end,d.z,deck),'retracted-grille',i+'-'+side,end);
            const x=-47.09,z=-76.93;
            m.place([x,z+side*1.95,0,0,4*i+MIN_RISE+.006]);aim(x,z-side*2.112);
            check(near(x,z-side*2.112,minFloor(i+1)),'open-west-turn',i+'-'+side,d.y);
          }
          if(i){
            const northY=minFloor(i+1);
            // No lateral input on the way from class 4 past stair 2.
            check(Math.abs(d.z-pass.alongZ)<.01,'short-link-axis',i,d.z);
            m.place([-40.112,pass.alongZ,Math.PI/2,0,northY-level(-40.112,pass.alongZ)+.019]);
            aim(straight.left+.72,pass.alongZ);
            check(Math.abs(m.p.x-straight.left-.72)<.09 && Math.abs(m.p.z-pass.alongZ)<.02,
              'straight-gallery',i,[m.p.x,m.p.z]);
            aim(d.x+1,d.z);
            check(near(d.x+1,d.z,d.y),'straight-through',i,d.x+1);
            // Cross without a single change in level. Yi's return runs
            // inside its west wall, with no walkable balcony outside it.
            for(const [x,z,key] of [[yi.axis,d.z,'yn'],[yi.axis,yi.alongZ,'yn'],[5,yi.alongZ,'yn'],
              [southAxis,yi.alongZ,'yn'],[southAxis,-74.4,'ys'],[southAxis,-50.1,'ys'],
              [southAxis,-74.4,'ys'],[southAxis,yi.alongZ,'yn'],[yi.axis,yi.alongZ,'yn'],[yi.axis,d.z,'yn'],[-5,d.z,'mn']]){
              aim(x,z);
              const at=where(k,m.p);
              check(near(x,z,northY)&&at?.floor===i+1&&at?.block?.key===key,'both-ways',i+'-'+key,[x,z,northY]);
            }
            for(let x=straight.left-.83;x<yi.axis;x+=.14){
              const surface=m.limits(x,d.z,northY+1.69);
              check(surface&&Math.abs(surface.min-northY-1.69)<.04,'level-bridge',i,x);
            }
            for(let z=straight.front+.62;z<yi.front-.37;z+=.27){
              const outside=m.limits(yi.wall-.831,z,northY+1.69);
              check(!outside||outside.min<northY+1.69-2.7,'no-yi-balcony',i,z);
              check(!m.limits(yi.wall,z,northY+1.69),'solid-yi-gable',i,z);
            }
            const a=sideRoom;
            m.place([a.door,pass.alongZ,Math.PI,0,northY-level(a.door,pass.alongZ)+.019]);
            stage.utility.update(m.p,0);
            check(!m.limits(a.door,a.front,northY+1.69),'white-door-closed',i,a.door);
            aim(a.door,a.front-.739);
            stage.utility.update(m.p,0);
            check(!!m.limits(a.door,a.front,northY+1.69),'white-door-open',i,a.door);
            const insideStore=a.back-.475;
            check(insideStore>a.front+.8,'room-clearance',i,insideStore-a.front);
            aim(a.door,insideStore);
            check(near(a.door,insideStore,northY) && where(k,m.p)?.name.endsWith('走廊小间'),
              'white-door-inside',i,[m.p.x,m.p.z]);
            check(!m.limits(a.door,a.back,northY+1.69),'separate-lift-core',i,a.back);
            stage.utility.update(m.p,0);
            aim(a.door,a.front+.64);
            stage.utility.update(m.p,0);
            aim(a.door,pass.alongZ);
            stage.utility.update(m.p,0);
            check(near(a.door,pass.alongZ,northY),'white-door-return',i,m.p.z);
            for(const x of [southAxis,bend.mid]){
              for(let z=yi.front-.15;z<south.north+.19;z+=.025){
                const p={x,z,y:northY+1.69};
                const lim=m.limits(x,z,p.y);
                check(where(k,p)?.floor===i+1 && footing(p,k)==='tile' && lim && Math.abs(lim.min-p.y)<.05,
                  'yi-gallery-threshold',i,[x,z]);
              }
            }
            for(const wx of [yi.wall+offset/4,yi.wall+3*offset/4,south.east+1.33,yi.east-1.33]){
              m.place([wx,yi.alongZ,Math.PI,0,4*i+MIN_RISE+.025]);
              aim(wx,yi.front+2);
              check(m.p.z<yi.front-.2 && m.p.z>yi.front-.62 && !m.limits(wx,yi.front,northY+1.69,true),
                'yi-glazed-gallery',i,wx);
            }
            const bx=bend.x-.885, bz=bend.bend+1.588;
            const vacated=m.limits(4.365,bz,northY+1.69);
            check(vacated && vacated.min<northY-1.8 && !where(k,{x:4.365,z:bz,y:northY+1.69}),
              'yi-clear-court',i,vacated?.min);
            m.place([bx,-78.851,Math.PI,0,4*i+MIN_RISE+.025]);
            aim(bx,bz);
            check(near(bx,bz,northY)&&where(k,m.p)?.name.endsWith('蓝玻璃转角'),'inside-blue-glass',i,d.y);
            aim(bx,-68.04);
            check(m.p.z< -68.975 && m.p.z> -70.59,'blue-window',i,m.p.z);
            aim(bx,-78.851);
            check(near(bx,-78.851,northY),'return-to-yi',i,d.y);
            const rooms=k.rooms.filter(r=>r.block.name==='敏苑' && r.floor===i+1);
            const offices=rooms.filter(r=>r.kind==='office'), office=offices[0];
            const north=rooms.filter(r=>r.block.key==='mn'&&r.kind==='class');
            const second=offices[1], adjacent=north[0], seam=second.x+second.w/2;
            check(second.singleEntry && !second.otherDoor && office.otherDoor,
              'office-two-single-door',i,second.threshold);
            for(let x=MIN_STAFF.west+.27;x<second.threshold.x-1;x+=.18)
              check(!m.limits(x,northWing.lip,northY+1.69,true),'office-two-solid-front',i,x);
            check(!m.limits(MIN_STAFF.west,pass.alongZ,northY+1.69,true),'office-end-wall',i,MIN_STAFF.west);
            check(offices.length===2 && office.id==='mn-'+((i+1)*100+7) &&
              second.id==='mn-'+((i+1)*100+8) && office.angle===Math.PI/2 &&
              Math.abs(office.x+office.w/2-MIN_STAFF.east)<.002 && Math.abs(seam-MIN_STAFF.east)<.002,
              'two-staff-rooms',i,offices.length);
            check(second.angle===adjacent.angle && second.angle===0 &&
              Math.abs(second.threshold.z-adjacent.threshold.z)<.001 &&
              second.threshold.x<seam-.69 && adjacent.threshold.x>seam+.69 &&
              second.threshold.x>seam-1.5 && adjacent.threshold.x<seam+1.5,
              'office-two-beside-class-door',i,[second.threshold,adjacent.threshold]);
            check(Math.abs(seam-(adjacent.x-adjacent.w/2))<.001 &&
              office.z-office.d/2>pass.alongZ+.53 &&
              Math.abs(second.z-adjacent.z)<.001 && Math.abs(second.d-adjacent.d)<.001,
              'shared-partition',i,[seam,adjacent.x-adjacent.w/2]);
            check(north.length===3 && north.every(r=>Math.abs(r.z+r.d/2-northWing.lip)<.001 &&
              r.z+r.d/2<pass.alongZ-1.45 && r.z-r.d/2>=northWing.rear-.001),'continuous-north-classrooms',i,north.length);
            // From the court: both doors behind the tower, one in and
            // one out, then both outside. Check the full jamb, not a label.
            for (const [j,room] of north.entries()) {
              const rear=room.x-room.aisleX, front=room.x+room.aisleX, edge=bay.right;
              const sides=[rear+.69<edge,front+.69<edge,rear-.69>edge,front-.69>edge];
              check(j===0 ? sides[0]&&sides[1] :
                    j===1 ? sides[0]&&sides[3]&&edge-rear<1.45 : sides[2]&&sides[3],
                'six-door-setout',room.id,[rear,front,edge]);
            }
            const stairWest=east.x-east.width/2, stairEast=east.x+east.width/2;
            const wallGap=stairWest-(north[2].x+north[2].width/2);
            check(wallGap>=0 && wallGap<.16 && north.every((r,index)=>
              !index || Math.abs(r.x-r.width/2-(north[index-1].x+north[index-1].width/2))<.001),
              'class-to-stair-joints',i,wallGap);
            const facility=north[0].block.facilities.find(row=>row.floor===i+1);
            check(facility && Math.abs(facility.x-facility.w/2-stairEast-.2)<.001 &&
              facility.rooms.length===2 && facility.rooms[0].door[0]<-9.5 && facility.rooms[1].door[0]<-5.8,
              'stair-and-washrooms-together',i,facility?.rooms.map(r=>r.door[0]));
            const stairDoors=k.doors.filter(leaf=>leaf.id?.startsWith('mn-stair2-'+i+'-'));
            check(stairDoors.length===2 && stairDoors.every(d=>Math.abs(d.center.z-northWing.lip)<.001),
              'flush-stair-two',i,northWing.lip);
            const stair=north[0].block.stairs.find(s=>s.number===2);
            for(const start of [stair.levelPoses[i],stair.portraitPoses[i]]){
              const [x,z,yaw]=start, dx=east.x-x, dz=z-northWing.lip;
              check(Math.hypot(dx,dz)>3.5 && Math.abs(dx-dz*Math.tan(yaw))<.01,
                'doorway-in-view',i,start);
              m.place(start);
              aim(east.x,northWing.lip);
              check(near(east.x,northWing.lip,minFloor(i+1)),'stair-from-map',i,start);
            }
            check(Math.abs(northWing.front-garage.door)<.001,'flush-arcade',i,northWing.front);
            const y=minFloor(i+1);
            // Walk along the classroom side of the west gallery, through
            // the strip previously blocked by the stair enclosure.
            const room=rooms.find(r=>r.block===westEnd && r.number%100===1);
            const wallX=room.x+room.w/2, aisleX=wallX+.55, third=westEnd.stairs[0];
            const leaves=k.doors.filter(d=>d.id?.startsWith('mw-stair3-'+i+'-'));
            check(leaves.length===2 && leaves.every(d=>Math.abs(d.center.x-wallX)<.001) &&
              third.x-third.w/2>=room.x-room.w/2-.001,'flush-stair-three',i,wallX);
            const from=third.z-third.d/2-.55, to=third.z+third.d/2+.55;
            m.place([aisleX,from,Math.PI,0,y-level(aisleX,from)+.01]);
            for(const z of [to,from]){
              aim(aisleX,z);
              check(near(aisleX,z,y),'west-gallery-clear',i,[aisleX,z,y]);
            }
            for(const x of [-43.51,-40.11,-36.32])for(const z of [g.upperLandingZ,-76.79,-74.25,bay.front-1.16]){
              const loc=where(k,{x,z,y:y+1.69});
              check(!loc?.room && loc?.name.includes('电梯厅') && Math.abs(m.limits(x,z,y+1.69)?.min-y-1.69)<.04,
                'open-window-hall',i,[x,z,y]);
            }
            for(const x of [-43.51,-40.11,-36.32]) {
              check(!m.limits(x,bay.front,y+1.69),'no-walk-through-glazing',i,[x,bay.front]);
              check(!where(k,{x,z:bay.front+1.25,y:y+1.69})?.name.includes('电梯厅'),
                'canopy-is-outside-hall',i,x);
            }
            for(const x of [-32.62,-25.33,-16.8,-10.58]) {
              check(!m.limits(x,northWing.front,y+1.69),'north-parapet',i,x);
              const out=where(k,{x,z:northWing.front+.81,y:y+1.69});
              check(out?.block?.key!=='mn','apron-outside-gallery',i,x);
            }
            const doors=k.doors.filter(leaf=>leaf.id?.startsWith('mn-hall-'+i+'-'));
            check(doors.length===2 && Math.abs(doors[0].center.z-office.door[1])<.5,
              'staff-facing-door',i,doors.length);
            check(doors.every(leaf=>leaf.alwaysOpen && leaf.position===1 && leaf.origin.x>lobby.left),
              'open-west-lobby',i,'both leaves parked open');
            for(const [j,r] of offices.entries()){
              const car=lobby.liftXs[j];
              m.place(liftPose(i+1,j+1));aim(car,bay.front-.881);
              check(near(car,bay.front-.881,y),'into-open-hall',r.id,y);
              aim(car,lobby.sideDoor);aim(pass.westX,lobby.sideDoor);aim(pass.westX,r.door[1]);
              aim(r.door[0],r.door[1]);aim(r.enter[0],r.enter[1]);
              check(near(r.enter[0],r.enter[1],y)&&where(k,m.p)?.room===r,'office-in',r.id,y);
              aim(r.door[0],r.door[1]);aim(pass.westX,r.door[1]);aim(pass.westX,lobby.sideDoor);aim(car,lobby.sideDoor);
              check(near(car,lobby.sideDoor,y)&&!where(k,m.p)?.room,'office-out',r.id,y);
            }
            for(const z of [northWing.lip-.48,second.z,northWing.rear+.61]){
              check(!m.limits(seam,z,y+1.69),'solid-office-partition',i,z);
            }
            for(const [from,to] of [[second,adjacent],[adjacent,second]]){
              m.place(from.enter);aim(from.threshold.x,pass.alongZ);aim(to.threshold.x,pass.alongZ);
              aim(to.enter[0],to.enter[1]);
              check(near(to.enter[0],to.enter[1],y)&&where(k,m.p)?.room===to,
                'between-office-and-class',to.id,[m.p.x,m.p.z]);
            }
          }
        }
        // Mixed old rosters, including two moved to the same ordinal on
        // different floors, must preserve unrelated swaps and distinct labels.
        const directory=k.directory;
        const original=new Map([...directory.index].map(([code,r])=>[code,r.id]));
        const labels=classNumbers.map(c=>{
          if(c<300)return original.get(c);
          const slot=(c-301)%8+1,floor=2+Math.floor((c-301)/8);
          return (slot<=4?'mn-':'mw-')+(floor*100+slot);
        });
        [labels[0],labels[71]]=[labels[71],labels[0]];
        for(const [i,id]of ['mn-504','mn-604','mw-508','mw-608','mw-505','mw-605','mn-601','mw-507'].entries()){
          labels[i+1]=id;
          const moved=migrateLabels(labels,original,directory.available);
          check(moved?.[0]==='mn-506' && moved?.[71]===original.get(101) &&
            new Set(moved).size===72 && moved.every(v=>directory.byId.get(v)?.canAssign),'saved-swaps',id,72);
        }
        for(let n=1;n<=24;n++){
          const slot=1+(n-1)%6, floor=2+Math.floor((n-1)/6), r=k.directory.index.get(300+n);
          check(r?.number===100*floor+slot && r.block.key===(slot<=3?'mw':'mn'),'senior-room',n,[floor,slot]);
        }
        for(const [code,r] of k.directory.index){
          const {pairs,seats,rows}=arrangement(r);
          check(pairs.every(g=>g.length===2 && Math.abs(g[0]-g[1])<.6)&&seats.length===2*pairs.length,'double-desks',code,pairs.length);
          const [main,sub]=signCopy(r);
          check(main.includes('（'+code%100+'）班') && sub==='Grade '+Math.floor(code/100)+'–Class ('+code%100+')','class-plaque',code,[main,sub]);
          m.place(r.signedEntry);
          check(facingClass(where(k,m.p),m.p)===r,'class-caption',code,r.id);
          m.kd({code:'KeyW',preventDefault(){}});
          for(let t=0;t<44;t++)m.tick(1/40);
          m.reset();
          check(where(k,m.p)?.room===r,'forward-through-door',code,r.front);
          const seen=new Set();
          for(let i=1;i<=rows;i++)for(let j=1;j<=seats.length;j++){
            const key=i+'-'+j;
            const v=chairView(r,key),current=where(k,{...v,y:r.y+1.196});
            const kx=v.x.toFixed(2)+'|'+v.z.toFixed(2);
            const offset=r.width/2-.244*r.furnitureScale;
            const boardX=r.x+Math.cos(r.angle)*offset,boardZ=r.z-Math.sin(r.angle)*offset;
            const d=Math.atan2(boardX-v.x,v.z-boardZ)-v.yaw;
            check(current?.room===r&&v.key===key&&!seen.has(kx)&&Math.cos(d)>.99999,'seat',code+'-'+key,[v.x,v.z]);
            seen.add(kx);
          }
        }
        const others=new Map(k.directory.available.filter(r=>!r.desks.era).map(r=>[r.id,r.desks]));
        for(const modern of [true,false]){
          k.setCourt(modern);
          for(const r of k.directory.available){
            if(others.has(r.id)){
              check(r.desks===others.get(r.id),'other-wings-unchanged',r.id,modern);
              continue;
            }
            const {rows,pairs,seats}=arrangement(r);
            check(rows===(modern?6:8) && pairs.length===(modern?5:4) && rows*seats.length===(modern?60:64),
              'min-seating',r.id,modern);
            const length=r.block.key==='mn' ? (r.number%100===4 ? 11.55 : 10.5) : 8.42;
            check(Math.abs(r.furnitureScale*8.4-MIN_ROOM.length)<.001,'same-desk-size',r.id,r.furnitureScale);
            check(r.width>r.depth && Math.abs(r.depth-7.56)<.001 && Math.abs(r.width-length)<.001,
              'long-wall-on-gallery',r.id,[r.width,r.depth]);
            const {front,end,span,desk}=arrangement(r);
            const rowPitch=(desk(1)-desk(0))*r.furnitureScale;
            const pairGap=Math.abs(pairs[0][0]-pairs[1][0])-span;
            check(front*r.furnitureScale>-r.width/2+1.35 && end*r.furnitureScale<r.width/2-1 &&
              pairGap>.34 && Math.abs(span-(modern?.934:1.088))<.001 &&
              rowPitch<1.04 && (r.block.key!=='mn'||rowPitch>.87),
              'min-aisles-and-row-spacing',r.id,[front,end,pairGap,rowPitch]);
            const ca=Math.cos(r.angle),sa=Math.sin(r.angle);
            const used=new Set();
            for(let j=1;j<=rows;j++)for(let a=1;a<=seats.length;a++){
              const p=chairView(r,j+'-'+a);
              used.add(p.key);
              check(where(k,{...p,y:r.y+1.196})?.room===r && Math.sin(p.yaw)*ca+Math.cos(p.yaw)*sa>0,
                'seated-toward-right-board',r.id,p.key);
            }
            check(used.size===rows*seats.length,'min-seat-count',r.id,used.size);
            for(const loc of [r.enter,r.door,r.front]){
              m.place(loc);
              check(near(loc[0],loc[1],r.y),'both-eras-entry',r.id,modern);
            }
          }
        }
        let prior=null;
        for(let i=0;i<=northSeconds*40;i++){
          const pose=northPose(i/40),[x,z]=pose,y=level(x,z);
          m.place(pose);
          const limits=m.limits(x,z,y+1.705);
          const ok=near(x,z,y)&&!!limits&&Math.abs(limits.min-1.69-y)<.063;
          check(ok,'north-tour',i/40,[x,z,y]);
          if(prior!==null)check(Math.abs(y-prior)<.087,'north-gradient',i/40,y);
          prior=y;
        }
        let beforeHeight=0;
        for(let i=0;i<=intervalSeconds*40;i++){
          const pose=intervalPose(i/40),[x,z,yaw,pitch,h]=pose,y=level(x,z)+h;
          m.place(pose);
          const limits=m.limits(x,z,y+1.69);
          const ok=near(x,z,y)&&!!limits&&Math.abs(limits.min-1.69-y)<.063;
          check(ok,'interval-tour',i/40,[x,z,y]);
          check(Math.abs(y-beforeHeight)<.1,'interval-height',i/40,y);beforeHeight=y;
        }
        let previousAltitude=null;
        for(let i=0;i<=arrivalSeconds*40;i++){
          const pose=arrivalPose(i/40),[x,z,yaw,pitch,h]=pose,y=level(x,z)+h;
          m.place(pose);
          const limits=m.limits(x,z,y+1.69);
          const ok=near(x,z,y)&&!!limits&&Math.abs(limits.min-y-1.69)<.086;
          check(ok,'arrival',i/40,[x,z,y]);
          if(previousAltitude!==null)check(Math.abs(y-previousAltitude)<.09,'arrival-height',i/40,y);
          previousAltitude=y;
        }
        const minBlock=k.blocks.find(b=>b.key==='mn');
        for(const [owner,number,axis]of [[minBlock,2,'z'],[westEnd,3,'x']]){
          const stair=owner.stairs.find(s=>s.number===number);
          check(stair.enclosed && Math.abs(stair.paths[0][0].y-garage.upper)<.001,'bike-deck-base',owner.key,garage.upper);
          for(let i=0;i<owner.floors;i++){
            const pair=k.doors.filter(d=>d.id?.startsWith(owner.key+'-stair'+number+'-'+i+'-'));
            check(pair.length===2 && pair.every(d=>!d.alwaysOpen) && pair[0].center===pair[1].center &&
              pair.every(d=>d.axis===axis)&&pair[0].openAngle===-pair[1].openAngle &&
              Math.hypot(pair[1].origin.x-pair[0].origin.x,pair[1].origin.z-pair[0].origin.z)>2,
              'one-double-door-per-floor',owner.key+'-'+i,pair.length);
            check(pair.length===2&&Math.abs(pair[0].center.y-(i?owner.y+4*i:garage.upper))<.005,
              'threshold-meets-landing',owner.key+'-'+i,pair[0]?.center.y);
            if(owner===westEnd)check(pair.length===2 &&
              Math.hypot(pair[0].center.x-west.doorX,pair[0].center.z-west.stairZ)<.001,
              'west-stair-map-pin',i,[west.doorX,west.stairZ]);
          }
        }
        for(const b of k.blocks){
          for(const s of b.stairs){
            for(let i=0;i<s.paths.length;i++){
              for(const dir of [1,-1]){
                const legs=dir===1?s.paths[i]:[...s.paths[i]].reverse();
                let a=legs[0]; m.place([a.x,a.z,0,0,a.y-level(a.x,a.z)+.003]);
                for(let j=1;j<=3;j++){
                  const {x,z,y}=legs[j];aim(x,z);
                  check(near(x,z,y),'step',b.key+' '+s.number+' '+i+' '+dir+' '+j,[x,z,y]);
                  if(!near(x,z,y))break;
                }
              }
            }
          }
        }
        // No place()/teleport between the court, the six floors, and the way back.
        const tower=k.blocks.find(b=>b.key==='mn').stairs.find(s=>s.outside);
        m.place([g.entry,-67.6,0,0,0]);
        const leg=(x,z,y,name)=>{
          aim(x,z);check(near(x,z,y-1.26),'tower',name,[x,z,y-1.26]);
        };
        leg(g.entry,g.porch-.235,g.porchY,'broad portico steps');
        leg(g.entry,-77.227,g.landing,'steps inside');
        leg(g.upX,g.landingZ,g.landing,'face first riser left of lift');
        for(let i=0;i<tower.paths.length;i++){
          const [foot,backRight,backLeft,exit]=tower.paths[i];
          // From the portico look straight into the right-hand flight.
          // Constant x on both runs, cross left at the rear, return to the hall.
          check(foot.x===backRight.x && foot.z>lobby.back && backRight.z<lobby.back-3 &&
            backRight.x>backLeft.x && backRight.z===backLeft.z &&
            exit.x===backLeft.x && exit.z===g.upperLandingZ && foot.z===(i?g.upperLandingZ:g.landingZ) && backRight.y===backLeft.y,
            'min-stair-normal-to-door',i,[foot,backRight,backLeft,exit]);
          for(const [n,a] of tower.paths[i].entries())leg(a.x,a.z,a.y+1.26,'up '+i+' '+n);
          const y=(i+1)*4+MIN_RISE;
          leg(g.downX,-78.92,y,'out onto gallery '+i);
          leg(g.upX,-78.92,y,'across landing '+i);
        }
        for(let i=tower.paths.length-1;i>=0;i--){
          leg(g.downX,g.upperLandingZ,(i+1)*4+MIN_RISE,'approach descent '+i);
          for(const [n,a] of [...tower.paths[i]].reverse().entries())leg(a.x,a.z,a.y+1.26,'down '+i+' '+n);
          if(i>0)leg(g.upX,-78.92,i*4+MIN_RISE,'return to gallery '+i);
        }
        leg(g.upX,-79.234,g.landing,'leave stair');
        leg(g.entry,-77.227,g.landing,'return across lobby');
        leg(g.entry,-67.6,0,'out to court');
        for(const b of k.blocks.filter(b=>b.facilities)){
          const count=b.floors - Number(b.openGround);
          check(b.facilities.length===count,'facility-floors',b.key,count);
          check(!b.openGround || !facilityAt(b,1),'no-ground-wc',b.key,0);
          for(const row of b.facilities){
            check(facilityAt(b,row.floor)===row,'facility-matches-floor',b.key,row.floor);
            m.place(row.pose);
            check(near(row.pose[0],row.pose[1],row.rooms[0].y),'facility-approach',b.key+'-'+row.floor,row.pose);
            for(const r of row.rooms){
              m.place(r.door);
              check(near(r.door[0],r.door[1],r.y),'facility-door',b.key+'-'+row.floor+r.name,r.door);
              aim(r.entry[0],r.entry[1]);
              check(near(r.entry[0],r.entry[1],r.y)&&where(k,m.p)?.facility===r,'facility-enter',b.key+'-'+row.floor+r.name,r.entry);
              aim(r.door[0],r.door[1]);
              check(near(r.door[0],r.door[1],r.y),'facility-return',b.key+'-'+row.floor+r.name,r.door);
            }
          }
        }
        const byKey = key=>k.blocks.find(b=>b.key===key);
        const north=byKey('cn');
        const counter=north.counter;
        const point = counter.center;
        check(point.x>48 && point.x<51 && point.z<-19 && point.z>-25,'counter-facing','Cheng north',point);
        m.place([37.35,-20.1,1.582,-.21,0]);
        aim(44.5,point.z);
        aim(point.x-1.3,point.z);
        check(near(point.x-1.3,point.z,point.y+.026)&&where(k,m.p)?.counter===counter,'counter-approach','at sill',point);
        aim(point.x+2,point.z);
        check(m.p.x < point.x-.4 && m.p.x > point.x-1.2,'counter-collision','outside counter',point.x);
        aim(46.34,point.z);aim(46.34,-14.3);aim(58.4,-14.3);
        check(near(58.4,-14.3,point.y+.026),'counter-to-stairs','north arcade to stair 4',point);
        const center = byKey('cc');
        const one=center.stairs.find(s=>s.number===1),two=center.stairs.find(s=>s.number===2);
        const four=north.stairs[0],three=byKey('cs').stairs[0];
        check(one.z>two.z && three.z>one.z && four.z<two.z && three.number===3 && four.number===4 && four.x>one.x && three.x>one.x,'stair-layout','Cheng floor diagrams',1);
        // Approach from the volleyball court. Only the eight central
        // bays are open. Both stair windows stop movement in either direction.
        const piers=center.courtPiers;
        check(piers.length===9,'court-piers','Cheng',9);
        for(let i=1;i<piers.length;i++){
          const z=(piers[i-1].z+piers[i].z)/2;
          const x=piers[i].x;
          m.place([x+1.6,z,0,0,0]);
          aim(x-1.6,z);
          check(near(x-1.6,z,center.y+.026),'through-arch',i,z);
          aim(x+1.6,z);
          check(near(x+1.6,z,center.y),'return-arch',i,z);
        }
        const facade=center.x+center.w/2;
        for(const stair of [one,two]){
          for(const dz of [-1.52,0,1.52]){
            const z=stair.z+dz;
            m.place([facade+1.55,z,0,0,0]);aim(facade-1,z);
            check(m.p.x>facade+.15&&m.p.x<facade+.56,'stair-screen',stair.number,z);
          }
          for(const flight of stair.paths){
            const [a,l,r,b]=flight;
            m.place([a.x,a.z,0,0,a.y-level(a.x,a.z)]);
            aim(l.x,l.z);
            check(near(l.x,l.z,l.y),'window-ascent',stair.number,l.y);
            aim(facade+1,l.z);
            check(m.p.x<facade-.16 && m.p.x>facade-.6 && where(k,m.p)?.stair===stair,
              'window-guard',stair.number,l.y);
            aim(l.x,l.z);aim(r.x,r.z);aim(b.x,b.z);
            check(near(b.x,b.z,b.y),'window-turn',stair.number,b.y);
            for(const point of [r,l,a])aim(point.x,point.z);
            check(near(a.x,a.z,a.y),'window-return',stair.number,a.y);
          }
        }
        // Walk both ways across every cleared footprint, not just its doorway.
        for (const [name,x,z,endX,endZ] of [
          ['yn',24.8,-79.1,24.8,-89.46],
          ['cs',54.94,40.33,54.94,50.14]
        ]) {
          m.place([x,z,0,0,0]);aim(endX,endZ);
          check(!where(k,m.p)?.facility && Math.hypot(m.p.x-endX,m.p.z-endZ)<.09,'former-wc-open',name,[endX,endZ]);
          aim(x,z);
          check(!where(k,m.p)?.facility && Math.hypot(m.p.x-x,m.p.z-z)<.09,'former-wc-return',name,[x,z]);
        }
        m.place([53.35,40.33,Math.PI,0,0]);
        aim(53.35,50.14);
        check(m.p.z>43.8 && m.p.z<44.55,'south-structural-column','preserved between clear bays',44.22);
        for (const stair of [one,two,three,four]) {
          const entry=stair.levelPoses[0];
          m.place(entry);
          check(Math.hypot(m.p.x-entry[0],m.p.z-entry[1])<.01,'exact-stair-entry',stair.number,entry);
          for (const step of stair.paths[0]) {
            aim(step.x,step.z);
            check(near(step.x,step.z,step.y),'cheng-approach',stair.number,[step.x,step.z,step.y]);
          }
        }
        for(const r of k.rooms){
          for(const type of ['door','enter','front']){
            const data=r[type];
            m.place(data);
            check(near(data[0],data[1],r.y)&&(type==='door'||where(k,m.p)?.room===r),'place',r.id+' '+type,data);
          }
          m.place(r.door);aim(r.enter[0],r.enter[1]);
          check(near(r.enter[0],r.enter[1],r.y),'entry',r.id,r.enter);
          const local=(x,z)=>[r.x+x*Math.cos(r.angle)+z*Math.sin(r.angle),r.z-x*Math.sin(r.angle)+z*Math.cos(r.angle)];
          const side=r.kind==='class'||(r.kind==='office'&&r.block.key==='mn'&&r.number%100===7)?-1:1;
          const passage=r.kind==='class'?classroomAisle(r):0;
          const route=[local(side*(r.aisleX+.18),passage),local(side*(-r.aisleX+.15),passage)];
          if (r.singleEntry) route.push(route[0], local(side*r.aisleX,r.depth/2+1.24));
          else route.push(local(-side*r.aisleX,r.depth/2+1.24));
          for(const target of route){
            aim(...target);check(near(...target,r.y),'aisle',r.id,target);
            if(!near(...target,r.y))break;
          }
        }
        // The end of the bike shed is a full-height wall. The flight
        // bypass for open railings must not punch through this return.
        for(let z=garage.door+.19;z<lobby.back-.08;z+=.19){
          for(const height of [garage.lower+1.69,garage.upper+1.69,minFloor(2)-.5]){
            check(!m.limits(lobby.right,z,height,true) && !m.limits(lobby.right,z,height,false),
              'closed-east-return',[z,height],'solid above and below the slab');
          }
        }
        // Check the built fixtures, including the wings rotated by 90 degrees.
        // Each stair opening should have only the lamps under the next landing or roof.
        const lamps=[];
        for(const mesh of k.scene.children){
          if(!mesh.isInstancedMesh || mesh.material!==k.mat.base)continue;
          const a=mesh.instanceMatrix.array;
          for(let i=0;i<mesh.instanceMatrix.count*16;i+=16){
            if(Math.abs(a[i+5]-.095)>.0001 || Math.abs(Math.hypot(a[i],a[i+2])-1.46)>.001 ||
              Math.abs(Math.hypot(a[i+8],a[i+10])-.277)>.001)continue;
            lamps.push({x:a[i+12],top:a[i+13]+a[i+5]/2,z:a[i+14],
              w:Math.abs(a[i])+Math.abs(a[i+8]),d:Math.abs(a[i+2])+Math.abs(a[i+10])});
          }
        }
        for(const key of ['cc','cn','cs','yn','ys']){
          const b=byKey(key);
          for(const s of b.stairs){
            const inside=lamps.filter(f=>Math.abs(f.x-s.x)<(f.w+s.w)/2 && Math.abs(f.z-s.z)<(f.d+s.d)/2);
            const id=key+'-'+s.number;
            check(inside.length===s.paths.length,'only-landing-lights',id,inside.length);
            for(const [i,[,left,right]] of s.paths.entries()){
              const ceiling=i+1<s.paths.length ? s.paths[i+1][1].y-.22 : b.y+b.height-.505;
              check(inside.some(f=>Math.hypot(f.x-(left.x+right.x)/2,f.z-(left.z+right.z)/2,f.top-ceiling)<.002),
                'landing-light-mounted',id,i+1);
            }
          }
        }
        // Inspect the actual, batched floor strips, including their border.
        // No arcade should retain the two long red, cream-edged bands.
        let redAtGrade=0,upperBands=0;
        for(const mesh of k.scene.children){
          if(!mesh.isInstancedMesh || mesh.material!==k.mat.tile)continue;
          const a=mesh.instanceMatrix.array;
          for(let i=0;i<mesh.instanceMatrix.count*16;i+=16){
            if(Math.abs(a[i+5]-.036)>.0001 || Math.hypot(a[i],a[i+2])<12)continue;
            if(a[i+13]<1 && Math.abs(Math.hypot(a[i+8],a[i+10])-2.93)<.001)redAtGrade++;
            else if(a[i+13]>2)upperBands++;
          }
        }
        check(redAtGrade===0 && upperBands>0,'upper-gallery-stripes-only',redAtGrade,upperBands);
        // Preserve west through-routes and make both raised walks traversable.
        function walkRoute(name,from,...path){
          const [x,z,y]=from;
          m.place([x,z,0,0,y-level(x,z)+.008]);
          check(near(x,z,y),'court-entry',name+'-start',from);
          for(let [n,a] of path.entries()){
            aim(a[0],a[1]);
            check(near(a[0],a[1],a[2]??y),'court-entry',name+'-'+n,a);
          }
        }
        // Follow the outside stair from the court, enter both rooms
        // and return without teleporting or walking through a railing.
        const media=k.blocks.find(b=>b.key==='cm'), mediaStair=media.stairs[0];
        check(media.floors===2&&media.rooms.length===2&&mediaStair.paths.length===1,
          'media-hall','levels',2);
        const gx=MEDIA.foot-.95, gy=media.y, gz=MEDIA.stair;
        const topX=MEDIA.head+1.16, upper=gy+media.step;
        const [lowerRoom,upperRoom]=media.rooms;
        // Walk where the two grille walls and the extra room used to be.
        // Keep the real columns and the separate first-year class 13.
        const southWing=byKey('cs');
        check(!southWing.rooms.some(r=>r.floor===1) &&
          !k.directory.byId.has('cs-113') && k.directory.index.get(113)?.code===113,
          'south-room-catalogue','ground arcade and class 13',1);
        check(k.rooms.filter(r=>r.kind==='lecture').length===2 &&
          lowerRoom.id==='cm-101' && upperRoom.id==='cm-201',
          'lecture-room-count','one room per floor in the annex',2);
        for(const x of [31.15,32.06,35.33,36.913,40.78,45.84,47.19]){
          walkRoute('south-through-'+x,[x,36.75,gy],[x,52.4],[x,36.75]);
        }
        for(const z of [40.268,42.49,47.25]){
          walkRoute('south-cross-'+z,[31.42,z,gy],[55.2,z],[31.42,z]);
        }
        m.place([46.44,46.59,0,0,0]);
        const open=where(k,m.p);
        check(open?.block===southWing && open.floor===1 && !open.room && open.name.includes('架空层'),
          'south-floor-location','open ground',1);
        check(southWing.rooms.some(r=>r.id==='cs-213' && r.floor===2) &&
          southWing.stairs.some(s=>s.number===3),'south-upper-rooms','upper rooms and stair 3',1);
        const entryZ=MEDIA.front+1.519;
        walkRoute('inner-to-media',[46.94,gz,gy],[gx,gz],[topX,gz,upper],[topX,entryZ,upper],
          [upperRoom.enter[0],entryZ,upper],[upperRoom.enter[0],upperRoom.enter[1],upper],
          [upperRoom.enter[0],entryZ,upper],[topX,entryZ,upper],[topX,gz,upper],
          [gx,gz,gy],[gx,entryZ],[lowerRoom.enter[0],entryZ],[lowerRoom.enter[0],lowerRoom.enter[1]],
          [lowerRoom.enter[0],entryZ],[gx,entryZ],[gx,gz]);
        check(PRACTICE.centres.length===2 && PRACTICE.centres[1]-PRACTICE.centres[0]>PRACTICE.d &&
          PRACTICE.centres.every(z=>onBadminton(PRACTICE.x,z)) && pitches.filter(p=>p.y===gy).length===1 &&
          pitches.filter(p=>p.y===0).length===2,'court-layout','net and lines',3);
        const hut=field.lodge, reach=field.meshTop-.13;
        check(hut.z+hut.roofD/2<field.track-.15 && hut.x-hut.roofW/2>field.fenceX+.1,
          'west-lodge','clear of fence',hut);
        for(const [x0,z0,x1,z1] of fieldLines)for(let j=1;j<22;j++){
          const x=x0+(x1-x0)*j/22,z=z0+(z1-z0)*j/22;
          check(!m.limits(x,z,reach,false)&&m.limits(x,z,reach,true),
            'field-mesh','walk and fly '+j,[x,z]);
        }
        walkRoute('sprint-straight',[TRACK.west+TRACK.inset+2.65,-32.34,0],
          [TRACK.west+TRACK.inset+2.65,-9.8],[TRACK.west+TRACK.inset+2.65,21.79]);
        walkRoute('hall-to-court',[.63,84.2,1.78],[.63,64.88,0],[.63,84.2,1.78]);
        walkRoute('west-hall',[-3.9,62.1,0],[-3.9,69.44,.48],[-26.58,69.44,1.12],[-29.08,69.44,1.12],[-29.08,76.29,1.155],[-29.08,69.44,1.12],[-3.9,69.44,.48],[-3.9,62.1,0]);
        walkRoute('west-ramp',[-52.62,62.1,0],[-52.62,68.67],[-40.02,68.67,1.12],[-52.62,68.67],[-52.62,62.1]);
        // The outer ramp starts beside the bottom step. Both runs are
        // perpendicular to the facade, joined only on the far landing.
        const {upX,returnX,startZ,turnZ,landingZ,finishZ,low,rest,high}=access;
        const onRamp=[
          [upX,startZ+1.45,-1.26],[upX,startZ,low-1.26],
          [upX,turnZ,rest-1.26],[upX,landingZ,rest-1.26],
          [returnX,landingZ,rest-1.26],[returnX,finishZ,high-1.26],
          [returnX,-72.499,high-1.26],[g.entry,-72.499,g.porchY-1.26],
          [g.entry,-75.624,g.porchY-1.26]
        ];
        const runs=k.decks.filter(d=>d.z>=access.rearZ&&d.z<=startZ&&
          d.x>access.wallX&&d.x<access.railX&&(d.dx||d.dz));
        check(runs.length===2 && runs.every(d=>Math.abs(d.dx)<.0001) &&
          runs.find(d=>d.x>access.dividerX)?.dz<0 && runs.find(d=>d.x<access.dividerX)?.dz>0,
          'access-two-runs','parallel to entry direction',runs);
        check(Math.abs(startZ-g.toe)<.02 && returnX>lobby.right && upX>returnX &&
          landingZ<turnZ && turnZ<finishZ && finishZ<startZ && access.railX<garage.cycleX-garage.lane/2,
          'access-orientation','low end faces court, turn by window, high end by steps',access);
        for (const run of runs) {
          for(let row=0;row<=50;row++){
            const z=run.z+(row/50-.5)*run.d;
            for(const dx of [0,-.38,.38]){
              const y=run.y+run.dz*(z-run.z);
              const lim=m.limits(run.x+dx,z,y+1.69);
              check(lim && Math.abs(lim.min-1.69-y)<.032 && lim.max>lim.min+.145,
                'access-clearance',row,[run.x+dx,z,y]);
            }
          }
        }
        // Keep the runs separate. The only way from the outer lane to
        // the higher one is the flat crossing beyond the divider.
        const zSide=(turnZ+finishZ)/2;
        for(const side of [1,-1]){
          const x=side>0?upX:returnX;
          const y=side>0?low+(rest-low)*(startZ-zSide)/(startZ-turnZ):(rest+high)/2;
          m.place([x,zSide,0,0,y+.007]);
          aim(side>0?returnX:upX,zSide);
          check((m.p.x-access.dividerX)*side>.143,'access-centre-rail',side,access.dividerX);
        }
        for(const z of [-71.37,-72.86]){
          const floor=m.limits(-30.98,z,2.43);
          check(floor && Math.abs(floor.min-0.43)<.023,'open-beside-access',z,'level court');
        }
        for(const modern of [false,true]){
          k.setCourt(modern);
          // Check the physical bases and their absence on the other date,
          // including the old sideways basket east of the central path.
          const bases=[[-30.14,-68.996],[-30.14,-41.97],[-12.78,-71.98],[-4.53,-51.66]];
          for(const [x,z] of bases) {
            // At the southern baseline the lane wall also touches the pole.
            // Probe the actual object to distinguish its two collision states.
            const stand=k.layers.get('cementPits').walls.find(w=>Math.hypot(w.x-x,w.z-z)<.01);
            check(stand?.disabled===modern && (modern || !m.limits(x,z,.43)),'concrete-goals',x,[z,modern]);
          }
          for(const [x,z,yaw] of paintedHoops)
            check(!!m.limits(x,z-1.85*Math.cos(yaw),.43)!==modern,'new-goals',x,[z,modern]);
          check(paintedHoops.length===4 && hardCourt.fullX<-23 && hardCourt.fullX>-26 &&
            paintedHoops[2][0]===paintedHoops[3][0] && paintedHoops[2][1]<paintedHoops[3][1] &&
            paintedHoops[2][2]===0 && paintedHoops[3][2]===Math.PI &&
            hardCourt.practiceSouth-hardCourt.north > 2*(1.575+hardCourt.radius),'satellite-courts',modern,paintedHoops);
          if (modern) {
            for(const [name,route] of Object.entries({min:{pose:minPose,end:minSeconds},
              north:{pose:northPose,end:northSeconds},recess:{pose:intervalPose,end:intervalSeconds}})){
              for(let j=0;j<=route.end*40;j++){
                const [x,z,,,lift]=route.pose(j/40);
                if(x< -44||x>2||z< -77||z> -41)continue;
                const y=level(x,z)+lift, lim=m.limits(x,z,1.69+y);
                check(lim&&Math.abs(lim.min-1.69-y)<.09,'modern-'+name,j/40,[x,z,y]);
              }
            }
          }
          walkRoute('ramp-to-door-'+modern,...onRamp,...onRamp.slice(0,-1).reverse());
          // The new rail must leave the bicycle bay and the hoop approach clear.
          walkRoute('past-hoop-'+modern,[-31.32,-66.97,-1.26],[-31.32,-73.65],[-29.85,-73.65]);
          for(let i=0;i<20;i++){
            const [x,z]=faceOfBend((i+.5)/20);
            const [laneX,laneZ]=faceOfBend((i+.5)/20,23.72);
            check(!!m.limits(x,z,1.69)===!modern,'inscription-collision',i,modern);
            check(!!m.limits(laneX,laneZ,1.69),'running-lanes-clear',i,modern);
          }
        }
        k.setCourt(false);
        const carZ=lobby.back-1.18, carX=lobby.liftXs[1], doorZ=lobby.sideDoor;
        check(Math.abs(bay.front+71.04)<.001 && Math.abs(bay.front-bay.back-6.16)<.01,
          'upper-glass-line','preserve both complete window inlays',bay.front);
        check(Math.abs(g.upperFront+79.48)<.01 && g.upperFront<lobby.sideDoor-lobby.openingWest/2,
          'upper-stair-edge','retain the upper landing and window inlays',g.upperFront);
        check(Math.abs(northWing.hall-3.18)<.01 && Math.abs(northWing.front-northWing.lip-3.18)<.01,
          'north-gallery-width','one corridor',northWing.hall);
        check(Math.abs(garage.door+82.42)<.01 && Math.abs(garage.door-garage.lip-8.14)<.01,
          'north-ramp-unchanged','both decks',garage.door);
        const hallDepth=lobby.entrance-lobby.back;
        check(Math.abs(hallDepth-5.866)<.01,'hall-depth','from glass doors',hallDepth);
        check(lobby.liftXs.length===2 && carX-lobby.liftXs[0]>lobby.liftWidth,
          'lift-bank','two distinct shafts',lobby.liftXs);
        check(Math.abs(g.right-g.left-4.83)<.002 && Math.abs(g.front-g.endZ-2.56)<.002 && g.back-northWing.lip>2.30,
          'stair-one-width','both flights restored',[g.left,g.right]);
        check(lobby.liftXs[0]>g.right+1 && lobby.right-carX<1.4 && carX+lobby.liftWidth/2<lobby.right,
          'right-side-lifts','by side window',lobby.liftXs);
        const {westX,alongZ}=pass;
        const elbow=[[westX,doorZ],[westX,alongZ]];
        const liftMesh = k.scene.getObjectByName('minLiftDoors');
        check(liftMesh.count===24,'lift-doors','six floors, two cars, two leaves',24);
        for(let f=1;f<=6;f++)for(const [j,x] of lobby.liftXs.entries()){
          const y=minFloor(f);
          m.place(liftPose(f,j+1));
          check(inCabin(m.p)&&nearestCar(m.p)===j+1&&liftLanding(m.p)===f&&near(x,carZ,y),
            'lift-arrive',f,[x,carZ,y]);
          k.minLift.arrive(f,j+1);
          for(let step=0;step<40;step++) k.minLift.update(m.p,1/30);
          const matrices = liftMesh.instanceMatrix.array;
          for(let l=0;l<liftMesh.count;l++){
            const active=Math.floor(l/2)===2*(f-1)+j;
            check(active?matrices[16*l]<.01:matrices[16*l]>.53,
              'independent-lift-leaves',f+'-'+j+'-'+l,active);
          }
          check(Math.cos(m.p.yaw)<-.99 && !where(k,m.p)?.room,'lift-facing',f,'toward lobby');
          check(!m.limits(x-.74,carZ,y+1.69) && !m.limits(x+.74,carZ,y+1.69),'lift-sides',f,'solid');
          check(!m.limits(x,lobby.back-lobby.liftDepth,y+1.69),'lift-back',f,'solid');
          if(f>1){
            const route=[[x,carZ,y],[x,doorZ],...elbow,[-34.224,alongZ]];
            walkRoute('lift-corridor-'+f+'-'+j,...route,...route.slice(0,-1).reverse());
            check(!m.limits(x,lobby.back-lobby.liftDepth-.072,y+1.69) && !liftLanding({x,z:alongZ,y:y+1.69}),
              'no-through-lobby',f,'separate classroom corridor');
          }else{
            // Walk straight to the left lift, or cross in front of the
            // lifts to reach the right car past the end of the mirror.
            const door=[lobby.entry,lobby.entrance-.19,y], front=[x,lobby.back+.855];
            const around=j===0?[]:[[lobby.liftXs[0],-77.64]];
            walkRoute('both-cars-ground-'+j,door,...around,front,[x,carZ,y],front,...around,door);
            walkRoute('across-lobby-'+j,door,[lobby.entry,-77.94],[x,-77.94],[x,carZ,y]);
          }
        }
        for(let f=2;f<=6;f++){
          const y=minFloor(f);
          // A full unobstructed line past the back of stair 1 into North.
          for (let x=westX; x<=-7.5; x+=.17) for (const offset of [-.39,0,.39]){
            const z=alongZ+offset, lim=m.limits(x,z,y+1.69);
            const loc=where(k,{x,z,y:y+1.69});
            check(lim && Math.abs(lim.min-y-1.69)<.05 && loc?.floor===f &&
              !loc.stair && !loc.room && !loc.name.includes('电梯'),'straight-gallery',f,[x,z]);
          }
          const route=[[westX,-42.01,y],...elbow,[-5.32,alongZ]];
          walkRoute('whole-gallery-'+f,...route,...route.slice(0,-1).reverse());
          aim(westX,-39.78);
          check(m.p.z<-41 && m.p.z>-41.62,'field-parapet',f,-41);
          check(!k.walls.some(w=>!w.disabled&&Math.abs(w.x+47)<w.w/2 &&
            Math.abs(w.z+41)<w.d/2+.097 && w.bottom<y+1.69 && w.top>y+1.69),
            'field-view',f,'open above the coping');
          for(let slot=1;slot<=6;slot++){
            const r=k.directory.byId.get((slot<4?'mw-':'mn-')+(f*100+slot));
            const [x,z]=r.door;
            const approach=slot<4?[[westX,doorZ],[westX,z]]:[...elbow,[x,alongZ]];
            const toRoom=[[carX,carZ,y],[carX,doorZ],...approach,[x,z],r.enter.slice(0,2)];
            walkRoute('landing-to-door-'+r.id,...toRoom,...toRoom.slice(0,-1).reverse());
          }
        }
        const glass=lobby.mirror, floor=minFloor(1);
        check(!m.limits(glass.x,glass.z,floor+1.69),'mirror-solid','solid glass',glass);
        check(lobby.right-glass.x>2.4 && Math.abs(glass.x-lobby.liftXs[0])>.88,
          'freestanding-mirror','clear of window and left car',glass);
        walkRoute('behind-mirror',[lobby.liftXs[1],carZ,floor],
          [lobby.liftXs[1],glass.z],[lobby.liftXs[1],-77.94],[lobby.entry,-77.94]);
        const inside=[lobby.entry,-77.94,-.154];
        const direct=[[lobby.entry,-67.613,-1.26],[lobby.entry,-72.813,-.154],inside,
          [carX,-77.94,-.154],[carX,-79.751,-.154],[carX,carZ,-.14]];
        walkRoute('through-lobby',...direct,...direct.slice(0,-1).reverse());
        const accessible=[...onRamp,inside,[carX,-77.94,-.154],[carX,carZ,-.14]];
        walkRoute('step-free-lift',...accessible,...accessible.slice(0,-1).reverse());
        m.place([carX,-77.71,Math.PI/2,0,lobby.floor]);
        aim(lobby.right+1,-77.71);
        check(m.p.x<lobby.right&&m.p.x>lobby.right-.67,'closed-former-side-entrance',1,lobby.right);
        const z3=west.stairZ, inside3=MIN_WEST.lip+MIN_WEST.turn, x3=west.apronX;
        // Climb from the north ramp, walk the upper aisle into each
        // doorway, come back and roll all the way out. No teleporting.
        const cycleStart=[garage.cycleX,-74.015,-1.26];
        const up=[garage.cycleX,garage.stairZ,garage.upper];
        const eastPath=[[join.laneX,garage.stairZ],[join.laneX,join.lobby],[east.x,join.lobby],
          [east.x,east.lip+east.turn],[east.x-east.width/4,east.lip+east.turn]];
        const westPath=[[west.laneX,garage.stairZ],[west.laneX,west.turnZ],[x3,west.turnZ],
          [x3,z3],[inside3,z3],[inside3,z3+MIN_WEST.width/4]];
        for(const [name,path,st] of [['west',westPath,westEnd.stairs[0]],['north',eastPath,minBlock.stairs.find(s=>s.number===2)]]){
          const path2=path.map(([x,z])=>[x,z,garage.upper]);
          const climb=st.paths[0].slice(1).map(q=>[q.x,q.z,q.y]);
          const chain=[cycleStart,up,...path2,...climb];
          walkRoute('court-cycle-'+name,...chain,...chain.slice(0,-1).reverse());
        }
        const northStair=minBlock.stairs.find(s=>s.number===2);
        for(const row of minBlock.facilities) {
          check(northStair.x+northStair.w/2 < row.x-row.w/2 &&
            row.x+row.w/2<straight.left,'stair-before-washrooms',row.floor,row.x);
        }
        const motorChain=[[garage.motorX,-74.015,-1.26],[garage.motorX,garage.stairZ,garage.lower],
          ...eastPath.slice(0,-1).map(([x,z])=>[x,z,garage.lower]),
          ...northStair.lowerPath.concat(northStair.paths[0]).map(q=>[q.x,q.z,q.y]),
          [east.x,east.lip+east.turn,minFloor(2)],[east.x,pass.alongZ,minFloor(2)],
          [northWing.wc0+1.25,pass.alongZ,minFloor(2)]];
        walkRoute('motor-two-storeys',...motorChain,...motorChain.slice(0,-1).reverse());
        for(const x of [-56.32,-52.211,-48.1,-46.925]){
          m.place([x,-38.22,0,0,0]);aim(x,-53);
          check(m.p.z>-41.68 && m.p.z<-40,'field-no-entry',x,m.p.z);
        }
        for(const x of [-21.88,-15.82,-11.045,-9.11,-6.6,-5.32,-4.279]){
          m.place([x,-73.921,0,0,0]);aim(x,garage.door-4);
          check(m.p.z>garage.door-.188 && m.p.z<garage.door+1.02,'north-no-entry',x,m.p.z);
        }
        walkRoute('mw-north',[-43.05,-75.78,-.154],[g.entry,-75.78],[g.entry,-72.84],[g.entry,-75.78],[-43.05,-75.78]);
        // This control deliberately aims into the new left hand window.
        m.place([-43.05,-74.51,0,0,1.106]);aim(-43.05,-72.84);
        const behindPane=m.p.z<lobby.entrance;
        check(behindPane,'court-entry','window-collision',[-43.05,-73.584]);
        // The centre of West has a matched pair of ramps. Check
        // the two decks all the way round to the opposite exit.
        const first=k.blocks.find(b=>b.key==='mn').stairs.filter(s=>s.number===1);
        check(first.length===1 && first[0].outside,'one-entrance','portico',1);
        check(wm.lane===garage.lane && Math.abs(wm.door-wm.lip-(garage.door-garage.lip))<.001 &&
          Math.abs(wm.cycleZ-wm.motorZ-(garage.motorX-garage.cycleX))<.001,'equal-ramps','west',wm);
        for(const [motor,z,x,y]of [[false,wm.cycleZ,garage.cycleX,garage.upper],[true,wm.motorZ,garage.motorX,garage.lower]]){
          for(const side of [-.68,0,.68]){
            const track=z+side;
            walkRoute('west-slope-'+z+'-'+side,[-42.73,track,-1.26],[west.laneX,track,y],[-42.73,track,-1.26]);
          }
          const route=[[-42.21,z,-1.26],[west.laneX,z,y],[west.laneX,garage.stairZ,y],[x,garage.stairZ,y],[x,-74.023,-1.26]];
          walkRoute('both-mouths-'+motor,...route,...route.slice(0,-1).reverse());
          if(!motor){
            const upWest=[...route.slice(0,2),...westPath.slice(1).map(([x,z])=>[x,z,y]),
              ...westEnd.stairs[0].paths[0].slice(1).map(v=>[v.x,v.z,v.y])];
            walkRoute('west-to-3',...upWest,...upWest.slice(0,-1).reverse());
          }
        }
        for(const x of [-56.32,-52.6,-47.1]){
          for(const z of [-43.91,-54,-59,-66.18,-74.23,-80.2,-89.5]){
            for(const floor of [-2.934,-1.26,-.154,.36])
              check(!m.limits(x,z,floor+1.69)|| (westCycleAisle(x,z)&&floor>=garage.upper-.001)||
                (westMotorAisle(x,z)&&floor<garage.upper-.001),
                'west-racks-or-aisle',[x,z],floor);
          }
        }
        m.place([-42.7,z3,-Math.PI/2,0,0]);aim(-50,z3);
        check(m.p.x>-45.83 && m.p.x<-44.19,'no-court-to-west-stair','3',m.p.x);
        {
          for (const x of [-15.99,-34.14]){
           m.place([x,64.11,Math.PI,0,0]);aim(x,68.2);
           check(m.p.z<66.34 && m.p.z>65,'court-entry','wall-'+x,[x,66.34,0]);
          }
          for(const z of [-54.22,-55.76,-59,-62.49,-63.3,-67.12]){
           m.place([-42.33,z,-Math.PI/2,0,0]);aim(-48,z);
           check(m.p.x>-46&&m.p.x<-44,'court-entry','mw-wall-'+z,[-45.59,z,-1.26]);
          }
        }
        walkRoute('east-edge-of-gate',[12.4,70.923,0],[6.06,70.923,.48],[6.06,68.8,.48],[6.06,62,0]);
        // A level court, no leftover slope/platform, continuous upper rail.
        const courtyardDecks=k.decks.filter(d=>d.x+d.w/2>48 && d.x-d.w/2<57.37 &&
          d.z+d.d/2>35.79 && d.z-d.d/2<38.46 && d.y>.87);
        check(!courtyardDecks.length,'no-south-exterior-stair','slope and landing',courtyardDecks.length);
        for(const x of [48.17,50,53.2,55.7,56.38,57.1]){
          for(const z of [35.85,36.97,37.72]){
            const lim=m.limits(x,z,4.8+1.69);
            check(lim && Math.abs(lim.min-1.69-.8)<.05,'south-level-court',x+'-'+z,.8);
          }
          m.place([x,40.07,0,0,4.01]);aim(x,36.97);
          check(m.p.z>38.52 && m.p.z<39.24 && Math.abs(m.p.y-1.69-4.8)<.08,
            'south-gallery-guard',x,'continuous second-floor rail');
        }
        const routes=[
          ['cn',[21,-10,4.8],[21,-14.1],[40,-14.1],[59,-14.1]],
          ['cs-apron',[47.79,36.97,.8],[56.4,36.97],[60.58,36.97],[60.58,40.84]],
          ['cs-indoor',[60.58,40.84,.8],[60.58,46.87,2.8],[58.4,46.87,2.8],
            [58.4,40.84,4.8],[58.4,40.1,4.8],[51.18,40.1,4.8]],
          ['cs',[21,35,8.8],[21,40.1],[39,40.1],[60,40.1]],
          ['mw',[-32,alongZ,minFloor(2)],...elbow.slice().reverse(),[westX,-45.1]],
          ['ys',[15,yi.alongZ,minFloor(4)],[southAxis,yi.alongZ],[southAxis,-50]],
          ['through',[21,-14,8.8],[21,39]],
          ['zw',[-29.08,72,1.12],[-29.08,76.24]],
          ['ze',[35.525,72,0],[35.525,76.3]],

          ['q',[49,-80,0],[49,-83.78]],
        ];
        for(const [name,[x,z,y],...stops] of routes){
          m.place([x,z,0,0,y-level(x,z)+.008]);
          for(const a of stops){
            aim(...a);
            check(near(a[0],a[1],a[2]??y),'passage',name,a);
          }
        }
        return {rooms:k.rooms.length, labels:k.directory.index.size,blocks:k.blocks.length,stairs:k.flights.length,count,errors,wallCount:k.walls.length,meshes:stage.kit.scene.children.length}
      }`;
    const r = esbuild.buildSync({
      stdin: { contents: entry, resolveDir: __dirname },
      bundle: true,
      minify: true,
      write: false,
      format: 'iife',
    });
    await page.addScriptTag({ content: r.outputFiles[0].text });
    const result = await page.evaluate(() => window.run());
    const { errors, ...summary } = result;
    if (errors.length) {
      const ranges = [];
      for (const e of errors) {
        const last = ranges[ranges.length - 1];
        if (!last || last.g !== e.group || Math.abs(+e.name - last.t) > 0.026)
          ranges.push({ g: e.group, t0: e.name, t: e.name, xyz: e.expected });
        else last.t = e.name;
      }
      console.log('Breakpoints', JSON.stringify(ranges.slice(0, 17)));
    }
    console.log(summary, errors.length, 'errors');
    for (const g of new Set(errors.map((r) => r.group)))
      console.log(g, errors.filter((r) => r.group === g).slice(0, 8));
    assert.equal(result.labels, 72);
    assert.equal(errors.length, 0);
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
