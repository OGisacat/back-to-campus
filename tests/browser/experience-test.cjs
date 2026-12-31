// Mobile + desktop controls, local avatar editor, manual playback and clock.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs'),
  path = require('node:path');
const root = pathToFileURL(path.resolve('offline/云大附中-2012.html')).href;
const shots = process.env.SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const errors = [];
  try {
    const { kunming, gateMessage } = await import(
      'data:text/javascript;base64,' + fs.readFileSync('src/shared/campus-time.js').toString('base64')
    );
    const eve = kunming(Date.UTC(2026, 11, 31, 15, 59)),
      midnight = kunming(Date.UTC(2026, 11, 31, 16));
    assert.equal(eve.clock, '23:59');
    assert.equal(midnight.clock, '00:00');
    assert.equal(midnight.dateText, '二〇二七年一月一日');
    assert.equal(midnight.age, '一百');
    assert.deepEqual(gateMessage(eve), ['热烈庆祝云大附中建校九十九周年', '一九二七   —   二〇二六']);
    assert.deepEqual(gateMessage(midnight), ['热烈庆祝云大附中建校一百周年', '一九二七   —   二〇二七']);
    for (const [label, width, height, phone] of [
      ['pc', 1353, 679, false],
      ['mobile', 390, 844, true],
    ]) {
      const p = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone });
      p.on('pageerror', (e) => errors.push(e.message));
      const open = async (q) => {
        await p.goto(root + q);
        await p.waitForSelector('body[data-ready="1"]', { timeout: 60000 });
        await p.waitForTimeout(660);
      };
      const shot = async (name) => {
        if (!shots) return;
        await p.waitForTimeout(330);
        await p.screenshot({ path: path.join(shots, label + '-' + name + '.jpg'), quality: 93 });
      };
      const press = (q) => (phone ? p.tap(q) : p.click(q));
      const design = () => p.locator('#coatCanvas').evaluate((c) => c.toDataURL().slice(100));
      const fit = async (q) => {
        const ok = await p
          .locator(q)
          .evaluate((d) => [d.clientWidth, d.scrollWidth, d.clientHeight, d.scrollHeight]);
        assert(ok[0] + 2 >= ok[1], q + ' overflows ' + ok);
        console.log(label, q, ok);
      };
      const separated = async (selector) => {
        const collisions = await p.evaluate((selector) => {
          const visible = Array.from(document.querySelectorAll(selector))
            .filter((el) => el.offsetWidth && el.offsetHeight);
          const pairs = [];
          for (let i = 0; i < visible.length; i++) {
            const a = visible[i].getBoundingClientRect();
            for (const other of visible.slice(i + 1)) {
              const b = other.getBoundingClientRect();
              if (
                Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2
              ) pairs.push([visible[i].id || visible[i].className, other.id || other.className]);
            }
          }
          return pairs;
        }, selector);
        assert.deepEqual(collisions, [], label + ' overlapping controls at ' + JSON.stringify(p.viewportSize()));
      };
      const hudGroups =
        '#brand, .eraPicker, .doorNav, #skyControls, #mini, #keys, #credit, #sendNote, #style,' +
        ' #parkingNav, #washroomNav, #stallAction, #classActions, #paceSwitch, #move, #altitude button, #quitWalk';
      await open('?book=face&uniform=black');
      await p.waitForSelector('#faceOptions');
      await fit('#returns');
      await shot('editor');
      const base = await design();
      assert.equal(await p.locator('#editFace,#wearIt,#wearMix').count(),0);
      await press('#hairOptions button[value=bob]');
      await press('#toneOptions button[value="2"]');
      await press('#framesOptions button[value=round]');
      await press('[data-detail=features]');
      await p.locator('[name=smile]').fill('92');
      await p.locator('[name=jaw]').fill('51');
      await p.waitForTimeout(250);
      assert.notEqual(base,await design());
      await shot('changed-face');
      await press('#faceCancel');
      await p.waitForSelector('#returns',{state:'hidden'});
      await press('#returnBook');
      await press('[data-tab=uniform]');
      await shot('reverted');
      assert.equal(await p.inputValue('[name=jaw]'),'0');
      assert.equal(await p.inputValue('[name=smile]'),'30');
      assert.equal(await p.getAttribute('#hairOptions [aria-pressed=true]','value'),'tail');
      assert.equal(await p.getAttribute('#toneOptions [aria-pressed=true]','value'),'1');
      assert.equal(await p.getAttribute('#framesOptions [aria-pressed=true]','value'),'none');
      assert.equal(await design()===base,true,'Cancelled draft must restore the exact rendering');
      await press('#hairOptions button[value=part]');
      await press('#framesOptions button[value=square]');
      await press('[data-detail=features]');
      await p.locator('[name=eye]').fill('70');
      await press('[data-detail=clothes]');
      await press('#wearChoice button[value=orange]');
      assert.equal(await p.getAttribute('#coatZoom','aria-pressed'),'true');
      await shot('clothes');
      await press('#faceSave');
      assert.equal(await p.getAttribute('#passCanvas','data-outfit'),'orange');
      await shot('saved-portrait');
      await press('[data-tab=uniform]');
      assert.equal(await p.inputValue('[name=eye]'),'70');
      await press('#faceSave');
      await press('#returns .close');
      await open('?spot=westentry');
      assert.match(await p.innerText('#here'), /西楼车棚坡口/);
      assert(await p.isVisible('#parkingNav'));
      await open('?spot=baysteps');
      assert.match(await p.innerText('#here'), /门前宽阶|雨棚台阶/);
      assert(await p.isHidden('#parkingNav'));
      assert(!/2012|二〇一二/.test(await p.locator('#hud').innerText()));
      await shot('hall');
      // The time selector is independent and Chinese on all screens.
      assert.equal(await p.locator('#lang,#flowerCompare,#tools #day').count(),0);
      assert(await p.isVisible('#day'));
      await press('#day');
      assert.equal(await p.getAttribute('#day','data-light'),'sunset');
      for (const [w, h] of phone
        ? [[320, 568], [390, 844], [568, 320], [844, 390], [1024, 512]]
        : [[800, 600], [1091, 690], [1366, 768]]) {
        await p.setViewportSize({ width: w, height: h });
        await separated(hudGroups);
        await press('#mini');
        await p.waitForSelector('#atlas[open]');
        await press('#yardView');
        await separated('#atlas .scope, #mapReturn, #atlas .zoom, #atlas .close, #atlas .mapHint');
        assert(await p.locator('#goWenchang').evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
        await press('#atlas .close');
      }
      await p.setViewportSize({ width, height });
      await press('#day');
      assert.equal(await p.getAttribute('#day','data-light'),'night');
      await press('#day');
      assert.equal(await p.getAttribute('#day','data-light'),'day');
      if (phone) {
        assert(await p.isVisible('#paceSwitch'));
        await press('#help');
        assert.equal(await p.locator('#lookPad, #lookStick').count(), 0);
        assert.equal(await p.locator('.thumbpad').count(), 1);
        assert(await p.isVisible('#stickSettings'));
        await press('#strafeMode');
        assert(await p.isVisible('#strafeHint'));
        assert.equal(await p.getAttribute('#strafeMode','aria-pressed'),'true');
        await shot('walk-strafe');
        await press('#about .close');
        await open('?spot=baysteps');
        await press('#help');
        assert.equal(await p.getAttribute('#strafeMode','aria-pressed'),'true');
        await press('#turnMode');
        assert(await p.isVisible('#turnHint'));
        assert.equal(await p.getAttribute('#turnMode','aria-pressed'),'true');
        await press('#about .close');
        for (const [w, h] of [
          [390, 844],
          [320, 568],
          [844, 390],
          [667, 375],
          [375, 667],
        ]) {
          await p.setViewportSize({ width: w, height: h });
          await press('#paceRun');
          assert.equal(await p.getAttribute('#paceRun', 'aria-pressed'), 'true');
          await shot('pace-' + w + 'x' + h);
          const overlap = await p.evaluate(() => {
            const run = document.querySelector('#paceSwitch').getBoundingClientRect();
            return [
              'move',
              'sendNote',
              'altitude',
              'parkingNav',
              'classActions',
              'quitWalk',
              'keys',
              'credit',
              'returnBook',
              'washroomNav',
              'stallAction',
            ].filter((k) => {
              const b = document.getElementById(k).getBoundingClientRect();
              return (
                b.width &&
                b.height &&
                Math.min(run.right, b.right) - Math.max(run.left, b.left) > 1 &&
                Math.min(run.bottom, b.bottom) - Math.max(run.top, b.top) > 1
              );
            });
          });
          assert.deepEqual(overlap, []);
          await press('#paceWalk');
          assert.equal(await p.getAttribute('#paceWalk', 'aria-pressed'), 'true');
        }
        await p.setViewportSize({ width, height });
      } else {
        await p.mouse.move(632, 380);
        await p.mouse.down({ button: 'right' });
        await p.mouse.move(785, 345, { steps: 5 });
        await p.mouse.up({ button: 'right' });
        await p.mouse.wheel(0, -341);
        await p.waitForTimeout(630);
        await shot('lens');
        await p.keyboard.press('0');
        await shot('level');
        if (await p.evaluate(() => !!document.body.requestPointerLock)) {
          await press('#lookMode');
          await p.waitForFunction(() => document.pointerLockElement === document.getElementById('main'));
          await p.keyboard.press('h');
          await p.waitForFunction(() => !document.pointerLockElement);
          await press('#about .close');
        }
      }
      await open('?class=302');
      assert.deepEqual(await p.locator('#classActions button').evaluateAll(buttons=>buttons.map(el=>el.id)),
        ['sit','seatChoice','chalkSwitch']);
      await shot('green');
      await press('#help');
      await press('#bellControl');
      await fit('#bellPanel');
      assert.equal(await p.locator('#bellPanel audio,#bellPanel iframe,#bellPanel a').count(), 0);
      assert.equal(await p.locator('#bellPanel .bellListen').count(), 2);
      await shot('sound');
      await press('[data-bell=begin] .bellListen');
      assert.match(await p.innerText('#bellStatus'), /上课铃/);
      await press('[data-bell=end] .bellListen');
      assert.match(await p.innerText('#bellStatus'), /下课铃/);
      const firstBell = p.locator('[data-bell=begin] .bellListen'),
        lastBell = p.locator('[data-bell=end] .bellListen');
      assert.equal(await firstBell.getAttribute('aria-pressed'), 'false');
      assert.equal(await lastBell.getAttribute('aria-pressed'), 'true');
      await press('[data-bell=end] .bellListen');
      assert.equal(await lastBell.getAttribute('aria-pressed'), 'false');
      assert(await p.isHidden('#bellStatus'));
      await press('#bellPanel .close');
      await open('?bells=1');
      await p.waitForSelector('#bellPanel[open]');
      await press('[data-bell=begin] .bellListen');
      await p.waitForFunction(
        () => document.querySelector('[data-bell=begin] .bellListen').getAttribute('aria-pressed') === 'false',
        null,
        { timeout: 11000 },
      );
      assert(await p.isHidden('#bellStatus'));
      await press('#bellPanel .close');
      await open('?spot=irongate');
      await shot('led');
      await press('#fest');
      await shot('led-anniversary');
      await open('?spot=slope');
      await shot('field-wall');
      await open('?spot=sidegate');
      await shot('school-gate-west');
      await press('#mini');
      await p.waitForSelector('#atlas[open]');
      assert.equal(await p.getAttribute('#yardView', 'aria-pressed'), 'true');
      await fit('#atlas');
      await shot('west-map');
      await press('#goWenchang');
      await p.waitForSelector('body[data-walk="wenchang"]');
      await separated(hudGroups);
      await press('#quitWalk');
      await open('?spot=wenchang');
      await shot('alley-gate');
      await open('?spot=dining');
      await shot('staff-hall');
      await open('?spot=canteen');
      await shot('dining-room');
      await open('?spot=parkstairs');
      await shot('second');
      await open('?spot=gallerygate');
      await shot('grille');
      await p.close();
    }
    assert.deepEqual(errors, []);
    console.log(
      'Kunming date rollover, avatar, privacy, clothing, camera, walk/run, bell controls and hall passed',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 610));
  process.exitCode = 1;
});
