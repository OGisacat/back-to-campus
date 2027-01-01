// Simulate an interrupted WebContent launch without killing a browser
// process. All traffic, including JS-SDK setup and visits, stays local.
const { webkit, chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { hub, schoolBase } = require('../../src/shared/school-address.cjs');
const ios = process.argv.includes('--webkit');
const marker = 'yuss121.start.1';

function observe(key) {
  // Reinstall just the mark that would survive an abrupt process stop.
  // Real navigations exercise the app's normal pagehide cleanup.
  const interrupted=sessionStorage.getItem('pending-test');
  if (interrupted) {
    sessionStorage.removeItem('pending-test');
    sessionStorage.setItem(key,interrupted);
  }
  const state = window.probe = {draws:0,copies:0,openingDraws:0,contexts:0,heard:0,otherSounds:0};
  window.wx = {config(){this.ok?.();},ready(fn){this.ok=fn;},error(){},
    onMenuShareAppMessage(){},onMenuShareTimeline(){}};
  const context=HTMLCanvasElement.prototype.getContext;
  const seen=new WeakSet();
  HTMLCanvasElement.prototype.getContext=function(type,...params) {
    const ctx=context.call(this,type,...params);
    if (type==='webgl2' && ctx && !seen.has(this)) {
      seen.add(this);state.contexts++;
    }
    return ctx;
  };
  const copy=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
    if (source?.id==='main') state.copies++;
    if (this.canvas.id==='miniArt') state.styleSource=source?.id;
    return copy.call(this,source,...args);
  };
  const gl=WebGL2RenderingContext.prototype;
  for(const name of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){
    const run=gl[name];
    gl[name]=function(...args){
      if (this.canvas.id==='main') {
        // Capture at the interruption point. On a slow renderer the
        // 2.8 s success timer can expire while Playwright reads the card.
        if (!state.draws) {
          state.firstDrawMark=sessionStorage.getItem(key);
          state.firstPhase=document.body.dataset.intro;
          state.lidsClosed=document.getElementById('blink').hidden;
        }
        state.draws++;
        if (state.failDraw) throw Error('Simulated first frame failure');
      }
      if (document.body?.dataset.intro==='opening') state.openingDraws++;
      return run.apply(this,args);
    };
  }
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    if (document.body?.dataset.intro==='opening'){
      if (this.loop) state.otherSounds++;
      else state.heard++;
    }
    return start.apply(this,args);
  };
  document.addEventListener('click',()=>{
    if(document.body.dataset.intro!=='opening')return;
    state.snapshot=sessionStorage.getItem(key);
    state.hidePhoto=document.querySelector('#loading').hidden &&
      document.querySelector('#openingPhoto').getClientRects().length===0;
    state.lidsOnly=!document.querySelector('#blink img,#blink canvas,#frontHaze,#glare') &&
      !!document.querySelector('#blink:not([hidden]) #lidTop');
    state.withoutFilters=['#main','#blink svg'].every(sel=>{
      const style=getComputedStyle(document.querySelector(sel));
      return style.filter==='none' && style.transform==='none';
    });
  });
}

async function run() {
  const browser=ios?await webkit.launch():await chromium.launch({
    channel:'chrome',headless:true,args:['--mute-audio','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],
  });
  try{
    const p=await browser.newPage({
      isMobile:true,hasTouch:true,reducedMotion:'no-preference',viewport:{width:393,height:844},
      deviceScaleFactor:3,
      userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 MicroMessenger/8.0',
    });
    const errors=[],writes=[];
    let visits=0, packs=0, navigations=0;
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(42000);
    await p.route(/^https?:/,r=>{
      const req=r.request(), u=new URL(req.url());
      if(u.origin!==hub)return r.abort();
      if(req.resourceType()==='document'){
        navigations++;
        return r.fulfill({path:'dist'+u.pathname.replace(/\/$/,'')+'/index.html',contentType:'text/html;charset=utf-8'});
      }
      if(u.pathname==='/api/visits'&&req.method()==='POST'){
        visits++;
        return r.fulfill({json:{ok:true,total:1,number:1,sessions:1}});
      }
      if(u.pathname==='/api/wechat')return r.fulfill({json:{appId:'mock',timestamp:1,nonceStr:'local',signature:'mock'}});
      if(u.pathname==='/api/homecoming'&&req.method()==='GET')
        return r.fulfill({json:{ok:true,stats:{total:0,years:[],classes:[],colors:[]}}});
      if(req.method()!=='GET')writes.push(req.method()+' '+u.pathname);
      if(u.pathname.endsWith('.bin'))packs++;
      if(req.method()==='GET'&&/\.(js|webp|jpg|bin|ico|png)$/.test(u.pathname)&&fs.existsSync('dist'+u.pathname))
        return r.fulfill({path:'dist'+u.pathname});
      return r.abort();
    });
    await p.addInitScript(observe,marker);
    const state=()=>p.evaluate(()=>window.probe);
    const mode=()=>p.getAttribute('html','data-start');
    const mark=()=>p.evaluate(k=>sessionStorage.getItem(k),marker);
    const waiting=()=>p.waitForSelector('body[data-intro="waiting"] #enter');
    const play=()=>p.waitForSelector('body[data-ready="1"]',{state:'attached'});
    const shot=async name=>{
      if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+(ios?'wk':'cr')+'-startup-'+name+'.jpg',quality:90});
    };
    const url=schoolBase()+'?book=card&year=2015&group=8&from=singlemessage';
    const invited=async()=>{
      assert.equal(p.url(),url);
      await p.waitForSelector('#returns[open]');
      assert.equal(await p.inputValue('#alYear'),'2015');
      assert.equal(await p.inputValue('#alClass'),'8');
    };
    await p.goto(url);
    await waiting();
    assert.equal(await mode(),'ios');
    assert.equal(await mark(),null);
    const dims=await p.evaluate(()=>{
      const main=document.getElementById('main'), photo=document.getElementById('openingPhoto');
      const backdrop=getComputedStyle(document.getElementById('loading'),'::before');
      return [main.width*main.height, !document.getElementById('frontHaze'),
        getComputedStyle(photo).filter, !backdrop.backgroundImage.includes('url(')];
    });
    assert(dims[0]<490000 && dims[1] && dims[2]==='none' && dims[3],JSON.stringify(dims));
    assert.equal((await state()).draws,0,'no 3D render to prepare the cover');
    assert.equal(visits,0);
    await shot('cover');
    await p.tap('#enter');
    await play();
    await invited();
    const first=await state();
    assert(first.hidePhoto && first.lidsOnly && first.withoutFilters);
    assert.equal(first.firstPhase,'opening');
    assert(first.lidsClosed,'render the 3D scene before the eyelids open');
    assert(first.draws>0);
    assert.equal(first.copies,0,'neither the opening nor the style thumbnail reads back the scene');
    assert(first.openingDraws>0,'first visible frame comes from WebGL');
    assert.equal(first.otherSounds,0);
    assert.equal(first.heard,1);
    assert.equal(await p.locator('#frontHaze').count(),0);
    assert.equal(first.styleSource,'ticketGate');
    assert.equal(JSON.parse(first.snapshot).count,1);
    await shot('card');
    await p.waitForFunction(key=>sessionStorage.getItem(key)===null,marker);
    assert.equal(visits,1);
    console.log('3D reveal without readback, one bell, invite and first entry OK',dims);
    async function interrupt(record) {
      assert(record);
      await p.evaluate(s=>sessionStorage.setItem('pending-test',s),record);
      await p.reload({waitUntil:'domcontentloaded'});
    }
    await interrupt(first.snapshot);
    await waiting();
    assert.equal(await mode(),'safe');
    assert.equal((await state()).draws,0);
    await p.tap('#enter');
    await play();await invited();
    assert.equal((await state()).copies,0);
    const second=(await state()).firstDrawMark;
    assert.equal(JSON.parse(second).count,2);
    const prior=packs;
    await interrupt(second);
    await p.waitForSelector('body[data-ready="tour"]');
    await invited();
    assert.equal(await mode(),'album');
    assert.equal(packs,prior);
    assert.equal((await state()).contexts,0);
    assert.equal((await state()).heard,0);
    await p.tap('#returns .close');
    await p.waitForSelector('#returns',{state:'hidden'});
    await shot('album');
    assert.match(await p.innerText('#again'),/重试/);
    await p.tap('#again');
    await waiting();
    assert.equal(await mode(),'safe');
    await p.tap('#enter');
    await play();await invited();
    await p.tap('#returns .close');
    await p.waitForSelector('#returns',{state:'hidden'});
    assert.equal(visits,1);
    assert.equal(navigations,4);
    console.log('Two interrupted starts, no-GL recovery and explicit 3D retry preserve the invitation');
    // Opening completed or the user deliberately navigated away. The
    // next normal visit must not stay in the interrupted-launch path.
    await p.goto(schoolBase());
    await waiting();
    assert.equal(await mode(),'ios');
    await p.tap('#enter');
    await p.evaluate(()=>{
      window.dispatchEvent(new Event('pagehide'));
      window.dispatchEvent(new Event('pageshow'));
      window.dispatchEvent(new Event('pageshow'));
    });
    await play();
    assert.equal((await state()).heard,1);
    assert.equal(visits,1);
    const scene=await p.evaluate(()=>{
      const canvas=document.querySelector('#main'),gl=canvas.getContext('webgl2');
      const ext=gl.getExtension('WEBGL_lose_context');
      if(!ext)return false;
      window.restoreTest=()=>ext.restoreContext();ext.loseContext();
      return true;
    });
    if(scene){
      await p.waitForSelector('#graphicsHelp:not([hidden])');
      assert.equal(new URL(await p.getAttribute('#graphicsTour','href')).searchParams.get('tour'),'1');
      await p.evaluate(()=>window.restoreTest());
      await p.waitForSelector('#graphicsHelp',{state:'hidden'});
      await p.waitForFunction(()=>!document.getElementById('main').getContext('webgl2').isContextLost());
      await p.tap('#mini');await p.waitForSelector('#atlas[open]');
      await p.tap('#atlas .close');
    }
    assert.equal((await state()).heard,1);
    assert.equal(visits,1);
    await p.goto(schoolBase()+'?spot=gate&life=0');
    await play();
    assert.equal(await p.getAttribute('body','data-intro'),null);
    assert.equal((await state()).heard,0);
    assert.equal((await state()).copies,0);
    await shot('direct');
    // The first render now happens after the opening gesture. A thrown
    // draw must still offer both recovery paths, preserving the invite.
    await p.goto(url);
    await waiting();
    await p.evaluate(()=>{window.probe.failDraw=true;});
    await p.tap('#enter');
    await p.waitForSelector('#bootHelp:not([hidden])');
    assert.equal((await state()).draws,1);
    assert(await p.isHidden('#enter'));
    assert(await p.isVisible('#status'));
    assert.equal(await p.getAttribute('#bootTour','href'),url+'&tour=1');
    await p.tap('#retryBoot');
    await waiting();
    assert.equal(await mode(),'safe');
    assert.equal(p.url(),url);
    console.log('First-frame failure offers album and lighter retry without losing the invitation');
    assert.equal(visits,1);
    assert.deepEqual(errors,[]);
    assert.deepEqual(writes,[]);
    console.log('Clean navigation, page restoration, context fallback, direct entry OK. Extension available:',scene);
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
