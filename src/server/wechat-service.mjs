import { callerIdentity, wechatTransport } from './wechat-egress.mjs';
// Server-only. Keep the access token, JSAPI ticket and account secret off the client.
// The signature must cover the original, unsorted URL up to but not including #.
import { createHash, randomBytes } from 'node:crypto';
import { isIP } from 'node:net';
import { publicOrigin, schoolPath } from '../shared/school-address.cjs';
const paths = new Set([
  '/',
  '/index.html',
  '/map',
  '/map/',
  '/map/index.html',
  '/map.html',
  '/track',
  '/track/',
  '/track/index.html',
  '/classroom',
  '/classroom/',
  '/classroom/index.html',
]);
for (const path of [...paths]) paths.add(schoolPath + path);
paths.add(schoolPath);
// The isolated Moments comparison has no root or directory alias.
paths.add(schoolPath + '/wx-moments.html');
const reply = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
    },
  });
function publicPage(raw, campus) {
  if (typeof raw !== 'string' || raw.length > 3072 || !raw.startsWith(campus + '/') || /[\x00-\x20#\\]/.test(raw))
    return false;
  try {
    const u = new URL(raw);
    return (
      u.origin === campus &&
      !u.username &&
      !u.password &&
      paths.has(u.pathname) &&
      raw.split('?')[0] === campus + u.pathname
    );
  } catch {
    return false;
  }
}
// Keep provider diagnostics server-side. Never log request bodies, URL
// parameters, opaque identifiers, raw errors or the visitor's IP.
function providerFailure(step, code, detail) {
  const error = new Error('WeChat request failed');
  error.step = step;
  error.code = Number.isSafeInteger(code) ? code : 0;
  if (code === 40164 && step === 'token' && typeof detail === 'string') {
    const match = detail.match(/\binvalid ip\s+([0-9a-f:.]+)(?=\s|,|$)/i);
    if (match && isIP(match[1])) error.egress = match[1];
  }
  return error;
}
export function createSigner({ send, transport = wechatTransport, now = Date.now, report = console.warn } = {}) {
  let cache,
    flight,
    failedUntil = 0;
  async function call(network, step, url, params) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7600);
    try {
      const response = await network(url, {
        ...params,
        signal: controller.signal,
        redirect: 'error',
        cache: 'no-store',
      });
      const result = await response.json().catch(() => null);
      if (result?.errcode) throw providerFailure(step, result.errcode, result.errmsg);
      if (!response.ok || !result) throw providerFailure(step, -response.status);
      return result;
    } catch (error) {
      if (error?.step === step && Number.isSafeInteger(error.code)) throw error;
      if (Number.isSafeInteger(error?.transportStatus)) throw providerFailure('egress', error.transportStatus);
      throw providerFailure(step, controller.signal.aborted ? -408 : 0);
    } finally {
      clearTimeout(timer);
    }
  }
  async function fetchTicket(appId, secret, env) {
    // Never change source addresses on error. The two WeChat calls share
    // the same verified connection and are skipped while a ticket is warm.
    const client = send ? { send, close() {} } : transport(secret, env);
    try {
      return await requestTicket(client.send, appId, secret);
    } finally {
      client.close();
    }
  }
  async function requestTicket(network, appId, secret) {
    const tokens = await call(network, 'token', 'https://api.weixin.qq.com/cgi-bin/stable_token', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ grant_type: 'client_credential', appid: appId, secret, force_refresh: false }),
    });
    if (typeof tokens.access_token !== 'string' || !tokens.access_token) throw providerFailure('token', -1);
    const endpoint = new URL('https://api.weixin.qq.com/cgi-bin/ticket/getticket');
    endpoint.searchParams.set('access_token', tokens.access_token);
    endpoint.searchParams.set('type', 'jsapi');
    const data = await call(network, 'ticket', endpoint.href, { method: 'GET' });
    if (!data.ticket || typeof data.ticket !== 'string' || !(Number(data.expires_in) > 0))
      throw providerFailure('ticket', -1);
    const ttl = Math.min(7200, Number(data.expires_in)) * 1000;
    return { appId, ticket: data.ticket, until: now() + ttl, renew: now() + ttl - Math.min(300000, ttl / 10) };
  }
  async function ticket(appId, secret, env) {
    if (cache?.appId === appId && cache.renew > now()) return cache.ticket;
    if (failedUntil <= now()) {
      // Reuse one refresh across concurrent requests in a warm worker.
      flight ??= fetchTicket(appId, secret, env)
        .then(
          (v) => {
            cache = v;
          },
          (error) => {
            failedUntil = now() + 30000;
            const step = ['token', 'ticket', 'egress'].includes(error?.step) ? error.step : 'token';
            const code = Number.isSafeInteger(error?.code) ? error.code : 0;
            const egress = code === 40164 && isIP(error?.egress || '') ? ' egress=' + error.egress : '';
            report('[wechat-share] ' + step + ' code=' + code + egress);
          },
        )
        .finally(() => {
          flight = null;
        });
      await flight;
    }
    if (cache?.appId === appId && cache.until > now()) return cache.ticket;
    throw new Error('unavailable');
  }
  return async function signSharePage({ request, env }) {
    // A deployment operator can pin the public verifier over the campus HTTPS origin.
    // No private key, token or configuration value is returned.
    if (request.method === 'GET' && request.headers.get('x-yuss') === 'origin-public-key-v1') {
      const credential = (env?.WECHAT_APP_SECRET || process.env.WECHAT_APP_SECRET || '').trim();
      if (!credential) return reply({ error: 'unconfigured' }, 503);
      return reply({ kty: 'OKP', crv: 'Ed25519', x: callerIdentity(credential).publicKey() });
    }
    if (request.method !== 'POST') return reply({ error: 'method' }, 405);
    // Makers may give the function an internal origin after proxying TLS.
    // Match the browser's exact Origin, then independently restrict the signed
    // URL to the public HTTPS campus and its explicit page allowlist below.
    const site = request.headers.get('sec-fetch-site');
    const origin = request.headers.get('origin');
    if (
      !publicOrigin(origin) ||
      (site !== null && site !== 'same-origin') ||
      request.headers.get('x-yuss') !== 'share-v1'
    )
      return reply({ error: 'origin' }, 403);
    if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json')
      return reply({ error: 'type' }, 415);
    if (Number(request.headers.get('content-length') || 0) > 4096) return reply({ error: 'size' }, 413);
    let input;
    try {
      const reader = request.body?.getReader?.();
      if (reader) {
        const chunks = [];
        let n = 0;
        while (true) {
          const part = await reader.read();
          if (part.done) break;
          n += part.value.byteLength;
          if (n > 4096) {
            await reader.cancel();
            return reply({ error: 'size' }, 413);
          }
          chunks.push(part.value);
        }
        input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } else {
        // Makers' Node adapter can supply text() with no Web stream.
        const body = await request.text();
        if (new TextEncoder().encode(body).length > 4096) return reply({ error: 'size' }, 413);
        input = JSON.parse(body);
      }
    } catch {
      return reply({ error: 'request' }, 400);
    }
    if (!publicPage(input?.url, origin) || Object.keys(input).length !== 1) return reply({ error: 'url' }, 400);
    const appId = (env?.WECHAT_APP_ID || process.env.WECHAT_APP_ID || '').trim();
    const secret = (env?.WECHAT_APP_SECRET || process.env.WECHAT_APP_SECRET || '').trim();
    if (!appId || !secret) return reply({ error: 'unconfigured' }, 503);
    try {
      const jsapi = await ticket(appId, secret, env);
      const timestamp = Math.floor(now() / 1000),
        nonceStr = randomBytes(16).toString('hex');
      const message =
        'jsapi_ticket=' + jsapi + '&noncestr=' + nonceStr + '&timestamp=' + timestamp + '&url=' + input.url;
      return reply({
        appId,
        timestamp,
        nonceStr,
        signature: createHash('sha1').update(message, 'utf8').digest('hex'),
      });
    } catch {
      return reply({ error: 'unavailable' }, 503);
    }
  };
}
// Keep the top-level onRequest binding for the Makers route wrapper.
const wechatEndpoint = createSigner();
export { wechatEndpoint as onRequest };
