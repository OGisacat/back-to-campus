// Exercise the production contact solver, door controller and camera. Never
// load an online service or make a visit while testing the campus.
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');
const assert = require('node:assert/strict');
async function test() {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent(
      '<canvas id="main"></canvas><div id="move"></div><i id="stick"></i><b id="rise"></b><b id="fall"></b>',
    );
    const source = `
      import {world} from '../../src/engine/world.js';
      import {movement} from '../../src/engine/move.js';
      import {where} from '../../src/engine/directory.js';
      window.testRooms=async()=>{
        const scene=await world(document.querySelector('canvas'));
        const {kit:k,cubicles:doors,camera}=scene;
        const m=movement(k.walls,()=>true,()=>{});
        const bad=[], checks={};
        let serial=0, men=0, stalls=0, urinals=0, screens=0;
        function check(ok,why,extra) {
          checks[why]=(checks[why]||0)+1;
          if(!ok&&bad.length<24)bad.push({serial,why,extra,at:[m.p.x,m.p.y,m.p.z].map(v=>+v.toFixed(3))});
        }
        const eye=1.69;
        function walk(x,z){
          let l=Math.hypot(m.p.x-x,m.p.z-z);
          m.p.yaw=Math.atan2(x-m.p.x,m.p.z-z);
          m.kd({code:'KeyW',preventDefault(){}});
          for(let i=0;i<360 && l>.015;i++){
            const before=l;
            m.tick(Math.min(l/3.1,1/40));
            l=Math.hypot(m.p.x-x,m.p.z-z);
            if(before-l<.0001)break;
          }
          m.reset();
          return l<.061;
        }
        function aim(d,angle){
          m.p.yaw=angle;
          camera.position.set(m.p.x,m.p.y,m.p.z);
          camera.rotation.set(-.16,-m.p.yaw,0,'YXZ');
          camera.updateMatrixWorld(true);
          check(doors.target(m.p)===d,'nearest-on-either-side',d.index);
          check(doors.pick(m.p,camera,0,0)===d,'tap-on-either-side',d.index);
        }
        for(const r of k.washrooms){
          serial++;
          const X=(u,t)=>r.ox+r.ux*u+r.tx*t,Z=(u,t)=>r.oz+r.uz*u+r.tz*t;
          const across=(x,z)=>(x-r.ox)*r.ux+(z-r.oz)*r.uz;
          const lane=across(r.entry[0],r.entry[1]);
          const go=(u,t)=>walk(X(u,t),Z(u,t));
          const valid=(u,t)=>!!m.limits(X(u,t),Z(u,t),r.y+eye);
          check(r.ux*r.tx+r.uz*r.tz===0 && r.ux*r.ux+r.uz*r.uz===1 && r.tx*r.tx+r.tz*r.tz===1,'orthonormal');
          const turn=(d,v)=>{
            check(doors.activate(d,m.p),'activate',d.index);
            for(let i=0;i<12;i++)doors.update(m.p,.04);
            check(d.progress===v && d.goal===v && !doors.animating,'finish-motion',d.index);
          };
          check(r.urinals.length===(r.male?(r.depth<7?2:3):0),'urinals-only-in-mens');
          check(r.screens.length===Math.max(0,r.urinals.length-1),'dividers');
          if(r.male)men++;
          urinals+=r.urinals.length;
          screens+=r.screens.length;
          for(const u of r.urinals){
            const xyz=u.elements;
            m.place([xyz[12]-r.ux*.09,xyz[14]-r.uz*.09,0,0],r.y+eye);
            check(Math.abs(m.p.y-r.y-eye)<.11,'recover-on-same-floor');
            check(!m.limits(xyz[12]-r.ux*.2,xyz[14]-r.uz*.2,r.y+eye),'fixture-contact');
          }
          m.place(r.inside);
          check(where(k,m.p)?.facility===r.facility &&
            Math.hypot(m.p.x-r.inside[0],m.p.z-r.inside[1])<.02,'interior-shortcut');
          if(!r.male)check(doors.target(m.p)===r.stalls[0],'shortcut-shows-first-door');
          check(go(lane,1.353) && walk(r.door[0],r.door[1]),'shortcut-exit');
          m.place(r.door);
          doors.update(m.p,.1);
          check(go(lane,1.353),'walk-in');
          check(where(k,m.p)?.facility===r.facility,'location');
          for(const d of r.stalls){
            stalls++;
            check(d.goal===Number(d.index===3),'initial-state');
            check(go(lane,d.mid),'reach-door',d.index);
            check(valid(.689,d.mid),'standing-space',d.index);
            check(!valid(.64,d.mid-d.pitch/2),'solid-partition');
            const [u,z]=[d.pan.elements[12],d.pan.elements[14]];
            check(Math.abs(u-X(.737,d.mid))<.001 && Math.abs(z-Z(.737,d.mid))<.001,'pan-in-stall');
            if(d.goal)turn(d,0);
            aim(d,Math.atan2(-r.ux,r.uz));
            check(!go(.69,d.mid) && across(m.p.x,m.p.z)>r.front,'blocked-from-outside',d.index);
            check(go(lane,d.mid),'clear-jamb');
            turn(d,1);
            // Start closing and then step into the sweep on the next
            // frame. The door must give way without trapping the player.
            check(doors.activate(d,m.p),'start-closing');
            doors.update(m.p,.041);
            check(go(r.front,d.mid),'walk-into-threshold');
            doors.update(m.p,.44);
            doors.update(m.p,.44);
            check(d.goal===1 && d.progress===1 && valid(r.front,d.mid),'reverse-on-contact');
            check(!doors.activate(d,m.p) && d.goal===1,'no-crush');
            check(go(.664,d.mid),'step-inside',d.index);
            check(doors.target(m.p)===d,'own-stall-only');
            turn(d,0);
            aim(d,Math.atan2(r.ux,-r.uz));
            check(!go(lane,d.mid) && across(m.p.x,m.p.z)<r.front,'blocked-from-inside',d.index);
            check(go(.664,d.mid),'step-back');
            turn(d,1);
            check(go(lane,d.mid),'step-out',d.index);
            if(d.index!==3)turn(d,0);
          }
          check(go(lane,1.353) && walk(r.door[0],r.door[1]),'return-to-corridor');
          check(!doors.target(m.p),'no-remote-control');
        }
        doors.update({x:0,y:2,z:113},.1);
        const resources=k.scene.children.filter(o=>o.name.startsWith('washroom-'));
        check(resources.length===6 && resources.every(x=>!x.visible && !x.count) && !k.scene.getObjectByName('stall-labels').visible,'reuse-hide-outside');
        return {men,rooms:serial,stalls,urinals,screens,checks,bad};
      };`;
    await page.addScriptTag({
      content: buildSync({
        stdin: { contents: source, resolveDir: __dirname },
        bundle: true,
        write: false,
        format: 'iife',
      }).outputFiles[0].text,
    });
    const r = await page.evaluate(() => window.testRooms());
    console.log(JSON.stringify(r));
    assert.equal(r.rooms, 70);
    assert.equal(r.stalls, 210);
    assert.equal(r.men, 35);
    assert.equal(r.urinals, 105);
    assert.equal(r.screens, 70);
    assert.deepEqual(r.bad, []);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
