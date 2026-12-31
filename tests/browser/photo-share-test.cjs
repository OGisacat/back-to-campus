// Exercise the shipped album, with no real sharing or clipboard access.
const { chromium, webkit } = require('playwright');
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const root = pathToFileURL(path.resolve('offline/云大附中-2012.html')).href;
const shots = process.env.SHOTS;
async function test(browser, wechat) {
  const p = await browser.newPage({
    viewport: wechat ? { width: 390, height: 776 } : { width: 1140, height: 722 },
    userAgent: wechat ? 'Mozilla/5.0 (iPhone) AppleWebKit/605.1 Mobile MicroMessenger/8.0.53' : undefined,
    hasTouch: wechat,
    isMobile: wechat,
    reducedMotion: 'reduce',
  });
  const issues = [];
  await p.context().setOffline(true);
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) issues.push(r.method());
  });
  p.on('pageerror', (e) => issues.push(e.message.slice(0, 140)));
  await p.addInitScript(() => {
    window.shared = [];
    window.written = [];
    window.mode = 'native';
    const mock = (key, value) => Object.defineProperty(navigator, key, { configurable: true, value });
    mock('canShare', (p) => !!p.files?.length && mode !== 'unsupported');
    mock('share', async (p) => {
      const file = p.files[0];
      if (mode === 'blocked') throw new DOMException('denied', 'NotAllowedError');
      if (mode === 'cancel') throw new DOMException('cancelled', 'AbortError');
      if (mode === 'hang') return new Promise(() => {});
      shared.push({ fields: Object.keys(p), name: file.name, size: file.size, type: file.type });
    });
    window.ClipboardItem = class {
      constructor(value) {
        this.blob = value['image/png'];
      }
    };
    mock('clipboard', { write: async (values) => written.push(values[0].blob.size) });
  });
  const png = () =>
    p.evaluate(async () => {
      const image = document.querySelector('#preview');
      await image.decode();
      const bytes = await (await fetch(image.src)).arrayBuffer();
      if (String.fromCharCode(...new Uint8Array(bytes, 1, 3)) !== 'PNG') throw Error('wrong file type');
      return { size: bytes.byteLength, w: image.naturalWidth, h: image.naturalHeight };
    });
  const ready = () => p.waitForSelector('#album:not([aria-busy]) #sharePhoto:enabled');
  const press = (sel) => (wechat ? p.tap(sel) : p.click(sel));
  const shot = async (name) => {
    if (!shots) return;
    fs.mkdirSync(shots, { recursive: true });
    await p.screenshot({
      path: path.join(shots, (wechat ? 'wx' : 'desk') + '-camera-' + name + '.jpg'),
      quality: 92,
    });
  };
  try {
    await p.goto(root + '?spot=court&time=night&lang=en&student=NO_FORWARD');
    await p.waitForSelector('body[data-ready="1"]');
    assert.equal(await p.getAttribute('#day', 'data-light'), 'night');
    assert.equal(await p.getAttribute('html', 'lang'), 'zh-CN');
    assert.equal(await p.locator('#lang,#flowerCompare,#tools #day,#save').count(), 0);
    await press('#camera');
    await ready();
    assert.equal(await p.innerText('#sharePhoto'), '分享照片');
    const framed = await png();
    await shot('postcard');
    await press('#sharePhoto');
    if (wechat) {
      await p.waitForSelector('#photoHint');
      assert.match(await p.innerText('#photoHint'), /长按照片.*朋友.*朋友圈/);
      assert(!(await p.isVisible('#frame')));
      assert((await p.getAttribute('#preview', 'src')).startsWith('data:image/png'));
      await shot('hold');
      await press('#sharePhoto');
    } else {
      const [item] = await p.evaluate(() => shared);
      assert.equal(item.size, framed.size);
      assert.match(item.name, /初三.*明信片/);
      assert.equal(item.type, 'image/png');
      assert.deepEqual(item.fields, ['files']);
    }
    await p.evaluate(() => {
      for (let i = 0; i < 5; i++) document.getElementById('frame').click();
    });
    await ready();
    const clean = await png();
    assert(clean.w < framed.w && clean.h < framed.h);
    assert.equal(await p.getAttribute('#frame', 'aria-pressed'), 'false');
    await shot('plain');
    await press('#sharePhoto');
    if (wechat) {
      await p.waitForSelector('#photoHint');
      assert.deepEqual(await p.evaluate(() => [shared, written]), [[], []]);
      for (const [width, height] of [
        [320, 490],
        [568, 320],
        [390, 776],
      ]) {
        await p.setViewportSize({ width, height });
        const bounds = await p
          .locator('#album')
          .evaluate((d) => [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight]);
        assert(
          bounds.every((v) => v <= 2),
          'photo overflow ' + bounds + ' at ' + width,
        );
      }
      await press('#sharePhoto');
    } else {
      const cleanFile = await p.evaluate(() => shared[1]);
      assert(!cleanFile.name.includes('明信片'));
      assert.equal(cleanFile.size, clean.size);
      assert(!JSON.stringify(cleanFile).includes('NO_FORWARD'));
      await p.evaluate(() => (window.mode = 'cancel'));
      await press('#sharePhoto');
      await ready();
      assert.equal(await p.isVisible('#photoHint'), false);
      assert.deepEqual(await p.evaluate(() => written), []);
      for (const mode of ['unsupported', 'blocked']) {
        await p.evaluate((m) => (window.mode = m), mode);
        await press('#sharePhoto');
        await p.waitForSelector('#photoHint');
        await press('#copyPhoto');
        assert.equal(await p.evaluate(() => written.at(-1)), clean.size);
        await p.keyboard.press('Escape');
        assert(await p.isVisible('#frame'));
      }
      await p.evaluate(() => (window.mode = 'hang'));
      await press('#sharePhoto');
      assert.equal(await p.isDisabled('#sharePhoto'), true);
      await press('#frame');
      await ready();
      assert.equal((await png()).size, framed.size);
    }
    await press('#album .close');
    await p.waitForFunction(() => !document.querySelector('#preview').hasAttribute('src'));
    await press('#camera');
    await ready();
    await press('#album .close');
    assert.deepEqual(issues, []);
    console.log(
      wechat ? 'WeChat' : 'Web Share',
      'real photo, postcard, cancellation, return and local privacy OK',
    );
  } finally {
    await p.close();
  }
}
(async () => {
  const b = process.env.CHECK_WEBKIT
    ? await webkit.launch()
    : await chromium.launch({
        channel: 'chrome',
        headless: true,
        args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
      });
  try {
    await test(b, false);
    await test(b, true);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
