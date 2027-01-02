// Exercise room finding and local-only audio with a generated, silent PCM file.
const { chromium } = require('playwright'),
  fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const root = pathToFileURL(path.resolve('offline/云大附中-2012.html')).href;
const out = process.env.SHOTS;
if (out) fs.mkdirSync(out, { recursive: true });
function silence() {
  const buffer = Buffer.alloc(44 + 16000 * 15);
  buffer.write('RIFF');
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(8000, 24);
  buffer.writeUInt32LE(16000, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(buffer.length - 44, 40);
  return { buffer, name: 'local-test.wav', mimeType: 'audio/wav' };
}
async function run() {
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    for (const mobile of [false, true]) {
      const p = await browser.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 850 },
        hasTouch: mobile,
        isMobile: mobile,
      });
      p.setDefaultTimeout(17000);
      p.on('console', (log) => {
        if (log.type() === 'error') console.log('Console', log.text().slice(0, 120));
      });
      const errors = [];
      p.on('pageerror', (e) => {
        console.log('PageError', e.message);
        errors.push(e.message);
      });
      p.on('request', (r) => {
        if (/^http/.test(r.url())) errors.push('Unexpected network request');
      });
      await p.context().setOffline(true);
      const snap = async (name, ms = 500) => {
        await p.waitForTimeout(ms);
        if (out)
          await p.screenshot({ path: path.join(out, (mobile ? 'm-' : 'd-') + name + '.jpg'), quality: 93 });
      };
      const click = (s) => (mobile ? p.tap(s) : p.click(s));
      const goto = async (q) => {
        await p.goto(root + q);
        await p.waitForSelector('body[data-ready="1"]');
        await p.waitForTimeout(830);
      };
      const here = () => p.locator('#here').innerText();
      await goto('?spot=bikes&event=0');
      await click('#parkingNav [data-go="racks"]');
      await snap('cycle-deck', 866);
      assert.match(await here(), /自行车/);
      await click('#goThird');
      await p.waitForSelector('body[data-walk="third"]');
      await click('#quitWalk');
      await click('#goSecond');
      await p.waitForSelector('body[data-walk="cycle"]');
      await click('#quitWalk');
      await click('#parkingNav [data-go="motorbay"]');
      await snap('electric-deck', 888);
      assert.match(await here(), /电动车/);
      await click('#goSecond');
      await p.waitForSelector('body[data-walk="second"]');
      await click('#quitWalk');
      assert.equal(await p.locator('#hud [data-go="min"]').count(),0);
      await click('#mini');
      await click('#places [data-id="min"]');
      await p.waitForFunction(()=>document.querySelector('#here').textContent.includes('敏苑'));
      assert.match(await here(), /敏苑/);
      await click('#mini');
      await click('#goWest');
      await p.waitForSelector('body[data-walk="west"]');
      await snap('west-bend', 426);
      await click('#quitWalk');
      await click('#mini');
      await click('#goMin');
      await p.waitForSelector('body[data-walk="min"]');
      await snap('under-trees', 412);
      await click('#quitWalk');
      await click('#findClass');
      await click('#goTower');
      await p.waitForSelector('body[data-walk="tower"]');
      await click('#quitWalk');
      await goto('?class=302');
      assert.deepEqual(await p.locator('#classActions button').evaluateAll(buttons=>buttons.map(el=>el.id)),
        ['sit','seatChoice','chalkSwitch']);
      await snap('green-desks');
      await click('#findClass');
      await click('#roomPlan summary');
      assert.equal(await p.locator('#roomSketch [data-sketch]').count(), 6);
      assert.equal(await p.locator('[data-sketch="mn-205"]').count(), 1);
      await click('[data-sketch="mn-205"]');
      assert.match(await p.innerText('#chosenClass'), /初三（5）班/);
      await click('[data-sketch="mw-203"]');
      assert.match(await p.innerText('#chosenClass'), /初三（3）班/);
      assert.equal(await p.locator('#roomSketch .floorStair').count(), 3);
      assert.equal(await p.locator('#roomSketch .floorGate').count(), 1);
      assert.equal(await p.locator('#roomSketch .floorWC').count(), 2);
      assert.equal(await p.locator('#roomSketch .floorGate').textContent(), '通毅苑');
      const stair2 = await p.locator('#roomSketch .floorStair').filter({hasText:'2梯'}).boundingBox();
      const wc = await p.locator('#roomSketch [data-facility="mn"]').boundingBox();
      assert(stair2 && wc && stair2.x+stair2.width <= wc.x+.5 && Math.abs(stair2.y-wc.y)<1);
      await snap('min-map');
      await click('#grades button:first-child');
      assert.equal(await p.locator('#roomSketch [data-sketch]').count(), 14);
      await click('[data-sketch="cc-203"]');
      assert.match(await p.innerText('#classSide'), /主操场/);
      await click('[data-sketch="cc-204"]');
      assert.match(await p.innerText('#classSide'), /内院/);
      assert.equal(await p.locator('#roomSketch .floorWC').count(), 2);
      assert.equal(await p.locator('#roomSketch .floorStair').count(), 4);
      await snap('cheng-map');
      await p.locator('#roomSketch .floorWC').first().click();
      await snap('wc-door', 900);
      await p.waitForSelector('#washroomNav:not([hidden])');
      assert.deepEqual(await p.locator('#washroomNav button').allTextContents(), ['女卫生间', '男卫生间']);
      await click('#washroomNav [data-side="men"]');
      await p.waitForFunction(() => document.getElementById('here').textContent.includes('男卫生间'));
      assert(await p.isHidden('#washroomNav'));
      await snap('wc-men', 580);
      await goto('?spot=gallerygate');
      await click('#floors');
      await p.selectOption('#wingList', 'mw');
      const westStair=p.locator('#landingList [data-stair="mw-3"]');
      assert.equal(await westStair.innerText(), '西楼3号梯');
      assert.match(await westStair.getAttribute('aria-label'), /西楼.*3 号楼梯/);
      assert.equal(await p.locator('#landingList [data-facility="mw"]').count(),1);
      await click('#landingList [data-facility="mn"]');
      await snap('north-facility', 900);
      await click('#washroomNav [data-side="women"]');
      await p.waitForFunction(() => document.getElementById('here').textContent.includes('女卫生间'));
      assert(await p.isHidden('#washroomNav'));
      await snap('wc-women', 580);
      assert.match(await p.innerText('#stallAction'), /开门/);
      await click('#stallAction');
      await p.waitForFunction(() => document.querySelector('#stallAction span').textContent.includes('关门'));
      await snap('wc-door-open', 580);
      await goto('?spot=counter');
      assert.match(await here(), /售货窗/);
      await snap('snack-window', 700);
      await click('#mini');
      await p.fill('#query','多媒体阶梯教室');
      await click('#places [data-id="mediahall"]');
      await p.waitForFunction(()=>document.getElementById('here').textContent.includes('多媒体'));
      await snap('media-facade',320);
      for(const f of [1,2]){
        await click('#floors');
        await p.selectOption('#wingList','cm');
        assert.equal(await p.locator('#levels button').count(),2);
        await click('#levels button:nth-child('+f+')');
        assert.equal(await p.locator('#landingList [data-stair]').count(),1);
        assert.equal(await p.innerText('#doorList [data-room="cm-'+(f*100+1)+'"] b'),f+'F');
        await click('#doorList [data-room="cm-'+(f*100+1)+'"]');
        await p.waitForFunction(()=>document.getElementById('here').textContent.includes('多媒体'));
        await snap('media-level-'+f,370);
      }
      await click('#floors');
      for (const key of ['mw','mn','yn','ys','cs','cc','cn']) {
        await p.selectOption('#wingList',key);
        await click('#levels button:first-child');
        assert.equal(await p.locator('#landingList [data-facility]').count(),0);
        if(key.startsWith('c')){
          assert.deepEqual(await p.locator('#landingList [data-stair]').evaluateAll(v=>v.map(b=>b.dataset.stair)),['cc-1','cc-2','cs-3','cn-4']);
          assert.equal(await p.locator('#landingList [data-counter]').count(),1);
          assert.equal(await p.locator('#landingList [data-hall="cm"]').count(),1);
          assert.equal(await p.locator('#landingList [data-arcade="cs"]').count(),1);
          assert.equal(await p.locator('#landingList [data-hall="cs"]').count(),0);
        }
        await click('#levels button:nth-child(2)');
        assert.equal(await p.locator('#landingList [data-counter]').count(),0);
        assert.equal(await p.locator('#landingList [data-facility]').count(),['cc','mn','mw'].includes(key)?2:1);
      }
      await click('#levels button:first-child');
      await snap('stairs-and-counter', 220);
      await click('#landingList [data-counter]');
      await snap('counter-by-floor', 860);
      assert.match(await here(),/售货窗/);
      await goto('?spot=court');
      await snap('court-2012');
      assert.equal(await p.locator('#flowerCompare').count(),0);
      const bed = async (shown) => assert.equal(await p.getAttribute('body','data-flower-bed'),shown?'visible':'hidden');
      await bed(false);
      await click('#fest');
      await bed(true);
      await snap('court-jubilee');
      await click('#plain');
      await bed(false);
      await click('#fest');
      await bed(true);
      await click('#mini');
      await click('#places button[data-id="gate"]');
      await p.waitForFunction(() => document.querySelector('#here').textContent.includes('正门'));
      await bed(true);
      await click('#mini');
      await click('#goMin');
      await p.waitForSelector('body[data-walk="min"]');
      await bed(true);
      await click('#quitWalk');
      await click('#mini');
      await p.fill('#query', '云字花坡');
      await click('#places button[data-id="livingwall"]');
      await p.waitForFunction(() => document.querySelector('#here').textContent.includes('云纹花坡'));
      await bed(true);
      await snap('jubilee-flowers');
      await click('#plain');
      await bed(false);
      await goto('?spot=court&bank=2019');
      await snap('court-2019');
      await bed(true);
      await click('#mini');
      await snap('map-with-walk');
      await click('#goBreak');
      await p.waitForSelector('body[data-walk="break"]');
      await snap('break-before');
      await click('#quitWalk');
      assert(await p.isHidden('#quitWalk'));
      await click('#mini');
      await click('#goArrival');
      await p.waitForSelector('body[data-walk="arrival"]');
      await snap('arrival-takeover', 490);
      if (mobile) await click('#rise');
      else await p.keyboard.press('Space');
      await p.waitForFunction(() => document.getElementById('hud').dataset.motion === 'falling');
      await p.waitForFunction(() => document.getElementById('hud').dataset.motion === 'ground');
      assert(await p.isHidden('#quitWalk'));
      assert.match(await here(), /天桥/);
      if (!mobile) {
        await p.keyboard.press('i');
        await p.waitForSelector('body[data-walk="arrival"]');
        await click('#quitWalk');
      }
      await goto('?class=304&seat=4-2&board=full&court=2016');
      await snap('study', 900);
      assert.match(await p.innerText('#sit'), /起身/);
      assert.match(await p.innerText('#chalkSwitch'), /拉开黑板/);
      await click('#seatChoice');
      await snap('study-plan');
      assert.equal(await p.getAttribute('[data-seat="4-2"]', 'aria-pressed'), 'true');
      assert.equal(await p.locator('#seatPlan button').count(), 60);
      await click('[data-seat="1-1"]');
      await snap('front-seat');
      await click('#seatChoice');
      await click('[data-seat="6-10"]');
      await snap('last-seat');
      await goto('?class=103');
      await snap('inside');
      assert.match(await here(), /初一（3）班/);
      await click('#sit');
      await snap('seated', 1000);
      assert.match(await p.innerText('#sit'), /起身/);
      if (mobile) await click('#chalkSwitch');
      else await p.keyboard.press('k');
      await snap('math', 940);
      assert.match(await p.innerText('#chalkSwitch'), /拉开黑板/);
      await click('#chalkSwitch');
      await snap('slide', 920);
      assert.match(await p.innerText('#chalkSwitch'), /合上黑板/);
      await click('#seatChoice');
      await snap('seat-plan');
      assert.equal(await p.locator('#seatPlan button').count(), 48);
      await click('[data-seat="5-1"]');
      await snap('window-seat');
      await click('#seatChoice');
      assert.equal(await p.getAttribute('[data-seat="5-1"]', 'aria-pressed'), 'true');
      await click('#seatPanel .close');
      await click('#sit');
      if (!mobile) await p.keyboard.press('b');
      else await click('#findClass');
      await snap('finder');
      assert.equal(await p.locator('#numberList button').count(), 24);
      await click('#grades button:nth-child(3)');
      await click('[data-code="324"]');
      await snap('grade');
      await click('#atDoor');
      await snap('door', 1100);
      await click('#floors');
      await snap('floor');
      await click('#levels button:nth-child(1)');
      await snap('floor1');
      await click('#landingList button:first-child');
      await snap('first', 1100);
      await click('#findClass');
      await click('#grades button:first-child');
      await click('[data-code="103"]');
      await click('#fixRoom summary');
      await p.selectOption('#chooseDoor', 'cc-204');
      assert.match(await p.innerText('#exchangeInfo b'), /诚苑.*204/);
      assert.match(await p.innerText('#chooseDoor option:checked'), /204.*初一（4）班/);
      await snap('edit');
      await click('#exchange');
      assert.match(await p.innerText('#statusClass'), /本机/);
      await snap('saved');
      await click('#inRoom');
      await snap('other', 1150);
      assert.match(await here(), /初一（3）班/);
      await goto('?class=103&door');
      await snap('changed', 700);
      await click('#findClass');
      await click('#grades button:first-child');
      await click('[data-code="103"]');
      assert.match(await p.innerText('#chosenDoor'), /204/);
      await click('#fixRoom summary');
      await click('#restoreClass');
      await click('#restoreClass');
      assert.match(await p.innerText('#chosenDoor'), /203/);
      await click('#roomsPanel .close');
      if (!mobile) {
        await p.keyboard.press('n');
        await p.fill('#query', '初三24班');
        await p.keyboard.press('Enter');
        await snap('searched', 1050);
        assert.equal(await p.locator('dialog[open]').count(), 0);
        assert.match(await here(), /初三（24）班/);
        await p.goto(root + '?opening=');
        await p.waitForSelector('#enter');
        await click('#introBells');
        await p.setInputFiles('#bellInput', silence());
        await p.waitForSelector('[data-bell=begin] .bellReset');
        await click('#bellPanel .close');
        await click('#enter');
        await p.waitForSelector('body[data-ready="1"]');
        assert.equal(await p.locator('#bellPanel audio').count(), 0);
        await p.reload();
        await p.waitForSelector('#enter');
        await click('#introBells');
        await p.waitForSelector('[data-bell=begin] .bellReset');
        await click('[data-bell=begin] .bellReset');
        await click('#bellPanel .close');
        await click('#enter');
        await p.waitForSelector('body[data-ready="1"]');
        await p.keyboard.press('m');
        await p.waitForSelector('#bellPanel[open]');
        assert(await p.isHidden('[data-bell=begin] .bellReset'));
        await click('#bellPanel .close');
        console.log('Local class bells, intro shortcut, saved override and reset OK');
        await goto('?walk=west');
        await p.waitForSelector('body[data-walk="west"]');
        await p.waitForSelector('#quitWalk', { state: 'hidden', timeout: 97000 });
        assert.match(await here(), /西门/);
        await snap('west-arrived');
        await p.keyboard.press('o');
        await p.waitForSelector('body[data-walk="west"]');
        await p.keyboard.press('Escape');
        assert(await p.isHidden('#quitWalk'));
        console.log('West gate tour, keyboard and takeover OK');
        await goto('?walk=break');
        await p.waitForSelector('body[data-walk="break"]');
        await p.waitForSelector('#quitWalk', { state: 'hidden', timeout: 180000 });
        await snap('break-arrival', 510);
        assert.equal(await here(), '诚苑 2F · 南翼走廊');
        await p.keyboard.press('y');
        await p.waitForSelector('body[data-walk="break"]');
        await p.keyboard.press('Escape');
        assert(await p.isHidden('#quitWalk'));
        console.log('Recess tour, seating, full chalkboard and historical comparison passed');
        await goto('?walk=class');
        await p.waitForSelector('body[data-walk="class"]');
        await snap('guided');
        await p.keyboard.press('ArrowRight');
        assert(await p.isHidden('#quitWalk'));
        await click('#findClass');
        await click('#goWalk');
        await p.waitForSelector('body[data-walk="class"]');
        await p.waitForSelector('#quitWalk', { state: 'hidden', timeout: 95000 });
        await snap('arrived', 850);
        assert.match(await here(), /初一（9）班/);
        await goto('?walk=north');
        await p.waitForSelector('body[data-walk="north"]');
        await snap('west-ramp');
        await p.waitForSelector('#quitWalk', { state: 'hidden', timeout: 115000 });
        await snap('north-arrived', 520);
        assert.match(await here(), /毅苑东侧|勤学楼前/);
        await p.keyboard.press('j');
        await p.waitForSelector('body[data-walk="north"]');
        await click('#quitWalk');
        assert(await p.isHidden('#quitWalk'));
        // The in-game warning is passive. No airborne impulse or modal.
        await p.addInitScript(() => {
          if (new URL(location.href).searchParams.get('spot') !== 'traffic') return;
          window.motionLog = [];
          new MutationObserver(() => {
            const hud = document.getElementById('hud');
            if (hud?.dataset.motion) window.motionLog.push(hud.dataset.motion);
          }).observe(document, {subtree:true, attributes:true, attributeFilter:['data-motion']});
        });
        await p.goto(root + '?spot=traffic');
        await p.waitForSelector('body[data-ready="1"]');
        await p.waitForSelector('#hud[data-street-note="crossing"] #roadNote span', { timeout: 24000 });
        assert.equal(await p.textContent('#roadNote'),'这位同学，过马路要走天桥！');
        assert.deepEqual(await p.evaluate(()=>[...new Set(window.motionLog)]),['ground']);
        assert.equal(await p.locator('dialog[open]').count(),0);
        await snap('traffic-return');
        // A repeat visit via the map must start in the same safe gap
        // as a direct link, even while traffic is close to the old stop.
        await click('#mini');
        await click('#places [data-id="traffic"]');
        await p.waitForFunction(()=>document.getElementById('here').textContent.includes('车流互动'));
        await p.waitForTimeout(430);
        assert.match(await here(),/车流互动/);
        console.log('Map traffic revisit starts clear of passing vehicles');
        await goto('?room=cs-113');
        assert.match(await here(), /多媒体阶梯教室/);
        await goto('?class=113');
        assert.match(await here(), /初一.*13.*班/);
        console.log('guided walk, manual takeover and lecture room link OK');
      } else {
        await click('#findClass');
        await click('#goNorth');
        await p.waitForSelector('body[data-walk="north"]');
        await snap('north-start', 720);
        await click('#quitWalk');
        await click('#mini');
        await click('#atlas [data-id="court"]');
        await snap('oldcourt', 1120);
        assert.match(await here(), /初三/);
        await click('#mini');
        await click('#atlas [data-id="terrace"]');
        await snap('garden', 1080);
        assert.match(await here(), /花台/);
        await p.setViewportSize({ width: 844, height: 390 });
        await snap('landscape');
        await click('#findClass');
        await snap('wide');
      }
      assert.deepEqual(errors, []);
      console.log(
        mobile ? 'Phone' : 'Desktop',
        'changed and restored class, chair view, stairs & local-only controls OK',
      );
      await p.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
