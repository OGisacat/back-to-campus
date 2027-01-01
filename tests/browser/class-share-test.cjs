// End-to-end with an isolated browser, stubbed native share UI, WeChat
// callbacks and anonymous counts. No clipboard, message or enrollment leaves it.
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const { hub, schoolPath, schoolBase } = require('../../src/shared/school-address.cjs');
const { timelineTitle } = require('../../src/shared/centennial.cjs');
const html = fs.readFileSync('dist/yuss121/index.html');
const link = schoolBase() + '?book=card&year=2012&group=7';
const stats = {
  total: 31,
  visits: 167,
  sessions: 369,
  classes: [
    { year: 2012, classNo: 1, count: 17 },
    { year: 2012, classNo: 7, count: 14 },
  ],
  years: [{ year: 2012, count: 31 }],
  colors: [],
  asOf: Date.now(),
};
const shots = process.env.SHOTS;
async function check(browser, mode) {
  const wx = mode.startsWith('wx');
  const p = await browser.newPage({
    viewport: { width: 390, height: 780 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    userAgent: wx ? 'Mozilla/5.0 (iPhone) AppleWebKit/605.1 MicroMessenger/8.0.53' : undefined,
  });
  const problems = [];
  const click = (selector) => p.locator(selector).click();
  const snapshot = async (name) => {
    if (!shots) return;
    fs.mkdirSync(shots, { recursive: true });
    await p.screenshot({ path: path.join(shots, 'share-' + mode + '-' + name + '.jpg'), quality: 93 });
  };
  p.setDefaultTimeout(9000);
  p.on('pageerror', (e) => problems.push(e.message.slice(0, 120)));
  let signatures = 0,
    reads = 0;
  await p.route('**/*', (r) => {
    const q = r.request(),
      u = new URL(q.url());
    // WebKit also routes locally generated blob images through this hook.
    if (u.protocol === 'blob:' && u.origin === hub) return r.continue();
    if (u.origin === hub && q.method() === 'GET') {
      if (u.pathname === schoolPath) return r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' });
      if (u.pathname === '/api/homecoming') {
        reads++;
        return r.fulfill({ json: { ok: true, stats } });
      }
      if (wx && u.href === schoolBase() + '/classroom-thumb.jpg')
        return r.fulfill({ path: 'dist' + u.pathname });
      if (u.pathname.startsWith(schoolPath + '/tour/') || u.pathname.startsWith(schoolPath + '/assets/') || u.pathname === schoolPath + '/campus-entry.jpg' || u.pathname === schoolPath + '/apple-touch-icon.png')
        return r.fulfill({ path: 'dist' + u.pathname });
    }
    if (wx && u.origin === hub && u.pathname === '/api/wechat' && q.method() === 'POST') {
      signatures++;
      return r.fulfill({ json: { appId: 'fixture', nonceStr: 'test', timestamp: 1, signature: 'test' } });
    }
    problems.push(q.method() + ' ' + u.pathname);
    return r.abort();
  });
  await p.addInitScript(
    ({ mode, wx }) => {
      const d = (key, value) => Object.defineProperty(navigator, key, { configurable: true, value });
      window.shares = [];
      window.copies = [];
      d('canShare', () => mode !== 'unavailable');
      d('share', async (item) => {
        shares.push(item);
        if (mode === 'cancel') throw new DOMException('cancel', 'AbortError');
        if (mode === 'blocked') throw new DOMException('restricted', 'NotAllowedError');
        if (mode === 'native')
          await new Promise((resolve) => {
            window.complete = resolve;
          });
      });
      d('clipboard', {
        async writeText(text) {
          if (mode === 'blocked') throw Error('denied');
          copies.push(text);
        },
      });
      if (wx) {
        window.newCalls = 0;
        window.wx = {
          ready(fn) {
            this.done = fn;
          },
          error() {},
          config({jsApiList}) {
            window.methods = jsApiList;
            this.done();
          },
          onMenuShareAppMessage(item) {
            window.menu = item;
            if (mode === 'wx-denied') throw Error('permission denied');
          },
          onMenuShareTimeline(item) {
            window.moments = item;
            if (mode === 'wx-denied') throw Error('permission denied');
          },
          updateAppMessageShareData() { newCalls++; },
          updateTimelineShareData() { newCalls++; },
        };
      }
      localStorage.setItem(
        'yuss121.entrance.v1',
        JSON.stringify({ id: 'ab'.repeat(16), number: 156, total: 166, sessions: 365, entered: Date.now() }),
      );
      localStorage.setItem('yuss121.return.receipt.1', 'e'.repeat(64));
      localStorage.setItem(
        'yuss121.return.card.1',
        JSON.stringify({ year: 2012, classNo: 7, trim: 'orange', name: 'Private nickname', last: '08' }),
      );
    },
    { mode, wx },
  );
  try {
    await p.goto(schoolBase() + '?book=board&tour=1&private=NO_FORWARD&student=02121008#fragment');
    await p.waitForSelector('.roll-visits');
    assert.match(await p.innerText('.roll-visits'), /2026\.12\.29 起/);
    assert.match(await p.innerText('.roll-visits'), /369/);
    assert.match(await p.innerText('#boardFoot'), /含早期登记/);
    await click('.roll-pinned .roll-cta');
    await p.waitForSelector('#shareClass');
    assert.equal((await p.innerText('#shareClass')).trim(), '分享');
    await snapshot('invitation');
    await click('#shareClass');
    const fields = () => p.evaluate(() => ({ shares, copies }));
    if (mode === 'native' || mode === 'cancel') {
      if (mode === 'native') {
        await p.evaluate(() => {
          document.getElementById('shareClass').click();
          complete();
        });
        await p.waitForSelector('#shareClass:not([aria-busy])');
      }
      const { shares, copies } = await fields();
      assert.equal(shares.length, 1);
      assert.deepEqual(copies, []);
      assert.equal(shares[0].url, link);
      assert.match(shares[0].text, /3 人追平，4 人反超/);
      assert(
        !JSON.stringify(shares).match(/Private nickname|NO_FORWARD|02121008|fragment|student|receipt|orange/),
      );
      assert(!(await p.isVisible('#classChannels')));
    } else {
      await p.waitForSelector(wx ? '#wechatGuide[open]' : '#classChannels');
      assert.equal((await fields()).copies.length, 0);
      if (wx) {
        assert.equal((await fields()).shares.length, 0);
        assert.deepEqual(await p.evaluate(()=>methods), ['onMenuShareAppMessage','onMenuShareTimeline']);
        assert.match(await p.evaluate(()=>menu.title),/2012届7班/);
        assert.equal(await p.evaluate(()=>menu.title),await p.evaluate(()=>moments.title));
        const data = await p.evaluate(() => [menu, moments].map((o) => [o.link, o.imgUrl]));
        for (const [url, thumb] of data) {
          assert.equal(url, link);
          assert.equal(thumb, schoolBase() + '/classroom-thumb.jpg');
        }
        assert.match(await p.innerText('#guideText'), /发送给朋友/);
        assert.match(await p.innerText('#guideText'), /分享到朋友圈/);
        assert.equal(await p.evaluate(()=>document.getElementById('guideThumb').src),await p.evaluate(()=>moments.imgUrl));
        assert.equal(await p.textContent('#guideName'),await p.evaluate(()=>moments.title));
        assert.equal(await p.innerText('#guideFriend'), 'Bro，一起回来给母校庆生吧！');
        assert.match(await p.innerText('#guideTimeline'), /同班/);
        assert.equal(await p.isVisible('#guideStatus'), mode === 'wx-denied');
        assert.match(await p.innerText('#guideTitle'), /右上角/);
        assert.equal(await p.isVisible('#classChannels'), false);
        assert.doesNotMatch(
          await p.innerText('#wechatGuide'),
          /Private nickname|NO_FORWARD|02121008|fragment|student|receipt|orange/,
        );
        await snapshot('panel');
      } else {
        await snapshot('panel');
        await click('#classChannels button:first-child');
        if (mode === 'blocked') {
          const input = p.locator('#classChannels textarea');
          await input.waitFor({ state: 'visible' });
          assert((await input.inputValue()).endsWith(link));
          assert(await input.evaluate((el) => el.selectionStart === 0 && el.selectionEnd === el.value.length));
          await snapshot('manual');
        } else {
          assert((await fields()).copies[0].endsWith(link));
          await click('#classChannels button:nth-child(2)');
          assert.equal((await fields()).copies[1], link);
        }
      }
      for (const [width, height] of [
        [320, 510],
        [390, 844],
        [812, 360],
        [1200, 761],
      ]) {
        await p.setViewportSize({ width, height });
        const overflow = await p.evaluate(() =>
          [
            ...document.querySelectorAll(
              '#wechatGuide,.guideSheet,.guideActions,#returns,#classChannels,#classChannels button,#boardPane,.roll-share,.roll-inviteinfo',
            ),
          ]
            .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 3)
            .map((el) => [el.id || el.className, el.scrollWidth - el.clientWidth]),
        );
        assert.deepEqual(overflow, []);
      }
      await p.setViewportSize({ width: 390, height: 780 });
    }
    if (wx) {
      await click('#guidePoster');
      await p.waitForSelector('#posterView[open]');
      await snapshot('poster');
      assert.equal(await p.isVisible('#posterActions'), false);
      await click('#posterView .close');
      await p.waitForFunction((url) => menu.link === url, schoolBase());
      assert.equal((await fields()).copies.length, 0);
    }
    await click('.roll-poster');
    await p.waitForSelector('#posterView[open]');
    assert.equal(await p.locator('#posterImage').evaluate((el) => el.naturalWidth), 1080);
    await click('#posterView .close');
    if (mode === 'wx') {
      await click('#shareClass');
      await p.waitForSelector('#wechatGuide[open]');
      await p.keyboard.press('Escape');
      await p.waitForSelector('#wechatGuide', { state: 'hidden' });
      await p.waitForFunction((url) => menu.link === url, schoolBase());
      assert.equal(await p.evaluate(() => menu.link), schoolBase());
      await p.keyboard.press('Escape');
      await p.waitForSelector('.roll-pinned .roll-cta');
    } else await click('.roll-invite .roll-text');
    if (wx) assert.equal(await p.evaluate(() => menu.link), schoolBase());
    await click('[data-tab=card]');
    await click('#copyCohort');
    if (mode === 'native') {
      assert.equal((await fields()).shares[1].url, link);
      assert(!JSON.stringify((await fields()).shares[1]).includes('Private nickname'));
      await p.evaluate(() => complete());
    }
    if (wx) {
      assert.equal(await p.evaluate(() => menu.link), link);
      assert.equal(await p.locator('#momentText,#momentCopy,#momentNext').count(), 0);
      assert.equal(await p.isVisible('#retrySteps'), true);
      assert.match(await p.innerText('#retryTitle'), /朋友圈没图.*浏览器/);
      assert.deepEqual((await fields()).copies, []);
      assert.equal((await fields()).shares.length, 0);
      assert.deepEqual(await p.evaluate(() => [menu.link, moments.link]), [link, link]);
      assert.equal(await p.locator('#openingPhoto').evaluate(el=>el.src),schoolBase()+'/classroom-thumb.jpg');
      assert.equal(await p.locator('link[rel=icon]').evaluate(el=>el.href),schoolBase()+'/classroom-thumb.jpg');
      await click('#guidePoster');
      await p.waitForFunction(() => document.getElementById('posterImage').naturalWidth === 1080);
      assert.doesNotMatch(await p.getAttribute('#posterImage', 'alt'), /Private nickname|02121008|receipt/);
      await snapshot('class-poster');
      await click('#posterView .close');
    }
    await click('#returns .close');
    if (wx) await p.waitForFunction((url) => menu.link === url, schoolBase());
    if (wx) {
      assert.equal(await p.evaluate(()=>newCalls),0);
      assert.equal(await p.evaluate(()=>menu.desc),'还记得一二一大街226号吗？校门开了，回来走走吧。');
      assert.equal(await p.title(),timelineTitle());
    }
    assert.equal(reads, 1);
    assert.equal(signatures, wx ? 1 : 0);
    assert.deepEqual(problems, []);
    console.log(mode, 'class share, privacy, cleanup and read budget OK');
  } finally {
    await p.close();
  }
}
(async () => {
  const b = process.env.CHECK_WEBKIT
    ? await webkit.launch()
    : await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    for (const mode of ['native', 'cancel', 'unavailable', 'blocked', 'wx', 'wx-denied']) await check(b, mode);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
