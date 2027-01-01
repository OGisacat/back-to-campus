// Exercise the built share pages on a phone-sized browser. No real signing,
// counter writes, recordings or network. Measure the signal at the bell gain.
const { chromium, webkit } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { hub, schoolBase, inviteURL, classInviteURL } = require('../../src/shared/school-address.cjs');
const cards = require('../../src/shared/invites.json');

function observeAudio() {
  const state = window.observed = { bells: [], meters: [], peak: 0, clips: [], buses: [] };
  // Check every paint of the reveal, including sharing links whose
  // first metadata image is a classroom or track thumbnail.
  state.reveal=[];
  function opening() {
    if (document.body?.dataset.intro==='opening') {
      const main=document.getElementById('main');
      const clean=getComputedStyle(main).filter==='none' && getComputedStyle(main).transform==='none';
      state.reveal.push(clean && !document.querySelector('#frontHaze,#blink img,#blink canvas,#glare') &&
        document.getElementById('loading').hidden && !document.getElementById('openingPhoto').getClientRects().length);
    }
    if(!document.body?.dataset.ready)requestAnimationFrame(opening);
  }
  requestAnimationFrame(opening);
  let gesture = null;
  const activate = (event) => {
    if (!event.isTrusted) return;
    gesture = event;
    setTimeout(() => { if (gesture === event) gesture = null; }, 0);
  };
  for (const type of ['click', 'keydown']) window.addEventListener(type, activate, true);
  function stamp() {
    return { phase: document.body.dataset.intro, gesture: gesture?.type || null };
  }
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    if (this.src.startsWith('blob:')) state.clips.push(stamp());
    return play.apply(this, args);
  };
  // UI taps also use a long noise buffer. Only the bell connects through a
  // single gain to the destination, bypassing the ambient compressor.
  const targets = new WeakMap(), direct = new WeakSet();
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (end, ...args) {
    if (this instanceof AudioBufferSourceNode) targets.set(this,end);
    if (end === this.context.destination) {
      if (this instanceof DynamicsCompressorNode) state.buses.push(this.context);
      if (this instanceof GainNode) {
        direct.add(this);
        const meter = this.context.createAnalyser();
        meter.fftSize = 4096;
        connect.call(this, meter);
        state.meters.push(meter);
      }
    }
    return connect.call(this, end, ...args);
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (direct.has(targets.get(this))) state.bells.push(stamp());
    return start.apply(this, args);
  };
  const signal = new Float32Array(4096);
  const poll = () => {
    for (const meter of state.meters) {
      meter.getFloatTimeDomainData(signal);
      for (const sample of signal) state.peak = Math.max(state.peak, Math.abs(sample));
    }
    if (state.peak < 0.001) requestAnimationFrame(poll);
  };
  requestAnimationFrame(poll);
}

function shortSilentClip() {
  // One second of PCM silence to exercise a user-supplied local override.
  const b = Buffer.alloc(16044);
  b.write('RIFF');
  b.writeUInt32LE(b.length - 8, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(16000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(16000, 40);
  return {name:'local-end.wav',mimeType:'audio/wav',buffer:b};
}

async function main() {
  const safari = process.argv.includes('--webkit');
  const browser = safari ? await webkit.launch() : await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required'],
  });
  const errors = [], writes = [];
  let visits = 0, fallback = false;
  try {
    const page = await browser.newPage({
      isMobile: true, hasTouch: true, viewport: {width: 390, height: 780},
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile MicroMessenger/8.0',
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(30000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:\/\//, r => {
      const q = r.request(), u = new URL(q.url());
      if (u.origin !== hub) return r.abort();
      if (q.method() === 'GET' && q.resourceType() === 'document') {
        const file = 'dist' + u.pathname.replace(/\/$/, '') + '/index.html';
        return r.fulfill({contentType:'text/html;charset=utf-8', body:fs.readFileSync(file)});
      }
      if (q.method() === 'GET' && u.pathname === '/api/homecoming') {
        return r.fulfill({json:{ok:true,stats:{total:0,classes:[],years:[],colors:[]}}});
      }
      if (q.method() === 'POST' && u.pathname === '/api/visits') {
        visits++;
        return r.fulfill({json:{ok:true,number:1,total:1}});
      }
      if (q.method() === 'POST' && u.pathname === '/api/wechat') {
        return r.fulfill({json:{appId:'mock',timestamp:1,nonceStr:'mock',signature:'test'}});
      }
      if (q.method() !== 'GET') writes.push(q.method() + ' ' + u.pathname);
      if (q.method() === 'GET' && /\.(webp|jpg|js|bin)$/.test(u.pathname) && fs.existsSync('dist' + u.pathname))
        return r.fulfill({path:'dist' + u.pathname});
      return r.abort();
    });
    await page.addInitScript(observeAudio);
    await page.addInitScript(() => {
      window.wx = {config(){this.f()}, ready(fn){this.f=fn}, error(){},
        onMenuShareAppMessage(){},onMenuShareTimeline(){}};
      if (sessionStorage.forcePhotos) {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind,...args) {
          return kind === 'webgl2' ? null : get.call(this,kind,...args);
        };
      }
    });
    const ready = () => page.waitForSelector('body[data-ready]', {state:'attached'});
    const get = () => page.evaluate(() => ({
      bells: observed.bells, peak: observed.peak, clips: observed.clips,
      phase: document.body.dataset.intro, render: document.body.dataset.ready,
      contexts: observed.buses.map(c => c.state),
    }));
    async function open(url) {
      await page.goto(url);
      await page.waitForSelector('body[data-intro="waiting"] #enter');
      assert.equal(page.url(), url);
      assert.equal(await page.locator('body[data-ready], dialog[open]').count(), 0);
      const state = await get();
      assert.equal(state.bells.length + state.clips.length, 0);
      assert.equal(state.peak, 0);
    }
    async function verifyBell(gesture = 'click') {
      await ready();
      await page.waitForFunction(() => observed.peak > 0.0001, null, {timeout:7000}).catch(() => {});
      const s = await get();
      console.log('Entered', page.url().slice(hub.length), s.render, gesture, 'bell peak', s.peak.toFixed(4));
      assert.deepEqual(s.bells, [{phase:'opening',gesture}]);
      assert.equal(s.phase,'done');
      assert(s.peak > 0.0001, JSON.stringify(s));
      if (fallback) assert.equal(s.render, 'tour');
      if (s.render === '1') assert.deepEqual(s.contexts,['running']);
      assert.equal(await page.locator('#sharePanel[open]').count(),0);
    }
    for (const card of cards) {
      const suffix = card.id === 'track' ? '?from=timeline' : '?from=singlemessage&isappinstalled=0';
      await page.emulateMedia({reducedMotion: card.id === 'classroom' ? 'no-preference' : 'reduce'});
      await open(inviteURL(card) + suffix);
      if (card.id === 'gate') assert.equal(visits,0);
      if (card.id === 'classroom') await page.touchscreen.tap(22, 215);
      else await page.tap('#enter');
      await verifyBell();
      if (card.id==='classroom') {
        const reveal=await page.evaluate(()=>observed.reveal);
        assert(reveal.length && reveal.every(Boolean),'the entire opening must be free of cover images and blur');
      }
      if ((await get()).render === '1') {
        assert.match(await page.innerText('#here'), /正门/);
        assert.equal(await page.locator('#notice.arrivalTip, #notice button').count(),0,
          'no early court invitation at the gate');
        await page.evaluate(async () => {
          const ctx = observed.buses[0];
          await ctx.suspend();
          window.dispatchEvent(new Event('pageshow'));
          window.dispatchEvent(new Event('focus'));
        });
        await page.waitForFunction(() => observed.buses[0].state === 'running');
        await page.evaluate(() => {
          window.dispatchEvent(new Event('pagehide'));
          window.dispatchEvent(new Event('pageshow'));
        });
        await page.waitForFunction(() => observed.buses[0].state === 'running');
      }
      assert.equal((await get()).bells.length,1);
    }
    assert.equal(visits,1, 'only one arrival across shared covers');
    await open(classInviteURL(2015,8) + '&from=groupmessage');
    await page.keyboard.press('Enter');
    await verifyBell('keydown');
    await page.waitForSelector('#returns[open]');
    assert.equal(await page.inputValue('#alYear'),'2015');
    assert.equal(await page.inputValue('#alClass'),'8');
    assert.ok((await page.inputValue('#alName')).length>=2);
    assert.equal(await page.locator('#extraFields,#alTrim').count(),0);
    assert.equal(await page.getAttribute('#passCanvas','data-trim'),'blue');
    assert.equal(await page.inputValue('#alNumber'),'');
    await open(schoolBase() + '?share=track');
    await page.tap('#introBells');
    await page.waitForSelector('#bellPanel[open]');
    await page.tap('#bellPanel .close');
    await page.tap('#introMute');
    assert.equal((await get()).phase,'waiting');
    await page.tap('#enter');
    await ready();
    assert.equal((await get()).bells.length,0);
    await open(schoolBase());
    assert.equal(await page.getAttribute('#introMute','aria-pressed'),'false');
    await page.tap('#introMute');
    await page.tap('#enter');
    await verifyBell();
    await open(schoolBase() + '?share=classroom');
    await page.tap('#introBells');
    const chooser = page.waitForEvent('filechooser');
    await page.tap('[data-bell="end"] .bellPick');
    await (await chooser).setFiles(shortSilentClip());
    await page.waitForFunction(() => document.getElementById('bellStatus').textContent.includes('已在本机记住'));
    assert.equal((await get()).phase, 'waiting');
    await page.tap('#bellPanel .close');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await open(inviteURL(cards[2]));
    await page.tap('#enter');
    await page.tap('#blink');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Space');
    await page.keyboard.press('Enter');
    assert.equal((await get()).phase, 'opening', 'extra taps and keys must not skip the blink');
    assert.equal(await page.locator('body[data-ready]').count(),0);
    await ready();
    const custom = await get();
    assert.deepEqual(custom.clips,[{phase:'opening',gesture:'click'}]);
    assert.deepEqual(custom.bells,[]);
    console.log('Local recording restored, immediate tap and fast second tap produced one play');
    await page.emulateMedia({reducedMotion:'reduce'});
    await open(schoolBase() + '?share=gate');
    await page.tap('#introBells');
    await page.tap('[data-bell="end"] .bellReset');
    await page.tap('#bellPanel .close');
    await page.tap('#enter');
    await verifyBell();
    await page.evaluate(() => { sessionStorage.forcePhotos='1'; });
    fallback = true;
    await open(inviteURL(cards[1]));
    await page.tap('#enter');
    await verifyBell();
    assert.equal(await page.locator('#tour').evaluate(el => !!el.inert),false);
    await open(schoolBase()+'?opening=0');
    await page.keyboard.press('Escape');
    assert.equal((await get()).phase,'waiting');
    await page.goto(schoolBase()+'?spot=gate');
    await ready();
    assert.equal(await page.isVisible('#enter'),false);
    assert.equal((await get()).bells.length,0);
    assert.equal(visits,1);
    assert.deepEqual(errors,[]);
    assert.deepEqual(writes,[]);
    console.log('Share, replay, blank tap, keyboard, consent, single arrival, mute and photo fallback OK');
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1});
