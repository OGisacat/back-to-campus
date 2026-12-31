import { request } from 'node:https';
import { createHash } from 'node:crypto';
import { callerIdentity, originHost, serverOrigin } from './wechat-egress.mjs';
import { publicOrigin } from '../shared/school-address.cjs';

function send(action, env) {
  return new Promise((resolve, reject) => {
    const key = (env?.WECHAT_APP_SECRET || process.env.WECHAT_APP_SECRET || '').trim();
    if (!key) throw new Error('unconfigured');
    const proof = callerIdentity(key).visitProof(action);
    const req = request(
      {
        ...serverOrigin(env),
        port: 443,
        path: '/v1/arrivals',
        method: 'POST',
        servername: originHost,
        rejectUnauthorized: true,
        minVersion: 'TLSv1.2',
        signal: AbortSignal.timeout(action === 'total' ? 2600 : 4500),
        agent: false,
        ALPNProtocols: ['http/1.1'],
        headers: { Host: originHost, 'X-Yuss-Arrival': action, 'X-Yuss-Proof': proof, 'Content-Length': '0' },
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error('unavailable'));
          return;
        }
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (data) => {
          raw += data;
          if (raw.length > 128) res.destroy(new Error('size'));
        });
        res.on('error', reject);
        res.on('end', () => {
          try {
            resolve(JSON.parse(raw));
          } catch {
            reject(new Error('reply'));
          }
        });
      },
    );
    req.on('error', reject);
    req.end();
  });
}
const digest = (s) => createHash('sha256').update(s).digest('hex');
const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
    },
  });
const valid = (n) => Number.isSafeInteger(n) && n >= 0;
async function parse(req) {
  const reader = req.body?.getReader?.();
  if (!reader) {
    const body = await req.text();
    if (body.length > 80) throw new Error('size');
    return JSON.parse(body);
  }
  const chunks = [];
  let length = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 80) {
      await reader.cancel();
      throw new Error('size');
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export function createVisits(network = send) {
  let cached = -1,
    sessions = -1,
    until = 0,
    pending,
    epoch = 0,
    slot = -1,
    volume = 0;
  const clients = new Map();
  // Only aggregate values survive the request. A v1 reply from a rolling
  // deployment has just the visitor total, never estimate its sessions.
  const snapshot = () =>
    cached < 0 ? undefined : sessions >= cached ? { total: cached, sessions } : { total: cached };
  const cache = ({ total: n, sessions: visits }) => {
    if (!valid(n)) throw new Error('total');
    cached = Math.max(n, cached);
    if (valid(visits) && visits >= n) sessions = Math.max(visits, sessions);
    until = Date.now() + 60000;
    return snapshot();
  };
  async function total(env) {
    return (await counts(env))?.total;
  }
  function counts(env) {
    if (until > Date.now()) return Promise.resolve(snapshot());
    if (pending) return pending;
    const current = epoch;
    pending = Promise.resolve()
      .then(() => network('total', env))
      .then(cache)
      .catch(() => {
        if (current === epoch) until = Date.now() + 30000;
        return snapshot();
      })
      .finally(() => {
        pending = null;
      });
    return pending;
  }
  async function handle({ request: req, env, clientIp }) {
    if (new URL(req.url).search) return reply({ ok: false }, 400);
    const site = req.headers.get('sec-fetch-site'),
      from = req.headers.get('origin');
    if (req.method === 'GET') {
      if (from && !publicOrigin(from)) return reply({ ok: false }, 403);
      const stats = await counts(env);
      return stats ? reply({ ok: true, ...stats }) : reply({ ok: false }, 503);
    }
    if (req.method !== 'POST') return reply({ ok: false }, 405);
    if (!publicOrigin(from) || (site && site !== 'same-origin') || req.headers.get('x-yuss') !== 'arrival-1')
      return reply({ ok: false }, 403);
    if (req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json')
      return reply({ ok: false }, 415);
    if (Number(req.headers.get('content-length') || 0) > 80) return reply({ ok: false }, 413);
    // Short in-memory burst limits. No IP or user agent goes to the ledger.
    const bucket = Math.floor(Date.now() / 15000);
    if (slot !== bucket) {
      slot = bucket;
      volume = 0;
      clients.clear();
    }
    const addr = clientIp ? digest(String(clientIp)).slice(0, 20) : '';
    if (++volume > 530 || (addr && (clients.get(addr) || 0) >= 60)) return reply({ ok: false }, 429);
    if (addr) clients.set(addr, (clients.get(addr) || 0) + 1);
    let obj;
    try {
      obj = await parse(req);
    } catch {
      return reply({ ok: false }, 400);
    }
    if (typeof obj?.id !== 'string' || !/^[0-9a-f]{32}$/.test(obj.id) || Object.keys(obj).length !== 1)
      return reply({ ok: false }, 400);
    try {
      const v = await network(digest('yuss121:arrival:1:' + obj.id), env);
      if (!valid(v.number) || !v.number || !valid(v.total) || v.total < v.number) throw new Error('reply');
      epoch++;
      return reply({ ok: true, number: v.number, ...cache(v) });
    } catch {
      return reply({ ok: false }, 503);
    }
  }
  return { handle, counts, total };
}
export const arrivals = createVisits();
