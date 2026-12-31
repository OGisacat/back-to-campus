import test from 'node:test';
import assert from 'node:assert/strict';
import { createPublicKey, verify } from 'node:crypto';
import { callerIdentity } from '../../src/server/wechat-egress.mjs';
import { createVisits } from '../../src/server/visits-service.mjs';
import { hub } from '../../src/shared/school-address.cjs';
const url = hub + '/api/visits';
function ask(api, body, origin = hub) {
  const method = body ? 'POST' : 'GET';
  const request = new Request(url, {
    method,
    headers: { origin, 'X-Yuss': 'arrival-1', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return api.handle({ request, clientIp: '192.0.2.4' });
}
const id = '0a'.repeat(16);
test('visitor proofs bind the action and cannot be used for WeChat connections', () => {
  const who = callerIdentity('test only');
  const key = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: who.publicKey() }, format: 'jwk' });
  const [time, nonce, sig] = who.visitProof('total').split('.');
  const matches = (msg) => verify(null, Buffer.from(msg), key, Buffer.from(sig, 'base64'));
  const proof = time + '.' + nonce;
  assert(matches('yuss121/arrival/v1\n' + proof + '\ntotal'));
  assert(!matches('yuss121/arrival/v1\n' + proof + '\n' + id.repeat(2)));
  assert(!matches('yuss121/wechat/egress/v1\n' + proof));
  assert.throws(() => who.visitProof('account'));
});
test('counter is independent from alumni details, first entry idempotent, reads share a cache', async () => {
  let reads = 0;
  const keys = new Map();
  const api = createVisits(async (key) => {
    if (key === 'total') {
      reads++;
      return { total: keys.size };
    }
    assert.match(key, /^[0-9a-f]{64}$/);
    assert(!key.includes(id));
    if (!keys.has(key)) keys.set(key, keys.size + 1);
    return { number: keys.get(key), total: keys.size, debug: 'private' };
  });
  assert.deepEqual(await Promise.all(Array.from({ length: 18 }, () => api.total())), Array(18).fill(0));
  assert.equal(reads, 1);
  const first = await ask(api, { id });
  assert.equal(first.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await first.json(), { ok: true, total: 1, number: 1 });
  const other = await ask(api, { id: '11'.repeat(16) });
  assert.deepEqual(await other.json(), { ok: true, total: 2, number: 2 });
  assert.deepEqual(await (await ask(api, { id })).json(), { ok: true, total: 2, number: 1 });
  assert.deepEqual(await (await ask(api)).json(), { ok: true, total: 2 });
  assert.equal(reads, 1);
});
test('only fixed-size anonymous keys accepted, no cross-origin writes, fail closed', async () => {
  let calls = 0;
  const api = createVisits(async () => {
    calls++;
    throw Error('do not echo');
  });
  for (const body of [
    { id, name: 'private' },
    { id: '14' },
    { id: 0 },
    { id: [] },
    { id, student: '00001' },
    { id: 'e'.repeat(100) },
  ])
    assert.equal((await ask(api, body)).status, 400);
  assert.equal((await ask(api, { id }, 'https://example.org')).status, 403);
  assert.equal(calls, 0);
  const failed = await ask(api, { id });
  assert.equal(failed.status, 503);
  assert.deepEqual(await failed.json(), { ok: false });
  assert.equal((await ask(api)).status, 503);
  assert.equal((await ask(api)).status, 503);
  assert.equal(calls, 2);
});

test('revisits keep the visitor serial, totals are shared, only two public aggregates leave the counter', async () => {
  let reads = 0,
    visits = 36;
  const api = createVisits(async (token) => {
    if (token === 'total') reads++;
    else visits++;
    return { total: 10, number: 4, sessions: visits, tag: 'hidden', timeout: 75 };
  });
  assert.deepEqual(await Promise.all([api.total(), api.counts(), api.total()]), [
    10,
    { total: 10, sessions: 36 },
    10,
  ]);
  assert.deepEqual(await (await ask(api)).json(), { ok: true, total: 10, sessions: 36 });
  for (const sessions of [37, 38]) {
    assert.deepEqual(await (await ask(api, { id })).json(), { ok: true, number: 4, total: 10, sessions });
    assert.deepEqual(await (await ask(api)).json(), { ok: true, total: 10, sessions });
  }
  assert.equal(reads, 1);
});

test('a late cache fill cannot lower the count, missing sessions stay unknown', async () => {
  let ready;
  const api = createVisits((token) =>
    token === 'total'
      ? new Promise((ok) => {
          ready = ok;
        })
      : { number: 3, total: 8, sessions: 14 },
  );
  const older = api.counts();
  await Promise.resolve();
  await ask(api, { id });
  ready({ total: 7, sessions: 10 });
  assert.deepEqual(await older, { total: 8, sessions: 14 });
  const partial = createVisits(() => ({ total: 6, sessions: 4 }));
  assert.deepEqual(await partial.counts(), { total: 6 });
});
