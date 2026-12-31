// Exercise GPU and storage interruptions against the built page. All
// requests end at local fixtures, including the intentionally failed write.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { hub, schoolBase } = require('../../src/shared/school-address.cjs');

async function fixture(browser) {
  const context = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 393, height: 774 },
    reducedMotion: 'reduce',
  });
  context.setDefaultTimeout(35000);
  const errors = [], writes = [];
  let allowSave = false;
  await context.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    if (url.origin === hub) {
      if (url.pathname === '/api/homecoming') {
        if (request.method() === 'POST') {
          writes.push(request.postDataJSON());
          return route.fulfill({
            status: allowSave ? 200 : 503,
            json: allowSave ? { ok: true } : { ok: false, error: 'unavailable' },
          });
        }
        const stats = { asOf: Date.now(), total: 0, classes: [], years: [], colors: [] };
        return route.fulfill({ json: { ok: true, stats } });
      }
      if (url.pathname === '/api/visits') return route.fulfill({ status: 503, json: { ok: false } });
      if (request.method() === 'GET') {
        const file = url.pathname === '/yuss121' ? 'dist/yuss121/index.html' : 'dist' + url.pathname;
        if (fs.existsSync(file) && fs.statSync(file).isFile()) return route.fulfill({ path: file });
      }
    }
    errors.push(url.pathname);
    return route.abort();
  });
  async function page() {
    const p = await context.newPage();
    p.on('pageerror', e => errors.push(e.message.slice(0, 140)));
    return p;
  }
  return { page, errors, writes, allow: () => { allowSave = true; }, close: () => context.close() };
}

async function twoTabs(browser) {
  const site = await fixture(browser);
  try {
    const a = await site.page(), b = await site.page();
    async function edit(p, year, group, name, number) {
      await p.goto(schoolBase() + '?tour=1&book=card');
      await p.selectOption('#alYear', year);
      await p.selectOption('#alClass', group);
      await p.fill('#alName', name);
      await p.fill('#alNumber', number);
    }
    const draft = ['2012', '5', '云小朵', '0023'];
    const fields = () => a.evaluate(() =>
      ['alYear', 'alClass', 'alName', 'alNumber'].map(id => document.getElementById(id).value));
    await edit(a, ...draft);
    await edit(b, '2014', '6', '云小树', '0485');
    await a.evaluate(() => {
      window.receiptChanged = new Promise(resolve => {
        window.addEventListener('storage', function check(e) {
          if (e.key !== 'yuss121.return.receipt.1') return;
          window.removeEventListener('storage', check);
          resolve(true);
        });
      });
    });
    await b.tap('#returnSubmit');
    await b.waitForSelector('#returnStatus[data-error="true"]');
    await a.bringToFront();
    await a.waitForFunction(() => window.receiptChanged);
    assert.deepEqual(await fields(), draft);
    site.allow();
    await b.bringToFront();
    await b.tap('#returnSubmit');
    await b.waitForSelector('#returnDone');
    await a.bringToFront();
    await a.waitForSelector('#cancelEdit:visible');
    assert.deepEqual(await fields(), draft);
    assert.match(await a.innerText('#returnStatus'), /草稿/);
    await a.tap('#cancelEdit');
    await a.waitForSelector('#returnDone');
    assert.deepEqual(await fields(), ['2014', '6', '云小树', '']);
    await b.bringToFront();
    await b.tap('#cardLook');
    await b.tap('#figureChoice [value=boy]');
    await b.tap('#framesOptions [value=round]');
    await b.tap('[data-detail=clothes]');
    await b.tap('#wearChoice [value=black]');
    await b.tap('#faceSave');
    await a.bringToFront();
    await a.waitForSelector('#passCanvas[data-figure=boy][data-outfit=black][data-trim=orange]');
    await a.tap('#cardLook');
    assert.equal(await a.getAttribute('#framesOptions [value=round]', 'aria-pressed'), 'true');
    await a.tap('#faceCancel');
    assert.equal(site.writes.length, 2);
    assert.equal(site.writes[0].key, site.writes[1].key);
    assert(!JSON.stringify(site.writes).includes('云小'));
    assert.deepEqual(site.errors, []);
    console.log('Two tabs, failed submission, unsent draft and local portrait passed');
  } finally {
    await site.close();
  }
}

async function restoredGraphics(browser) {
  const site = await fixture(browser);
  try {
    const p = await site.page();
    await p.addInitScript(() => {
      const make = HTMLCanvasElement.prototype.getContext;
      const tests = window.glTests = {};
      HTMLCanvasElement.prototype.getContext = function (name, ...args) {
        const gl = make.call(this, name, ...args);
        if (gl && name === 'webgl2') {
          const ext = gl.getExtension('WEBGL_lose_context');
          if (ext) tests[this.id || 'portrait'] = { canvas: this, ext };
        }
        return gl;
      };
    });
    const restart = async (id, action) => {
      await p.evaluate(([id, action]) => new Promise(resolve => {
        const { canvas, ext } = window.glTests[id];
        const event = action === 'lose' ? 'webglcontextlost' : 'webglcontextrestored';
        canvas.addEventListener(event, () => resolve(true), { once: true });
        ext[action + 'Context']();
      }), [id, action]);
      await p.waitForTimeout(action === 'lose' ? 175 : 750);
    };
    await p.goto(schoolBase() + '?view=-39.6,-75.86,1.536,1.571,-0.092&life=0&time=day');
    await p.waitForSelector('body[data-ready="1"]');
    if (!await p.evaluate(() => !!window.glTests.main)) {
      console.log('Context interruption simulation unavailable');
      return;
    }
    const reflection = async () => {
      // Compare the mirror, excluding the HUD and the temporary notice.
      const png = await p.screenshot({ clip: {x: 62, y: 303, width: 270, height: 162} });
      return p.evaluate(async bytes => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + bytes;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        return Array.from(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
      }, png.toString('base64'));
    };
    await p.waitForTimeout(960);
    const first = await reflection();
    await restart('main', 'lose');
    await restart('main', 'restore');
    const second = await reflection();
    const difference = first.reduce((s, v, i) => s + Math.abs(v - second[i]), 0);
    assert(difference / first.length < 3, 'the stationary mirror should recover before moving');
    await p.touchscreen.tap(196, 400);
    await p.waitForSelector('#faceOptions');
    if (await p.evaluate(() => !!window.glTests.portrait)) {
      await p.tap('[data-detail=clothes]');
      await restart('portrait', 'lose');
      assert(await p.isHidden('#coatSpin'));
      await p.tap('#wearChoice [value=black]');
      await restart('portrait', 'restore');
      await p.waitForSelector('#coatSpin:visible');
      assert.equal(await p.getAttribute('#coatCanvas', 'data-outfit'), 'black');
      await p.tap('#faceSave');
      await p.tap('#returnBook');
      await p.waitForSelector('#passCanvas[data-outfit=black][data-avatar="3d"]');
    }
    assert.deepEqual(site.errors, []);
    assert.equal(site.writes.length, 0);
    console.log('Stationary mirror and avatar context recovery passed');
  } finally {
    await site.close();
  }
}
(async () => {
  const browser = process.argv.includes('--webkit') ? await webkit.launch() :
    await chromium.launch({channel: 'chrome', args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']});
  try {
    await twoTabs(browser);
    await restoredGraphics(browser);
  } finally {
    await browser.close();
  }
})().catch(e => {console.error(e.stack);process.exitCode = 1;});
