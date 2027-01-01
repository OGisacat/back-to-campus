// Exercise the browser's critical loading path without a public request.
const { chromium, webkit } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const { hub, schoolBase } = require('../../src/shared/school-address.cjs');
const prefix = '/yuss121/assets/';
const site = 'dist/yuss121/index.html';
const html = fs.readFileSync(site, 'utf8');
const originalPhotos = JSON.parse(fs.readFileSync('assets/textures/surfaces.json'));
const adapted = JSON.parse(fs.readFileSync('assets/textures/surfaces-mobile.json'));
function integrity() {
  assert(Buffer.byteLength(html.slice(0, html.indexOf('id="status"'))) < 30 * 1024);
  assert(html.includes('id="bootGate"') && html.includes('正在加载校园'));
  assert(html.indexOf('id="status"') < html.indexOf('id="campusEngine"'));
  assert(!html.includes('id="lang"') && !html.includes('id="flowerCompare"'));
  assert.equal(fs.readFileSync('dist/llms.txt', 'utf8'), fs.readFileSync('assets/public/llms.txt', 'utf8'));
  assert.equal(fs.readFileSync('dist/LICENSE.txt','utf8'),fs.readFileSync('LICENSE','utf8'));
  assert(fs.readFileSync('dist/LICENSE.txt', 'utf8').includes('Back to Campus Noncommercial License 1.0'));
  assert(!html.includes('id="projectTerms"'));
  assert(html.includes('id="authorNote"') && html.includes('<summary>写在后面</summary>'));
  assert(html.includes('Yanchen 和我'));
  assert(html.includes('href="mailto:yuchen@gamewithace.com"'));
  assert(html.includes('id="noteEmail" type="email"'));
  assert(!fs.existsSync('dist/llms.md'));
  assert(!fs.existsSync('dist/robots.txt'));
  const assets = fs.readdirSync('dist' + prefix);
  assert.equal(assets.length, 3);
  for (const f of assets) {
    const buffer = fs.readFileSync('dist' + prefix + f);
    const digest = createHash('sha256').update(buffer).digest('hex').slice(0, 16);
    assert(f.includes('-' + digest + '.'));
    assert(html.includes(prefix + f));
    if (f.endsWith('.js')) {
      assert(!buffer.includes('sourceMappingURL='));
      for (const word of [
        'YUSS_FEISHU',
        'X-Yuss-Proof',
        'WECHAT_APP_SECRET',
        'BEGIN CERTIFICATE',
        'open-apis/bitable',
        'tenant_access_token',
      ])
        assert(!buffer.includes(word));
      continue;
    }
    const expected = Object.values(f.startsWith('full-') ? originalPhotos : adapted.maps);
    assert.deepEqual(buffer, Buffer.concat(expected.map((s) => Buffer.from(s.split(',')[1], 'base64'))));
    if (f.startsWith('mobile-')) assert(buffer.length < 500 * 1024);
  }
  const standalone = fs.readFileSync('offline/云大附中-2012.html', 'utf8');
  assert(!standalone.includes('/assets/campus-'));
  console.log(
    'Small loading screen, cache versions, packed WebP bytes, offline build and public use statement OK',
  );
}
async function exercise(b, mode) {
  const mobile = mode !== 'desktop',
    errors = [],
    seen = [];
  const p = await b.newPage({
    isMobile: mobile,
    hasTouch: mobile,
    viewport: mobile ? { width: 375, height: 601 } : { width: 1260, height: 746 },
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(25000);
  p.on('pageerror', (e) => errors.push(e.message));
  let release, documents = 0, engineRetries = 0;
  function oneRetry() {
    // WebKit can redownload a failed preload on encountering the deferred
    // tag. The app itself should issue exactly one replacement request.
    const count = seen.filter(x => x === 'campus').length;
    assert(count === 2 || count === 3, 'bounded script downloads');
    assert.equal(engineRetries, 1);
  }
  const hold = new Promise((resolve) => {
    release = resolve;
  });
  await p.route(/^https?:/, async (r) => {
    const q = r.request(),
      u = new URL(q.url());
    if (q.method() !== 'GET' || u.origin !== hub) {
      errors.push('unexpected request ' + u.pathname);
      return r.abort();
    }
    if (q.resourceType() === 'document') {
      documents++;
      return r.fulfill({ contentType: 'text/html;charset=utf-8', body: html });
    }
    if (u.pathname === '/api/homecoming')
      return r.fulfill({
        status: 200,
        json: { ok: true, stats: { total: 0, classes: [], years: [], colors: [] } },
      });
    if (u.pathname.startsWith(prefix)) {
      seen.push(u.pathname.slice(prefix.length).split('-')[0]);
      if (u.pathname.endsWith('.js') && u.search === '?retry=1') engineRetries++;
      if (mode === 'missing-script' && u.pathname.endsWith('.js')) return r.abort();
      if (mode === 'disconnected') {
        if (u.pathname.endsWith('.js') && !u.search) return r.abort();
        if (u.pathname.endsWith('.bin') && seen.filter(x => x === 'mobile').length === 1)
          return r.abort();
      }
      if (mode === 'busy' && u.pathname.endsWith('.bin') && seen.filter(x => x === 'mobile').length === 1)
        return r.fulfill({ status: 503, body: 'unavailable' });
      if (mode === 'not-found' && u.pathname.endsWith('.bin'))
        return r.fulfill({ status: 404, body: 'missing' });
      if (mode === 'recover-pack' && u.pathname.endsWith('.bin') && seen.filter(x=>x==='mobile').length === 1) {
        const corrupt = fs.readFileSync('dist' + u.pathname);
        corrupt.fill(0, 0, 6);
        return r.fulfill({status:200, body:corrupt});
      }
      if (mode === 'bad-pack' && u.pathname.endsWith('.bin'))
        return r.fulfill({ status: 200, body: 'incomplete' });
      if (mode === 'slow' && u.pathname.endsWith('.js')) await hold;
    }
    if (u.pathname.startsWith('/yuss121/') && fs.existsSync('dist' + u.pathname))
      return r.fulfill({ path: 'dist' + u.pathname });
    errors.push(u.pathname);
    return r.abort();
  });
  try {
    if (mode === 'no-storage')
      await p.addInitScript(() => {
        Object.defineProperty(window, 'indexedDB', {
          get() {
            throw new DOMException('unavailable', 'SecurityError');
          },
        });
      });
    const target = schoolBase() + (mode === 'tour' ? '?tour=1' : '');
    await p.goto(target, { waitUntil: 'commit' });
    if (mode === 'slow') {
      await p.waitForSelector('#status');
      assert.match(await p.innerText('#status'), /加载/);
      assert.equal(await p.isVisible('#enter'), false);
      await p.waitForFunction(() => document.getElementById('campusEngine'));
      assert(await p.isVisible('#bootGate'));
      if (process.env.SHOTS) {
        fs.mkdirSync(process.env.SHOTS, { recursive: true });
        // WebKit resolves document.fonts.ready after deferred scripts. We
        // intentionally hold the script to inspect the very first paint.
        process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY = '1';
        try {
          await p.screenshot({ path: path.join(process.env.SHOTS, 'early-landing.jpg'), quality: 95 });
        } finally {
          delete process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY;
        }
      }
      release();
    }
    if (['missing-script', 'bad-pack', 'not-found'].includes(mode)) {
      await p.waitForSelector('#bootHelp:not([hidden])');
      assert(await p.isVisible('#retryBoot'));
      assert.equal(await p.getAttribute('#bootTour', 'href'), schoolBase() + '?tour=1');
      assert(await p.isHidden('#enter'));
      if (mode === 'missing-script') oneRetry();
      if (mode === 'not-found') assert.equal(seen.filter(x => x === 'mobile').length, 1);
      assert.equal(documents, 1);
      if (mode === 'bad-pack') {
        await p.click('#bootTour');
        await p.waitForSelector('body[data-ready=tour]');
        assert.equal(seen.filter((x) => x === 'mobile').length, 2, 'at most one retry for corrupt data');
      }
    } else if (mode === 'tour') {
      await p.waitForSelector('body[data-ready=tour]');
      assert.deepEqual(seen, ['campus']);
    } else {
      await p.waitForSelector('body[data-intro=waiting] #enter');
      assert(await p.isHidden('#bootProgress'));
      if (mode === 'disconnected' || mode === 'busy') {
        assert.equal(documents, 1, 'retry only the missing resources');
        assert.equal(p.url(), target);
        assert.equal(seen.filter(x => x === 'mobile').length, 2);
        if (mode === 'disconnected') oneRetry();
        else assert.equal(seen.filter(x => x === 'campus').length, 1);
        assert.equal(await p.locator('#campusEngine').count(), 1);
      } else if (mode === 'recover-pack') {
        assert.deepEqual(seen.sort(), ['campus','mobile','mobile']);
        await p.reload();
        await p.waitForSelector('body[data-intro=waiting] #enter');
        // Some WebKit builds reuse the JS bundle on reload.
        assert.equal(seen.filter(x=>x==='mobile').length, 2, 'cached the valid replacement');
      } else assert.deepEqual(seen.sort(), ['campus', mobile ? 'mobile' : 'full'].sort());
      assert.equal(await p.isVisible('#bootHelp'), false);
      if (mode === 'slow') {
        // A clean reload is still a fresh page. Suppress only the versioned
        // WebP request; API responses and personal data are never in this cache.
        const keys = await p.evaluate(async () => {
          const db = await new Promise((resolve, reject) => {
            const op = indexedDB.open('YUSS121Textures');
            op.onsuccess = () => resolve(op.result);
            op.onerror = reject;
          });
          const result = await new Promise((resolve, reject) => {
            const v = db.transaction('maps').objectStore('maps').get('phone');
            v.onsuccess = () => resolve(Object.keys(v.result).sort());
            v.onerror = reject;
          });
          db.close();
          return result;
        });
        assert.deepEqual(keys, ['bytes', 'url']);
        await p.reload();
        await p.waitForSelector('body[data-intro=waiting] #enter');
        assert.equal(seen.filter((v) => v === 'mobile').length, 1);
        await p.evaluate(
          () =>
            new Promise((resolve, reject) => {
              const op = indexedDB.open('YUSS121Textures');
              op.onerror = reject;
              op.onsuccess = () => {
                const db = op.result,
                  tx = db.transaction('maps', 'readwrite'),
                  maps = tx.objectStore('maps');
                const v = maps.get('phone');
                v.onsuccess = () => {
                  const copy = v.result;
                  new Uint8Array(copy.bytes)[46] ^= 1;
                  maps.put(copy, 'phone');
                };
                tx.oncomplete = () => {
                  db.close();
                  resolve();
                };
                tx.onabort = reject;
              };
            }),
        );
        await p.reload();
        await p.waitForSelector('body[data-intro=waiting] #enter');
        assert.equal(seen.filter((v) => v === 'mobile').length, 2, 'damaged cache should be replaced');
      }
    }
    assert.deepEqual(errors, []);
    console.log(mode, 'startup route OK', seen.join(', '));
  } finally {
    release();
    await p.close();
  }
}
(async () => {
  integrity();
  const b = process.env.CHECK_WEBKIT
    ? await webkit.launch()
    : await chromium.launch({
        channel: 'chrome',
        headless: true,
        args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio'],
      });
  try {
    for (const kind of ['slow', 'desktop', 'tour', 'disconnected', 'busy', 'not-found', 'bad-pack', 'recover-pack', 'missing-script', 'no-storage'])
      await exercise(b, kind);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
