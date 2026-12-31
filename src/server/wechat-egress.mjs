// Node-only caller identity for the private, single-destination transport.
// The fixed host receives only the Ed25519 public key. HKDF separates this
// key from the WeChat credential and binds it to this deployment.
import { createPrivateKey, createPublicKey, hkdfSync, randomBytes, sign, X509Certificate } from 'node:crypto';

const version = 'yuss121/wechat/egress/v1';
const seedPrefix = Buffer.from('302e020100300506032b657004220420', 'hex'); // RFC 8410 PKCS#8
export function callerIdentity(secret) {
  if (!secret) throw new Error('missing configuration');
  const seed = Buffer.from(hkdfSync('sha256', secret, 'yuss121.back-to-campus.acegamers.top', version, 32));
  const key = createPrivateKey({
    format: 'der', type: 'pkcs8', key: Buffer.concat([seedPrefix, seed]),
  });
  seed.fill(0);
  return {
    publicKey: () => createPublicKey(key).export({ format: 'jwk' }).x,
    // Separate, body-bound messages for the anonymous visit counter.
    // No egress proof can register a visitor, or vice versa.
    visitProof(action) {
      if (!/^(?:total|[0-9a-f]{64})$/.test(action)) throw new Error('invalid visit');
      const code = Math.floor(Date.now()/1000)+'.'+randomBytes(16).toString('hex');
      const message = Buffer.from('yuss121/arrival/v1\n'+code+'\n'+action);
      return code+'.'+sign(null,message,key).toString('base64');
    },
    proof() {
      const code = Math.floor(Date.now() / 1000) + '.' + randomBytes(16).toString('hex');
      return code + '.' + sign(null, Buffer.from(version + '\n' + code), key).toString('base64');
    },
  };
}

import { request, Agent } from 'node:https';
import { connect as tlsConnect } from 'node:tls';

import { isIP } from 'node:net';
const upstream = 'api.weixin.qq.com';
export const originHost = 'yuss-wx.internal';

// A deployment supplies its own origin address and trust anchor.
// Only server configuration is accepted. Neither value comes from the visitor.
export function serverOrigin(env) {
  const hostname = (env?.YUSS_ORIGIN_ADDRESS ?? process.env.YUSS_ORIGIN_ADDRESS ?? '').trim();
  const cert = (env?.YUSS_ORIGIN_CERT ?? process.env.YUSS_ORIGIN_CERT ?? '').trim();
  if (!isIP(hostname) || !cert) throw new Error('Origin not configured');
  // The console rejects whitespace. Accept a single base64 DER certificate
  // there, and continue to support multiline or escaped PEM in local settings.
  try {
    const pem = cert.replaceAll('\\n', '\n');
    if (pem.startsWith('-----BEGIN CERTIFICATE-----') && pem.endsWith('-----END CERTIFICATE-----')) {
      return { hostname, ca: new X509Certificate(pem).toString().trim() };
    }
    const anchor = new X509Certificate(Buffer.from(cert, 'base64'));
    if (anchor.raw.toString('base64') === cert) return { hostname, ca: anchor.toString().trim() };
  } catch {
    // Do not include certificate details in errors.
  }
  throw new Error('Invalid origin certificate');
}

function openConnection(caller, origin, signal, done) {
  let settled = false;
  const fail = (code) => {
    if (settled) return;
    settled = true;
    const error = new Error('WeChat transport unavailable');
    error.transportStatus = code;
    done(error);
  };
  const req = request({
    ...origin,
    port: 443,
    servername: originHost,
    rejectUnauthorized: true,
    minVersion: 'TLSv1.2',
    ALPNProtocols: ['http/1.1'],
    agent: false,
    method: 'GET',
    path: '/v1/wechat',
    headers: {
      Host: originHost,
      Connection: 'Upgrade',
      Upgrade: 'yuss-wx/1',
      'X-Yuss-Proof': caller.proof(),
    },
    signal,
    timeout: 5600,
  });
  req.on('timeout', () => req.destroy(new Error('timeout')));
  req.on('error', () => fail(0));
  req.on('response', (res) => {
    res.resume();
    fail(res.statusCode);
  });
  req.on('upgrade', (response, socket, head) => {
    if (settled || response.statusCode !== 101 || response.headers.upgrade !== 'yuss-wx/1' || head.length) {
      socket.destroy();
      return fail(502);
    }
    socket.setTimeout(0);
    const tls = tlsConnect({
      socket, servername: upstream, rejectUnauthorized: true,
      ALPNProtocols: ['http/1.1'], minVersion: 'TLSv1.2',
    });
    settled = true;
    done(null, tls);
  });
  req.end();
}

// One short-lived, reusable agent per ticket refresh. All public requests
// continue to use the ordinary campus origin. Never follow a provider redirect.
export function wechatTransport(secret, env) {
  const caller = callerIdentity(secret);
  const agent = new Agent({ keepAlive: true, maxSockets: 1, maxFreeSockets: 1 });
  let pending, origin;
  agent.createConnection = (_options, done) => openConnection(caller, origin, pending, done);
  async function send(endpoint, params) {
    const url = new URL(endpoint);
    const token = url.pathname === '/cgi-bin/stable_token' && params.method === 'POST' && !url.search;
    const ticket = url.pathname === '/cgi-bin/ticket/getticket' && params.method === 'GET' &&
      url.searchParams.get('type') === 'jsapi' && url.searchParams.has('access_token');
    if (url.origin !== 'https://' + upstream || url.username || url.password || url.hash || !(token || ticket))
      throw new Error('Invalid WeChat destination');
    origin ??= serverOrigin(env);
    pending = params.signal;
    return new Promise((resolve, reject) => {
      const body = token ? Buffer.from(params.body, 'utf8') : null;
      const req = request(url, {
        agent,
        method: params.method,
        signal: params.signal,
        headers: body ? { 'Content-Type': 'application/json', 'Content-Length': body.length } : {},
      }, (res) => {
        const pieces = [];
        let bytes = 0;
        res.on('error', reject);
        res.on('aborted', () => reject(new Error('Incomplete provider response')));
        res.on('data', (chunk) => {
          bytes += chunk.length;
          if (bytes > 65536) {
            res.destroy(new Error('Large provider response'));
            return;
          }
          pieces.push(chunk);
        });
        res.on('end', () => {
          if (!res.complete) return reject(new Error('Incomplete provider response'));
          const data = Buffer.concat(pieces);
          resolve({
            status: res.statusCode,
            ok: res.statusCode >= 200 && res.statusCode < 300,
            json: async () => JSON.parse(data.toString('utf8')),
          });
        });
      });
      req.on('error', reject);
      req.end(body);
    });
  }
  return { send, close: () => agent.destroy() };
}
