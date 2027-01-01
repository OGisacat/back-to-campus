// Exercise the actual UI and service against an in-memory Feishu double.
// Only localhost is allowed. Run with SHOTS=/some/path for visual inspection.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { simulatedBase, env } from '../fixtures/return-double.mjs';
const shots = process.env.SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });
let origin,
  db,
  failNext = false, rankingReads = 0;
const issues = [],
  payloads = [];
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (/^\/yuss121\/assets\/(?:full|mobile|campus)-[0-9a-f]{16}\.(?:js|bin)$/.test(url.pathname)) {
    res.writeHead(200, { 'Content-Type': url.pathname.endsWith('.js') ? 'application/javascript' : 'application/octet-stream' });
    res.end(fs.readFileSync('dist' + url.pathname));
    return;
  }
  if (req.method === 'GET' && ['/campus-entry.jpg', '/yuss121/campus-entry.jpg', '/yuss121/apple-touch-icon.png'].includes(req.url)) {
    res.writeHead(200, { 'Content-Type': req.url.endsWith('.png') ? 'image/png' : 'image/jpeg' });
    res.end(fs.readFileSync('dist' + req.url));
    return;
  }
  if (req.method === 'GET' && req.url.startsWith('/tour/') && /^\/tour\/[a-z]+\.webp$/.test(req.url)) {
    res.writeHead(200, { 'Content-Type': 'image/webp' });
    res.end(fs.readFileSync('dist' + req.url));
    return;
  }
  if (req.url === '/api/homecoming') {
    if (req.method==='GET') rankingReads++;
    // The request must not send the currently visited page's query string.
    if (req.headers.referer && new URL(req.headers.referer).search) issues.push('Unexpected referral details');
    const chunks = [];
    for await (const b of req) chunks.push(b);
    if (req.method === 'POST') payloads.push(JSON.parse(Buffer.concat(chunks).toString()));
    if (failNext) {
      failNext = false;
      res.writeHead(502);
      res.end('upstream');
      return;
    }
    const request = new Request(origin + req.url, {
      method: req.method,
      headers: req.headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    });
    const out = await db.service({ request, env, clientIp: '192.0.2.1' });
    res.writeHead(out.status, Object.fromEntries(out.headers));
    res.end(await out.text());
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' });
  res.end(fs.readFileSync('dist/index.html'));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
let p, prefix;
async function snap(n) {
  if (!shots) return;
  await p.waitForTimeout(275);
  await p.screenshot({ path: path.join(shots, prefix + '-' + n + '.jpg'), quality: 92 });
}
async function open(phone, query, offline = false, lang = 'zh') {
  if (p) await p.close();
  db = simulatedBase(origin);
  prefix = lang + '-' + (phone ? 'm' : 'd') + (offline ? '-off' : '');
  const settings = {
    viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 790 },
    hasTouch: phone,
    isMobile: phone,
    acceptDownloads: true,
  };
  p = await browser.newPage(settings);
  p.setDefaultTimeout(16500);
  p.on('pageerror', (e) => {
    issues.push(e.message);
    console.error('JS', e.message);
  });
  p.on('request', (r) => {
    if (![origin, 'file:', 'blob:', 'data:'].some((x) => r.url().startsWith(x))) issues.push(r.url());
  });
  if (offline) await p.context().setOffline(true);
  const base = offline ? pathToFileURL(path.resolve('offline/云大附中-2012.html')).href : origin + '/';
  await p.goto(base + query + (lang === 'en' ? '&lang=en' : ''));
  if (query.includes('book=card&year=') && !new URLSearchParams(query).has('tour')) {
    await p.waitForSelector('#enter', { timeout: 60000 });
    assert.equal(await p.locator('#returns[open], #sharePanel[open]').count(), 0);
    await p.click('#enter');
  }
  await p.waitForSelector('body[data-ready]', { state: 'attached', timeout: 60000 });
  await p.waitForTimeout(720);
}
const click = (s) => p.locator(s).click();
const visible = (s) => p.locator(s).first().waitFor({ state: 'visible' });
const closed = (s) => p.locator(s).waitFor({ state: 'hidden' });
const check = async (s) => {
  await visible(s);
  assert.equal(await p.locator(s).evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true, s + ' overflow');
};
function mockVisitors() {
  const numbers = [
    [2012, 2, 6, '橙'],
    [2012, 21, 5, '黄'],
    [2014, 2, 6, '黄'],
    [2013, 16, 5, '蓝'],
    [2014, 7, 4, '蓝'],
    [2011, 12, 5, '未选择'],
  ];
  for (const [year, classNo, count, trim] of numbers)
    for (let i = 0; i < count; i++)
      db.alumni.push({
        record_id: 'recExample' + db.alumni.length,
        last_modified_time: Date.UTC(2022, 9, 10),
        fields: {
          登记编号:
            'r_' +
            createHash('sha256')
              .update('mock' + db.alumni.length)
              .digest('hex'),
          毕业届别: year + '届',
          班号: classNo + '班',
          登记状态: '已登记',
          袖标颜色: trim,
        },
      });
}
async function register(testStats) {
  await click('#returnBook');
  await check('#returns');
  await snap('empty');
  assert.equal(await p.locator('#extraFields,#alTrim,#wearIt,#wearMix').count(),0);
  assert(await p.isVisible('#alName') && await p.isVisible('#alNumber'));
  assert.ok((await p.inputValue('#alName')).length>=2);
  await p.fill('#alName', '云小朵');
  await p.fill('#alNumber', '00120107');
  const band=()=>p.getAttribute('#passCanvas','data-trim');
  const outfit=()=>p.getAttribute('#passCanvas','data-outfit');
  for(const [cohort,colour] of [[2011,'orange'],[2013,'yellow'],[2012,'blue']]){
    await p.selectOption('#alYear', String(cohort));
    assert.equal(await band(),colour);
    assert.equal(await outfit(),colour);
  }
  await p.selectOption('#alClass', '7');
  await p.selectOption('#alYear','2014');
  assert.equal(await band(),'orange');
  assert.equal(await outfit(),'orange');
  await p.selectOption('#alYear','2012');
  assert.equal(await outfit(),'blue');
  await click('#favoriteSubjects summary');
  const pick=k=>click('#subjectChoices input[value="'+k+'"]');
  for(const key of ['chinese','chemistry','history','pe','music','it','english','english'])await pick(key);
  assert.equal(await p.locator('#subjectChoices input:checked').count(),6);
  await check('#subjectChoices');
  await snap('subjects');
  await click('#favoriteSubjects summary');
  await snap('card');
  assert(await p.evaluate(() => document.getElementById('alName').value === '云小朵'));
  const print = () => p.locator('#passCanvas').evaluate(c => c.toDataURL());
  const initialCard = await print();
  const banner = await p.locator('#ticketGate').evaluate(img => [img.naturalWidth, img.naturalHeight, img.src.startsWith('data:image/webp;')]);
  assert.deepEqual(banner, [1035, 264, true]);
  const initialCalls = payloads.length;
  await click('#cardLook');
  await click('#figureChoice [value=boy]');
  await click('#framesOptions [value=square]');
  await click('[data-detail=clothes]');
  await click('#wearChoice [value=black]');
  await click('#faceSave');
  assert.notEqual(await print(), initialCard);
  assert.equal(await outfit(),'black');
  assert.equal(payloads.length, initialCalls);
  assert.equal(await p.inputValue('#alName'), '云小朵');
  assert.equal(await p.inputValue('#alNumber'), '00120107');
  assert.equal(await band(),'blue');
  await snap('card-avatar');
  const download = p.waitForEvent('download');
  await click('#keepCard');
  const png = await download;
  assert(!png.suggestedFilename().includes('00120107'));
  if (shots) await png.saveAs(path.join(shots, prefix + '-card.png'));
  if (testStats) mockVisitors();
  await click('#returnSubmit');
  await visible('#returnDone');
  assert.equal(db.alumni.at(-1).fields.当年学号, '00120107');
  assert.equal(db.alumni.at(-1).fields.袖标颜色,'蓝');
  assert.deepEqual(db.alumni.at(-1).fields.最喜欢的课,['语文','化学','历史','体育','音乐','信息技术']);
  assert(!JSON.stringify(payloads).includes('云小朵'));
  assert.equal(await p.evaluate(() => JSON.stringify(localStorage).includes('00120107')), false);
  assert.equal(await p.inputValue('#alNumber'), '');
  assert.equal(await p.inputValue('#alName'), '云小朵');
  await click('#copyCohort');
  const invite = new URL(await p.inputValue('#shareCohort'));
  assert.deepEqual(Object.fromEntries(invite.searchParams), { book: 'card', year: '2012', group: '7' });
  assert.equal(invite.hash, '');
  await snap('welcome');
  await click('#viewBoard');
  await visible('.league');
  assert.deepEqual(await p.locator('.league').allTextContents(), ['袖标榜','课程榜','届别榜','班号榜','班级榜']);
  assert(!(await p.locator('#boardPane').innerText()).includes('00120107'));
  await snap('board');
  await click('[data-kind=subjects]');
  assert.equal(await p.locator('#rankingRows [data-subject]').count(),6);
  assert.equal(await p.locator('#rankingRows .roll-me').count(),6);
  assert.equal(await p.locator('#rankingRows .roll-distance').first().innerText(),'100%');
  await check('#leaderLists');
  await check('#rankingRows');
  await snap('subject-board');
  await click('#pickSubjects');
  await visible('#subjectChoices input');
  assert.equal(await p.locator('#subjectChoices input:checked').count(),6);
  await pick('pe');
  await click('#cancelEdit');
  await click('#viewSubjects');
  assert.equal(await p.locator('#rankingRows .roll-me').count(),6);
  await click('[data-kind=classes]');
  if (testStats) {
    await click('[data-kind=classes]');
    await visible('#rankingRows .rankRow');
    assert.equal(await p.locator('#rankingRows .rankRow').count(), 7);
    await snap('all');
    const list = p.locator('#rankingRows .rankRow');
    assert.deepEqual(await list.locator('.roll-no').allTextContents(),['1','1','3','3','3','6','7']);
    assert.match(await p.innerText('.roll-goal'), /3 人追平，4 人反超/);
    await click('#backLeaders');
    const before=rankingReads;
    await click('[data-kind=numbers]');
    assert.equal(await list.count(),24);
    assert.deepEqual(await list.locator('.roll-no').allTextContents(),['1','2','2','2','2',...Array(19).fill('—')]);
    assert.match(await p.innerText('.roll-coverage'),/5 \/ 24/);
    assert.equal(await p.locator('#rankingRows .roll-waiting').count(),19);
    assert.equal(await p.locator('.roll-waiting [data-rank]').count(),0);
    assert.equal(await p.locator('[data-class-no="2"] .roll-n').textContent(),'12');
    assert.equal(await p.locator('[data-class-no="7"].roll-me .roll-n').textContent(),'5');
    assert.match(await p.innerText('.roll-goal'), /7 人追平，8 人反超/);
    assert.doesNotMatch(await p.innerText('#rankingRows'),/20[0-9]{2}|00120107|云小朵/);
    await check('#leaderLists');
    await check('#rankingRows');
    await snap('numbers');
    await p.locator('[data-class-no="24"]').scrollIntoViewIfNeeded();
    await snap('numbers-end');
    await click('.roll-locate');
    assert(await p.locator('.roll-me').evaluate(el=>{
      const table=el.parentElement.getBoundingClientRect(), rect=el.getBoundingClientRect();
      return rect.top>=table.top && rect.bottom<=table.bottom+1;
    }));
    assert.equal(await p.locator('[data-kind=numbers]').getAttribute('aria-pressed'),'true');
    await click('.roll-pinned .roll-cta');
    assert.equal(await p.locator('[data-kind=classes]').getAttribute('aria-pressed'),'true');
    assert.match(await p.innerText('.roll-me'),/2012届 7班/);
    assert.equal(rankingReads,before,'five views share a single snapshot');
    await click('[data-kind=years]');
    assert.equal(await p.locator('#rankingRows .rankRow').count(),4);
    await click('[data-kind=colors]');
    assert.equal(await p.locator('#rankingRows .rankRow').count(),3);
    await click('.roll-locate');
    await visible('#rankingRows .roll-me');
    assert.match(await p.innerText('#rankingRows .roll-me'), /2012届 7班/);
    await click('.roll-pinned .roll-cta');
    await visible('.roll-poster');
    const invitation = await p.inputValue('.roll-field');
    assert.match(invitation, /3 人追平，4 人反超/);
    assert(!invitation.includes('00120107') && !invitation.includes('云小朵'));
    assert.equal(invitation.split('\n').at(-1),invite.href);
    await click('.roll-download');
    await visible('#posterView[open]');
    assert.equal(await p.getAttribute('#posterImage','src'), await p.getAttribute('.roll-poster','src'));
    const download = p.waitForEvent('download');
    await click('#savePoster');
    const png = await download;
    assert.match(png.suggestedFilename(), /\.png$/i);
    await click('#posterView .close');
    if (shots) await png.saveAs(path.join(shots,prefix+'-class-invite.png'));
    await snap('class-invite');
    await click('.roll-invite .roll-text');
  }
  await click('[data-tab=uniform]');
  const girl = '#figureChoice [value=girl]',
    boy = '#figureChoice [value=boy]';
  await click(girl);
  await click('[data-detail=clothes]');
  for (const value of ['yellow', 'orange', 'blue', 'black']) {
    assert.equal(await p.getAttribute(girl, 'aria-pressed'), 'true');
    await click('#wearChoice [value=' + value + ']');
    await check('#returns');
    await snap('kit-' + value);
    if (value === 'black') {
      const preview = () => p.locator('#coatCanvas').evaluate((c) => c.toDataURL());
      const before = await preview();
      await click(boy);
      assert.equal(await p.getAttribute('#coatCanvas', 'data-figure'), 'boy');
      assert.notEqual(before, await preview());
      await snap('kit-boy-black');
      await click(girl);
      assert.equal(await p.getAttribute('#coatCanvas', 'data-figure'), 'girl');
      assert.equal(await p.getAttribute('#wearChoice button[value=black]', 'aria-pressed'), 'true');
      assert.equal(await preview(), before);
    }
    if (value === 'black' && (await p.locator('#coatZoom').isVisible())) {
      await click('#coatNear');
      await click('#coatRight');
      await snap('kit-turned');
      await click('#coatZoom');
    }
  }
  await click('[data-tab=card]');
  await click('#changeCard');
  await p.selectOption('#alClass', '8');
  await click('#favoriteSubjects summary');
  assert.equal(await p.locator('#subjectChoices input:checked').count(),6);
  await pick('pe');
  await pick('biology');
  await click('#returnSubmit');
  await visible('#returnDone');
  assert.equal(db.alumni.at(-1).fields.当年学号, '00120107');
  assert.equal(db.alumni.at(-1).fields.班号, '8班');
  assert.deepEqual(db.alumni.at(-1).fields.最喜欢的课,['语文','化学','生物','历史','音乐','信息技术']);
  await click('#changeCard');
  await click('#forgetNumber');
  await click('#returnSubmit');
  await visible('#returnDone');
  assert.equal(db.alumni.at(-1).fields.当年学号, null);
  await click('#removeCard');
  await click('#confirmWithdraw');
  await visible('#returnForm');
  assert.equal(db.alumni.at(-1).fields.当年学号, null);
  assert.equal(db.alumni.at(-1).fields.登记状态, '已撤回');
  assert.equal(db.alumni.at(-1).fields.最喜欢的课,null);
  assert.equal(await p.locator('#subjectChoices input:checked').count(),0);
  await click('#returns .close');
}
async function feedback() {
  await click('#sendNote');
  await check('#feedback');
  await p.fill('#noteText', '初三院子的坡，从这里看应该再低一些。');
  assert.equal(await p.inputValue('#noteEmail'),'');
  await p.fill('#noteEmail','bad-address');
  const pending=payloads.length;
  await click('#noteSubmit');
  await visible('#noteStatus[data-error=true]');
  assert.equal(payloads.length,pending);
  await p.fill('#noteEmail','photo+reply@example.org');
  await snap('feedback');
  const image = await p.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 2400;
    c.height = 1320;
    const g = c.getContext('2d');
    g.fillStyle = '#213c35';
    g.fillRect(0, 0, 2400, 1320);
    g.fillStyle = '#fed890';
    g.font = '140px sans-serif';
    g.fillText('YUSS / 121', 250, 750);
    return c.toDataURL('image/png').split(',')[1];
  });
  const photo = { name: 'private-filename.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') };
  await p.setInputFiles('#noteFile', photo);
  await visible('#notePreview');
  await click('#clearPhoto');
  assert(await p.isHidden('#notePreview'));
  await p.setInputFiles('#noteFile', photo);
  await visible('#notePreview');
  await check('#feedback');
  await snap('note-picture');
  failNext = true;
  await click('#noteSubmit');
  await visible('#noteStatus[data-error=true]');
  assert.equal(db.feedback.length, 0);
  assert.equal(await p.inputValue('#noteEmail'),'photo+reply@example.org');
  assert(await p.isVisible('#notePreview'));
  await click('#noteSubmit');
  await visible('#noteDone');
  assert.equal(db.feedback.length, 1);
  assert.equal(db.mediaUploads.length, 1);
  assert.equal(db.mediaUploads[0].get('parent_type'), 'bitable_image');
  assert.equal(db.mediaUploads[0].get('file').type, 'image/jpeg');
  assert(!JSON.stringify(payloads.at(-1)).includes('private-filename'));
  assert(!('name' in payloads.at(-1)));
  assert.equal(db.feedback[0].fields.反馈附件[0].file_token, 'testMedia1');
  assert.equal(db.feedback[0].fields.邮箱,'photo+reply@example.org');
  assert(!db.feedback[0].fields.回到现场.includes('example.org'));
  assert.equal(await p.inputValue('#noteEmail'),'');
  assert.equal(payloads.at(-1).id, payloads.at(-2).id);
  assert(!JSON.stringify(payloads.at(-1)).includes('00120107'));
  const link = new URL(db.feedback[0].fields.回到现场);
  assert(link.searchParams.has('view') || link.searchParams.has('spot'));
  await click('#noteBack');
  await closed('#feedback');
  await click('#sendNote');
  await click('#noteAttach');
  await p.fill('#noteText', '无定位');
  await click('#noteSubmit');
  await visible('#noteDone');
  assert(!db.feedback.at(-1).fields.回到现场);
  assert(!db.feedback.at(-1).fields.反馈附件);
  assert(!('邮箱' in db.feedback.at(-1).fields));
  assert(!('email' in payloads.at(-1)));
  await click('#noteBack');
  await closed('#feedback');
  await click('#sendNote');
  await p.fill('#noteText','附一段走廊视频');
  const video={name:'personal-name.mp4',mimeType:'video/mp4',
    buffer:fs.readFileSync('tests/fixtures/feedback-clip.mp4')};
  const previewCount=payloads.length;
  await p.setInputFiles('#noteVideoFile',video);
  await visible('#noteVideo');
  await p.waitForFunction(()=>document.getElementById('noteVideo').videoWidth===144);
  await check('#feedback');
  await p.fill('#noteEmail','video@example.org');
  await snap('note-video');
  await click('#clearPhoto');
  assert(await p.isHidden('#noteVideo'));
  assert.equal(await p.getAttribute('#noteVideo','src'),null);
  assert.equal(payloads.length,previewCount);
  // A Files picker may supply a generic MIME type for a real camera clip.
  await p.setInputFiles('#noteVideoFile',{...video,mimeType:'application/octet-stream'});
  await visible('#noteVideo');
  failNext=true;
  await click('#noteSubmit');
  await visible('#noteStatus[data-error=true]');
  assert(await p.isVisible('#noteVideo'));
  await click('#noteSubmit');
  await visible('#noteDone');
  assert.equal(db.mediaUploads.length,2);
  const item=db.mediaUploads.at(-1),clip=item.get('file');
  assert.equal(item.get('parent_type'),'bitable_file');
  assert.equal(clip.type,'video/mp4');
  assert.equal(clip.size,video.buffer.length);
  assert.equal(db.feedback.at(-1).fields.邮箱,'video@example.org');
  assert(!item.get('file_name').includes('personal'));
  assert.equal(db.feedback.at(-1).fields.反馈附件[0].file_token,'testMedia2');
  assert(!Buffer.from(await clip.arrayBuffer()).includes('strip-this-test-title'));
  assert.equal(payloads.at(-1).id,payloads.at(-2).id);
  assert.equal(await p.getAttribute('#noteVideo','src'),null);
  await click('#noteBack');
  console.log(prefix, 'photo, video preview, remove, retry and private file delivery OK, replay', link.search);
}
try {
  for (const isMobile of [false, true]) {
    await open(isMobile, '?spot=court');
    await snap('first');
    await feedback();
    await register(true);
    await click('#mini');
    await visible('#mapReturn');
    await snap('map');
    await click('#mapReturn');
    await visible('.league');
    assert.equal(await p.locator('#returns button.rankRow').count(), 5);
    assert.equal(await p.locator('.roll-locate').count(), 0);
    await click('[data-kind=numbers]');
    assert.equal(await p.locator('[data-class-no="7"] .roll-n').textContent(),'4');
    assert.equal(await p.locator('[data-class-no="8"] .roll-n').textContent(),'0');
    await click('#refreshBoard');
    await visible('[data-kind=numbers][aria-pressed=true]');
    assert.equal(await p.locator('#rankingRows .rankRow').count(),24);
    // An empty class is still a valid classroom destination.
    await click('[data-class-no="24"]');
    await closed('#returns');
    await closed('#atlas');
    await p.waitForFunction(()=>document.getElementById('here').textContent.includes('初三（24）班'));
    await visible('#sit');
    console.log(prefix, 'register, update, withdraw, private anonymous messages, retries and map passed');
  }
  await open(false, '?bells=1');
  await visible('#bellPanel');
  const sound = Buffer.alloc(16044);
  sound.write('RIFF');
  sound.writeUInt32LE(sound.length - 8, 4);
  sound.write('WAVEfmt ', 8);
  sound.writeUInt32LE(16, 16);
  sound.writeUInt16LE(1, 20);
  sound.writeUInt16LE(1, 22);
  sound.writeUInt32LE(8000, 24);
  sound.writeUInt32LE(16000, 28);
  sound.writeUInt16LE(2, 32);
  sound.writeUInt16LE(16, 34);
  sound.write('data', 36);
  sound.writeUInt32LE(16000, 40);
  const sample = { name: 'private-local-recording.wav', mimeType: 'audio/wav', buffer: sound };
  await p.setInputFiles('#bellInput', sample);
  await visible('[data-bell="begin"] .bellReset');
  assert.equal(db.mediaUploads.length, 0);
  await click('[data-bell="begin"] .bellReset');
  assert(await p.isHidden('[data-bell="begin"] .bellReset'));
  await click('#bellPanel .close');
  assert.equal(db.feedback.length, 0);
  console.log('Bell recording override stayed on this device');
  await open(false, '?book=card&year=2012&group=7&name=fake&student=000001');
  await visible('#returns');
  assert.equal(await p.inputValue('#alYear'), '2012');
  assert.equal(await p.getAttribute('#passCanvas','data-trim'),'blue');
  assert.equal(await p.inputValue('#alClass'), '7');
  assert.ok((await p.inputValue('#alName')).length>=2);
  assert.equal(await p.inputValue('#alNumber'), '');
  assert.equal(db.alumni.length, 0);
  // A card link seeds an editable year, never a registration.
  await p.selectOption('#alYear','2014');
  await click('#cardLook');
  await click('[data-detail=clothes]');
  await click('#wearChoice [value=yellow]');
  await click('#faceSave');
  assert.equal(await p.getAttribute('#passCanvas','data-outfit'),'yellow');
  await p.selectOption('#alYear','2012');
  assert.equal(await p.getAttribute('#passCanvas','data-outfit'),'blue');
  assert.equal(await p.getAttribute('#passCanvas','data-trim'),'blue');
  assert.equal(db.alumni.length,0);
  await click('#visitDesk');
  await closed('#returns');
  await p.waitForFunction(() => document.querySelector('#here').textContent.includes('（7）班'));
  await visible('#sit');
  await click('#sit');
  await click('#sendNote');
  await p.fill('#noteText', '板面的细节');
  await click('#noteSubmit');
  await visible('#noteDone');
  const replay = new URL(db.feedback[0].fields.回到现场);
  assert(replay.searchParams.has('seat') && replay.searchParams.has('view'));
  for (const key of ['name', 'student', 'group', 'year']) assert.equal(replay.searchParams.has(key), false);
  await p.goto(origin + '/' + replay.search);
  await visible('#sit');
  await p.waitForFunction(() => document.querySelector('#sit').textContent.includes('起身'));
  await snap('replayed-seat');
  await click('#returnBook');
  await click('[data-tab=uniform]');
  await click('[data-detail=clothes]');
  await click('#wearChoice button[value=black]');
  await click('#faceSave');
  await visible('#cardPane');
  assert.equal(await p.getAttribute('#passCanvas','data-outfit'),'black');
  await snap('saved-blazer');
  await click('#returns .close');
  await closed('#returns');
  assert.match(await p.innerText('#sit'),/起身/);
  console.log('Class deep link, private details and saved appearance without leaving the seat passed');
  // A stool appears at this point. Toggle it on, close a dialog and
  // restart motion before the asynchronous native close event fires.
  await open(false, '?view=-14.04,14.41,1.69,1.57,0&event=0');
  await click('#fest');
  await click('#help');
  await p.evaluate(() => {
    document.querySelector('#about .close').click();
    // WebKit can dispatch to a dialog that has just released focus.
    document.querySelector('#feedback').dispatchEvent(new KeyboardEvent('keydown', {
      code: 'KeyA', key: 'a', bubbles: true, cancelable: true,
    }));
  });
  await p.waitForTimeout(710);
  await p.keyboard.up('a');
  await click('#sendNote');
  await p.fill('#noteText', '校庆会场通行测试');
  await click('#noteSubmit');
  await visible('#noteDone');
  const aisle = new URL(db.feedback[0].fields.回到现场);
  const [x,z] = aisle.searchParams.get('view').split(',').map(Number);
  assert(Math.abs(x + 14.04) > 0.32 && z < 14.1, 'first key after closing the menu reaches the aisle');
  assert.equal(aisle.searchParams.get('event'),'1');
  console.log('Jubilee seats and immediate movement after menu close passed');
  await open(false, '?tour&spot=uniform', false, 'en');
  assert.equal(await p.getAttribute('html','lang'),'zh-CN','old English link should use Chinese');
  await feedback();
  await register(false);
  await snap('gallery');
  await open(true, '?book=board&rank=numbers&tour');
  await visible('#rankingRows .rankRow');
  assert.equal(await p.locator('#rankingRows .roll-waiting').count(),24);
  assert.equal(await p.locator('#rankingRows [data-rank]').count(),0);
  assert.equal(await p.locator('#rankingRows button').count(),0,'no teleport in photo mode');
  assert(!await p.locator('#rankingRows').evaluate(x=>/NaN|Infinity|undefined/.test(x.innerHTML)));
  for(const [width,height] of [[320,568],[390,844],[667,375]]) {
    await p.setViewportSize({width,height});
    await check('#returns');await check('#leaderLists');await check('#rankingRows');
    await snap('numbers-empty-'+width);
  }
  await open(true, '?book=board&rank=subjects&tour');
  await visible('[data-kind=subjects][aria-pressed=true]');
  await visible('#rankingRows .boardEmpty');
  assert.equal(await p.locator('#boardPane .roll-count strong').textContent(),'0');
  await click('#pickSubjects');
  await visible('#subjectChoices input');
  assert.equal(await p.locator('#subjectChoices input:checked').count(),0);
  await p.selectOption('#alYear','2012');
  await p.selectOption('#alClass','7');
  await click('#subjectChoices [value=math]');
  await click('#subjectChoices [value=music]');
  await click('#returnSubmit');
  await visible('#returnDone');
  assert.equal(db.alumni.length,1);
  await click('#viewSubjects');
  await visible('#rankingRows [data-subject=math]');
  await click('#pickSubjects');
  for(const key of ['math','music']) await click('#subjectChoices [value='+key+']');
  await click('#returnSubmit');
  await visible('#returnDone');
  assert.equal(db.alumni[0].fields.最喜欢的课,null);
  assert.equal(db.alumni.length,1);
  assert(await p.isHidden('#viewSubjects'));
  await open(true, '?book=board&tour', false, 'en');
  await visible('.boardEmpty');
  await snap('empty-stats');
  await click('#boardCard');
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [430, 932],
    [667, 375],
    [844, 390],
    [1024, 768],
  ]) {
    await p.setViewportSize({ width, height });
    await check('#returns');
    await click('[data-tab=uniform]');
    await check('#returns');
    await click('[data-tab=card]');
    await check('#returns');
    if (width === 320 || width === 667) await snap('card-' + width);
  }
  console.log('6 card sizes including landscape and small screens passed');
  await open(true, '?book=card&tour', true);
  await visible('#returnForm');
  await snap('offline');
  assert.equal(await p.locator('#keepCard').isVisible(), false);
  const current = payloads.length;
  assert.equal(await p.locator('#extraFields,#alTrim,#wearIt,#wearMix').count(),0);
  assert(await p.isVisible('#alName') && await p.isVisible('#alNumber'));
  assert.ok((await p.inputValue('#alName')).length>=2);
  await p.fill('#alName', '云小朵');
  await p.fill('#alNumber', '00050132');
  const filePromise = p.waitForEvent('download');
  await click('#returnSubmit');
  const download = await filePromise;
  assert((await fs.promises.stat(await download.path())).size > 50000);
  assert.equal(payloads.length, current);
  await click('[data-tab=board]');
  await snap('offline-stats');
  await click('#returns .close');
  await click('#sendNote');
  await p.fill('#noteText', '保存一份离线草稿');
  await p.fill('#noteEmail','draft@example.org');
  const draftPromise = p.waitForEvent('download');
  await click('#noteSubmit');
  const draft = await draftPromise;
  const text = await fs.promises.readFile(await draft.path(), 'utf8');
  assert(text.includes('draft@example.org'));
  assert(text.startsWith('保存一份离线草稿') && !text.includes('00050132') && !text.includes('云小朵'));
  assert.equal(payloads.length, current);
  console.log('Offline card and local-only draft preserved with no external calls.');
  assert.deepEqual(issues, []);
  console.log('All return UI checks passed.');
} catch (e) {
  console.error(e.message.slice(-720));
  await snap('failure');
  process.exitCode = 1;
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
}
