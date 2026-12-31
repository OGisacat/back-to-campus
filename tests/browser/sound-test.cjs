// Observe the page's own Web Audio graph. No microphone, network, or
// imported files are needed. Measure output rather than only button labels.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const root = pathToFileURL(path.resolve('offline/云大附中-2012.html')).href;
(async () => {
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 960, height: 665 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
      const C = AudioContext;
      window.tracks = [];
      window.classBells = [];
      window.shoes = [];
      window.noiseHits = [];
      window.AudioContext = class extends C {
        constructor(...args) {
          super(...args);
          this.notes = 0;
          window.tracks.push(this);
        }
        createDynamicsCompressor() {
          const c = super.createDynamicsCompressor();
          this.meter = this.createAnalyser();
          this.meter.fftSize = 4096;
          c.connect(this.meter);
          return c;
        }
        createBufferSource() {
          const src = super.createBufferSource();
          const old = src.start.bind(src);
          src.start = (...args) => {
            this.notes++;
            // One-shot filtered noise is used for impacts and the former grille.
            // Ignore the three continuous ambience loops and shoe samples.
            if (src.buffer?.duration === 4 && !src.loop && args.length === 3)
              window.noiseHits.push(args[2]);
            if (src.buffer?.sampleRate === 24000 && src.buffer.duration > 3 && !src.loop)
              window.classBells.push(src.buffer.getChannelData(0).slice());
            if (src.buffer?.sampleRate === 24000 && src.buffer.duration < 0.5)
              window.shoes.push({ t: this.currentTime, rate: src.playbackRate.value });
            return old(...args);
          };
          return src;
        }
        rms() {
          const f = new Float32Array(this.meter.fftSize);
          this.meter.getFloatTimeDomainData(f);
          return Math.sqrt(f.reduce((sum, v) => sum + v * v, 0) / f.length);
        }
      };
    });
    const pressed = (sel) => p.locator(sel).getAttribute('aria-pressed');
    const loaded = () => p.waitForSelector('body[data-ready="1"]');
    const signal = () => p.evaluate(() => window.tracks.find((c) => c.meter)?.rms() || 0);
    const starts = () => p.evaluate(() => window.tracks.find((c) => c.meter)?.notes || 0);
    await p.goto(root + '?opening=');
    await p.waitForSelector('#enter');
    assert.equal(await pressed('#introMute'), 'true');
    await p.click('#introMute');
    assert.equal(await pressed('#introMute'), 'false');
    await p.click('#enter');
    await loaded();
    assert.equal(await pressed('#audio'), 'false');
    assert.equal(await starts(), 0);
    assert.equal(await p.evaluate(() => window.classBells.length), 0);
    await p.goto(root + '?spot=court');
    await loaded();
    assert.equal(await pressed('#audio'), 'false');
    await p.keyboard.press('v');
    assert.equal(await pressed('#audio'), 'true');
    await p.waitForFunction(() => window.tracks.some((c) => c.meter && c.rms() > 0.00004));
    const ambient = await signal();
    const before = await starts();
    await p.keyboard.down('w');
    await p.waitForFunction(() => window.shoes.length >= 3);
    await p.keyboard.up('w');
    const steps = await starts();
    await p.keyboard.press('Space');
    await p.waitForFunction((n) => window.tracks.some((c) => c.meter && c.notes >= n + 5), steps);
    const hop = await starts();
    await p.click('#audio');
    await p.waitForTimeout(510);
    assert((await signal()) < 0.00001, 'Sound still playing after mute');
    await p.keyboard.press('Space');
    await p.waitForTimeout(1100);
    assert.equal(await starts(), hop);
    await p.goto(root + '?opening=');
    await p.waitForSelector('#enter');
    assert.equal(await pressed('#introMute'), 'false');
    await p.click('#introMute');
    await p.click('#enter');
    await loaded();
    assert.equal(await pressed('#audio'), 'true');
    assert(await p.evaluate(() => window.tracks.some((c) => c.meter)));
    await p.waitForFunction(() => window.classBells.length === 1);
    const { chimePCM: renderBell } = await import(
      'data:text/javascript;base64,' + require('node:fs').readFileSync('src/audio/campus-chime.js').toString('base64')
    );
    const dismissal = renderBell('end').data;
    assert.deepEqual(
      await p.evaluate(() => [
        window.classBells[0].length,
        ...Array.from(
          window.classBells[0].filter((v, i) => i % 421 === 0),
          (v) => Math.round(v * 32767),
        ),
      ]),
      [
        dismissal.length,
        ...Array.from(
          dismissal.filter((v, i) => i % 421 === 0),
          (v) => Math.round(v * 32767),
        ),
      ],
    );
    await p.keyboard.press('r');
    await p.waitForTimeout(750);
    assert.equal(
      await p.evaluate(() => window.classBells.length),
      1,
      'Revisiting the gate repeated the welcome bell',
    );
    assert.equal(await p.locator('#bellPanel audio').count(), 0);
    await p.goto(root + '?class=103');
    await loaded();
    assert.equal(await p.evaluate(() => window.classBells.length), 0);
    await p.click('#sit');
    await p.waitForFunction(() => window.classBells.length === 1);
    await p.click('#sit');
    await p.waitForFunction(() => window.classBells.length === 2);
    const { chimePCM } = await import(
      'data:text/javascript;base64,' + require('node:fs').readFileSync('src/audio/campus-chime.js').toString('base64')
    );
    for (const [i, name] of ['begin', 'end'].entries()) {
      const samples = await p.evaluate((i) => {
        const data = window.classBells[i];
        return [
          data.length,
          ...Array.from(
            data.filter((v, j) => j % 191 === 0),
            (v) => Math.round(v * 32767),
          ),
        ];
      }, i);
      const { data } = chimePCM(name);
      assert.deepEqual(
        samples,
        [
          data.length,
          ...Array.from(
            data.filter((v, j) => j % 191 === 0),
            (v) => Math.round(v * 32767),
          ),
        ],
        name + ' audio mismatch',
      );
    }
    // Independent shoe volume applies to actual steps, the preview and
    // takeoff/landing. Moving the slider must not unmute the rest of campus.
    await p.goto(root+'?spot=court');
    await loaded();
    await p.click('#help');
    assert.equal(await p.inputValue('#footLevel'),'40');
    assert.equal(await p.inputValue('#ambience'),'35');
    await p.click('#muteAmbience');
    assert.equal(await p.inputValue('#ambience'),'0');
    assert.equal(await p.inputValue('#footLevel'),'40');
    await p.click('#muteAmbience');
    assert.equal(await p.inputValue('#ambience'),'35');
    await p.click('#playSteps');
    await p.waitForFunction(()=>window.shoes.length===2);
    const setSteps = async value=>p.locator('#footLevel').evaluate((el,n)=>{
      el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}));
    },String(value));
    await setSteps(0);
    assert.equal(await p.innerText('#footValue'),'0%');
    assert(await p.isDisabled('#playSteps'));
    await p.click('#about .close');
    const silentStart = await starts();
    await p.keyboard.down('w');
    await p.waitForTimeout(700);
    await p.keyboard.press('Space');
    await p.waitForFunction(()=>document.getElementById('hud').dataset.motion==='ground');
    await p.keyboard.up('w');
    assert.equal(await starts(),silentStart);
    assert.equal(await pressed('#audio'),'true');
    await p.reload();await loaded();await p.click('#help');
    assert.equal(await p.inputValue('#footLevel'),'0');
    await setSteps(60);
    assert.equal(await p.inputValue('#ambience'),'35');
    await p.click('#playSteps');
    await p.waitForFunction(()=>window.shoes.length===2);
    await p.click('#about .close');
    await p.click('#audio');
    await p.click('#help');
    assert(await p.isDisabled('#playSteps'));
    await setSteps(40);assert(await p.isDisabled('#playSteps'));
    await p.click('#about .close');await p.click('#audio');
    console.log('Footstep level, two-step preview, master mute, zero-volume landing and reload OK');
    await p.goto(root + '?spot=gallerygate');
    await loaded();
    assert.equal(await pressed('#audio'), 'true');
    assert.equal(await starts(), 0);
    await p.keyboard.down('w');
    // Cross the lobby threshold, through the opening leaves, with the sound on.
    await p.waitForFunction(() => window.shoes.length >= 5);
    await p.keyboard.up('w');
    assert.deepEqual(await p.evaluate(() => window.noiseHits), [], 'Unexpected gate sound in the west gallery');
    assert.deepEqual(errors, []);
    console.log(
      'Web Audio passed. Intro, persisted mute, direct landing, ambient RMS, strides and takeoff/landing',
      ambient,
      before,
      steps,
      hop,
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
