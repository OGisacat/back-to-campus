import assert from 'node:assert/strict';
import test from 'node:test';
import { rollCache, FRESH, COOLDOWN, ROLL_KEY, project } from '../../src/alumni/roll-cache.mjs';
const snapshot = (total) => ({
  ok: true,
  stats: {
    total,
    classes: [{ year: 2008, classNo: 5, count: total, student: 'private' }],
    years: [{ year: 2008, count: total, name: 'private' }],
    colors: [{ trim: 'blue', count: total }],
    personal: 'private',
  },
  key: 'private',
});
function setup() {
  const map = new Map();
  let time = 1700000000000,
    reads = 0,
    fail = false,
    tail = Promise.resolve();
  const cfg = {
    storage: {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
    },
    locks: {
      request(k, fn) {
        assert.equal(k, ROLL_KEY);
        const next = tail.then(fn, fn);
        tail = next.catch(() => {});
        return next;
      },
    },
    now: () => time,
  };
  const read = async () => {
    reads++;
    if (fail) throw Error('network');
    return snapshot(reads);
  };
  return {
    map,
    cfg,
    open: () => rollCache(read, cfg),
    advance: (dt) => (time += dt),
    reads: () => reads,
    fail: () => {
      fail = true;
    },
  };
}
test('one anonymous snapshot across prefetch, simultaneous tabs, manual refresh and reloads', async () => {
  const t = setup();
  const a = t.open(),
    b = t.open();
  await Promise.all([a.load(), a.load(true), a.load(), b.load(), b.load(true)]);
  for (let i = 0; i < 60; i++) assert.equal((await t.open().load()).stats.total, 1);
  assert.equal(t.reads(), 1);
  assert.doesNotMatch(t.map.get(ROLL_KEY), /private|student|name/);
  t.advance(COOLDOWN + 1);
  await a.load();
  assert.equal(t.reads(), 1);
  await a.load(true);
  assert.equal(t.reads(), 2);
  t.advance(FRESH - 1);
  await t.open().load();
  assert.equal(t.reads(), 2);
  t.advance(1);
  await Promise.all([a.load(), b.load()]);
  assert.equal(t.reads(), 3);
});
test('a completed check-in or withdrawal cannot be overwritten by an older pending request', async () => {
  const t = setup();
  let finish,
    calls = 0;
  const a = rollCache(
    () =>
      ++calls === 1
        ? new Promise((done) => {
            finish = done;
          })
        : snapshot(2),
    { ...t.cfg, locks: null },
  );
  const first = a.load();
  a.invalidate();
  await a.load();
  finish(snapshot(1));
  await assert.rejects(first, /roll-changed/);
  assert.equal(t.open().peek().stats.total, 2);
  a.invalidate();
  assert.equal(t.open().peek(), null);
});
test('an outage preserves the previous result, backs off across reloads and never makes a zero', async () => {
  const t = setup(),
    a = t.open();
  await a.load();
  t.advance(FRESH + 1);
  t.fail();
  const old = await a.load();
  assert.equal(old.stats.total, 1);
  assert.equal(old.failed, true);
  for (let i = 0; i < 20; i++) assert.equal((await t.open().load(true)).failed, true);
  assert.equal(t.reads(), 2);
  t.advance(8 * 86400000);
  assert.equal(t.open().peek(), null);
  await assert.rejects(t.open().load());
  await assert.rejects(t.open().load());
  assert.equal(t.reads(), 3);
});
test('disabled storage and unavailable Web Locks fall back to page memory', async () => {
  let calls = 0;
  const blocked = () => {
    throw new Error('blocked');
  };
  const cache = rollCache(() => snapshot(++calls), {
    storage: { getItem: blocked, setItem: blocked, removeItem: blocked },
    locks: { request: blocked },
  });
  await cache.load();
  await cache.load(true);
  assert.equal(calls, 1);
  cache.invalidate();
  await cache.load();
  assert.equal(calls, 2);
});
test('discard corrupted, invalid and implausibly dated snapshots', async () => {
  const t = setup();
  t.map.set(ROLL_KEY, '{');
  assert.equal(t.open().peek(), null);
  await t.open().load();
  t.advance(-1);
  assert.equal(t.open().peek(), null);
  for (const extra of [
    { total: -1 },
    { classes: [{ year: 2000, classNo: 101, count: 1 }] },
    { colors: [{ trim: '__proto__', count: 1 }] },
    { years: [{ year: 1800, count: 1 }] },
  ]) {
    assert.equal(project({ ...snapshot(1).stats, ...extra }), null);
  }
});

test('public cache keeps the session count separate from check-ins, ignoring stale or malformed totals', () => {
  const basic = snapshot(12).stats;
  const numbers = {visits:8,sessions:91};
  const stats = project({...basic,...numbers,number:1,entered:12345});
  assert.deepEqual(stats,{...project(basic),...numbers});
  for(const sessions of [null,7,8.2,-5,'91',{}]) {
    assert.equal(project({...basic,visits:8,sessions}).sessions,undefined);
  }
  assert.equal(project({...basic,sessions:91}).sessions,undefined);
});

test('Subject votes keep only known anonymous totals and load pre-vote snapshots',()=>{
  const old=snapshot(3).stats;
  const stats={...old,subjectTotal:2,subjects:[{subject:'pe',count:2,private:'hidden'},{subject:'art',count:1}]};
  assert.equal(project(old).total,3);
  assert.deepEqual(project(stats).subjects,[{subject:'pe',count:2},{subject:'art',count:1}]);
  for (const extras of [{subjectTotal:1},{subjectTotal:4},{subjects:[]},{subjects:[{subject:'other',count:2}]},
     {subjects:[stats.subjects[0],stats.subjects[0]]},{subjects:'pe'},{subjects:[{subject:'pe',count:0}]}])
    assert.equal(project({...stats,...extras}),null);
});
