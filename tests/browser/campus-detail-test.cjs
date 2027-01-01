// Exercise real pointer and keyboard input on the offline, production build.
// No picture uploads, check-ins or simulated network access.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const pageURL=pathToFileURL(path.resolve('offline/云大附中-2012.html')).href;
const ios=process.argv.includes('--webkit');

async function exercise(browser, mobile) {
  const p=await browser.newPage({
    viewport:mobile?{width:390,height:755}:{width:1350,height:816},
    hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'
  });
  p.setDefaultTimeout(30000);
  await p.context().setOffline(true);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const shot=async id=>{
    if(!process.env.SHOTS)return;
    await p.waitForTimeout(260);
    fs.mkdirSync(process.env.SHOTS,{recursive:true});
    await p.screenshot({path:path.join(process.env.SHOTS,
      [ios?'wk':'ch',mobile?'mobile':'pc',id].join('-')+'.jpg'),quality:95});
  };
  const press=s=>mobile?p.tap(s):p.click(s);
  const go=async q=>{
    await p.goto(pageURL+'?'+q);
    await p.waitForSelector('body[data-ready="1"]');
    await p.waitForTimeout(650);
  };
  const here=async s=>p.waitForFunction(t=>document.getElementById('here').textContent.includes(t),s,{timeout:6500});
  const poke=(x,y)=>mobile?p.touchscreen.tap(x,y):p.mouse.click(x,y);
  // Confirm that a touch on the actual mesh, not the HUD, opens the
  // matching room and that the magnified panel fits even a short screen.
  const inspect=async (grade,number,room,display=false)=>{
    const {width:w,height:h}=p.viewportSize();
    const fov=Math.max(57,Math.min(82,57+Math.max(0,1.34-w/h)*25.8));
    const pixels=h*.5/Math.tan(fov*Math.PI/360);
    const dx=-1.234-.82, z=2.515-.213, dy=(display?1.43:2.441)-1.698;
    const yaw=-.495,pitch=.221;
    const d=dx*Math.sin(yaw)+z*Math.cos(yaw);
    const v=d*Math.cos(pitch)+dy*Math.sin(pitch);
    const x=w/2+(dx*Math.cos(yaw)-z*Math.sin(yaw))*pixels/v;
    const y=h/2-(dy*Math.cos(pitch)-d*Math.sin(pitch))*pixels/v;
    if (mobile && !display) {
      const edge=-.471;
      const margin=w/2 + ((dx+edge)*Math.cos(yaw)-z*Math.sin(yaw))*pixels/(v+edge*Math.sin(yaw)*Math.cos(pitch));
      assert(margin>=0,'the signed classroom entrance must show the full plaque');
    }
    assert.equal(await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[x,y]),'main');
    await poke(x,y);
    await p.waitForSelector('#plaquePanel[open]',{timeout:4500});
    assert.equal(await p.getAttribute('#plaqueArt','aria-label'),grade+'年级（'+number+'）班');
    assert.match(await p.innerText('#plaqueRoom'),new RegExp(room+' 室'));
    assert(await p.evaluate(()=>{
      const el=document.getElementById('plaquePanel'),r=el.getBoundingClientRect();
      return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&el.scrollWidth<=el.clientWidth+1;
    }));
  };
  try {
    await go('class=312&door');
    await here('初三（12）班');
    await shot('door-312');
    await inspect('初三',12,306);
    await shot('large-312');
    await press('#plaquePanel [data-close]');
    await p.waitForTimeout(340);
    await inspect('初三',12,306,true);
    await press('#plaqueEnter');
    await p.waitForSelector('#sit:visible');
    await here('初三（12）班');
    await go('class=104&door');
    await here('初一（4）班');
    await shot('door-104');
    if(mobile)await p.setViewportSize({width:320,height:689});
    await p.waitForTimeout(340);
    await inspect('初一',4,204);
    await shot('large-104');
    await press('#plaquePanel [data-close]');
    if(mobile)await p.setViewportSize({width:390,height:755});
    await go('class=304&door');
    await here('初三（4）班');
    await shot('north-4-door');
    await inspect('初三',4,204);
    await press('#plaqueEnter');
    await p.waitForSelector('#sit:visible');
    await here('初三（4）班');
    await shot('north-4');
    await go('spot=minhall');
    await p.waitForSelector('#liftAction:visible');
    await shot('lift-landing');
    const {width,height}=p.viewportSize();
    await poke(width*.5, height*.54);
    await p.waitForSelector('#liftPanel[open]',{timeout:3800});
    await shot('lift-panel');
    assert.deepEqual(await p.locator('#liftKeys small').allTextContents(),
      ['19–24 班','自习室','7–12 班','13–18 班','本层','1–6 班']);
    assert.equal(await p.locator('#liftKeys button').count(),6);
    assert.equal(await p.locator('#liftKeys button:disabled').getAttribute('data-floor'),'1');
    await press('#liftPanel [data-close]');
    if (mobile) await p.setViewportSize({width:320,height:575});
    let current=1;
    for (const n of [3,6,2,4,5,1]) {
      if(!mobile && n===6)await p.keyboard.press('Enter');
      else await press('#liftAction');
      await p.waitForSelector('#liftPanel[open]');
      assert.equal(await p.innerText('#liftCurrent'),'当前在 '+current+' 楼');
      assert.equal(await p.locator('#liftKeys button:disabled').getAttribute('data-floor'),String(current));
      assert(await p.evaluate(()=>{
        const panel=document.querySelector('#liftPanel'), r=panel.getBoundingClientRect();
        return r.top>=0&&r.bottom<=innerHeight+1&&panel.scrollWidth<=panel.clientWidth;
      }));
      if(!mobile && n===6)await p.keyboard.press(String(n));
      else await press('#liftKeys [data-floor="'+n+'"]');
      await p.waitForSelector('#liftPanel[open]',{state:'hidden'});
      await p.waitForFunction(i=>document.querySelector('#here').textContent.includes(i+'F'),n,{timeout:4600});
      await p.waitForSelector('#liftAction:visible');
      await p.waitForFunction(n=>document.querySelector('#liftAction span').textContent===n+' 楼 · 选楼层',n);
      if(n===6 || n===1)await shot('lift-'+n);
      current=n;
    }
    if(mobile)await p.setViewportSize({width,height});
    await p.keyboard.down('w');
    await p.waitForFunction(()=>document.querySelector('#liftAction').hidden,null,{timeout:5700});
    await p.keyboard.up('w');
    await press('#mini');
    await p.fill('#query','电梯');
    await press('#places [data-id=minhall]');
    await p.waitForSelector('#atlas[open]',{state:'hidden'});
    await here('敏苑');
    await p.waitForSelector('#liftAction:visible');
    // Stand in the aisle beyond the mirror. Tap the visible inner leaf
    // of each lift and verify that the same car arrives upstairs.
    const liftAisle='view=-37.44,-77.2,1.54,0,0&life=0';
    await go(liftAisle);
    const angle=Math.max(57,Math.min(82,57+Math.max(0,1.34-width/height)*25.8));
    const scale=height*.5/Math.tan(angle*Math.PI/360);
    for(const [side,name] of [[-1,'左'],[1,'右']]){
      await poke(width*.5+side*.69*scale/2.17,height*.54);
      await p.waitForSelector('#liftPanel[open]');
      assert.match(await p.innerText('#liftTitle'),new RegExp(name+'侧电梯'));
      await press('#liftKeys [data-floor="3"]');
      await here('3F');
      await press('#liftAction');
      assert.match(await p.innerText('#liftTitle'),new RegExp(name+'侧电梯'));
      await press('#liftPanel [data-close]');
      if(side<0)await go(liftAisle);
    }
    // The visible part of the freestanding glass at the right of the
    // entrance is tappable. The centre of the lift is still a lift.
    await go('spot=minhall');
    await poke(width*.9,height*.5);
    await p.waitForSelector('#returns[open] #faceOptions');
    await press('#returns .close');
    await go('spot=mirror');
    await shot('mirror-approach');
    await poke(width*.5,height*.5);
    await p.waitForSelector('#returns[open] #faceOptions');
    await press('#returns .close');
    if(mobile){
      // From the white columns the glass used to disappear, leaving
      // only the dark backboard. Sample the visible strip left of the jamb.
      await go('view=-41.208,-70.136,.851,.621,.059&life=0');
      await shot('mirror-porch');
      const crop=await p.screenshot({clip:{x:196,y:349,width:19,height:60}});
      const light=await p.evaluate(async src=>{
        const img=new Image();
        img.src=src;
        await img.decode();
        const canvas=document.createElement('canvas');
        canvas.width=img.width;canvas.height=img.height;
        const g=canvas.getContext('2d');
        g.drawImage(img,0,0);
        const data=g.getImageData(0,0,img.width,img.height).data;
        let total=0;
        for(let i=0;i<data.length;i+=4) total+=data[i+1];
        return total/(data.length/4);
      },'data:image/png;base64,'+crop.toString('base64'));
      assert(light>95,'mirror dark from porch: '+light);
      await poke(width*.515,height*.5);
      await p.waitForSelector('#returns[open] #faceOptions');
      await press('#returns .close');
    }
    const mirror='view=-39.6,-75.86,1.536,1.571,-0.092&life=0';
    await go(mirror);
    await shot('mirror');
    await poke(width*.5,height*.55);
    await p.waitForSelector('#returns[open] #faceOptions');
    await press('#figureChoice [value=boy]');
    await press('#framesOptions [value=round]');
    await press('[data-detail=clothes]');
    await press('#wearChoice [value=yellow]');
    await shot('full-length');
    await press('#faceSave');
    await p.waitForSelector('#returns',{state:'hidden'});
    assert.equal(new URL(p.url()).search,'?'+mirror);
    await shot('mirror-saved');
    await press('#returnBook');
    await p.waitForSelector('#passCanvas');
    assert.equal(await p.getAttribute('#passCanvas','data-figure'),'boy');
    assert.equal(await p.getAttribute('#passCanvas','data-outfit'),'yellow');
    await press('#returns .close');
    await go(mirror);
    if(mobile)await poke(width*.5,height*.55);
    else {await p.locator('#main').focus();await p.keyboard.press('Enter');}
    await p.waitForSelector('#returns[open] #faceOptions');
    assert.equal(await p.getAttribute('#figureChoice [value=boy]','aria-pressed'),'true');
    assert.equal(await p.getAttribute('#framesOptions [value=round]','aria-pressed'),'true');
    await press('#faceCancel');
    await go('spot=qinxue');
    await here('两层小楼');
    await press('#mini');
    await p.fill('#query','勤学楼');
    assert.equal(await p.locator('#places [data-id=qinxue]').count(),0);
    await press('#atlas .close');
    await go('spot=eastupper');
    await here('二楼');
    await go('spot=eastgate');
    await here('东门');
    await shot('eastgate');
    await press('#mini');
    await p.fill('#query','东门');
    assert.equal(await p.locator('#places [data-id=eastgate]').count(),1);
    await shot('east-map');
    await press('#places [data-id=eastgate]');
    await p.waitForSelector('#atlas[open]',{state:'hidden'});
    await here('东门');
    await go('spot=playball&event=1&time=night&life=1');
    const visibility=async (value,off)=>{
      assert.equal(await p.getAttribute('#friends','aria-pressed'),String(value));
      assert.equal(await p.isDisabled('#friends'),off);
    };
    await visibility(false,true);
    await shot('late');
    await p.keyboard.press('u');
    await visibility(false,true);
    await press('#help');
    assert.equal(await p.locator('#friends span').innerText(),'夜间空景');
    await shot('late-help');
    await press('#about .close');
    await press('#day');
    await visibility(true,false);
    await shot('day');
    await press('#help');await press('#friends');await press('#about .close');
    await visibility(false,false);
    await press('#day');
    await visibility(false,false);
    await press('#day');
    await visibility(false,true);
    await press('#mini');await p.fill('#query','课间打球');
    await press('#places [data-id=playball]');
    await p.waitForTimeout(650);
    await visibility(false,true);
    await press('#day');
    await visibility(false,false);
    await go('spot=uniform&time=night&life=0');
    await visibility(false,true);
    await press('#day');await visibility(false,false);
    await p.goto(pageURL+'?tour&spot=eastgate');
    await p.waitForSelector('body[data-ready="tour"]');
    await p.waitForFunction(()=>document.getElementById('scenePhoto')?.naturalWidth===1280);
    assert.match(await p.getAttribute('#scenePhoto','alt'),/东门/);
    assert.deepEqual(errors,[]);
    console.log(mobile?'Phone':'Desktop','plaque, doorway, both lifts, six floors, staff lane, night, gallery and day preference passed');
  }finally{await p.close()}
}
(async()=>{
  const b=ios?await webkit.launch():await chromium.launch({channel:'chrome',headless:true,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{if(!ios)await exercise(b,false);await exercise(b,true)}finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
