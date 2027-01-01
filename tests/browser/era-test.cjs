// Change the playing surface in the live 3D view, without remote services.
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');
const wk = process.argv.includes('--webkit');
(async () => {
  const browser = wk
    ? await webkit.launch()
    : await chromium.launch({
        channel: 'chrome',
        headless: true,
        args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
      });
  const base = pathToFileURL(path.resolve('offline/云大附中-2012.html')).href;
  try {
    const errors = [];
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 402, height: 776 },
      reducedMotion: 'reduce',
    });
    await p.context().setOffline(true);
    p.on('pageerror', (e) => errors.push(String(e)));
    p.setDefaultTimeout(30000);
    const shot = async (name) => {
      if (!process.env.SHOTS) return;
      await p.waitForTimeout(190);
      fs.mkdirSync(process.env.SHOTS, { recursive: true });
      await p.screenshot({
        path: path.join(process.env.SHOTS, (wk ? 'wk-' : 'ch-') + name + '.jpg'),
        quality: 94,
      });
    };
    const go = async (q) => {
      await p.goto(base + '?' + q);
      await p.waitForSelector('body[data-ready="1"]');
      await p.waitForTimeout(520);
    };
    const tap = (s) => p.tap(s);
    await go('view=-17.962,-76.3,17.8,-3.079,-0.395&life=0&event=0');
    assert.equal(await p.getAttribute('body', 'data-court'), 'concrete');
    for (const [width, height] of [
      [402, 776],
      [320, 568],
      [844, 390],
      [568, 320],
      [1024, 768],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(350);
      const change = p.locator('#courtEra');
      assert(await change.isVisible(), 'surface switch unavailable at ' + width);
      const failures = await p.evaluate(() => {
        const hit = document.getElementById('courtEra'),
          r = hit.getBoundingClientRect(),
          bad = [];
        if (
          r.top < 0 ||
          r.right > innerWidth + 0.5 ||
          r.bottom > innerHeight ||
          r.left < 0 ||
          hit.scrollWidth > hit.clientWidth + 1
        )
          bad.push('outside');
        for (const el of document.querySelectorAll(
          '#mini,#skyControls,#brand,.eraPicker,.doorNav,#classActions,#parkingNav,#washroomNav,#style,#sendNote,#move,#airTouch,#jumpKey,#keys,#pace',
        )) {
          if (!el.getClientRects().length) continue;
          const b = el.getBoundingClientRect();
          if (
            Math.min(r.right, b.right) - Math.max(r.left, b.left) > 1 &&
            Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 1
          )
            bad.push(el.id || el.className);
        }
        return bad;
      });
      await shot('old-' + width);
      if (failures.length) errors.push([width, ...failures]);
      await tap('#courtEra');
      assert.equal(await p.getAttribute('body', 'data-court'), '2016');
      await shot('new-' + width);
      await tap('#fest');
      assert.equal(await p.getAttribute('body', 'data-court'), '2016');
      await tap('#plain');
      await tap('#courtEra');
      assert.equal(await p.getAttribute('body', 'data-court'), 'concrete');
    }
    await p.setViewportSize({ width: 390, height: 780 });
    await go('view=-21.049,-66.535,0.43,0,0&court=2016&event=0');
    await tap('#courtEra');
    assert.equal(await p.getAttribute('body', 'data-court'), 'concrete');
    await shot('restore-near-pit');
    await tap('#courtEra');
    await go('spot=court');
    assert.equal(await p.getAttribute('body', 'data-court'), '2016');
    await tap('#help');
    await p.waitForSelector('#about[open]');
    await shot('settings');
    await tap('#concreteCourt');
    assert.doesNotMatch(await p.locator('#guide').textContent(), /换桌|换木桌|Seat \/ Desk/);
    assert.equal(await p.innerText('#authorNote summary'),'写在后面');
    await tap('#authorNote summary');
    const readme=fs.readFileSync('README.md','utf8');
    const intro=readme.split('## 写在前面')[1].split('\n## ')[0].trim().split(/\n\n+/);
    const paragraphs=await p.locator('#authorNote p').allTextContents();
    assert.deepEqual(paragraphs.slice(0,-2),intro);
    assert.match(paragraphs.at(-2),/直接反馈/);
    assert.match(paragraphs.at(-1),/一起当贡献者/);
    assert.equal(await p.getAttribute('#authorNote a[href^="mailto:"]','href'),'mailto:yuchen@gamewithace.com');
    assert.match(intro[0], /我是云大附中 2012 届校友/);
    assert.match(intro.join(''), /Yanchen 和我.*很多人/);
    assert(!intro.join('').includes('既然是做游戏的'));
    assert.equal(await p.innerText('#authorFeedback'),'直接反馈');
    const repoLink=p.locator('#authorNote p:last-child a');
    assert.equal(await repoLink.innerText(),'GitHub');
    assert.equal(await repoLink.getAttribute('href'),'https://github.com/OGisacat/back-to-campus');
    await repoLink.scrollIntoViewIfNeeded();
    await shot('author');
    const originalURL = p.url();
    await tap('#authorFeedback');
    await p.waitForSelector('#feedback[open]');
    assert(!(await p.locator('#about').isVisible()));
    assert.equal(p.url(),originalURL);
    await tap('#feedback [data-close]');
    assert.equal(await p.getAttribute('body', 'data-court'), 'concrete');
    await go('view=0.15,65.58,1.748,-0.984,-0.054&court=concrete');
    assert.equal(await p.getAttribute('body','data-motto-bank'),'hidden');
    await tap('#courtEra');
    assert.equal(await p.getAttribute('body','data-motto-bank'),'visible');
    await shot('motto');
    await tap('#fest');
    assert.equal(await p.getAttribute('body','data-motto-bank'),'visible');
    await tap('#plain');
    await tap('#courtEra');
    assert.equal(await p.getAttribute('body','data-motto-bank'),'hidden');
    await go('class=324&door');
    await tap('#findClass');
    await tap('#roomPlan summary');
    assert.equal(await p.innerText('#chosenClass'), '初三（24）班');
    assert.equal(await p.locator('#roomSketch [data-sketch]').count(), 6);
    assert.equal(await p.getAttribute('[data-sketch="mn-506"]', 'aria-pressed'), 'true');
    // On the north-facing plan the first classroom touches office B.
    // The corner path lies below them. Office A stays on the west side.
    const officePlan=await p.locator('#roomSketch').evaluate(el=>{
      const bounds=q=>el.querySelector(q).getBoundingClientRect();
      const one=bounds('[data-office="1"]'), two=bounds('[data-office="2"]');
      const first=bounds('[data-sketch="mn-504"]'), turn=bounds('[data-corner="5"]');
      const gap=parseFloat(getComputedStyle(el).columnGap);
      return Math.abs(two.left-one.left)<1 && Math.abs(two.top-first.top)<1 &&
        Math.abs(first.left-two.right-gap)<1 && turn.top>=two.bottom && turn.bottom<=one.top;
    });
    assert(officePlan,'Office B must adjoin the first classroom above the turn');
    const normal=p.viewportSize();
    for(const [width,height] of [[320,568],[390,780],[768,812]]){
      await p.setViewportSize({width,height});
      const valid=await p.locator('#roomSketch').evaluate(el=>{
        const row=[...el.querySelectorAll('[data-sketch^="mn-"]')];
        const stairs=[...el.querySelectorAll('.floorStair')].find(b=>b.textContent==='2梯');
        const wc=el.querySelector('[data-facility="mn"]');
        const boxes=[...row,stairs,wc].map(b=>b.getBoundingClientRect());
        const gap=parseFloat(getComputedStyle(el).columnGap);
        return row.length===3 && wc.textContent==='卫生间' &&
          Math.abs(boxes[1].width-boxes[2].width)<1 &&
          Math.abs(boxes[0].width/boxes[1].width-1.1)<.02 &&
          boxes.every((b,i)=>Math.abs(b.top-boxes[0].top)<1 &&
            (!i||Math.abs(b.left-boxes[i-1].right-gap)<1)) &&
          [...el.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1);
      });
      assert(valid,'Min classroom proportions, stair and restroom labels at '+width);
    }
    await p.setViewportSize(normal);
    await shot('plan-24');
    const tourSelector='#roomSketch [data-minfloor="5"]';
    assert.equal(await p.locator('#roomSketch [data-office]').count(),2);
    assert.equal(await p.locator('#roomSketch [data-foyer]').count(),1);
    assert.deepEqual(await p.locator('#roomSketch [data-lift]').evaluateAll(
      els => els.map(el => [el.dataset.car,el.dataset.lift])),[['1','5'],['2','5']]);
    await tap(tourSelector);
    await p.waitForSelector('body[data-walk="minfloor"]');
    await p.waitForFunction(()=>document.querySelector('#walkPhase').textContent.includes('5F'));
    await shot('west-start');
    await tap('#quitWalk');
    await go('walk=minfloor&floor=4');
    await p.waitForSelector('body[data-walk="minfloor"]');
    assert.match(await p.innerText('#walkPhase'),/4F/);
    await tap('#quitWalk');
    await go('class=324&court=concrete');
    for(const [width,height] of [[320,568],[375,667],[390,780]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const clear=await p.evaluate(()=>{
        const actions=document.querySelector('#classActions');
        const occupied=['mini','courtEra'].map(id=>document.getElementById(id))
          .filter(el=>!el.hidden).map(el=>el.getBoundingClientRect());
        return [...actions.querySelectorAll('button')].every(b=>{
          const r=b.getBoundingClientRect();
          return r.width>0 && r.left>=0 && r.right<=innerWidth && b.scrollWidth<=b.clientWidth+1 &&
            occupied.every(edge=>r.right+2<edge.left || r.top>=edge.bottom || r.bottom<=edge.top);
        });
      });
      assert(clear,'Class controls overlap the map at '+width);
    }
    assert(await p.isVisible('#courtEra'));
    await tap('#seatChoice');
    assert.equal(await p.locator('#seatPlan button').count(),64);
    await tap('[data-seat="8-8"]');
    await tap('#courtEra');
    await tap('#seatChoice');
    assert.equal(await p.locator('#seatPlan button').count(),60);
    assert.equal(await p.getAttribute('[data-seat="6-8"]','aria-pressed'),'true');
    await tap('[data-seat="6-10"]');
    await tap('#courtEra');
    await tap('#seatChoice');
    assert.equal(await p.getAttribute('[data-seat="8-8"]','aria-pressed'),'true');
    await tap('#seatPanel .close');
    await tap('#sit');
    await shot('last-grade');
    await tap('#floors');
    await p.selectOption('#wingList', 'mn');
    await tap('#levels button:nth-child(3)');
    await shot('mn-3F');
    await tap('#landingList button:has-text("短廊")');
    await shot('open-link');
    await tap('#floors');
    await p.selectOption('#wingList', 'mw');
    await tap('#levels button:nth-child(3)');
    assert.equal(await p.locator('#landingList button[data-office]').count(),2);
    await tap('#landingList [data-office="1"]');
    await p.waitForFunction(()=>document.querySelector('#here').textContent.includes('办公室'));
    await shot('office');
    await tap('#floors');
    await p.selectOption('#wingList', 'mw');
    await tap('#levels button:nth-child(3)');
    await tap('#landingList [data-facility="mw"]');
    await shot('west-wc');
    await tap('#floors');
    await p.selectOption('#wingList','mw');
    await tap('#levels button:nth-child(1)');
    assert.equal(await p.locator('#landingList [data-west-ramp]').count(),1);
    assert.equal(await p.locator('#landingList [data-north-ramp]').count(),1);
    assert.equal(await p.locator('#landingList [data-stair]').count(),3);
    await tap('#landingList [data-step-free]');
    await p.waitForFunction(()=>document.querySelector('#here').textContent.includes('无障碍通道'));
    assert(await p.isHidden('#parkingNav'));
    await shot('accessible');
    await tap('#floors');
    await p.selectOption('#wingList','mn');
    await tap('#levels button:nth-child(3)');
    await tap('#landingList [data-office="2"]');
    await p.waitForFunction(()=>document.querySelector('#here').textContent.includes('办公室（二）'));
    await shot('staff');
    await tap('#floors');
    await p.selectOption('#wingList','yn');
    await tap('#levels button:nth-child(4)');
    await tap('#landingList button:has-text("蓝玻璃转角")');
    await shot('blue');
    assert.deepEqual(errors, []);
    console.log(
      'Six layouts, court swap, tree recovery, persistence, five-floor classroom, link, office and west WC OK.',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
