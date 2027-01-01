// Public campus sharing, independent of a real account or OS share sheet.
// Both poster and native share must follow the selected cover, never a
// private page's URL. All API and WeChat responses here are simulated.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium, webkit } = require('playwright');
const { hub, schoolPath, schoolBase, inviteURL, thumbnailName } = require('../../src/shared/school-address.cjs');
const { timelineTitle } = require('../../src/shared/centennial.cjs');
const title = timelineTitle();
const summary = '还记得一二一大街226号吗？校门开了，回来走走吧。';
const invites = require('../../src/shared/invites.json');
const images = process.env.SHOTS;
const html = fs.readFileSync('dist/yuss121/index.html');
const sizes = [
  [390, 780],
  [320, 510],
  [375, 667],
  [402, 776],
  [430, 932],
  [812, 360],
  [560, 320],
  [1080, 718],
];
async function verify(browser, mode) {
  const wx = mode.startsWith('wx');
  const p = await browser.newPage({
    viewport: { width: 390, height: 780 },
    hasTouch: true,
    isMobile: true,
    userAgent: wx ? 'Mozilla/5.0 (iPhone) AppleWebKit/605.1 MicroMessenger/8.0.53' : undefined,
  });
  const problems = [];
  let signatures = 0;
  p.setDefaultTimeout(10500);
  p.on('pageerror', (e) => problems.push(e.message.slice(0, 120)));
  const snap = async (key) => {
    if (!images) return;
    await p.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((x) => x.effect.getTiming().iterations === 1)
          .map((x) => x.finished.catch(() => {})),
      ),
    );
    fs.mkdirSync(images, { recursive: true });
    await p.screenshot({ path: images + '/campus-' + mode + '-' + key + '.jpg', quality: 94 });
  };
  await p.route('**/*', (r) => {
    const q = r.request(),
      u = new URL(q.url());
    // WebKit routes local blob images through its inspector too.
    if (u.protocol === 'blob:' && u.origin === hub) return r.continue();
    if (u.origin === hub) {
      if (u.pathname === schoolPath && q.method() === 'GET')
        return r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' });
      if (u.pathname === '/api/homecoming' && q.method() === 'GET')
        return r.fulfill({
          json: {
            ok: true,
            stats: {
              visits: 600,
              sessions: 900,
              total: 5,
              asOf: Date.now(),
              classes: [],
              colors: [],
              years: [],
            },
          },
        });
      if (u.pathname === '/api/wechat' && wx && q.method() === 'POST') {
        signatures++;
        return r.fulfill({ json: { appId: 'mock', timestamp: 5, nonceStr: 'test', signature: 'test' } });
      }
      if (u.pathname.startsWith(schoolPath + '/') && q.method() === 'GET' && fs.existsSync('dist' + u.pathname))
        return r.fulfill({ path: 'dist' + u.pathname });
    }
    problems.push(q.method() + ' ' + u.pathname);
    return r.abort();
  });
  await p.addInitScript(
    ({ mode, wx }) => {
      window.shares = [];
      window.copies = [];
      localStorage.setItem(
        'yuss121.entrance.v1',
        JSON.stringify({ id: 'cd'.repeat(16), number: 103, total: 405, entered: Date.now() }),
      );
      const define = (key, value) => Object.defineProperty(navigator, key, { value, configurable: true });
      define('clipboard', { writeText: async (value) => copies.push(value) });
      define(
        'share',
        mode === 'unavailable'
          ? undefined
          : async (value) => {
              shares.push(value.files ? value.files.map((f) => [f.name, f.type, f.size]) : value);
              if (mode === 'cancel') throw new DOMException('cancel', 'AbortError');
            },
      );
      define('canShare', () => true);
      if (wx) {
        window.newCalls = 0;
        window.wx = {
          ready(fn) {
            this.done = fn;
          },
          config({ jsApiList }) {
            window.methods = jsApiList;
            this.done();
          },
          error() {},
          updateAppMessageShareData() { newCalls++; },
          updateTimelineShareData() { newCalls++; },
          onMenuShareAppMessage(x) {
            window.menu = x;
            if (mode === 'wx-denied') throw Error('permission denied');
          },
          onMenuShareTimeline(x) {
            window.moments = x;
            if (mode === 'wx-denied' || mode === 'wx-partial') throw Error('permission denied');
          },
        };
      }
    },
    { mode, wx },
  );
  async function checkSize(id, key) {
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const bad = await p.evaluate((id) => {
        const el = document.getElementById(id),
          out = [];
        for (const a of [
          el,
          ...el.querySelectorAll('button,.momentArea,#retrySteps li,.guideSheet,.shareActions,.inviteHeader,.guideSample,#campusPoster'),
        ]) {
          if (a.clientWidth > 0 && a.scrollWidth > a.clientWidth + 3)
            out.push([a.id || a.className, 'width', a.scrollWidth - a.clientWidth]);
        }
        // The rotated sheets behind the poster intentionally extend beyond
        // its image. Their full painted bounds still fit inside the dialog.
        const poster = el.querySelector('#campusPoster')?.getBoundingClientRect();
        const bounds = el.getBoundingClientRect();
        if (
          poster &&
          (poster.left - poster.height * 0.03 < bounds.left ||
            poster.right + poster.height * 0.03 > bounds.right)
        )
          out.push(['poster-clipped']);
        const actions = el.querySelector('.shareActions,.guideActions');
        const box = actions?.getBoundingClientRect();
        if (box && (box.bottom > innerHeight + 1 || box.top < 0))
          out.push(['actions', 'cut', box.bottom, innerHeight]);
        const btns = actions?.querySelectorAll('button');
        if (btns?.length === 2 && btns[0].getBoundingClientRect().right > btns[1].getBoundingClientRect().left)
          out.push(['overlap']);
        return out;
      }, id);
      await snap(key + width);
      assert.deepEqual(bad, [], [id, mode, width, height, JSON.stringify(bad)].join(' '));
    }
    await p.setViewportSize({ width: 390, height: 780 });
  }
  try {
    if (mode === 'wx-legacy') {
      await p.goto(schoolBase() + '?wxcheck=legacy&tour=1&private=NO_FORWARD#secret');
      await p.waitForSelector('#sharePanel[open]');
      await p.waitForFunction(() => document.getElementById('wxCheck').textContent.includes('菜单已绑定'));
      assert.match(await p.innerText('#wxCheck'), /纯旧版测试.*微信校验通过/);
      assert.equal(await p.isVisible('#wechatGuide'), false);
      assert.deepEqual(await p.evaluate(() => methods), ['onMenuShareAppMessage', 'onMenuShareTimeline']);
      assert.equal(await p.evaluate(() => shares.length + copies.length), 0);
      assert.equal(await p.evaluate(() => menu.link), schoolBase());
      assert.equal(await p.evaluate(() => moments.link), schoolBase());
      assert.equal(await p.evaluate(() => moments.imgUrl), schoolBase() + '/campus-entry.jpg');
      assert.equal(await p.evaluate(() => moments.title), timelineTitle());
      assert.equal(await p.title(), title);
      assert.equal(await p.evaluate(() => menu.desc), summary);
      assert((await p.innerText('#shareHint')).includes(summary));
      await checkSize('sharePanel', 'legacy-');
      await p.evaluate(() => { moments.trigger(); menu.success(); });
      assert.match(await p.innerText('#wxCheck'), /好友 · 已收到回调.*朋友圈 · 菜单已触发/);
      await p.click('#shareNative');
      assert.equal(await p.innerText('#guideName'), await p.evaluate(() => moments.title));
      await p.evaluate(() => moments.fail({errMsg:'shareTimeline:permission denied'}));
      assert.match(await p.innerText('#guideStatus'), /朋友圈 · 无权限/);
      await p.click('#guideDone');
      await p.click('[data-invite-choice=track]');
      assert.equal(await p.evaluate(() => moments.link), schoolBase() + '/track/');
      assert.equal(await p.evaluate(() => newCalls), 0);
      assert.equal(signatures, 1);
      assert.deepEqual(problems, []);
      console.log(mode, 'two menu callbacks only, dated title and school address, clean recipient link and no automatic share');
      return;
    }
    await p.goto(schoolBase() + '?tour=1&private=NO_FORWARD#secret');
    await p.click('#tourShare');
    await p.waitForSelector('#sharePanel[open]');
    await p.waitForFunction(() => document.getElementById('campusPoster').naturalWidth === 1080);
    assert.deepEqual(await p.locator('.shareActions button:visible').allTextContents(), ['海报分享', '分享']);
    assert.equal(await p.isVisible('#shareHint .momentsRetry'), wx);
    if (wx) {
      assert.match(await p.textContent('#shareHint'), /朋友圈没图[\s\S]*右上角[\s\S]*浏览器打开[\s\S]*再分享/);
      assert.equal(await p.isVisible('#shareHint .momentsRetry svg'), true);
    }
    if (mode === 'wx') await checkSize('sharePanel', 'panel');
    for (const [i, c] of invites.entries()) {
      await p.click('[data-invite-choice=' + c.id + ']');
      await p.waitForFunction((base) => {
        const el = document.getElementById('campusPoster');
        return (
          el.complete &&
          el.naturalWidth === 1080 &&
          (el.src.startsWith('blob:') || el.src.includes(base + '-poster.jpg'))
        );
      }, c.base);
      assert.equal(await p.getAttribute('[data-invite-choice=' + c.id + ']', 'aria-pressed'), 'true');
      await snap(c.id);
      await p.click('#shareNative');
      if (wx) {
        await p.waitForSelector('#wechatGuide[open]');
        assert.equal(await p.innerText('#guideName'), timelineTitle());
        assert.equal(await p.evaluate(()=>document.getElementById('guideThumb').src),await p.evaluate(()=>moments.imgUrl));
        assert.equal(await p.title(), title);
        assert.equal(await p.evaluate(() => menu.desc), summary);
        assert.equal(await p.evaluate(() => newCalls), 0);
        assert.deepEqual(await p.evaluate(() => methods), ['onMenuShareAppMessage', 'onMenuShareTimeline']);
        assert.equal(await p.locator('#momentText,#momentCopy,#momentNext,#momentToggle').count(), 0);
        assert.equal(await p.locator('#retrySteps li').count(), 2);
        assert.match(await p.innerText('#retryTitle'), /朋友圈没图.*浏览器/);
        assert.match(await p.innerText('#retrySteps li:first-child'), /在浏览器打开/);
        assert.match(await p.textContent('#retrySteps li:last-child'), /分享[\s\S]*微信[\s\S]*朋友圈/);
        assert.equal(await p.isVisible('#retrySteps [data-icon="share"] svg'), true);
        const guide = await p.innerText('#guideText');
        assert.doesNotMatch(guide, /朋友圈配文/);
        assert.ok(guide.indexOf('分享到朋友圈') < guide.indexOf('发送给朋友'));
        assert.deepEqual(await p.evaluate(() => [menu.title, moments.title]), [title, timelineTitle()]);
        assert.match(await p.innerText('#guideText'), /发送给朋友/);
        assert.match(await p.innerText('#guideText'), /分享到朋友圈/);
        const prompts = { gate: 'Bro，陪我回趟云附？', classroom: '咱俩还坐老位子？', track: '下课了，操场见！' };
        assert.equal(await p.innerText('#guideFriend'), prompts[c.id]);
        assert.equal(await p.innerText('#guideTimeline'), '预览里有封面图就直接发');
        assert.equal(await p.isVisible('#guideStatus'), mode === 'wx-denied' || mode === 'wx-partial');
        if(mode === 'wx-partial') assert.match(await p.innerText('#guideStatus'),/朋友圈/);
        for (const [link, img] of await p.evaluate(() =>
          [menu, moments].map((v) => [v.link, v.imgUrl]),
        )) {
          assert.equal(link, inviteURL(c));
          assert.equal(img, schoolBase() + '/' + thumbnailName(c.base));
        }
        if (!i) await checkSize('wechatGuide', 'guide');
        await p.click('#guidePoster');
      } else {
        if (mode === 'unavailable') {
          await p.click('#copyShare');
          assert.equal(await p.evaluate(() => copies.at(-1)), inviteURL(c));
        } else {
          assert.deepEqual(await p.evaluate(() => shares.at(-1)), {title, text: summary, url: inviteURL(c)});
          assert.equal(await p.isVisible('#linkFallback'), false);
        }
        await p.click('#openPoster');
      }
      await p.waitForFunction(
        () => document.querySelector('#posterView[open] #posterImage')?.naturalWidth === 1080,
      );
      assert.equal(await p.getAttribute('#posterImage', 'src'), await p.getAttribute('#campusPoster', 'src'));
      assert.equal(await p.isVisible('#savePoster'), !wx);
      await snap('poster-' + c.id);
      if (mode === 'native') {
        await p.click('#sendPoster');
        const [[name, type, bytes]] = await p.evaluate(() => shares.at(-1));
        assert.equal(type, 'image/jpeg');
        assert.equal(bytes, fs.statSync('assets/cards/' + c.base + '-poster.jpg').size);
        assert.ok(name.includes(c.label));
      }
      await p.click('#posterView .close');
      assert.equal(await p.isVisible('#wechatGuide'), false);
    }
    if (wx) {
      await p.click('#shareNative');
      assert.equal(await p.evaluate(() => shares.length + copies.length), 0);
      const link = await p.evaluate(() => [menu.link, moments.link, menu.title, moments.title]);
      assert.equal(await p.isVisible('#retrySteps'), true);
      assert.equal(await p.isVisible('#guidePoster'), true);
      assert.equal(await p.evaluate(() => copies.length), 0);
      await snap('browser-tip');
      assert.deepEqual(await p.evaluate(() => [menu.link, moments.link, menu.title, moments.title]), link);
      await p.click('#guideDone');
      assert.equal(await p.isVisible('#wechatGuide'), false);
      await p.click('#shareNative');
      assert.equal(await p.isVisible('#retrySteps'), true);
      assert.equal(await p.evaluate(() => copies.length), 0);
      await p.click('#guideDone');
      assert.equal(await p.evaluate(() => shares.length), 0);
      assert.equal(await p.evaluate(() => menu.desc), summary);
      assert.equal(await p.evaluate(() => newCalls), 0);
    }
    if (mode === 'cancel') assert.equal(await p.evaluate(() => copies.length), 0);
    await p.click('#sharePanel .close');
    assert.equal(signatures, Number(wx));
    assert.deepEqual(problems, []);
    console.log(mode, 'mobile share, safe links, three QR posters and dismissal OK');
  } finally {
    await p.close();
  }
}
(async () => {
  const b = process.env.CHECK_WEBKIT
    ? await webkit.launch()
    : await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  try {
    for (const mode of ['wx-legacy', 'wx', 'wx-denied', 'wx-partial', 'native', 'cancel', 'unavailable']) await verify(b, mode);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
