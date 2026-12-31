// Test mouse capture and key hints as a desktop player, with real key
// transitions, including simultaneous shift keys and switching apps.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--mute-audio', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const errors = [];
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 792 }, reducedMotion: 'reduce' });
    await p.context().setOffline(true);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (r) => {
      if (/^http/.test(r.url())) errors.push('external');
    });
    p.setDefaultTimeout(20000);
    const snap = async (name) => {
      if (process.env.SHOTS) {
        fs.mkdirSync(process.env.SHOTS, { recursive: true });
        await p.screenshot({ path: path.join(process.env.SHOTS, 'pc-hud-' + name + '.jpg'), quality: 95 });
      }
    };
    const text = (sel) => p.locator(sel).innerText();
    await p.goto(pathToFileURL(path.resolve('offline/云大附中-2012.html')).href + '?spot=gate');
    await p.waitForSelector('body[data-ready="1"]');
    await p.waitForTimeout(540);
    assert.equal(await text('#lookMode b'), '双击环顾');
    assert.equal(await text('#runKeys kbd'), 'Shift');
    assert.equal(await text('#runKeys b'), '跑步');
    assert.equal(await p.locator('#walkKeys kbd').count(), 4);
    await snap('base');
    const verifyBounds = async (w) => {
      const result = await p.evaluate(() => {
        const visible = (el) => el.offsetWidth > 0 && el.offsetHeight > 0;
        const controls = [
          ...document.querySelectorAll(
            '#keys,#style,#sendNote,#credit,.doorNav,.eraPicker,#brand,#skyControls,#mini,#notice.show',
          ),
        ].filter(visible);
        const issues = [];
        controls.forEach((a, i) => {
          const r = a.getBoundingClientRect();
          if (
            r.left < -1 ||
            r.right > innerWidth + 1 ||
            r.top < 0 ||
            r.bottom > innerHeight + 2 ||
            (a.id !== 'style' && a.scrollWidth > a.clientWidth + 2)
          )
            issues.push([a.id || a.className, 'outside']);
          for (const b of controls.slice(0, i)) {
            const q = b.getBoundingClientRect();
            if (
              Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 &&
              Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2
            )
              issues.push([a.id || a.className, b.id || b.className]);
          }
        });
        // The decorative polaroids intentionally rotate beyond the
        // unrotated button. Check the painted edges against the viewport.
        for (const child of document.querySelectorAll('#style #stack, #style #card')) {
          const bounds=child.getBoundingClientRect();
          if(bounds.right>innerWidth+.5 || bounds.bottom>innerHeight+.5)
            issues.push([child.id,'clipped']);
        }
        return issues;
      });
      assert.deepEqual(result, [], 'intersecting controls at ' + w + ' ' + JSON.stringify(result));
    };
    await p.keyboard.down('ShiftLeft');
    await p.keyboard.down('w');
    await p.waitForSelector('#walkKeys kbd[data-held]');
    assert.equal(await p.locator('#runKeys[data-held]').count(), 1);
    await snap('running');
    await p.keyboard.down('ShiftRight');
    await p.keyboard.up('ShiftLeft');
    assert.equal(await p.locator('#runKeys[data-held]').count(), 1);
    await p.keyboard.up('w');
    await p.keyboard.up('ShiftRight');
    assert.equal(await p.locator('#keys [data-held]').count(), 0);
    await p.keyboard.down('ShiftLeft');
    await p.keyboard.down('a');
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert.equal(await p.locator('#keys [data-held]').count(), 0);
    await p.keyboard.up('a');
    await p.keyboard.up('ShiftLeft');
    await p.keyboard.press('x');
    assert.equal(await text('#runKeys b'), '加速');
    await p.keyboard.press('x');
    assert.equal(await text('#runKeys b'), '跑步');
    const supported = await p.evaluate(() => !!document.body.requestPointerLock);
    const locked = () =>
      p.waitForFunction(
        () =>
          document.pointerLockElement === document.querySelector('#main') &&
          document.querySelector('#lookMode').getAttribute('aria-pressed') === 'true',
      );
    const released = () =>
      p.waitForFunction(
        () =>
          !document.pointerLockElement &&
          document.querySelector('#lookMode').getAttribute('aria-pressed') === 'false',
      );
    if (supported) {
      await p.mouse.dblclick(695, 446);
      await locked();
      assert(await p.isVisible('#viewPoint'));
      assert.equal(await text('#lookMode kbd'), 'Esc');
      assert.equal(await text('#lookMode b'), '退出环顾');
      await p.waitForTimeout(260);
      await snap('locked');
      await p.keyboard.press('Escape');
      await released();
      assert.equal(await p.locator('#notice.show').count(), 0, 'the capture hint must disappear on Esc');
      assert(!(await p.isVisible('#viewPoint')));
      assert.equal(await text('#lookMode b'), '双击环顾');
    }
    for (const width of [771, 780, 800, 820, 866, 960, 1024, 1090, 1100, 1280, 1440, 1920]) {
      await p.mouse.move(332,301);
      await p.setViewportSize({ width, height: Math.max(478, Math.round(width * 0.565)) });
      await p.waitForTimeout(129);
      assert((await p.isVisible('#lookMode')) && (await p.isVisible('#runKeys')));
      if ([771, 960, 1100, 1440].includes(width)) await snap(String(width));
      await verifyBounds(width);
    }
    await p.evaluate(() => {
      document.getElementById('main').requestPointerLock = () => Promise.reject(new Error('not supported'));
    });
    await p.click('#lookMode');
    await p.waitForFunction(() => document.getElementById('notice').textContent.includes('右键'));
    assert.equal(await p.getAttribute('#lookMode', 'aria-pressed'), 'false');
    assert.deepEqual(errors, []);
    console.log(
      'Desktop: click/escape, Shift and blur, flight, unsupported capture, 12 widths passed. Lock API:',
      supported,
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
