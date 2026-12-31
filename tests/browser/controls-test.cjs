// Replay real touch streams against the production input + terrain code in an
// isolated browser. Step the simulation deterministically, even on a slow GPU.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const esbuild = require('esbuild');

async function test() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  const source = fs.readFileSync('dist/index.html','utf8');
  const style = source.match(/<style>([\s\S]*?)<\/style>/)[1];
  const layout = source.slice(source.indexOf('<canvas id="main"'), source.indexOf('<dialog id="sharePanel"'))
    .replace('<div id="hud" hidden>', '<div id="hud" data-motion="ground">');
  const code = esbuild.buildSync({
    stdin: { contents: `
      import {movement} from '../../src/engine/move.js';
      const m = movement([], () => true, () => {}, state => {document.getElementById('hud').dataset.motion = state;});
      window.home = () => m.place([-24, 23, 0, 0.22, 0]);
      window.home();
      window.input = m;
      window.runFor = (count,hz) => {
        for (let i=0; i<count; i++) m.tick(1/hz);
        return {...m.p, view: m.getView()};
      };
      window.addEventListener('keydown', e => m.kd(e));
      window.advance = n => {
        for(let i = 0; i < n; i++) m.tick(1/60);
        return {...m.p, mode:m.mode()};
      };
    `, resolveDir: __dirname },
    bundle:true, write:false, format:'iife',
  }).outputFiles[0].text;
  try {
    for (const [width,height] of [[390,844],[320,568],[568,320],[844,390],[1024,768]]) {
      const p = await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
      const errors = [];
      p.on('pageerror',e=>errors.push(e.message));
      await p.context().setOffline(true);
      await p.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+style+'</style>'+layout);
      await p.addScriptTag({content:code});
      const session = await p.context().newCDPSession(p);
      const sample = async (selector,id,x=0,y=0) => {
        const r = await p.locator(selector).boundingBox();
        assert(r && r.width >= 40, selector);
        return {id,x:r.x + r.width*(.5 + x), y:r.y + r.height*(.5 + y)};
      };
      const send = async (type,...points) => {
        const moved = type === 'Move';
        if (moved) await p.evaluate(() => {
          window.nextMove = new Promise(resolve => window.addEventListener('pointermove', () => resolve(true), {once:true}));
        });
        await session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points});
        if (moved) assert(await p.evaluate(() => Promise.race([window.nextMove,new Promise(r=>setTimeout(()=>r(false),800))])), 'touchmove not delivered');
      };
      const tick = (n=0) => p.evaluate(n=>window.advance(n),n);
      const home = () => p.evaluate(()=>window.home());
      assert.equal(await p.locator('.thumbpad').count(),1);
      assert.equal(await p.locator('#lookPad,#lookStick').count(),0);
      const speedAt=(n,hz)=>p.evaluate(([n,hz])=>window.runFor(n,hz),[n,hz]);
      const a = await sample('#move',11,0,-.35);
      const b = await sample('#main',12,.18,.02);
      const right=await sample('#move',11,.39,0);
      const diagonal=await sample('#move',11,.24,-.28);
      const origin=await tick();
      const eased=(n,hz)=>46*Math.PI/180*(n/hz-.082*(1-Math.exp(-n/hz/.082)));
      // Only a single finger is required to move around a corner.
      await send('Start',diagonal);
      const arc=await tick(45);
      assert(arc.z<origin.z-1 && arc.x>origin.x+.05 && arc.yaw>.119 && arc.pitch===origin.pitch);
      await send('End'); assert.deepEqual(await tick(20),arc);
      for(const hz of [30,60,120]){
        await home(); await send('Start',right);
        const first=await speedAt(1,hz);
        assert(first.yaw>0 && first.yaw < 46*Math.PI/180/hz*.25);
        const turned=await speedAt(hz-1,hz);
        assert.equal(turned.x,origin.x);assert.equal(turned.z,origin.z);
        assert(Math.abs(turned.yaw-eased(hz,hz)) < .001);
        assert.equal(turned.pitch,origin.pitch);
        await send('End'); assert.equal((await tick(24)).yaw,turned.yaw);
      }
      await home();await send('Start',right);
      const longFrame=await speedAt(3,6);
      assert(longFrame.yaw < .08 && Math.abs(longFrame.yaw-eased(3,20))<.001);
      await send('End');
      await home();await send('Start',await sample('#move',11,-.20,0));
      const partialTurn=await tick(60);
      assert(partialTurn.yaw<-.17 && partialTurn.yaw>-.34);
      await send('End');
      // A small sideways thumb error while walking does not create a turn.
      await home();await send('Start',await sample('#move',11,.049,-.35));
      const straight=await tick(30);assert.equal(straight.yaw,0);assert(straight.z<origin.z-1);
      await send('End');
      // Thumb contact slightly to the side of the resting point is a
      // fresh neutral centre, not a request for a long slow turn.
      const off = await sample('#move', 11, .071, .018);
      await home();await send('Start',off);
      assert.deepEqual(await tick(36),origin);
      await send('Move',await sample('#move',11,.148,-.35));
      const line=await tick(34);
      assert(line.z<origin.z-1.1 && line.yaw===0,'off-centre straight walk');
      await send('Move',await sample('#move',11,.172,-.345));
      const continuedStraight=await tick(16);
      assert(continuedStraight.yaw===0 && continuedStraight.z<line.z-.4,'drift guard');
      await send('Move',await sample('#move',11,.345,-.24));
      const intentional=await tick(26);
      assert(intentional.yaw>.082 && intentional.z<continuedStraight.z,'steering leaves straight zone');
      await send('End');
      assert.deepEqual(await tick(9),intentional);
      assert.equal(await p.locator('#hud[data-moving]').count(),0);
      // Holding the former right pad area never moves the camera. A swipe
      // may occur concurrently with travel and the jump button.
      await home();await send('Start',b);
      assert.deepEqual(await tick(60),origin);
      const b2={...b,x:b.x-52,y:b.y+3};
      await send('Move',b2);
      assert.deepEqual(await p.evaluate(()=>[window.input.tick(1/60),window.input.tick(1/60)]),[true,false],
        'a stationary swipe must redraw immediately and return to idle');
      const view=await tick();
      assert(view.yaw>.084 && view.pitch===origin.pitch);
      assert.deepEqual(await tick(60),view);
      await send('End');
      await home();
      await send('Start',a);await send('Start',a,b);
      await send('Move',a,b2);
      const moving=await tick(22);
      assert(moving.yaw>0 && moving.z<origin.z-1);
      await send('End',b2);
      assert.deepEqual(await p.locator('.thumbpad.engaged').evaluateAll(pads=>pads.map(el=>el.id)),['move']);
      const continued=await tick(15);
      assert.equal(continued.yaw,moving.yaw);assert(continued.z<moving.z-.6);
      await send('End');
      await home();
      await send('Start',a);await send('Start',a,b);await send('End',a);
      await send('Move',{...b,y:b.y+48});
      const sky=await tick(24);
      assert(sky.pitch>origin.pitch+.05 && sky.yaw===origin.yaw && sky.z===origin.z);
      await send('End');
      for(let i=0;i<2;i++){await send('Start',b);await send('End');}
      assert.equal((await tick()).pitch,0);
      await home();
      await send('Start',a);await send('Start',a,b);await send('Move',a,b2);
      const jump=await sample('#rise',13);
      await send('Start',a,b2,jump);
      const peak=await tick(12);assert.equal(peak.mode,'rising');
      assert(peak.y>origin.y && peak.yaw>0 && peak.z<origin.z);
      await send('Cancel');
      const landed=await tick(60);
      assert.equal(landed.mode,'ground');assert.equal(landed.yaw,peak.yaw);
      assert.equal(landed.z,peak.z);assert.equal(await p.locator('.thumbpad.engaged').count(),0);
      await home();await p.evaluate(()=>window.input.setStickMode('strafe'));
      await send('Start',right);
      const lateral=await tick(30);
      assert(lateral.x>origin.x+1.4 && lateral.yaw===0 && lateral.z===origin.z);
      await send('End');await p.evaluate(()=>window.input.setStickMode('turn'));await home();
      await p.keyboard.down('ArrowRight');
      const keyboard=await tick(60);
      await p.keyboard.up('ArrowRight');
      assert(Math.abs(keyboard.yaw - 1.65)<1e-5);
      await home();
      const drift=await sample('#move',14,.012,-.012);
      await send('Start',drift);
      assert.deepEqual(await tick(40),origin);
      await send('End');
      const slow=await sample('#move',14,0,-.14);
      await send('Start',slow);
      const partial=await tick(24);await send('End');await home();
      await send('Start',a);
      const walk=await tick(24);
      await p.evaluate(()=>window.input.setPace(true));
      const running=await tick(24);
      const naturalView=await speedAt(2,60);
      assert.equal(naturalView.view.y,naturalView.y);
      assert(origin.z-partial.z>.15 && origin.z-partial.z<origin.z-walk.z);
      assert(walk.z-running.z>1.7*(origin.z-walk.z));
      await send('End');await home();
      await send('Start',a);await send('Start',a,b);
      await p.evaluate(()=>window.dispatchEvent(new Event('orientationchange')));
      assert.deepEqual(await tick(40),origin);
      await send('Cancel');
      await send('Start',a);
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
      assert.deepEqual(await tick(20),origin);
      await send('Cancel');
      // A long press can open a native menu above the web view. Exercise
      // default suppression, missing terminal pointer events and re-grab.
      const trap = async type => p.evaluate(type => {
        const target = document.getElementById(type==='selectstart'?'brand':'move');
        return !target.dispatchEvent(new Event(type,{bubbles:true,cancelable:true}));
      },type);
      await p.evaluate(()=>{
        window.touchHolds=[];
        window.addEventListener('touchstart',e=>window.touchHolds.push([e.target.id,e.defaultPrevented]));
      });
      for (const interrupt of ['contextmenu','selectstart']) {
        await home();
        await send('Start',diagonal);
        assert((await tick(60)).z<origin.z);
        assert(await trap(interrupt),interrupt);
        const stopped=await tick();
        assert.deepEqual(await tick(65),stopped,'no motion behind the system menu');
        assert.equal(await p.locator('.engaged,#hud[data-moving],[data-direction]').count(),0);
        await send('Move',a);
        assert.deepEqual(await tick(10),stopped,'old thumb must not re-engage');
        await send('End');
      }
      await home();
      await send('Start',a);
      const held=await tick(75);
      assert(held.z<origin.z-4,'holding without touchmove must keep walking');
      await p.evaluate(()=>{
        // A few web views swallow pointerup and lostpointercapture but
        // still deliver touchend. Remove these listeners after this hold.
        window.swallow=e=>e.stopImmediatePropagation();
        for(const type of ['pointerup','pointercancel','lostpointercapture'])
          document.addEventListener(type,window.swallow,true);
      });
      await send('End');
      assert.deepEqual(await tick(30),held);
      assert.equal(await p.locator('#move.engaged,#hud[data-moving]').count(),0);
      await p.evaluate(()=>{
        for(const type of ['pointerup','pointercancel','lostpointercapture'])
          document.removeEventListener(type,window.swallow,true);
      });
      await send('Start',a);await send('Start',a,b);
      const again=await tick(24);
      assert(again.z<held.z-.5);
      await send('End',b);
      assert((await tick(12)).z<again.z-.3,'right finger release stopped movement');
      await send('Cancel');
      assert(await p.evaluate(()=>window.touchHolds.some(([id])=>id==='move')&&
          window.touchHolds.every(([id,cancelled])=>id!=='move'||cancelled)));
      // Text entry and saving a poster live outside the movement layer.
      assert(await p.evaluate(()=>{
        const d=document.createElement('dialog');
        d.innerHTML='<textarea>abc</textarea><img alt="poster">';
        document.body.append(d);
        return [...d.children].every(el=>['selectstart','contextmenu'].every(type=>
          el.dispatchEvent(new Event(type,{bubbles:true,cancelable:true}))));
      }));
      assert.deepEqual(errors,[]);
      console.log(width,height,'single-stick steering, strafe, live swipe, jump, dead zone, double-tap and release passed');
      await p.close();
    }
  } finally { await browser.close(); }
}
test().catch(e=>{console.error(e);process.exitCode=1});
