// Genuine input against the compiled site. Block all upstream requests:
// ranking loads, registration, visits and SDK handshakes never reach production.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const esbuild = require('esbuild');
const path = require('node:path'),
  fs = require('node:fs');
const { hub, schoolBase } = require('../../src/shared/school-address.cjs');
const example = {
  visits: 12368, sessions: 21044, total: 87,
  classes: [
    { year: 2008, classNo: 5, count: 21 },
    { year: 2012, classNo: 16, count: 28 },
  ],
  years: [
    { year: 2012, count: 43 },
    { year: 2015, count: 27 },
  ],
  colors: [
    { trim: 'blue', count: 13 },
    { trim: 'orange', count: 34 },
  ],
};
const dir = process.env.SHOTS;
const wk = process.argv.includes('--webkit');
async function checkSummary(browser) {
  const p = await browser.newPage();
  try {
    const built = esbuild.buildSync({
      stdin: {
        contents: "import {rollSummary,fieldRoll} from '../../src/alumni/field-roll.js'; window.describe=rollSummary;window.makeWall=fieldRoll",
        resolveDir: __dirname,
      },
      bundle: true,
      write: false,
    });
    await p.addScriptTag({ content: built.outputFiles[0].text });
    const results = await p.evaluate(() => [
      describe(null), describe({ total: 0 }), describe({ total: 12368, sessions: 70000 }),
      describe({ number: 15, total: 12368, name: 'PRIVATE', classes: [] }),
      describe({ number: 30, total: 29 }),
    ]);
    assert.deepEqual(results, [null, null, { count: '12,368', included: false },
      { count: '12,368', included: true }, { count: '29', included: false }]);
    // Leave this scene open over both local midnights. The same count
    // survives each repaint and the board needs no extra network read.
    const frames=await p.evaluate(()=>{
      const original=Date.now;
      const text=[];
      const fill=CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText=function(s,...args){
        text.push(s); return fill.call(this,s,...args);
      };
      try{
        let now=Date.parse('2027-04-19T23:59:59+08:00');
        Date.now=()=>now;
        const wall=makeWall({walls:[]},{x:0,y:0,z:0},3.2,1.6);
        wall.update({number:16,total:12368});
        const out=[text.slice()];text.length=0;
        for (const day of [20,20,21]){
          now=Date.parse('2027-04-'+day+'T00:00:01+08:00');
          wall.refreshDay();out.push(text.slice());text.length=0;
        }
        return out;
      } finally {Date.now=original;CanvasRenderingContext2D.prototype.fillText=fill}
    });
    assert(frames[0].includes('提前回来，为母校庆生。'));
    assert(frames[1].includes('今天在这里，为母校庆生。')&&frames[1].includes('12,368'));
    assert.deepEqual(frames[2],[]);
    assert(frames[3].includes('回到这里，重走放学路。')&&frames[3].includes('12,368'));
  } finally {
    await p.close();
  }
}
async function check(b, mobile) {
  const width = mobile ? 402 : 1344,
    height = mobile ? 776 : 796;
  const p = await b.newPage({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(22000);
  // Check during the opacity transition, before the delayed hidden attribute.
  await p.addInitScript(() => {
    localStorage.setItem('yuss121.entrance.v1', JSON.stringify({
      id: 'a'.repeat(32), number: 16, total: 100, sessions: 202, entered: Date.now()
    }));
    const watch = new MutationObserver(() => {
      if (document.body?.dataset.ready !== '1') return;
      watch.disconnect();
      window.firstFrameTarget = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.id || 'overlay';
    });
    watch.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-ready'] });
  });
  let loads = 0;
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', (r) => {
    const q = r.request(),
      u = new URL(q.url());
    if (u.protocol === 'blob:' || u.protocol === 'data:') return r.continue();
    if (u.origin !== hub) return r.abort();
    if (u.pathname === '/api/homecoming' && q.method() === 'GET') {
      loads++;
      return r.fulfill({ json: { ok: true, stats: { ...example, asOf: Date.now() } } });
    }
    if (u.pathname === '/api/visits') return r.fulfill({ status: 503, json: { ok: false } });
    if (q.method() !== 'GET') return r.abort();
    if (q.resourceType() === 'document') return r.fulfill({ path: 'dist/yuss121/index.html' });
    if (fs.existsSync('dist' + u.pathname)) return r.fulfill({ path: 'dist' + u.pathname });
    return r.abort();
  });
  const take = async (id) => {
    if (!dir) return;
    fs.mkdirSync(dir, { recursive: true });
    await p.screenshot({
      path: path.join(dir, 'field-roll-' + (mobile ? 'mobile' : 'desktop') + '-' + id + '.jpg'),
      quality: 95,
    });
  };
  const url =
    schoolBase() +
    '?view=' +
    [-3.412, mobile ? -23.15 : -25.9, 1.69, 0, -0.022].join(',') +
    '&life=0&event=0';
  try {
    await p.goto(url);
    await p.waitForSelector('body[data-ready="1"]');
    assert.equal(await p.evaluate(() => window.firstFrameTarget), 'main', 'opening layer intercepted the scene');
    const cue=p.locator('#notice.arrivalTip.show button');
    assert.equal(await cue.count(),0);
    await p.waitForFunction(() => document.getElementById('rollCount')?.textContent === '87');
    await p.waitForTimeout(570);
    const glow = () => p.locator('#rankDoor').evaluate(el=>{
      const css=getComputedStyle(el,'::after');
      return [css.animationName,css.animationDelay];
    });
    assert.equal((await glow())[0],'none');
    await p.emulateMedia({reducedMotion:'no-preference'});
    assert.deepEqual(await glow(),['rollGlint','36s']);
    await take('wall');
    const click = (x, y) => (mobile ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
    const board = p.locator('#returns[open] #boardPane:not([hidden])');
    async function verifyOpen() {
      await board.waitFor({ state: 'visible', timeout: 4800 });
      assert.match(await board.innerText(), /87/);
      assert.equal(await p.locator('#returnTabs [data-tab="board"]').getAttribute('aria-pressed'), 'true');
      assert.equal(await p.evaluate(() => !!document.pointerLockElement), false);
      await take('inside');
      await p.click('#returns [data-close]');
      await board.waitFor({ state: 'hidden' });
    }
    const x = width * 0.5,
      y = height * 0.5;
    await click(x, height * 0.315);
    assert.equal(await board.count(), 0);
    if (!mobile) {
      await p.mouse.move(x, y);
      assert.equal(await p.locator('#main').evaluate((el) => getComputedStyle(el).cursor), 'pointer');
      await p.mouse.down();
      await p.mouse.move(x + 36, y, { steps: 4 });
      await p.mouse.move(x, y, { steps: 4 });
      await p.mouse.up();
      assert.equal(await board.count(), 0);
    }
    await click(x, y);
    await verifyOpen();
    assert.equal((await glow())[0],'none');
    await click(width * (mobile ? 0.275 : 0.36), height * (mobile ? 0.548 : 0.603));
    await verifyOpen();
    if (!mobile) {
      await p.locator('#main').focus();
      await p.keyboard.press('Enter');
      await verifyOpen();
    }
    assert.equal(loads, 1);
    await p.click('#day');
    await p.click('#day');
    await p.waitForTimeout(800);
    await take('night');
    await click(x, y);
    await verifyOpen();
    assert.equal(loads, 1);
    const visitCourt=async()=>{
      await p.click('#mini');
      await p.click('#places [data-id="court"]');
      await p.waitForSelector('#atlas',{state:'hidden'});
      await p.waitForFunction(()=>document.getElementById('here').textContent.includes('初三院子'));
    };
    // Reading the wall, the toolbar or the board tab all count as seen.
    await visitCourt();
    await p.waitForTimeout(2280);
    assert.equal(await cue.count(),0,'a visitor who read the wall should not be prompted');
    assert.equal(await p.getAttribute('#rankDoor','data-seen'),'1');
    await p.evaluate(()=>sessionStorage.removeItem('yuss121.roll.viewed'));
    // Approach from the lane at the top of the steps. During startup, no
    // invite or modal. A direct visit to the yard must also start quietly.
    await p.goto(schoolBase()+'?view=-1.023,-40.98,1.69,0,-.111&life=0');
    await p.waitForSelector('body[data-ready="1"]');
    await p.waitForTimeout(665);
    assert.equal(await cue.count(),0);
    await p.keyboard.down('w');
    try{await cue.waitFor({state:'visible',timeout:12000})}finally{await p.keyboard.up('w')}
    assert.match(await cue.innerText(),/查看返校榜/);
    assert.equal(await board.count(),0);
    await take('court');
    await cue.click();await verifyOpen();
    await p.reload();await p.waitForSelector('body[data-ready="1"]');
    assert.equal(await p.getAttribute('#rankDoor','data-seen'),'1');
    await visitCourt();await p.waitForTimeout(2400);
    assert.equal(await cue.count(),0);
    await p.evaluate(()=>sessionStorage.removeItem('yuss121.roll.viewed'));
    await p.goto(schoolBase()+'?spot=court&life=0');
    await p.waitForSelector('body[data-ready="1"]');
    await p.waitForTimeout(930);
    assert.equal(await cue.count(),0);
    await p.goto(url);await p.waitForSelector('body[data-ready="1"]');await visitCourt();
    await cue.waitFor({state:'visible',timeout:6800});
    await p.click('#rankDoor');await verifyOpen();
    assert.equal(await cue.count(),0);
    assert.deepEqual(errors, []);
    console.log(mobile ? 'Touch' : 'Mouse & keyboard', 'day/night wall, no misfires, repeat reads', loads);
  } finally {
    await p.close();
  }
}
(async () => {
  const browser = wk
    ? await webkit.launch({ headless: true })
    : await chromium.launch({
        channel: 'chrome',
        headless: true,
        args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
      });
  try {
    await checkSummary(browser);
    await check(browser, true);
    if (!wk) await check(browser, false);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
