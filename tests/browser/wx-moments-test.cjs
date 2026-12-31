// Exercise the isolated comparison without a WeChat account or any live requests.
const { webkit, chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { schoolBase, hub } = require('../../src/shared/school-address.cjs');
const campus = schoolBase();
const gate = campus + '/campus-entry.jpg';
const url = campus + '/wx-moments.html';
const sdk = 'https://res.wx.qq.com/open/js/jweixin-1.6.0.js';
const html = fs.readFileSync('dist/yuss121/wx-moments.html', 'utf8');
const webTitle = '校门口 · 网页对照';
const wanted = { title: '操场上见 · 朋友圈测试', imgUrl: campus + '/track-thumb.jpg', link: campus };
assert(!fs.existsSync('dist/wx-moments.html'));
assert(!html.split('<script>')[0].includes('track-thumb'));
assert.doesNotMatch(html, /onMenuShare|updateAppMessage|\/api\/(visits|homecoming)|campusEngine/);

function fakeSDK() {
  const calls = window.calls = { config: [], changes: [] };
  let ready, error;
  window.wx = {
    ready(cb) { ready = cb; },
    error(cb) { error = cb; },
    config(opts) {
      calls.config.push(opts.jsApiList);
      if (mode === 'config-timeout') return;
      if (mode === 'config-fail') error({ errMsg:'config:invalid signature PRIVATE_DETAIL' });
      ready();
      ready(); // SDK can signal ready after reporting a config error.
    },
    updateTimelineShareData({ title, imgUrl, link, fail, success }) {
      calls.changes.push({ title, imgUrl, link });
      if (mode === 'timeout') return;
      if (mode === 'success') success();
      else if (mode === 'denied') fail({ errMsg:'updateTimelineShareData:permission denied PRIVATE_DETAIL' });
      else if (mode === 'missing') fail({ err_msg:'updateTimelineShareData:fail_function_not_exist' });
      else fail({ errMsg:'PRIVATE_DETAIL' });
      success(); // A second callback must not erase a refusal.
    },
  };
  if (mode === 'unsupported') delete wx.updateTimelineShareData;
}

async function check(engine, options) {
  const browser = await engine.launch(options);
  try {
    const page = await browser.newPage({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Mobile MicroMessenger/8.0.55',
      isMobile: true, hasTouch: true, viewport: { width: 375, height: 663 },
    });
    const errors = [];
    let mode, signs, scripts;
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, async route => {
      const req = route.request(), dest = req.url();
      if (req.resourceType() === 'document' && dest.startsWith(url + '?')) {
        return route.fulfill({ contentType:'text/html; charset=utf-8', body: html });
      }
      if (dest === gate) return route.fulfill({ path:'assets/cards/campus-thumb.jpg' });
      if (dest === hub + '/api/wechat' && req.method() === 'POST') {
        signs.push(req.postDataJSON());
        assert.equal(req.headers()['x-yuss'], 'share-v1');
        if (mode === 'server') return route.fulfill({ status:503, json:{ error:'PRIVATE_DETAIL' } });
        if (mode === 'invalid') return route.fulfill({ json:{ error:'PRIVATE_DETAIL' } });
        return route.fulfill({ json:{
          appId:'PRIVATE_DETAIL', timestamp:1, nonceStr:'PRIVATE_DETAIL', signature:'PRIVATE_DETAIL',
        } });
      }
      if (dest === sdk) {
        scripts++;
        if (mode === 'sdk-fail') return route.abort();
        return route.fulfill({
          contentType:'application/javascript',
          body:'window.mode=' + JSON.stringify(mode) + ';(' + fakeSDK.toString() + ')()',
        });
      }
      errors.push(dest);
      return route.abort();
    });
    await page.addInitScript(() => {
      const timer = window.setTimeout;
      window.setTimeout = (fn, delay, ...args) => timer(fn, delay === 10000 ? 250 : delay, ...args);
    });
    for (const [scenario, id, status] of [
      ['success', 'timeline', '已接受参数'], ['denied', 'timeline', '无权限'],
      ['unsupported', 'timeline', '不支持'], ['missing', 'timeline', '不支持'],
      ['timeout', 'timeline', '响应超时'], ['other', 'timeline', '其他错误'],
      ['config-fail', 'config', '签名不匹配'], ['config-timeout', 'config', '响应超时'],
      ['sdk-fail', 'config', 'SDK 加载失败'], ['server', 'sign', '服务不可用'],
      ['invalid', 'sign', '响应异常'],
    ]) {
      mode = scenario;
      signs = [];
      scripts = 0;
      const raw = url + '?from=singlemessage&x=%2F&x=PRIVATE_DETAIL+in+url&case=' + mode;
      await page.goto(raw + '#ignored');
      const state = () => page.locator('#' + id).textContent();
      await page.waitForFunction(([key, text]) => document.getElementById(key).textContent === text,
        [id, status], { timeout: 5000 });
      await page.evaluate(() => {
        document.dispatchEvent(new Event('visibilitychange'));
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted:true }));
      });
      assert.equal(await state(), status);
      assert.deepEqual(signs, [{ url:raw }]);
      assert.equal(scripts, id === 'sign' ? 0 : 1);
      const trace = await page.evaluate(() => window.calls);
      if (id === 'sign' || mode === 'sdk-fail') assert.equal(trace, undefined);
      else {
        assert.deepEqual(trace.config, [['updateTimelineShareData']]);
        assert.deepEqual(trace.changes, id === 'timeline' && mode !== 'unsupported' ? [wanted] : []);
      }
      assert.equal(await page.title(), webTitle);
      assert.equal(await page.getAttribute('meta[property="og:title"]', 'content'), webTitle);
      for (const prop of ['og:image', 'og:image:url', 'og:image:secure_url'])
        assert.equal(await page.getAttribute('meta[property="' + prop + '"]', 'content'), gate);
      for (const rel of ['icon', 'image_src', 'apple-touch-icon'])
        assert.equal(await page.getAttribute('link[rel="' + rel + '"]', 'href'), gate);
      assert.equal(await page.locator('img').count(), 1);
      assert(await page.locator('img').isVisible());
      assert.equal(await page.getAttribute('img','src'), gate);
      assert.doesNotMatch(await page.innerText('body'), /PRIVATE_DETAIL|ignored|%2F/);
      assert.deepEqual(errors, []);
    }
    console.log(engine.name(), 'isolated Moments setup, refusals, metadata, timeouts and foreground OK');
  } finally {
    await browser.close();
  }
}
(async () => {
  await check(chromium, { channel:'chrome', headless:true });
  await check(webkit, {});
})().catch(e => { console.error(e); process.exitCode = 1; });
