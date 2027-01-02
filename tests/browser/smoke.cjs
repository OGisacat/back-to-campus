// Use the locally installed Chrome with Playwright, without a public server.
const { chromium } = require('playwright');
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { createServer } = require('node:http');
const root = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(root, './dist/index.html'));
const rewrites = JSON.parse(fs.readFileSync(path.join(root, './dist/edgeone.json'))).rewrites;
const out = process.env.SHOTS;
if (out) fs.mkdirSync(out, { recursive: true });
let boardReads=0;
const app = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (/^\/yuss121\/assets\/(?:full|mobile|campus)-[0-9a-f]{16}\.(?:js|bin)$/.test(url.pathname)) {
    res.writeHead(200, { 'Content-Type': url.pathname.endsWith('.js') ? 'application/javascript' : 'application/octet-stream' });
    res.end(fs.readFileSync('dist' + url.pathname));
    return;
  }
  let pathname = url.pathname;
  if(req.method==='GET' && pathname==='/api/homecoming' && !url.search){
    boardReads++;
    res.writeHead(200, {'Content-Type':'application/json', 'Cache-Control':'no-store'});
    res.end(JSON.stringify({ok:true,stats:{total:0,years:[],classes:[],colors:[],asOf:Date.now()}}));
    return;
  }
  // Also exercise deployment with a static file handler that does not apply
  // the provider's exact-match rewrite if a query is present.
  if (url.search && ['/map', '/map/', '/map.html', '/map/index.html'].includes(pathname)) {
    const file = pathname === '/map/' || pathname === '/map/index.html' ? 'map/index.html' : 'map.html';
    res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
    res.end(fs.readFileSync(path.join(root, 'dist', file)));
    return;
  }
  pathname = rewrites.find((v) => v.source === pathname)?.destination || pathname;
  if (/^\/tour\/[a-z]+\.webp$/.test(pathname)) {
    const webp = fs.readFileSync(path.join(root, './dist', pathname));
    res.writeHead(200, { 'Content-Type': 'image/webp' });
    res.end(webp);
  } else if (/^\/campus-(thumb|steps|entry|cover|poster)\.jpg$/.test(pathname)) {
    res.writeHead(200, { 'Content-Type': 'image/jpeg' });
    res.end(fs.readFileSync(path.join(root, 'dist', pathname)));
  } else if (['/yuss121/campus-entry.jpg', '/yuss121/apple-touch-icon.png'].includes(pathname)) {
    res.writeHead(200, { 'Content-Type': pathname.endsWith('.png') ? 'image/png' : 'image/jpeg' });
    res.end(fs.readFileSync(path.join(root, 'dist', pathname)));
  } else if (pathname === '/notes.html') {
    res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
    res.end(fs.readFileSync(path.join(root, 'dist/notes.html')));
  } else if (pathname === '/' || pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
    res.end(html);
  } else {
    res.writeHead(404);
    res.end();
  }
});
async function test() {
  const errors = [],
    requests = [];
  await new Promise((done) => app.listen(0, '127.0.0.1', done));
  const origin = 'http://127.0.0.1:' + app.address().port;
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    let page;
    const wait = (t) => page.waitForTimeout(t);
    const motion = (state, timeout = 21000) =>
      page.waitForFunction((mode) => document.getElementById('hud')?.dataset.motion === mode, state, {
        polling: 'raf',
        timeout,
      });
    const snap = async (name, ms = 500) => {
      await wait(ms);
      if (out) await page.screenshot({ path: path.resolve(out, name + '.jpg'), quality: 91, timeout: 20000 });
    };
    async function open(phone, query, offline = false) {
      if (page) await page.close();
      page = await browser.newPage({
        viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 820 },
        hasTouch: phone,
        isMobile: phone,
      });
      page.setDefaultTimeout(14000);
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 200));
      });
      page.on('request', (r) => {
        if (
          !r.url().startsWith(origin) &&
          !r.url().startsWith('file:') &&
          !r.url().startsWith('data:') &&
          !r.url().startsWith('blob:')
        )
          requests.push(r.url().slice(0, 100));
      });
      if (offline) await page.context().setOffline(true);
      await page.goto(
        offline ? 'file://' + path.resolve(root, './offline/云大附中-2012.html') + query : origin + query,
      );
      if (query.includes('opening=')) {
        await page.locator('#enter').waitFor();
        assert.equal(await page.locator('#noIntro').count(), 0);
        assert.equal(await page.getByRole('button', { name: /^(跳过开场|Skip)$/ }).count(), 0);
        await snap('opening');
        await page.locator('#enter').click();
      }
      await page.waitForSelector('body[data-ready="1"]');
      await wait(query.includes('opening=') ? 1570 : 720);
      if (errors.length) throw new Error(errors.join(' | '));
    }
    async function place(id) {
      await page.locator('#mini').click();
      const place = page.locator('#places [data-id="' + id + '"]');
      const label = await place.locator('b').textContent();
      await place.click();
      await page.waitForSelector('#atlas', { state: 'hidden' });
      await snap(id, 680);
      const name = await page.locator('#here').textContent();
      assert.equal(name, label.replace(/ · (\d) 楼 · /, ' $1F · '), 'map label for ' + id);
      console.log('place', id, name);
    }
    for (const route of [
      '/map?school=ui&opening=',
      '/map/?spot=corner',
      '/map.html?spot=portico',
      '/map/index.html?walk=tower',
    ]) {
      const res = await fetch(origin + route);
      assert.equal(res.status, 200);
      assert.deepEqual(Buffer.from(await res.arrayBuffer()), html, route);
    }
    console.log('All map aliases with queries serve the complete page');
    await open(false, '/map?school=ydfz&opening=');
    assert.equal(await page.locator('#openingPhoto').evaluate(async im => {
      await im.decode();
      return im.naturalWidth;
    }), 360);
    const text = () => page.locator('#here').textContent();
    const gate = await text();
    assert.match(gate, /正门/);
    assert.equal(boardReads,1);
    for(let i=0;i<2;i++){
      await page.click('#rankDoor');await page.waitForSelector('.boardEmpty');
      await page.click('#refreshBoard');await page.waitForSelector('.boardEmpty');
      await page.click('#returns .close');
    }
    assert.equal(boardReads,1,'board must reuse the entry snapshot');
    await snap('front');
    await page.keyboard.down('Space');
    await motion('falling');
    await motion('ground');
    await wait(315);
    assert.equal(await page.locator('#hud').getAttribute('data-motion'), 'ground');
    await page.keyboard.up('Space');
    await page.keyboard.press('Space');
    await motion('falling');
    await motion('ground');
    await page.keyboard.press('u');
    assert.equal(await page.getAttribute('#friends', 'aria-pressed'), 'false');
    await page.click('#help');
    await page.click('#friends');
    await page.click('#about .close');
    assert.equal(await page.getAttribute('#friends', 'aria-pressed'), 'true');
    await page.click('#plain');
    assert.equal(await page.getAttribute('#plain', 'aria-pressed'), 'true');
    await snap('school-day', 850);
    await page.click('#fest');
    assert.equal(await page.getAttribute('#fest', 'aria-pressed'), 'true');
    await page.keyboard.press('n');
    await snap('campus-map');
    await page.click('#yardView');
    assert.equal(await page.getAttribute('#yardView', 'aria-pressed'), 'true');
    assert(await page.isVisible('#goWenchang'));
    await snap('west-gates');
    await page.fill('#query', '文昌巷侧门');
    assert.equal(await page.locator('#places button').first().getAttribute('data-id'), 'wenchang');
    await page.fill('#query', '西门');
    assert.equal(await page.locator('#places button').first().getAttribute('data-id'), 'sidegate');
    await page.fill('#query', '');
    await page.click('#streetView');
    await snap('street-map', 280);
    assert.equal(await page.locator('#streetView').getAttribute('aria-pressed'), 'true');
    await page.click('#schoolView');
    await page.fill('#query', '天桥');
    assert((await page.locator('#places button').count()) >= 4);
    await page.fill('#query', '排球场');
    assert.deepEqual(
      await page.locator('#places button').evaluateAll((places) => places.map((a) => a.dataset.id)),
      ['volley', 'innergame', 'terrace', 'garden', 'gallery'],
    );
    await page.fill('#query', '初三');
    assert.equal(await page.locator('#places button').first().getAttribute('data-id'), 'court');
    await page.fill('#query', '电动车');
    assert((await page.locator('#places button').count()) >= 1);
    for (const [name,id] of [['镜子','mirror'],['捏脸','mirror'],['返校榜','rollwall'],['庆生榜','rollwall'],['办公一','minoffice'],['教师办公室1','minoffice'],
      ['办公二','officeb'],['办公室2','officeb'],['教师办公室二','officeb']]){
      await page.fill('#query',name);
      assert.equal(await page.locator('#places button').first().getAttribute('data-id'),id,name);
    }
    await page.fill('#query', '不存在');
    assert.equal(await page.locator('#places button').count(), 0);
    await page.fill('#query', '诚苑');
    assert((await page.locator('#places button').count()) >= 7);
    await page.keyboard.press('Enter');
    await wait(860);
    assert.match(await text(), /诚苑/);
    await page.keyboard.press('t');
    await snap('sunset', 2100);
    await page.keyboard.press('f');
    await snap('photo', 530);
    let dims = await page.locator('#preview').evaluate((p) => [p.naturalWidth, p.naturalHeight]);
    assert(dims[0] > 1366 && dims[1] > 820);
    assert.equal(await page.locator('#save,#tools #day,#lang,#flowerCompare').count(),0);
    assert.equal(await page.locator('#day').getAttribute('data-light'),'sunset');
    await page.evaluate(()=>{
      window.sentPhotos=[];
      Object.defineProperty(navigator,'canShare',{value:({files})=>files?.length===1,configurable:true});
      Object.defineProperty(navigator,'share',{value:async payload=>{
        const img=payload.files[0];
        const buffer=await img.arrayBuffer();
        const actual=await (await fetch(document.getElementById('preview').src)).arrayBuffer();
        const bytes=new Uint8Array(buffer);
        const same=actual.byteLength===buffer.byteLength && new Uint8Array(actual).every((n,i)=>bytes[i]===n);
        window.sentPhotos.push({name:img.name,size:img.size,type:img.type,same,fields:Object.keys(payload)});
      },configurable:true});
    });
    await page.click('#sharePhoto');
    await page.waitForFunction(()=>window.sentPhotos.length===1);
    await page.locator('#frame').click();
    await page.waitForFunction(()=>document.getElementById('preview').naturalWidth===1366);
    const clean = await page.locator('#preview').evaluate((p) => [p.naturalWidth, p.naturalHeight]);
    assert.deepEqual(clean, [1366, 820]);
    await page.click('#sharePhoto');
    await page.waitForFunction(()=>window.sentPhotos.length===2);
    const sent=await page.evaluate(()=>window.sentPhotos);
    for(const photo of sent){
      assert(photo.same && photo.size>100000);
      assert.equal(photo.type,'image/png');
      assert.match(photo.name,/诚苑/);
      assert.deepEqual(photo.fields,['files']);
    }
    assert(sent[0].name.includes('明信片')&&!sent[1].name.includes('明信片'));
    await page.keyboard.press('Escape');
    await page.keyboard.press('p');
    await snap('poster', 850);
    assert.equal(await page.locator('body').getAttribute('data-style'), 'print');
    await page.keyboard.press('p');
    await page.keyboard.press('t');
    await wait(1700);
    assert.equal(await page.getAttribute('#day','data-light'),'night');
    await snap('night',310);
    await page.click('#day');
    await wait(1640);
    assert.equal(await page.getAttribute('#day','data-light'),'day');
    await page.keyboard.press('l');
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
    assert.equal(await page.locator('#audio').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('v');
    assert.equal(await page.locator('#audio').getAttribute('aria-pressed'), 'false');
    await page.keyboard.press('v');
    assert.equal(await page.locator('#audio').getAttribute('aria-pressed'), 'true');
    console.log('opening, /map, search, sunset, postcard and raw image shares, night, style, Chinese and audio controls passed');
    for (let id of [
      'zheng',
      'track',
      'cheng',
      'walk',
      'motto',
      'min',
      'yi',
      'court',
      'anniversary',
      'arcade',
      'qinxue',
      'terrace',
      'curved',
      'northview',
      'bay',
      'eastgrade',
      'wallturn',
      'turncourt',
      'westwalk',
      'yicorner',
      'bloom',
      'avenue',
      'streetview',
      'northlane',
      'slope',
      'bikes',
      'racks',
      'sidegate',
      'yardlane',
      'wenchang',
      'alley',
      'bridgeface',
      'bridgewalk',
      'westbridge',
      'wenhua',
      'hotel',
      'minwc',
      'weststeps',
      'eastbridge',
      'garden',
      'stairs',
      'hall',
      'gallery',
      'desk',
      'lecture',
      'assembly',
      'outersteps',
      'lab',
      'classroom',
      'volley',
      'innergame',
      'mediahall',
      'badminton',
      'galleryend',
      'rostrum',
      'hedge',
      'basin',
      'bikeramp',
      'corner',
      'bench',
      'lookup',
      'baysteps',
      'access',
      'windowstairs',
      'parkstairs',
      'minhall',
      'washroom',
      'counter',
      'stairtwo',
      'gallerygate',
      'minoffice',
      'officeb',
      'mirror',
      'rollwall',
      'minfoyer',
      'westentry',
      'minfive',
      'minwest',
      'westbike',
      'eastwalk',
      'canteen',
      'eastgate',
      'motorbay',
      'blueglass',
      'uniform',
      'livingwall',
      'pingpong',
      'grille',
      'bookshop',
      'shelves',
      'portico',
      'irongate',
      'playball',
      'noodles',
      'crossing',
      'aerial',
    ])
      await place(id);
    assert.equal(await page.locator('#quick').count(), 0);
    for (let [id, rx] of [
      ['bridgewalk', /天桥/],
      ['eastgrade', /坡道/],
      ['bikes', /车棚/],
      ['court', /初三/],
      ['terrace', /花台/],
      ['sidegate', /西门/],
    ]) {
      await page.click('#mini');
      await page.click('#atlas [data-id="' + id + '"]');
      await wait(820);
      assert.match(await text(), rx);
    }
    await page.keyboard.press('r');
    await wait(770);
    assert.equal(await text(), gate);
    // The visitor has spent several minutes roaming. Re-entering via R
    // must leave a real gap all the way to the last lane, just like launch.
    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(() => document.getElementById('here').textContent.includes('林荫道'), null, {
        timeout: 38000,
      });
    } finally {
      await page.keyboard.up('w');
      await page.keyboard.up('Shift');
    }
    await snap('passage', 320);
    assert.match(await text(), /林荫道/);
    await page.keyboard.press('x');
    await motion('flight');
    await page.keyboard.down('Shift');
    await page.keyboard.down('Space');
    try {
      await page.waitForFunction(() => document.querySelector('#here').textContent.includes('校园全景'), null, {
        timeout: 33000,
      });
    } finally {
      await page.keyboard.up('Space');
      await page.keyboard.up('Shift');
    }
    await snap('ascent');
    await page.keyboard.press('x');
    await motion('ground');
    assert.doesNotMatch(await text(), /校园全景/);
    console.log('walked from 121 Street through gate, flew up and came back down');
    await page.mouse.move(638, 490);
    await page.mouse.down();
    await page.mouse.move(306, 433, { steps: 5 });
    await page.mouse.up();
    await snap('drag');
    await page.keyboard.press('n');
    await wait(270);
    const before = await page.locator('#chart').evaluate((c) => c.toDataURL().length);
    await page.click('#zoomIn');
    await wait(140);
    const after = await page.locator('#chart').evaluate((c) => c.toDataURL().length);
    assert.notEqual(before, after);
    await page.click('#resetZoom');
    const chart = await page.locator('#chart').boundingBox();
    await page.mouse.click(chart.x + chart.width * 0.5 - 98, chart.y + chart.height * 0.48);
    await wait(800);
    assert.equal(await page.locator('#atlas').isVisible(), false);
    console.log('map zoom & free teleport', await text());
    await open(true, '?spot=gate', true);
    await snap('mobile-front');
    await page.tap('#rise');
    await motion('falling');
    await motion('ground');
    await page.locator('#mini').tap();
    await snap('mobile-map');
    await page.tap('#streetView');
    await snap('mobile-street');
    await page.tap('#schoolView');
    await page.locator('[data-id="motto"]').tap();
    await snap('mobile-motto', 740);
    assert.match(await text(), /校训墙/);
    const client = await page.context().newCDPSession(page);
    async function touch(id, x, y, hold) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id, x, y }] });
      await wait(hold);
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    const j = await page.locator('#move').boundingBox();
    await touch(1, j.x + j.width * 0.5, j.y + 12, 2300);
    await page.tap('#airTouch');
    await motion('flight');
    const f = await page.locator('#rise').boundingBox();
    await touch(2, f.x + 24, f.y + 24, 5000);
    assert.match(await text(), /校园全景/);
    await snap('touch-fly');
    await page.tap('#airTouch');
    await motion('ground');
    await page.tap('#mini');
    await page.tap('#atlas [data-id="bridgewalk"]');
    await snap('mobile-bridge', 820);
    await page.tap('#mini');
    await page.tap('#atlas [data-id="bikes"]');
    await snap('mobile-racks', 820);
    await page.setViewportSize({ width: 844, height: 390 });
    await snap('mobile-landscape');
    await page.locator('#help').tap();
    await page.locator('#home').tap();
    await wait(850);
    assert.equal(await text(), gate);
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
    console.log('offline file, phone controls, rotation, no third-party requests or browser errors. OK');
    await page.goto('file://' + path.resolve(root, './offline/云大附中-2012.html') + '?tour&spot=cheng');
    await page.waitForFunction(() => document.querySelector('#scenePhoto')?.naturalWidth === 1280);
    await snap('fallback-offline', 300);
    await page.keyboard.press('ArrowRight');
    await wait(150);
    assert.match(await page.locator('#scenePhoto').getAttribute('alt'), /林荫道/);
    await page.close();
    page = await browser.newPage({ viewport: { width: 1300, height: 890 } });
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === 'webgl2') return null;
        return get.call(this, type, ...args);
      };
    });
    await page.goto(origin + '/map?spot=aerial');
    await page.waitForFunction(() => document.querySelector('#scenePhoto')?.naturalWidth === 1280);
    assert.equal(await page.locator('#tour nav button').count(), 100);
    await snap('fallback-no-webgl', 300);
    await page.goto(origin + '/map?room=cs-113&event=1');
    await page.waitForFunction(() => document.querySelector('#scenePhoto')?.naturalWidth === 1280);
    assert.match(await page.getAttribute('#scenePhoto','alt'), /诚苑内院.*一楼阶梯教室/);
    assert.equal(await page.getAttribute('#scenePhoto','src'), '/tour/lecture.webp');
    assert(await page.locator('#scenePhoto').evaluate(el => {
      const r=el.getBoundingClientRect();
      return r.top>=0 && r.bottom<=innerHeight+1;
    }), 'the old lecture link should reveal the photo above the long list');
    await page.locator('#tour nav button',{hasText:'一楼大厅与电梯'}).click();
    await page.waitForFunction(()=>document.querySelector('#scenePhoto')?.getAttribute('src')==='/tour/minhall.webp'
      && document.querySelector('#scenePhoto').naturalWidth===1280);
    assert.match(await page.getAttribute('#scenePhoto','alt'),/敏苑.*电梯/);
    assert.match(await page.locator('#tour p').innerText(), /WebGL/);
    await page.goto(origin + '/?room=mn-308');
    await page.waitForFunction(()=>document.querySelector('#scenePhoto')?.naturalWidth===1280);
    assert.match(await page.getAttribute('#scenePhoto','alt'),/办公室（二）/);
    await page.goto(origin + '/?walk=break&tour');
    await page.waitForFunction(() => document.querySelector('#scenePhoto')?.naturalWidth === 1280);
    assert.match(await page.getAttribute('#scenePhoto', 'alt'), /正苑前排球场/);
    await page.goto(origin + '/?walk=arrival&tour');
    await page.waitForFunction(() => document.querySelector('#scenePhoto')?.naturalWidth === 1280);
    assert.match(await page.getAttribute('#scenePhoto', 'alt'), /天桥/);
    for (const [id, image] of [['court','festcourt'], ['livingwall','festlivingwall'], ['gate','festgate']]) {
      await page.goto(origin + '/?event=1&spot=' + id);
      await page.waitForFunction(() => document.querySelector('#scenePhoto')?.naturalWidth === 1280);
      assert.equal(await page.getAttribute('#scenePhoto','src'), '/tour/' + image + '.webp');
      assert.equal(await page.locator('#tour nav button').count(), 100);
    }
    console.log('No WebGL 2, offline and anniversary photo tours passed');
    for (const [name, word] of [
      ['west', '西门路'],
      ['min', '初三'],
      ['parking', '车棚'],
      ['tower', '宽阶'],
      ['ramp', '无障碍通道'],
      ['second', '2 号楼梯'],
      ['cycle', '2 号楼梯'],
      ['third','西楼自行车棚'],
      ['weststore','西楼车棚坡口'],
      ['westmotor','西楼车棚坡口'],
      ['staff','教师办公室'],
      ['landing','临窗电梯厅'],
      ['gallery', '西楼外廊转角'],
      ['minfloor', '西楼端头'],
      ['wenchang', '文昌巷侧门'],
      ['wenhua', '文化巷'],
    ]) {
      await page.goto(origin + '/?walk=' + name + '&tour');
      await page.waitForFunction(() => document.querySelector('#scenePhoto')?.naturalWidth === 1280);
      assert((await page.getAttribute('#scenePhoto', 'alt')).includes(word));
    }
    await page.goto(origin + '/notes.html');
    await page.waitForFunction(() => [...document.images].every((i) => i.naturalWidth > 0));
    assert.equal(await page.locator('article').count(), 60);
    await snap('references', 280);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('file://' + path.resolve(root, 'offline/云大附中-复原依据.html'));
    await page.waitForFunction(() => [...document.images].every((i) => i.naturalWidth > 0));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await snap('references-mobile', 300);
    await page.locator('#slope figcaption a').click();
    await page.waitForSelector('body[data-ready="tour"]');
    assert.equal(await page.locator('#scenePhoto').getAttribute('alt'), '初三院子 · 上操场围网');
    console.log('Reference guide, 60 illustrations, local links, mobile overflow. OK');
  } finally {
    await browser.close();
  }
}
test()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => app.close());
