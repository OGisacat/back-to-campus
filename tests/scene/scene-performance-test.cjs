// Deterministic regression checks for rendering. No public service calls or
// time thresholds; both correctness and resource reuse are checked in-process.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');

async function check() {
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--mute-audio', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 402, height: 776 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200));
    });
    await page.route('**/*', (r) =>
      r.request().resourceType() === 'document'
        ? r.fulfill({
            body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><canvas id="main"></canvas>',
            contentType: 'text/html',
          })
        : r.abort(),
    );
    await page.goto('http://localhost/test');
    const source = `
      import * as T from 'three';
      import {world} from '../../src/engine/world.js';
      import {paperLook} from '../../src/engine/effects.js';
      import {spots} from '../../src/ui/spots.js';
      import {level} from '../../src/grounds/terrain.js';
      import {staticVisibility} from '../../src/engine/static-visibility.js';
      import {seededLayout, rand, noisify} from '../../src/engine/kit.js';
      function expect(ok,why){ if (!ok) throw new Error(why); }
      function checkMirror(stage){
        const r=stage.renderer, plate=stage.kit.scene.getObjectByName('minMirror'), render=r.render;
        const view={x:-41.6,y:1.536,z:-75.86,yaw:Math.PI/2,pitch:-.09,feetY:-.154,motion:'ground'};
        let count=0, stats, student;
        const frame=()=>stage.render(view,0,1/30,0);
        r.render=function(scene,camera){
          const result=render.call(this,scene,camera);
          if(plate.material.map&&this.getRenderTarget()?.texture===plate.material.map){
            count++;
            student=scene.getObjectByName('Mirror student');
            const shoes=student.children.filter(o=>o.name.startsWith('trainer'));
            const arms=[];
            student.traverse(o=>{if(o.name.startsWith('sleeve')) arms.push(o.rotation.x);});
            expect(shoes.length===2&&arms.length===2,'incomplete reflection');
            stats={feet:shoes.map(o=>o.getWorldPosition(new T.Vector3())),swing:arms[0]-arms[1]};
          }
          return result;
        };
        try{
          const spot=spots.find(s=>s.id==='mirror');
          expect(Math.abs(plate.rotation.y+Math.PI/2)<1e-6 &&
            Math.abs(spot.pose[2]-Math.PI/2)<1e-6 &&
            Math.abs(spot.pose[1]-plate.position.z)<.001 &&
            Math.abs(spot.pin[0]-plate.position.x)<.05,'mirror, pin or viewpoint out of alignment');
          frame();frame();
          expect(count===1&&!stage.mirror.moving,'reflection rerendered at rest');
          const stride=[],arm=[];
          let planted=0;
          for(let i=0;i<54;i++){
            const previous=stats;
            view.x+=.062;
            frame();
            const {feet,swing}=stats;
            arm.push(swing);
            stride.push(feet[0].x-feet[1].x);
            for(let j=0;j<2;j++){
              const last=previous.feet[j], foot=feet[j];
              if(i>11&&foot.y<-.037&&last.y<-.037){
                expect(Math.abs(foot.x-last.x)<.006,'shoe slides during stance '+[i,j,last.x,foot.x,last.y,foot.y]);
                planted++;
              }
            }
          }
          expect(planted>16&&Math.min(...stride)<-.41&&Math.max(...stride)>.41,'feet did not alternate');
          expect(Math.min(...arm)<-.55&&Math.max(...arm)>.55,'arms did not swing');
          for(let i=0;i<10;i++){ view.z+=.067;frame(); }
          expect(Math.abs(student.rotation.y-view.yaw)>.46,'no sideways step');
          for(let i=0;i<13;i++){view.x-=.157;frame();}
          expect(stage.mirror.moving&&student.getObjectByName('leg1').rotation.x!==.048,'running backwards');
          for(let i=0;i<24;i++)frame();
          const still=count;
          frame();frame();
          expect(!stage.mirror.moving && count===still,'feet keep walking against a wall');
          stage.mirror.choose('orange','boy',null);frame();
          expect(count===still+1&&!!student.getObjectByName('jacketorange'),'missing changed uniform');
          view.y+=.46;view.feetY+=.46;view.motion='rising';frame();
          expect(student.position.y>.26&&!stage.mirror.moving,'running in midair');
          view.y-=.46;view.feetY-=.46;view.motion='ground';frame();
          view.yaw=-Math.PI/2;
          const before=count;
          view.x+=.2;frame();view.x+=.2;frame();
          expect(before===count&&!stage.mirror.moving,'offscreen reflection');
          view.yaw=Math.PI/2;
          frame();
          expect(count===before+1&&!stage.mirror.moving,'phantom step on return');
          stage.mirror.invalidate();frame();
          expect(count===before+2,'empty mirror after invalidation');
          // Walk across the old porch cutoff in both directions. The
          // silver material is for distant views, never for these steps.
          const aimAtPlate=(x=0)=>{
            const aim=plate.localToWorld(new T.Vector3(x,0,0)).project(stage.camera);
            return stage.mirror.hit(view,stage.camera,aim.x,aim.y);
          };
          const steps=[
            [-41.605,-69.43,.445],[-41.208,-70.136,.851],
            [-40.45,-71.8,1.41],[-39.67,-73.79,1.536],
          ];
          for(const [x,z,y] of [...steps,...steps.slice(0,-1).reverse()]){
            Object.assign(view,{x,z,y,yaw:.621,pitch:.059,feetY:y-1.69});
            const prev=count;
            frame();
            expect(plate.visible && plate.material.map?.isRenderTargetTexture &&
              count===prev+1,'missing reflection on the entry steps at '+z);
            if(z===-70.136)expect(aimAtPlate(-.28),'visible glass missed at the entrance');
          }
          Object.assign(view,{x:-37.2,z:-72.36,y:1.54,feetY:-.15,yaw:.21});
          frame();
          expect(!aimAtPlate(),'mirror tapped through the wall');
          const near=count;
          Object.assign(view,{x:-45,z:-55,y:.45,feetY:-1.24,yaw:.37});
          frame();
          expect(plate.visible && !plate.material.map && plate.material.color.g>.3 &&
            count===near && !stage.mirror.moving,'distant glass missing or still rendering');
          Object.assign(view,{x:-41.208,z:-70.136,y:.851,feetY:-.839,yaw:.621});
          frame();frame();
          expect(count===near+1,'stale or constantly redrawn glass on return');
          stage.mirror.invalidate();frame();
          expect(count===near+2,'stationary porch reflection lost on resume');
          return {planted, reflections:count};
        }finally{
          r.render=render;
        }
      }
      function checkCulling(){
        const camera=new T.PerspectiveCamera(68,.58,.08,900);
        const visibility=staticVisibility();
        const geo=new T.BoxGeometry(1,2,3),boxes=[], matrix=new T.Matrix4();
        const count=480,batch=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),count);
        batch.castShadow=true;
        geo.computeBoundingBox();
        for(let i=0;i<count;i++){
          const t=i*Math.PI/24;
          matrix.makeRotationY(t*.35).setPosition(Math.sin(t)*(12+i/7), i%5-2,Math.cos(t)*(12+i/8));
          boxes.push(geo.boundingBox.clone().applyMatrix4(matrix));
          batch.setMatrixAt(i,matrix);
          batch.setColorAt(i,new T.Color(i/count,0,1));
        }
        visibility.register(batch);
        const copies=[batch.instanceMatrix,batch.instanceColor].map(attribute=>({
          attribute, gpu:attribute.array.slice(), version:attribute.version
        }));
        let partial = 0;
        let low=count;
        for(let step=0;step<73;step++){
          const full=step%12===0;
          camera.rotation.y=step*Math.PI/12;
          camera.position.x=4*Math.cos(step*.2);
          visibility.update(camera,full,776);
          // A hidden batch can be edited for several frames before the
          // driver receives another upload. Check only what would be drawn.
          if(step%5!==2 && step%5!==3) for(const copy of copies){
            const {attribute,gpu}=copy;
            if(attribute.version!==copy.version){
              for(const {start,count} of attribute.updateRanges){
                gpu.set(attribute.array.subarray(start,start+count),start);
                if(count<gpu.length)partial++;
              }
              attribute.clearUpdateRanges();
              copy.version=attribute.version;
            }
            for(let j=0;j<batch.count*attribute.itemSize;j++)
              expect(gpu[j]===attribute.array[j],'stale visible instance after delayed upload');
          }
          const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
          const ids=new Set(), color=new T.Color(),pos=new T.Vector3();
          for(let i=0;i<batch.count;i++){
            batch.getColorAt(i,color);
            batch.getMatrixAt(i,matrix);
            const id=Math.round(color.r*count);
            expect(!ids.has(id),'duplicated draw slot');
            ids.add(id);
            expect(pos.setFromMatrixPosition(matrix).distanceTo(boxes[id].getCenter(new T.Vector3()))<.001,'instance lost its colour');
          }
          boxes.forEach((box,i)=>{
            if(full||frustum.intersectsBox(box))expect(ids.has(i),'clipped visible instance '+i);
          });
          low=Math.min(low,batch.count);
        }
        expect(partial>0,'instance changes always upload the entire batch');
        expect(low < count/2,'no off-screen culling');
        batch.dispose();geo.dispose();batch.material.dispose();
      }
      function checkSparseRanges() {
        const visibility = staticVisibility(), count = 2048;
        const camera = new T.PerspectiveCamera(65, 1, .08, 240);
        const geo = new T.BoxGeometry(), material = new T.MeshBasicMaterial();
        const mesh = new T.InstancedMesh(geo, material, count);
        mesh.castShadow = true;
        const m = new T.Matrix4();
        for (let i=0; i<count; i++) {
          // Two separated off-screen groups at either end of a facade.
          const hidden = i<8 || (i>=1024 && i<1032);
          mesh.setMatrixAt(i,m.makeTranslation(hidden?80:0, i/count, -13));
          mesh.setColorAt(i,new T.Color(i/count,0,1));
        }
        visibility.register(mesh);
        const attrs = [mesh.instanceMatrix, mesh.instanceColor];
        const copies = attrs.map(a=>a.array.slice());
        const check = () => {
          for (const [i,a] of attrs.entries()) {
            for (const r of a.updateRanges)
              copies[i].set(a.array.subarray(r.start,r.start+r.count),r.start);
            for (let j=0; j<mesh.count*a.itemSize; j++)
              expect(copies[i][j]===a.array[j],'hole in a sparse instance upload');
            a.clearUpdateRanges();
          }
        };
        visibility.update(camera,false,776);
        expect(mesh.count===count-16, 'unexpected sparse cull count');
        for (const a of attrs) {
          const total=a.updateRanges.reduce((n,r)=>n+r.count,0);
          expect(total>0 && total<a.array.length/5,'sparse culling uploaded the untouched middle');
          expect(a.updateRanges.length<=7,'too many driver writes');
        }
        check();
        visibility.update(camera,true,776);
        check();
        // Leave two disjoint uploads pending, turn away, restore shadows.
        visibility.update(camera,false,776);
        camera.rotation.y=Math.PI;
        visibility.update(camera,false,776);
        expect(mesh.count===0,'hidden batch still active');
        visibility.update(camera,true,776);
        expect(mesh.count===count,'shadow refresh missed the tail');
        check();
        const plane=new T.PlaneGeometry(1,1);
        const sign=new T.InstancedMesh(plane,material,1);
        sign.setMatrixAt(0,m.makeTranslation(0,0,-5));
        visibility.register(sign);
        camera.position.z=-10;
        visibility.update(camera,false,776);
        expect(!sign.visible,'back of a one-sided sign still submitted');
        camera.position.z=0;camera.rotation.y=0;
        visibility.update(camera,false,776);
        expect(sign.visible,'sign failed to return');
        sign.dispose();plane.dispose();mesh.dispose();geo.dispose();material.dispose();
      }
      function checkOcclusion(){
        // Compare the same wall pixels with a post well in front of the
        // wall and then touching it. A silhouette must not cast a halo.
        const r=new T.WebGLRenderer(), w=192, h=128;
        r.setSize(w,h,false);
        const gl=r.getContext(), paper=paperLook(r);
        const camera=new T.PerspectiveCamera(60,w/h,.12,900), scene=new T.Scene();
        const surface=new T.PlaneGeometry(), material=new T.MeshBasicMaterial({color:0xe2d8b9});
        const wall=new T.Mesh(surface,material), post=new T.Mesh(surface,material);
        wall.position.z=-5.2;wall.scale.set(18,12,1);
        post.position.x=.65;post.scale.set(1.3,8,1);
        scene.add(wall,post);
        function strip(z) {
          post.position.z=z;
          const pixels=new Uint8Array(16*32*4);
          paper.draw(scene,camera,false,null,0);
          gl.readPixels(w/2-19,h/2-16,16,32,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          return pixels;
        }
        try {
          const ref=strip(-8), clear=strip(-4), touch=strip(-5.09);
          let echo=0, contact=0;
          for(let i=0;i<ref.length;i+=4){
            echo=Math.max(echo,Math.abs(clear[i]-ref[i]));
            contact=Math.max(contact,ref[i]-touch[i]);
          }
          expect(echo<3&&contact>4,'occlusion on detached geometry or no contact shadow '+[echo,contact]);
          return {echo,contact};
        } finally {
          surface.dispose();material.dispose();r.dispose();
        }
      }
      function checkStairs(stage) {
        // A sub-millimetre straight camera translation must not swap the
        // colour of whole treads. Ignore normal progression along an edge.
        const gl=stage.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
        const frames=[-.00046,-.00023,0,.00023,.00046].map(offset=>{
          const p={x:29.68+.74*offset,z:-80.28+.67*offset,y:5.47+offset,yaw:.018,pitch:-.374};
          stage.render(p,1.5,0,0);
          const pixels=new Uint8Array(4*w*h);
          gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
          return pixels;
        });
        let flicker=0;
        for(let i=1;i<frames[0].length;i+=4){
          let swing=0;
          for(let j=1;j<frames.length;j++)swing+=Math.abs(frames[j][i]-frames[j-1][i]);
          if(swing-Math.abs(frames[0][i]-frames.at(-1)[i])>24)flicker++;
        }
        expect(flicker<w*h*.015,'alternating stair faces '+flicker);
        return flicker;
      }
      window.inspectCampus=async()=>{
        const occlusion=checkOcclusion();
        checkCulling();
        checkSparseRanges();
        const small=document.createElement('canvas');small.width=16;small.height=8;
        const next=seededLayout(315,()=>{noisify(small.getContext('2d'),256,256);return rand(0,1)});
        const ref=seededLayout(315,()=>{for(let i=0;i<65536;i++)rand(0,1);return rand(0,1)});
        expect(next===ref,'texture detail changed campus layout');
        const stage=await world(document.getElementById('main')),k=stage.kit,r=stage.renderer;
        const pages=k.scene.children.filter(o=>o.name==='Class names');
        expect(pages.length>0&&pages.length<=8,'unbatched room signs');
        const version=()=>pages.reduce((s,o)=>s+o.material.map.version,0);
        const pixels=()=>pages.map(o=>o.material.map.image.toDataURL());
        const initial=pixels(),start=version(),a=k.directory.index.get(103),b=k.directory.index.get(305);
        k.directory.exchange(103,b.id);
        expect(a.code===305&&b.code===103&&version()===start+2,'bad room swap');
        const swapped=pixels();
        expect(swapped.some((s,i)=>s!==initial[i]),'the sign did not repaint');
        k.directory.restore();
        expect(pixels().every((s,i)=>s===initial[i])&&version()===start+4,'stale room label after restore');
        r.info.autoReset=false;
        function draw(pose,hour=0){
          const [x,z,yaw,pitch,lift=0]=pose;
          r.info.reset();
          stage.render({x,z,y:level(x,z)+1.69+lift,yaw,pitch},4,1/30,hour);
          return [r.info.render.calls,r.info.render.triangles];
        }
        const samples={};
        for(const id of ['gate','court','anniversary','parkstairs','hotel']){
          stage.ceremony(id==='anniversary');
          const pose=spots.find(s=>s.id===id).pose;
          draw(pose);samples[id]=draw(pose);
        }
        expect(samples.gate[0]<600&&samples.court[0]<250,'excess submissions '+JSON.stringify(samples));
        expect(samples.gate[1]<1600000&&samples.court[1]<650000,'off-screen detail regression');
        const passage=k.layers.get('minPassage2');
        expect(passage && !passage.visible,'indoor furniture left active outside');
        const leaves=k.scene.getObjectByName('classroomDoors');
        const leafParts=leaves.instanceMatrix.count/k.doors.length;
        const gallery=spots.find(s=>s.id==='gallerygate').pose;
        const away=gallery.slice();
        away[2]+=Math.PI;
        draw(gallery);
        const before=leaves.instanceMatrix.array.slice(0,leaves.count*16);
        expect(leaves.count>0 && leaves.count<leaves.instanceMatrix.count,'door batch not culled');
        draw(away);
        draw(gallery);
        expect(leaves.count===before.length/16 && leaves.count%leafParts===0 &&
          before.every((value,i)=>value===leaves.instanceMatrix.array[i]),'turning lost a door or left an old matrix');
        expect(passage.visible && !k.layers.get('minPassage3').visible,'wrong floor for book corner');
        draw(spots.find(s=>s.id==='court').pose);
        expect(!passage.visible,'book corner left active in courtyard');
        const liftDisplays=k.layers.get('liftDisplays');
        expect(liftDisplays && !liftDisplays.visible,'lift details left active outside');
        draw(spots.find(s=>s.id==='minhall').pose);
        expect(liftDisplays.visible,'lift call panels hidden in lobby');
        draw(spots.find(s=>s.id==='court').pose);
        expect(!liftDisplays.visible,'lift call panels still active in courtyard');
        const group=k.scene.getObjectByName('Schoolmates');
        const visibleStudents=()=>{
          let instances=0;
          k.scene.traverseVisible(o=>{if(o.parent===group&&o.isInstancedMesh)instances+=o.count});
          return instances;
        };
        for(const id of ['gate','court','uniform','playball','anniversary']) {
          stage.ceremony(id==='anniversary');
          const pose=spots.find(s=>s.id===id).pose;
          stage.schoolmates(true);draw(pose,1);
          expect(group.visible && visibleStudents()>0, 'empty sunset '+id);
          draw(pose,2);
          expect(!group.visible && !visibleStudents(), 'students, shadows or ball at night '+id);
          stage.schoolmates(true);draw(pose,2);
          expect(!group.visible, 'night forced visible '+id);
          stage.schoolmates(false);draw(pose);
          expect(!group.visible, 'hidden preference reset '+id);
          stage.schoolmates(true);draw(pose);
          expect(group.visible && visibleStudents()>0,'empty day '+id);
        }
        stage.ceremony(false);
        const office=group.getObjectByName('Min · Staff office');
        const activeStaff=()=>group.visible&&office.visible?office.children.filter(o=>o.visible):[];
        const staffView=spots.find(s=>s.id==='minoffice').pose;
        draw(staffView);
        expect(activeStaff().length===5,'five teachers at the shared third-floor office');
        const staffRoom=k.activeMinOffice;
        expect(staffRoom?.id==='mn-307','wrong office');
        for(const {position:v} of activeStaff()){
          expect(Math.abs(v.x-staffRoom.x)<staffRoom.w/2-.4&&
            Math.abs(v.z-staffRoom.z)<staffRoom.d/2-.4&&
            Math.abs(v.y-staffRoom.y)<.04,'teacher outside the room');
        }
        draw(staffView,2);
        expect(!activeStaff().length,'teachers at night');
        stage.schoolmates(false);draw(staffView);
        expect(!activeStaff().length,'teachers when people hidden');
        stage.schoolmates(true);
        draw(staffView);
        expect(activeStaff().length===5,'staff lost on return to day');
        for(const floor of [2,4,5,6]){
          draw([...staffView.slice(0,4),4*(floor-1)+.026]);
          expect(!activeStaff().length,'staff copied onto another floor');
        }
        // A cloned room may have an equivalent Euler rotation with nonzero
        // X and Z. Test the actual rendered board, not just the seat data.
        function orientation(model) {
          const room=model.room;
          const board=model.getObjectByName('classDisplay').getWorldPosition(new T.Vector3());
          const right=(board.x-room.x)*Math.cos(room.angle)-(board.z-room.z)*Math.sin(room.angle);
          expect(right>room.width*.4,'board on wrong end '+room.id+' '+right);
          const up=new T.Vector3(0,1,0).applyQuaternion(model.quaternion);
          expect(up.y>.9999,'tilted room '+room.id);
        }
        for(const modern of [false,true,false]){
          k.setCourt(modern);
          // Approach class 5 from both neighbours and from the other wing.
          for(const id of [304,305,306,305,303,305]){
            const room=k.directory.index.get(id);
            draw(room.door);draw(room.enter);
            const model=k.scene.children.find(q=>q.visible&&q.livePanel&&q.room===room);
            expect(!!model,'room missing '+id);
            orientation(model);
          }
        }
        const used=new Set();
        for(const green of [true,false,true]){
          k.greenDesks=green;
          for(const room of k.directory.index.values()){
            draw(room.enter);
            const seen=new Set();
            for(const model of k.scene.children){
              if(!model.visible||!model.livePanel)continue;
              orientation(model);
              const slide=model.getObjectByName('classDisplay').material.map;
              expect(slide.name===model.room.label&&!seen.has(slide),'wrong classroom display');
              seen.add(slide);used.add(slide);
            }
            expect(seen.size>0,'missing interior');
          }
        }
        expect(used.size>0&&used.size<=5,'slide cache grew beyond active rooms');
        const mirror=checkMirror(stage);
        const flicker=checkStairs(stage);
        const closeClip=stage.camera.near;
        draw(spots.find(s=>s.id==='aerial').pose);
        expect(stage.camera.near>closeClip*5,'lost distant depth precision');
        draw(spots.find(s=>s.id==='eastgate').pose);
        expect(stage.camera.near===closeClip,'near clip left at aerial distance');
        expect(!r.getContext().getError(),'WebGL error');
        return {samples,slides:used.size,pages:pages.length,mirror,occlusion,flicker};
      };
    `;
    const bundle = buildSync({
      stdin: { contents: source, resolveDir: __dirname },
      bundle: true,
      minify: true,
      write: false,
    });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    console.log(
      'Camera sweep, signs, 72-room replay and scene budgets',
      await page.evaluate(() => window.inspectCampus()),
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
