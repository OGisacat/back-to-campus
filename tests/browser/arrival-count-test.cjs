// Exercise the real browser storage and lock paths with an in-memory service.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const { schoolBase } = require('../../src/shared/school-address.cjs');
const PASS = 'yuss121.entrance.v1';
const WINDOW = 30 * 60_000;
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const ctx = await browser.newContext();
    const counters = [],
      errors = [];
    const js = buildSync({
      bundle: true,
      entryPoints: ['src/alumni/arrival-count.js'],
      write: false,
      globalName: 'entry',
      format: 'iife',
    }).outputFiles[0].text;
    let fail = false,
      sessions = 733;
    await ctx.route(/^https?:/, async (r) => {
      const q = r.request(),
        u = new URL(q.url());
      if (q.resourceType() === 'document')
        return r.fulfill({ contentType: 'text/html', body: '<!doctype html><button>Visit</button>' });
      if (q.method() !== 'POST' || u.pathname !== '/api/visits') {
        errors.push('unexpected request ' + u.pathname);
        return r.abort();
      }
      const data = q.postDataJSON();
      if (Object.keys(data).join() !== 'id' || !/^[a-f0-9]{32}$/.test(data.id))
        errors.push('private or malformed request');
      counters.push(data.id);
      if (fail) return r.fulfill({ status: 503, json: { ok: false } });
      return r.fulfill({ json: { ok: true, number: 19, total: 591, sessions: ++sessions } });
    });
    async function launch(t) {
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errors.push(e.message));
      await p.goto(schoolBase() + '?view=1,2,3,0,1');
      await p.evaluate((t) => {
        window.fakeTime = t;
        Date.now = () => window.fakeTime;
      }, t);
      await p.addScriptTag({ content: js });
      return p;
    }
    const t = Date.now();
    const a = await launch(t);
    const b = await launch(t);
    await a.evaluate(() => {
      entry.onFirstGesture();
      document.dispatchEvent(new KeyboardEvent('keydown'));
    });
    assert.equal(counters.length, 0, 'a preview or synthetic event never counts');
    await a.click('button');
    await a.waitForFunction(() => entry.arrivalInfo().number === 19);
    const expected = { number: 19, total: 591, sessions: 734 };
    const run = (p) => p.evaluate(() => entry.countArrival());
    assert.deepEqual(await run(a), expected);
    assert.equal(counters.length, 1);
    const c = await launch(t + WINDOW - 1);
    assert.deepEqual(await run(c), expected);
    assert.equal(counters.length, 1, 'different page within window');
    await Promise.all(
      [a, b].map((p) =>
        p.evaluate((t) => {
          window.fakeTime = t;
        }, t + WINDOW),
      ),
    );
    const results = await Promise.all([run(a), run(b), run(b), run(a)]);
    for (const res of results) assert.deepEqual(res, { ...expected, sessions: 735 });
    assert.equal(counters.length, 2, 'shared tabs and simultaneous calls coalesce');
    assert.equal(new Set(counters).size, 1);
    fail = true;
    await a.evaluate((t) => (window.fakeTime = t), t + 2 * WINDOW);
    assert.deepEqual(await run(a), { ...expected, sessions: 735 });
    assert.deepEqual(await run(a), { ...expected, sessions: 735 });
    assert.equal(counters.length, 3, 'failed service respects retry cooldown');
    fail = false;
    await a.evaluate(() => (window.fakeTime += 61_000));
    assert.deepEqual(await run(a), { ...expected, sessions: 736 });
    assert.equal(counters.length, 4);
    const saved = await a.evaluate((k) => JSON.parse(localStorage.getItem(k)), PASS);
    const old = { id: saved.id, number: saved.number, total: 591 };
    await a.evaluate(({ k, value }) => localStorage.setItem(k, JSON.stringify(value)), { k: PASS, value: old });
    const upgraded = await launch(t + 3 * WINDOW);
    assert.deepEqual(await run(upgraded), { ...expected, sessions: 737 });
    assert.equal(counters.length, 5, 'legacy serial migrated once');
    assert.equal(new Set(counters).size, 1, 'serial unchanged');
    await upgraded.evaluate(() => {
      entry.publicTotal(605, 756);
      entry.publicTotal(592, 740);
    });
    assert.deepEqual(await upgraded.evaluate(() => entry.arrivalInfo()), {
      number: 19,
      total: 605,
      sessions: 756,
    });
    assert.deepEqual(errors, []);
    console.log(
      'Visit sessions: previews, retries, 30-minute boundary, concurrent tabs, migration and old cache OK',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
