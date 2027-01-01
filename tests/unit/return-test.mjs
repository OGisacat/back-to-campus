import { byNumber } from '../../src/alumni/roll-ranking.mjs';
// A protocol double for the public Feishu endpoints. No account, fixtures in the
// live table or production secrets are needed to run these regressions.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import { createService, summarize } from '../../src/server/return-service.mjs';
import { hub } from '../../src/shared/school-address.cjs';
import { graduationTrim, readPose, thisYear, viewLink } from '../../src/shared/return-data.mjs';
import { secret, env, simulatedBase } from '../fixtures/return-double.mjs';
test('Sports trim rotates on both sides of the 2012 graduation year', () => {
  for(const [year,trim] of [[2010,'yellow'],[2011,'orange'],[2012,'blue'],[2013,'yellow'],[2014,'orange'],[2015,'blue'],[2017,'orange'],[2018,'blue']])
    assert.equal(graduationTrim(year),trim);
  for(let year=1927;year+3<=thisYear();year++)
    assert.equal(graduationTrim(year),graduationTrim(year+3));
  for(const year of [NaN,1926,'2012',thisYear()+1,0])assert.equal(graduationTrim(year),'');
});
const hex = () => randomBytes(32).toString('hex');
const registration = (overrides = {}) => ({
  action: 'register',
  key: hex(),
  year: 2012,
  classNo: 12,
  trim: 'yellow',
  student: '00120077',
  ...overrides,
});
const feedback = (overrides = {}) => ({
  action: 'feedback',
  message: '敏苑坡脚',
  id: randomUUID(),
  scene: { label: '敏苑 · 西侧', pose: [-33, -54, 1.19, 2.85, -0.34], later: true, night: true },
  ...overrides,
});
const fixedHeaders = { origin: hub, 'x-yuss': 'return-1', 'content-type': 'application/json' };
async function http(service, body, options = {}, context = {}) {
  const method = options.method || (body === undefined ? 'GET' : 'POST');
  const request = new Request(hub + '/api/homecoming' + (options.query || ''), {
    method,
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { ...fixedHeaders, ...options.headers },
  });
  const res = await service({ request, clientIp: '192.0.2.1', env, ...context });
  const raw = await res.text();
  const cache = res.headers.get('cache-control');
  if (method === 'GET' && res.status === 200)
    assert.match(cache, /^public, max-age=0, s-maxage=(?:[0-9]|1[0-9]|2[0-4]), must-revalidate$/);
  else assert.match(cache, /no-store/);
  assert.equal(res.headers.get('access-control-allow-origin'), null);
  assert(!raw.includes(secret));
  return { status: res.status, body: JSON.parse(raw), raw, cache };
}
test('First visit starts at zero. Same-browser retries, cross-device numbers and edits do not double count', async () => {
  const { service, alumni } = simulatedBase();
  assert.equal((await http(service)).body.stats.total, 0);
  const a = registration();
  const [first, second] = await Promise.all([http(service, a), http(service, a)]);
  assert.deepEqual(first.body, { ok: true });
  assert.deepEqual(second.body, first.body);
  assert.equal(alumni.length, 1);
  assert.equal(alumni[0].fields.当年学号, '00120077');
  assert(!JSON.stringify(alumni).includes(a.key));
  await http(service, registration());
  assert.equal((await http(service)).body.stats.total, 1);
  const changed = { ...a, trim: 'orange', classNo: 6, year: 2011, student: '' };
  await http(service, changed);
  assert.equal(alumni[0].fields.当年学号, null);
  assert.equal(alumni.length, 2);
  let result = await http(service);
  assert.equal(result.body.stats.total, 2);
  for (const privateText of [
    a.key,
    a.student,
    'record_id',
    '登记编号',
    'server-only',
    'tblAlumni',
    alumni[0].fields.登记编号,
  ])
    assert(!result.raw.includes(privateText));
  assert.deepEqual(
    result.body.stats.classes.map((r) => r.rank),
    [1, 1],
  );
  const remove = { action: 'withdraw', key: a.key };
  assert.equal((await http(service, remove)).status, 200);
  assert.equal(alumni[0].fields.毕业届别, null);
  assert.equal((await http(service)).body.stats.total, 1);
  await http(service, remove);
  await http(service, a);
  assert.equal(alumni.length, 2);
  assert.equal((await http(service)).body.stats.total, 1);
});
test('Pagination and ties; cohorts remain distinct and unknown trims do not count', async () => {
  const { service, alumni } = simulatedBase();
  for (const [year, classNo, trim] of [
    [2012, 3, ''],
    [2012, 3, 'blue'],
    [2011, 3, 'orange'],
    [2011, 2, 'blue'],
    [2012, 1, ''],
  ]) {
    const add = await http(service, registration({ year, classNo, trim, student: '' }));
    assert.equal(add.status, 200);
  }
  alumni.push({ record_id: 'recIgnored', fields: {} });
  const { stats: s } = (await http(service)).body;
  assert.equal(s.total, 5);
  assert.deepEqual(
    s.classes.map((r) => r.rank),
    [1, 2, 2, 2],
  );
  assert.deepEqual(s.classes[0], { year: 2012, classNo: 3, rank: 1, count: 2 });
  assert.deepEqual(
    s.years.map((r) => [r.year, r.count]),
    [
      [2012, 3],
      [2011, 2],
    ],
  );
  assert.deepEqual(
    s.colors.map((r) => [r.trim, r.count]),
    [
      ['blue', 2],
      ['orange', 1],
    ],
  );
  assert.equal(summarize([]).total, 0);
});
test('Feedback is anonymous, replays the right elevation and supports opting out of position', async () => {
  const db = simulatedBase(),
    issue = feedback();
  assert.equal((await http(db.service, issue)).status, 200);
  assert.equal((await http(db.service, issue)).status, 200);
  const noPose = feedback({ scene: null, message: '=2+2' });
  await http(db.service, noPose);
  assert.equal(db.feedback.length, 2);
  const p = db.feedback[0].fields;
  assert.equal(p.反馈内容, issue.message);
  assert.equal(db.feedback[1].fields.反馈内容, "'=2+2");
  assert(!('所在位置' in db.feedback[1].fields));
  assert(!('回到现场' in db.feedback[1].fields));
  assert(!('当年学号' in p));
  assert.equal(db.alumni.length, 0);
  const u = new URL(p.回到现场);
  assert.equal(u.origin, hub);
  assert.deepEqual(readPose(u.searchParams.get('view')), issue.scene.pose);
  assert.equal(u.searchParams.get('bank'), '2019');
  assert.equal(u.searchParams.get('time'), 'sunset');
  const late = feedback({scene:{...issue.scene,afterDark:true}});
  assert.equal((await http(db.service,late)).status,200);
  assert.equal(new URL(db.feedback.at(-1).fields.回到现场).searchParams.get('time'),'night');
  assert.equal((await http(db.service,feedback({scene:{...issue.scene,afterDark:3}}))).status,400);
  assert.equal(viewLink({ tour: 'gate' }), hub + '/yuss121?tour=1&spot=gate');
  assert.equal(readPose('1,,2,1,0'), null);
  assert.equal(readPose('0,0,500,0,0'), null);
  assert(!(await http(db.service)).raw.includes(issue.message));
});

test('An optional feedback address is private, validated and independent of registration', async () => {
  const db=simulatedBase();
  const email='alumnus+updates@example.org';
  const item=feedback({email:'  '+email+'  ',scene:{...feedback().scene,seat:'8-8'}});
  const first=await http(db.service,item);
  assert.deepEqual(first.body,{ok:true});
  assert.equal(db.feedback[0].fields.邮箱,email);
  assert.equal(new URL(db.feedback[0].fields.回到现场).searchParams.get('seat'),'8-8');
  assert(!db.feedback[0].fields.回到现场.includes('alumnus'));
  assert.equal((await http(db.service,item)).status,200);
  assert.equal(db.feedback.length,1);
  for(const empty of [undefined,'','   ']){
    assert.equal((await http(db.service,feedback({email:empty,scene:null}))).status,200);
    assert(!('邮箱' in db.feedback.at(-1).fields));
  }
  for(const invalid of ['missing','@example.org','foo@bar','foo@a..org','a@b,c@d','a@b.org\nCc: other@d.org','a@@b.cn','x'.repeat(65)+'@test.cn',[],{},null,42]){
    const rejected=await http(db.service,feedback({email:invalid}));
    assert.equal(rejected.status,400);
    assert.deepEqual(rejected.body,{ok:false,error:'invalid'});
  }
  assert.equal(db.feedback.length,4);
  assert.equal((await http(db.service,registration({email}))).status,400);
  assert.equal(db.alumni.length,0);
  assert(!(await http(db.service)).raw.includes('alumnus'));
});

test('feedback restores the flower bank independently of the anniversary decorations', () => {
  const pose = [-16, -63, 0.43, 0, 0.105];
  for (const plain of [true, false]) {
    for (const later of [true, false]) {
      const query = new URL(viewLink({ pose, plain, later })).searchParams;
      assert.equal(query.get('event'), plain ? '0' : '1');
      assert.equal(query.get('bank'), later ? '2019' : plain ? null : '0');
      assert.deepEqual(readPose(query.get('view')), pose);
    }
  }
});

test('Reject extra identity fields, malformed venues, other origins, unsafe student data and excessive posts', async () => {
  const { service, log } = simulatedBase();
  for (const record of [
    registration({ name: '不应上传' }),
    registration({ student: 555 }),
    registration({ student: '=1+1' }),
    registration({ student: '真实姓名' }),
    registration({ student: '-12' }),
    registration({ student: '9'.repeat(19) }),
    registration({ key: 'bad' }),
    registration({ year: 1999.3 }),
    registration({ year: thisYear() + 1 }),
    registration({ classNo: 0 }),
    registration({ classNo: 200 }),
    registration({ trim: 'black' }),
    registration({ action: 'withdraw' }),
    {},
    [],
    null,
    '{}',
    '{',
    feedback({ message: '   ' }),
    feedback({ message: 'x'.repeat(501) }),
    feedback({ student: '123' }),
    feedback({ scene: { label: 'place', pose: [1000, 0, 0, 0, 0] } }),
    feedback({ scene: { label: 'place', tour: '?school=123' } }),
    feedback({ scene: { label: 'place', tour: 'gate', extra: 'sensitive' } }),
  ])
    assert.equal((await http(service, record)).status, 400);
  const req = feedback();
  assert.equal((await http(service, req, { headers: { origin: 'https://other.invalid' } })).status, 403);
  assert.equal((await http(service, req, { headers: { 'x-yuss': '' } })).status, 403);
  assert.equal((await http(service, req, { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await http(service, 'x'.repeat(4800))).status, 413);
  assert.equal((await http(service, req, { method: 'PUT' })).status, 405);
  assert.equal((await http(service, undefined, { query: '?student=1' })).status, 400);
  assert.equal(log.length, 0);
  let limited = null;
  for (let i = 0; i < 13; i++) {
    if ((limited = await http(service, req)).status === 429) break;
  }
  assert.equal(limited.status, 429);
});
test('Missing credentials, invalid API response, network and timeout all fail closed', async () => {
  assert.equal(
    (
      await http(
        createService(),
        undefined,
        {},
        { env: { YUSS_FEISHU: 'malformed', YUSS_FEISHU_SECRET: 'example' } },
      )
    ).status,
    503,
  );
  for (const send of [
    async () => Response.json({ code: 0, data: { message: 'sensitive' } }),
    async () => {
      throw new Error(secret);
    },
    async () => {
      throw new DOMException(secret, 'TimeoutError');
    },
  ]) {
    const result = await http(createService({ send }), feedback());
    assert.equal(result.body.ok, false);
    assert(result.status >= 500);
    assert(!result.raw.includes('sensitive'));
  }
});
test('The public site and the offline copy do not ship the server code', () => {
  for (const path of ['dist/index.html', 'dist/map.html', 'offline/云大附中-2012.html']) {
    const html = fs.readFileSync(path, 'utf8');
    for (const key of [
      'YUSS_FEISHU',
      'tenant_access_token',
      'open-apis/bitable',
      'app_secret',
      'bitable/v1/apps',
    ])
      assert(!html.includes(key));
  }
  const server = fs.readFileSync('.test-runtime/homecoming.mjs', 'utf8');
  assert(server.includes('YUSS_FEISHU_SECRET') && server.includes('onRequest'));
  assert(!fs.existsSync('dist/node-functions'));
  assert(!fs.existsSync('dist/cloud-functions'));
  assert(!fs.existsSync('dist/.test-runtime'));
  assert(!/(?:var|let|const) onRequest = createService/.test(server));
});

test('Published Node handler accepts the Makers request envelope and retries a lost acknowledgement', async () => {
  const db = simulatedBase();
  const actual = fs.readFileSync('.test-runtime/homecoming.mjs');
  const realFetch = globalThis.fetch;
  let first = true;
  let handler;
  try {
    globalThis.fetch = async (url, init) => {
      const result = await db.send(url, init);
      if (first && url.includes('/records?client_token=')) {
        first = false;
        throw new DOMException('lost confirmation', 'TimeoutError');
      }
      return result;
    };
    const exported = await import('data:text/javascript;base64,' + actual.toString('base64'));
    assert.deepEqual(Object.keys(exported), ['onRequest']);
    handler = exported.onRequest;
  } finally {
    globalThis.fetch = realFetch;
  }
  const a = registration();
  assert.equal((await http(handler, a)).status, 504);
  assert.equal((await http(handler, a)).status, 200);
  assert.equal(db.alumni.length, 1);
  const msg = feedback({ scene: { ...feedback().scene, seat: '3-6', board: true, uniform: 'blue', modernCourt: true } });
  const req = {
    url: hub + '/api/homecoming',
    method: 'POST',
    text: async () => JSON.stringify(msg),
    headers: new Headers(fixedHeaders),
  };
  const delivered = await handler({ request: req, env, clientIp: '192.0.2.5' });
  assert.equal(delivered.status, 200);
  const view = new URL(db.feedback[0].fields.回到现场);
  assert.equal(view.searchParams.get('seat'), '3-6');
  assert.equal(view.searchParams.get('uniform'), 'blue');
  assert.equal(view.searchParams.get('court'), '2016');
  const old=feedback({scene:{...feedback().scene,modernCourt:false}});
  assert.equal((await http(handler,old)).status,200);
  assert.equal(new URL(db.feedback.at(-1).fields.回到现场).searchParams.get('court'),'concrete');
  const bad=feedback({scene:{...feedback().scene,modernCourt:'2016'}});
  assert.equal((await http(handler,bad)).status,400);
  assert.equal(db.feedback.length,2);
  assert((await http(handler)).body.stats.total === 1);
  assert.equal((await http(handler, { action: 'withdraw', key: a.key })).status, 200);
  assert.equal((await http(handler)).body.stats.total, 0);
  assert.equal(db.alumni[0].fields.当年学号, null);
});
test('A partially cleared record never yields a false withdrawal confirmation', async () => {
  const db = simulatedBase();
  let cleared = false;
  const service = createService({
    send: async (url, init) => {
      const response = await db.send(url, init);
      if (!cleared && init.method === 'PUT') {
        db.alumni[0].fields.当年学号 = 'test-value';
        cleared = true;
      }
      return response;
    },
  });
  const a = registration();
  assert.equal((await http(service, a)).status, 200);
  const remove = { action: 'withdraw', key: a.key };
  const first = await http(service, remove);
  assert.equal(first.status, 502);
  assert(!first.raw.includes('test-value'));
  assert.equal((await http(service, remove)).status, 200);
  assert.equal(db.alumni[0].fields.当年学号, null);
});
test('Concurrent board reads coalesce; an older in-flight snapshot cannot replace a newer board', async () => {
  let release,
    reads = 0;
  const hold = new Promise((r) => (release = r));
  const service = createService({
    store: {
      store: async () => {},
      read: async () => {
        const id = ++reads;
        if (id === 1) await hold;
        return { total: id, classes: [], years: [], colors: [], asOf: Date.now() };
      },
    },
  });
  const old = Array.from({ length: 8 }, () => http(service));
  assert.equal(reads, 1);
  assert.equal((await http(service, registration())).status, 200);
  assert.equal((await http(service)).body.stats.total, 2);
  release();
  await Promise.all(old);
  assert.equal((await http(service)).body.stats.total, 2);
  assert.equal(reads, 2);
});

test('Board cache consumes one 24-second budget across worker and shared cache', async () => {
  const real = Date.now;
  let now = 1700000000000,
    reads = 0;
  Date.now = () => now;
  try {
    const service = createService({ store: { read: async () => ({ total: ++reads, asOf: Date.now() }) } });
    assert.match((await http(service)).cache, /s-maxage=24,/);
    now += 18000;
    assert.match((await http(service)).cache, /s-maxage=6,/);
    assert.equal(reads, 1);
    now += 6000;
    assert.equal((await http(service)).body.stats.total, 2);
  } finally {
    Date.now = real;
  }
});

test('19800 physical rows rotate both families, preserving original edits, withdrawals and dedup', async () => {
  const db = simulatedBase();
  const old = registration(),
    entry = registration({ student: '0099' }),
    note = feedback();
  assert.equal((await http(db.service, old)).status, 200);
  const blank = { fields: {}, record_id: 'recBlank' };
  db.alumni.push(...Array(19798).fill(blank));
  assert.equal(db.partitions.size, 0);
  assert.equal((await http(db.service, entry)).status, 200);
  assert.equal(db.alumni.length, 19800);
  assert.equal(db.partitions.size, 1);
  const fresh = createService({ send: db.send });
  const other = registration({ student: old.student });
  assert.equal((await http(fresh, other)).status, 200);
  const second = db.partitions.get('tblSplit1');
  assert.equal(second.rows.length, 1);
  assert(!second.fields.some((f) => f.field_name === '更新时间'));
  assert.equal((await http(fresh)).body.stats.total, 2);
  await http(fresh, { ...old, classNo: 9 });
  assert.equal(db.alumni[0].fields.班号, '9班');
  assert.equal((await http(fresh)).body.stats.total, 3);
  await http(fresh, { action: 'withdraw', key: other.key });
  assert.equal(second.rows[0].fields.当年学号, null);
  assert.equal((await http(fresh)).body.stats.total, 2);
  second.rows.push(...Array(19799).fill(blank));
  assert.equal((await http(fresh, registration({ student: '5' }))).status, 200);
  assert.equal(db.partitions.get('tblSplit2').rows.length, 1);
  assert.equal(db.alumni.length, 19800);
  db.feedback.push(...Array(19800).fill(blank));
  for (let i = 0; i < 2; i++) assert.equal((await http(fresh, note)).status, 200);
  assert.equal(db.partitions.get('tblSplit3').rows.length, 1);
  assert(db.partitions.get('tblSplit3').fields.some(f=>f.field_name==='邮箱'&&f.type===1));
  assert.equal(db.feedback.length, 19800);
  assert.equal((await http(fresh)).body.stats.total, 3);
});

test('A denied rollover never silently writes past the cap or loses a committed response', async () => {
  const db = simulatedBase();
  const service = createService({
    send: (url, init) =>
      url.endsWith('/tables') && init.method === 'POST' ? Response.json({ code: 1254302 }) : db.send(url, init),
  });
  db.alumni.push(...Array(19799).fill({ fields: {}, record_id: 'recBlank' }));
  const first = registration();
  assert.equal((await http(service, first)).status, 200);
  assert.equal((await http(service, registration())).status, 502);
  assert.equal(db.alumni.length, 19800);
  assert.equal((await http(service, first)).status, 200);
  assert.equal((await http(service, { action: 'withdraw', key: first.key })).status, 200);
  assert.equal((await http(db.service, registration())).status, 200);
  assert.equal(db.partitions.size, 1);
});
test('Two workers racing to rotate use the same next table', async () => {
  const db = simulatedBase();
  db.alumni.push(...Array(19800).fill({ fields: {}, record_id: 'recBlank' }));
  let unblock,
    attempts = 0;
  const barrier = new Promise((resolve) => {
    unblock = resolve;
  });
  const send = async (url, init) => {
    if (url.endsWith('/tables') && init.method === 'POST') {
      if (++attempts === 2) unblock();
      await barrier;
    }
    return db.send(url, init);
  };
  const outcomes = await Promise.all(
    ['03', '05'].map((student) => http(createService({ send }), registration({ student }))),
  );
  assert.deepEqual(
    outcomes.map((r) => r.status),
    [200, 200],
  );
  assert.equal(db.partitions.size, 1);
  assert.equal(db.partitions.get('tblSplit1').rows.length, 2);
  assert.equal((await http(db.service)).body.stats.total, 2);
});

test('A video note creates one private file attachment and is safe to retry',async()=>{
  const clip=fs.readFileSync('tests/fixtures/feedback-clip.mp4');
  const db=simulatedBase(),req=feedback({media:clip.toString('base64')});
  const headers={'x-yuss-media':'video'};
  for(let i=0;i<2;i++)assert.equal((await http(db.service,req,{headers})).status,200);
  assert.equal(db.mediaUploads.length,1);
  const upload=db.mediaUploads[0],file=upload.get('file');
  assert.equal(upload.get('parent_type'),'bitable_file');
  assert.equal(file.type,'video/mp4');
  const b=Buffer.from(await file.arrayBuffer());
  assert(b.includes('mdat') && b.includes('vide') && !b.includes('strip-this-test-title'));
  assert.equal(b.length,clip.length);
  assert.equal(db.feedback[0].fields.反馈附件[0].file_token,'testMedia1');
  const plain=await http(db.service,undefined);
  assert(!plain.raw.includes(req.message) && !plain.raw.includes('testMedia1'));
  const broken=clip.subarray(0,clip.length-7).toString('base64');
  assert.equal((await http(db.service,feedback({media:broken}),{headers})).status,415);
});
test('Only photos or video accompanying feedback are accepted; invalid attachments are rejected', async () => {
  const db = simulatedBase();
  const media = Buffer.alloc(200, 0xa6).toString('base64');
  const invalid = feedback({ media });
  for (const [body, type, status] of [
    [invalid, 'audio', 400],
    [invalid, 'recording', 400],
    [invalid, 'file', 400],
    [registration({ media }), 'photo', 400],
    [invalid, 'photo', 415],
    [invalid, 'video', 415],
    [registration({media}), 'video', 400],
    [feedback({media:'https://example.org/fake.mp4'}),'video',415],
    [feedback({media:Buffer.alloc(4194305).toString('base64')}),'video',413],
    [feedback({ media: 'https://example.org/file' }), 'photo', 415],
    [{ id: randomUUID(), action: 'part', seq: 0, media }, 'recording', 400],
    [feedback({ media: Buffer.alloc(1450001).toString('base64') }), 'photo', 413],
  ]) {
    const r = await http(db.service, body, { headers: { 'x-yuss-media': type } }, { clientIp: randomUUID() });
    assert.equal(r.status, status, String(type) + ' ' + r.status);
  }
  assert.equal(db.feedback.length, 0);
  assert.equal(db.mediaUploads.length, 0);
});

for (const legacyColumns of [true, false]) {
  test('Record metadata keeps the latest registration with legacy time columns ' + legacyColumns, async () => {
    const db = simulatedBase(undefined, { legacyColumns });
    const first = registration();
    const second = registration({ trim: 'blue' });
    for (const item of [first, second, feedback()]) assert.equal((await http(db.service, item)).status, 200);
    for (const row of [...db.alumni, ...db.feedback]) {
      assert(!Object.hasOwn(row.fields, '提交时间'));
      assert(!Object.hasOwn(row.fields, '更新时间'));
    }
    if (legacyColumns) {
      db.alumni[0].fields.更新时间 = '2099-01-01';
      db.alumni[1].fields.更新时间 = '2001-01-01';
    }
    const board = await http(db.service);
    assert.equal(board.status, 200);
    assert.equal(board.body.stats.total, 1);
    assert.deepEqual(board.body.stats.colors, [{ trim: 'blue', count: 1, rank: 1 }]);
    assert(!/last_modified|created_time|private-editor-fixture/.test(board.raw));
    assert.equal((await http(db.service, { ...first, trim: 'orange' })).status, 200);
    assert.equal((await http(db.service)).body.stats.colors[0].trim, 'orange');
    assert.equal((await http(db.service, { action: 'withdraw', key: first.key })).status, 200);
    assert.equal((await http(db.service)).body.stats.colors[0].trim, 'blue');
    assert(db.log.every(({body}) => !(body.field_names || []).some(k => ['更新时间','提交时间'].includes(k))));
  });
}

test('Only the current production origin can update the alumni database', async () => {
  const {service, alumni} = simulatedBase();
  const entry = registration();
  for (const from of ['https://unknown.acegamers.top', 'https://yuss121.back-to-campus.acegamers.top', hub+'/yuss121', 'null', hub.replace('https:', 'http:')])
    assert.equal((await http(service,entry,{headers:{origin:from}})).status,403);
  assert.equal(alumni.length,0);
  assert.equal((await http(service,entry,{headers:{origin:hub}})).status,200);
  assert.equal((await http(service,entry)).status,200);
  assert.equal((await http(service)).body.stats.total,1);
});

test('A note taken on the school route returns to this school without copying input fields', async () => {
  const db = simulatedBase();
  const note = feedback();
  assert.equal((await http(db.service,note,{ headers:{origin:hub} })).status, 200);
  const link = new URL(db.feedback[0].fields.回到现场);
  assert.equal(link.origin,hub);
  assert.equal(link.pathname,'/yuss121');
  assert.deepEqual(readPose(link.searchParams.get('view')),note.scene.pose);
  assert.deepEqual([...link.searchParams.keys()].sort(),['bank','time','view']);
});

test('board exposes unique visitors and total sessions but never anonymous serials or internal fields', async () => {
  const {send}=simulatedBase();
  const service=createService({send,visitors:()=>({total:374,sessions:719,number:3,tag:'private'})});
  const {status,body}=await http(service);
  assert.equal(status,200);
  assert.equal(body.stats.total,0);
  assert.equal(body.stats.visits,374);
  assert.equal(body.stats.sessions,719);
  assert.equal(body.stats.number,undefined);
  assert.equal(body.stats.tag,undefined);
});

test('all cohorts share 24 class numbers, using exactly the active classroom counts', () => {
  const rows=[];
  function add(id,year,classNo,student='',state='已登记') {
    rows.push({last_modified_time:rows.length+1,fields:{
      登记编号:'r_'+String(id).padStart(64,'0'),登记状态:state,
      毕业届别:year+'届',班号:classNo+'班',当年学号:student,袖标颜色:'蓝'
    }});
  }
  add(1,2009,7,'007');
  add(2,2009,7,'007'); // same year/class/student on another device
  add(3,2011,7,'007'); // new year
  add(4,2011,24);add(5,2010,24);
  add(6,2012,1);
  add(7,2012,28);
  add(8,2013,4);add(8,2013,4,'','已撤回');
  const stats=summarize(rows), snapshot=JSON.stringify(stats);
  assert.equal(stats.total,6);
  const full=byNumber(stats.classes);
  assert.equal(JSON.stringify(stats),snapshot);
  assert.equal(full.length,24);
  assert.deepEqual(full.slice(0,3).map(r=>[r.classNo,r.count,r.rank,r.gap]),[[7,2,1,null],[24,2,1,null],[1,1,3,1]]);
  assert.equal(full.reduce((sum,r)=>sum+r.count,0),5);
  assert(full.slice(3).every(r=>r.count===0 && r.rank===null && !r.tied && r.gap===null));
  assert.equal(new Set(full.map(r=>r.classNo)).size,24);
  assert(full.every(r=>!('year' in r)&&!('student' in r)));
  assert(byNumber([]).every((r,i)=>r.classNo===i+1&&r.rank===null));
});

test('Multiple favourites are unique per pupil, independent of the class totals and private card',async()=>{
  const db=simulatedBase();
  const first=registration({subjects:['math','pe','chinese']});
  for(let n=0;n<2;n++) assert.equal((await http(db.service,first)).status,200);
  assert.deepEqual(db.alumni[0].fields.最喜欢的课,['数学','体育','语文']);
  const second=registration({subjects:['chemistry','pe'],student:''});
  assert.equal((await http(db.service,second)).status,200);
  const read=async()=> (await http(db.service)).body.stats;
  const board=await read();
  assert.equal(board.total,2);
  assert.equal(board.subjectTotal,2);
  assert.deepEqual(board.subjects.map(r=>[r.subject,r.count,r.rank]).sort(),[
    ['chemistry',1,2],['chinese',1,2],['math',1,2],['pe',2,1],
  ]);
  assert.deepEqual(board.classes,[{classNo:12,year:2012,count:2,rank:1}]);
  assert(!JSON.stringify(board).includes('最喜欢的课'));
  // The latest check-in for the same school number replaces the earlier votes.
  const other=registration({subjects:['music']});
  assert.equal((await http(db.service,other)).status,200);
  assert.equal((await read()).total,2);
  assert.deepEqual((await read()).subjects.map(x=>x.subject).sort(),['chemistry','music','pe']);
  await http(db.service,{...second,subjects:[]});
  assert.equal(db.alumni[1].fields.最喜欢的课,null);
  assert.equal((await read()).subjectTotal,1);
  await http(db.service,{action:'withdraw',key:other.key});
  assert.equal(db.alumni[2].fields.最喜欢的课,null);
  assert.deepEqual((await read()).subjects.map(x=>x.subject).sort(),['chinese','math','pe']);
});
test('Old roster reads and withdrawals do not require migration, first vote adds just one multi-select',async()=>{
  const db=simulatedBase(hub,{legacySubjects:true});
  const a=registration();
  assert.equal((await http(db.service,a)).status,200);
  const before=(await http(db.service)).body.stats;
  assert.equal(before.total,1);
  assert.equal(before.subjectTotal,0);
  assert.deepEqual(before.subjects,[]);
  assert.equal((await http(db.service,{action:'withdraw',key:a.key})).status,200);
  const added=()=>db.log.filter(r=>r.url.pathname.endsWith('/fields'));
  assert.equal(added().length,0);
  const b=registration({subjects:['physics','pe'],student:''});
  assert.equal((await http(db.service,b)).status,200);
  assert.equal(added().length,1);
  assert.equal(added()[0].body.type,4);
  assert(added()[0].body.property.options.some(x=>x.name==='物理'));
  assert.equal((await http(db.service,{...b,student:null,subjects:['biology']})).status,200);
  const {subjects,...oldClient}=b;
  assert.equal((await http(db.service,oldClient)).status,200);
  assert.equal(added().length,1);
  assert.deepEqual((await http(db.service)).body.stats.subjects,[{subject:'biology',count:1,rank:1}]);
});
test('Only allowlisted, distinct subjects are accepted and only known subjects reach the board',async()=>{
  const db=simulatedBase();
  for(const value of [null,{},'math',['math','math'],['not-a-class'],[['pe']],['__proto__'],['music',null],['toString'],[1]]){
    assert.equal((await http(db.service,registration({subjects:value}))).status,400);
  }
  assert.equal(db.alumni.length,0);
  await http(db.service,registration({subjects:['english']}));
  db.alumni[0].fields.最喜欢的课=['英语','英语','private value','<script>',null];
  const response=await http(db.service);
  assert.deepEqual(response.body.stats.subjects,[{subject:'english',count:1,rank:1}]);
  assert(!response.raw.includes('private value'));
});
test('Schema races retry once, permission denial never creates a partial ballot',async()=>{
  for(const race of [true,false]){
    const db=simulatedBase(hub,{legacySubjects:true});
    const service=createService({send:async(url,init)=>{
      if(!url.endsWith('/fields'))return db.send(url,init);
      if(race)await db.send(url,init);
      return Response.json({code:race?1254014:1254302});
    }});
    const res=await http(service,registration({subjects:['chinese']}));
    assert.equal(res.status,race?200:502);
    assert.equal(db.alumni.length,race?1:0);
    if(race)assert.equal((await http(service)).body.stats.subjectTotal,1);
  }
});
