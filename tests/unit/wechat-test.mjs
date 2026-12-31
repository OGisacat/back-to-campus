import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createSigner } from '../../src/server/wechat-service.mjs';
import { timelineTitle } from '../../src/shared/centennial.cjs';
import { hub, schoolPath, schoolBase, inviteURL, thumbnailName } from '../../src/shared/school-address.cjs';
const campus = hub;
const retired = 'https://yuss121.back-to-campus.acegamers.top';
const endpoint = campus + '/api/wechat';
test('Makers exposes one unshadowed entry and no browser credentials', async () => {
  const file = '.test-runtime/wechat.mjs';
  const source = readFileSync(file, 'utf8');
  assert.doesNotMatch(source, /(?:var|let|const) onRequest = createSigner/);
  assert.match(source, /function onRequest\(context\)/);
  const runtime = await import('../../' + file);
  assert.deepEqual(Object.keys(runtime), ['onRequest']);
  const reply = await runtime.onRequest({ request: new Request(endpoint) });
  assert.equal(reply.status, 405);
  assert.deepEqual(await reply.json(), {error:'method'});
});
const env = { WECHAT_APP_ID: 'wx-local-test', WECHAT_APP_SECRET: 'dummy-secret' };
function request(url, extra = {}, data = { url }) {
  return {
    env,
    request: new Request(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: campus, 'x-yuss': 'share-v1', ...extra },
      body: JSON.stringify(data),
    }),
  };
}
test('WeChat returns only the configuration, signs the exact page and reuses the JSAPI ticket', async () => {
  let now = 1798294531000,
    calls = 0;
  const sign = createSigner({
    now: () => now,
    send: async (link, init) => {
      calls++;
      const address = new URL(link);
      assert.equal(address.origin, 'https://api.weixin.qq.com');
      assert.equal(init.redirect, 'error');
      if (address.pathname === '/cgi-bin/stable_token') {
        assert.deepEqual(JSON.parse(init.body), {
          grant_type: 'client_credential',
          appid: env.WECHAT_APP_ID,
          secret: env.WECHAT_APP_SECRET,
          force_refresh: false,
        });
        return Response.json({ access_token: 'token-one', expires_in: 7200 });
      }
      assert.equal(address.pathname, '/cgi-bin/ticket/getticket');
      assert.equal(address.searchParams.get('type'), 'jsapi');
      assert.equal(address.searchParams.get('access_token'), 'token-one');
      return Response.json({ errcode: 0, ticket: 'test-ticket', expires_in: 7200 });
    },
  });
  const cases = [
    '/',
    '/map/?opening=',
    '/classroom/?from=timeline',
    '/track/index.html?from=singlemessage',
    '/map?from=timeline&isappinstalled=0',
    '/index.html?spot=sidegate',
    '/yuss121',
    '/yuss121/?from=singlemessage',
    '/yuss121/track/',
    '/yuss121/classroom',
    '/yuss121/wx-moments.html',
    '/yuss121/wx-moments.html?from=timeline&b=%2F&a=one+two&b=',
    '/map.html?q=%E4%BA%91%20%2F',
    '/map/index.html?answer=2&item=1',
  ];
  const signatures = new Set();
  await Promise.all(
    cases.map(async (path) => {
      const url = campus + path;
      const response = await sign(request(url));
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const data = await response.json();
      assert.deepEqual(Object.keys(data).sort(), ['appId', 'nonceStr', 'signature', 'timestamp']);
      assert.equal(data.timestamp, Math.floor(now / 1000));
      assert.equal(
        data.signature,
        createHash('sha1')
          .update(
            'jsapi_ticket=test-ticket&noncestr=' + data.nonceStr + '&timestamp=' + data.timestamp + '&url=' + url,
          )
          .digest('hex'),
      );
      signatures.add(data.signature);
    }),
  );
  assert.equal(calls, 2);
  assert.equal(signatures.size, cases.length);
  now += 6000000;
  await sign(request(campus + '/'));
  assert.equal(calls, 2);
  now += 1210000;
  await sign(request(campus + '/'));
  assert.equal(calls, 4);
});
test('Wrong origin, unrelated pages and invalid requests do not contact the provider', async () => {
  let calls = 0;
  const sign = createSigner({
    send: async () => {
      calls++;
      throw Error('no');
    },
  });
  for (const path of [
    'https://example.com/',
    campus + '/api/homecoming',
    campus + '/?a=1#fragment',
    campus + '/../map/',
    campus + '.example.com/',
    campus + '/notes.html',
    campus + '/wx-moments.html',
    campus + '/yuss121/wx-moments',
    campus + '/yuss121/wx-moments.html/',
    campus + '/yuss121/Wx-moments.html',
    campus + '/yuss121/wx-moments.html.bak',
    campus + '/yuss121/track/wx-moments.html',
    campus + '/yuss121/track/../wx-moments.html',
    campus + '/yuss121/wx-moments.html#preview',
    campus + '/another-school/wx-moments.html',
  ]) {
    assert.equal((await sign(request(path))).status, 400);
  }
  assert.equal((await sign(request(campus + '/', { origin: 'https://example.com' }))).status, 403);
  assert.equal((await sign(request(campus + '/', { 'x-yuss': 'incorrect' }))).status, 403);
  assert.equal((await sign(request(campus + '/', {}, { url: campus + '/', name: 'private' }))).status, 400);
  assert.equal((await sign(request(campus + '/?q=' + 'x'.repeat(5000)))).status, 413);
  assert.equal((await sign({ request: new Request(endpoint), env })).status, 405);
  assert.equal(
    (await sign({ ...request(campus + '/'), env: { WECHAT_APP_ID: '', WECHAT_APP_SECRET: '' } })).status,
    503,
  );
  assert.equal(calls, 0);
});
test('A proxied function still accepts only a same-origin browser and public campus URLs', async () => {
  let calls = 0;
  const sign = createSigner({
    send: async () => {
      calls++;
      return Response.json(calls === 1
        ? { access_token: 'local-test-token', expires_in: 7200 }
        : { errcode: 0, ticket: 'local-test-ticket', expires_in: 7200 });
    },
  });
  const send = (url, from = campus, site = 'same-origin') => {
    const headers = { 'content-type': 'application/json', 'x-yuss': 'share-v1', 'sec-fetch-site': site };
    if (from) headers.origin = from;
    return sign({
      request: new Request('http://internal.invalid/api/wechat', {
        method: 'POST', headers, body: JSON.stringify({ url }),
      }),
      env,
    });
  };
  for (const url of [hub + schoolPath, hub + schoolPath + '/?from=timeline', hub + schoolPath + '/classroom/']) {
    assert.equal((await send(url, retired)).status, 403);
  }
  assert.equal((await send(retired + '/', hub)).status, 400);
  assert.equal((await send(retired + '/', retired)).status, 403);
  assert.equal((await send(hub + '/another-school', hub)).status, 400);
  assert.equal((await send(hub + schoolPath + '/../../', hub)).status, 400);
  for (const from of ['', 'null', 'https://other.invalid', campus.replace('https:','http:')])
    assert.equal((await send(campus + '/', from)).status, 403);
  for (const site of ['cross-site', 'same-site', 'none'])
    assert.equal((await send(campus + '/', campus, site)).status, 403);
  assert.equal((await send('http://internal.invalid/')).status, 400);
  assert.equal((await send(campus + '/api/homecoming')).status, 400);
  assert.equal(calls, 0);
  for (const url of [hub + schoolPath, hub + schoolPath + '/?from=timeline', hub + schoolPath + '/classroom/'])
    assert.equal((await send(url, hub)).status, 200);
  const res = await send(campus + '/track/');
  assert.equal(res.status, 200);
  assert.equal(calls, 2);
  const cfg = await res.json();
  assert.equal(cfg.appId, env.WECHAT_APP_ID);
  assert.equal(cfg.signature.length, 40);
  assert(!JSON.stringify(cfg).includes('local-test-ticket'));
});
test('Makers text-only request bodies retain the byte limit and public page allowlist', async () => {
  const { onRequest } = await import('../../.test-runtime/wechat.mjs');
  const env = { WECHAT_APP_ID: '', WECHAT_APP_SECRET: '' };
  const headers = new Headers({ origin: campus, 'x-yuss': 'share-v1', 'content-type': 'application/json' });
  const submit = (text, requestBody) => onRequest({
    request: { method: 'POST', url: 'http://internal.invalid/api/wechat', headers, body: requestBody, text: async () => text },
    env,
  });
  const valid = JSON.stringify({ url: campus + '/classroom/' });
  for (const payload of [undefined, {}, Buffer.from(valid)]) {
    const response = await submit(valid, payload);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: 'unconfigured' });
  }
  assert.equal((await submit('{')).status, 400);
  assert.equal((await submit(JSON.stringify({ url: campus + '/api/homecoming' }))).status, 400);
  assert.equal((await submit('教'.repeat(1500))).status, 413);
});
test('WeChat errors back off without returning upstream details or secrets', async () => {
  let calls = 0;
  const sign = createSigner({
    send: async () => {
      calls++;
      return Response.json({ errcode: 40164, errmsg: 'dummy-secret test-ticket service address' });
    },
  });
  for (let i = 0; i < 3; i++) {
    const res = await sign(request(campus + '/'));
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { error: 'unavailable' });
  }
  assert.equal(calls, 1);
});
test('All three invitations have matching social metadata and offline posters', () => {
  const cards = JSON.parse(readFileSync('src/shared/invites.json'));
  const doc = readFileSync('offline/云大附中-2012.html', 'utf8');
  const embedded = JSON.parse(doc.match(/id="shareMedia">(.+?)<\/script>/s)[1]);
  assert.equal(cards.length, 3);
  const title = timelineTitle();
  const summary = '还记得一二一大街226号吗？校门开了，回来走走吧。';
  assert.equal(new Set(cards.map((c) => c.base)).size, 3);
  for (const c of cards) {
    const html = readFileSync('dist' + c.path + 'index.html', 'utf8');
    const head = html.slice(0, html.indexOf('</head>'));
    const scoped = readFileSync('dist'+schoolPath+c.path+'index.html', 'utf8');
    assert.equal(scoped.slice(0,scoped.indexOf('</head>')),head);
    assert(!html.includes(retired));
    assert.equal(c.desc, summary);
    assert.ok(head.includes('<title>' + title + '</title>'));
    for (const tag of ['name="description"', 'property="og:description"',
      'itemprop="description"', 'name="twitter:description"'])
      assert.ok(head.includes('<meta ' + tag + ' content="' + summary + '">'));
    for (const file of [html, scoped, doc]) {
      assert(!file.includes('风吹过校门，又是少年时。'));
      assert(!file.includes('updateAppMessageShareData'));
      assert(!file.includes('updateTimelineShareData'));
    }
    const thumb=schoolBase()+'/'+thumbnailName(c.base);
    assert.equal(scoped.match(/<img [^>]*?src="([^"]+)"/)?.[1],thumb);
    assert.ok(scoped.includes('srcset="'+schoolPath+'/'+thumbnailName(c.base)+' 1x"'));
    assert.match(doc, /id="openingPhoto" src="data:image\/jpeg;base64,/);
    assert(!scoped.includes('CARD_THUMB_URL'));
    assert.ok(head.includes('property="og:title" content="' + title + '"'));
    assert.ok(head.includes('property="og:description" content="' + c.desc + '"'));
    assert.ok(head.includes('property="og:url" content="' + inviteURL(c) + '"'));
    assert.ok(head.includes('data-invite="' + c.id + '"'));
    for (const key of ['og:image','og:image:url','og:image:secure_url'])
      assert.ok(head.includes('property="' + key + '" content="' + thumb + '"'));
    assert.ok(head.includes('property="og:image:width" content="360"'));
    assert.ok(head.includes('property="og:image:height" content="360"'));
    assert.ok(head.includes('name="twitter:image" content="' + schoolBase() + '/' + c.base + '-cover.jpg"'));
    assert.ok(head.includes('itemprop="image" content="' + thumb + '"'));
    assert.ok(head.includes('rel="icon" type="image/jpeg" href="'+schoolPath+'/'+thumbnailName(c.base)+'"'));
    assert.ok(head.includes('rel="apple-touch-icon" sizes="180x180"'));
    const jpeg = readFileSync('dist/' + thumbnailName(c.base));
    assert.ok(jpeg.byteLength <= 32 * 1024);
    assert.deepEqual(jpeg, readFileSync('dist'+schoolPath+'/'+thumbnailName(c.base)));
    assert.deepEqual(jpeg, readFileSync('dist/' + c.base + '-thumb.jpg'));
    const icon = readFileSync('dist'+schoolPath+'/apple-touch-icon.png');
    assert.equal(icon.toString('ascii',1,4),'PNG');
    assert.deepEqual([icon.readUInt32BE(16),icon.readUInt32BE(20)],[180,180]);
    for (const kind of ['thumb', 'poster']) {
      const name = c.base + '-' + kind + '.jpg';
      assert.equal(embedded[name], 'data:image/jpeg;base64,' + readFileSync('dist/' + name).toString('base64'));
    }
    assert.doesNotMatch(head, /\{\{[a-z]+\}\}/);
    assert.doesNotMatch(c.route, /name=|student=|view=|book=|feedback=/);
  }
  for (const path of [
    'dist/index.html',
    'dist/map.html',
    'dist/map/index.html',
    'offline/云大附中-2012.html',
    'dist/notes.html',
  ]) {
    const html = readFileSync(path, 'utf8');
    assert.doesNotMatch(
      html,
      /WECHAT_APP_SECRET|WECHAT_APP_ID|cgi-bin\/stable_token|jsapi_ticket=|id="noIntro"|跳过开场|id="recordingFile"|id="sendSong"/,
    );
  }
});

test('WeChat can retrieve the original domain verification file from the site root', () => {
  const filename = 'MP_verify_W2Lxuv7FCRXYXTdw.txt';
  const proof = readFileSync('assets/public/' + filename);
  assert.match(proof.toString('utf8'), /^[A-Za-z0-9_-]{5,150}(?:\r?\n)?$/);
  assert.deepEqual(readFileSync('dist/' + filename), proof);
  const site = readFileSync('dist/index.html', 'utf8');
  assert.ok(!site.includes(filename));
});

test('Provider logs distinguish token and ticket failures without disclosing sensitive data', async () => {
  for (const [mode, expected] of [
    ['egress', '[wechat-share] token code=40164 egress=192.0.2.11'],
    ['approval', '[wechat-share] token code=89503'],
    ['badsecret', '[wechat-share] token code=40125'],
    ['permission', '[wechat-share] ticket code=48001'],
    ['invalid', '[wechat-share] token code=40164'],
    ['transport', '[wechat-share] token code=0'],
  ]) {
    const lines = [];
    const sign = createSigner({
      report: (...args) => lines.push(args.join(' ')),
      send: async (url, init) => {
        if (init.method === 'POST') {
          const data = JSON.parse(init.body);
          assert.equal(data.secret, env.WECHAT_APP_SECRET);
          assert.equal(data.appid, env.WECHAT_APP_ID);
          if (mode === 'permission') return Response.json({ access_token: 'hidden-access-token' });
          if (mode === 'transport') throw new Error('sensitive transport information');
        }
        const code = {egress: 40164, approval: 89503, badsecret: 40125, permission: 48001, invalid: 40164}[mode];
        const example = mode === 'invalid' ? 'not.an.address' : '192.0.2.11';
        return Response.json({errcode:code, errmsg:'invalid ip ' + example + ' not in whitelist rid: private-identifier ' + env.WECHAT_APP_SECRET});
      },
    });
    for (let i = 0; i < 2; i++) {
      const r = await sign({...request(campus + '/'), env:{
        WECHAT_APP_ID: ' ' + env.WECHAT_APP_ID,
        WECHAT_APP_SECRET: env.WECHAT_APP_SECRET + '\n',
      }});
      assert.equal(r.status,503);
      assert.deepEqual(await r.json(), {error:'unavailable'});
    }
    assert.deepEqual(lines,[expected]);
  }
});

test('Only a public Ed25519 verifier is published, and connection proofs are single-purpose', async () => {
  const { createPublicKey, verify } = await import('node:crypto');
  const { callerIdentity } = await import('../../src/server/wechat-egress.mjs');
  const { onRequest } = await import('../../.test-runtime/wechat.mjs');
  const req = new Request(endpoint, {headers: { 'x-yuss': 'origin-public-key-v1' }});
  const response = await onRequest({request:req,env});
  const jwk = await response.json();
  assert.deepEqual(Object.keys(jwk).sort(), ['crv','kty','x']);
  assert.equal(jwk.kty, 'OKP');
  assert.equal(jwk.crv, 'Ed25519');
  assert.equal(Buffer.from(jwk.x, 'base64url').length, 32);
  const id = callerIdentity(env.WECHAT_APP_SECRET);
  assert.equal(jwk.x,id.publicKey());
  assert.notEqual(jwk.x,callerIdentity('other test identity').publicKey());
  const key = createPublicKey({ format:'jwk', key:jwk });
  const proof=id.proof();
  assert.notEqual(proof,id.proof());
  const [time,nonce,sig]=proof.split('.');
  assert(verify(null,Buffer.from('yuss121/wechat/egress/v1\n'+time+'.'+nonce),key,Buffer.from(sig,'base64')));
  assert(!verify(null,Buffer.from('other purpose'),key,Buffer.from(sig,'base64')));
  assert(!JSON.stringify(jwk).includes(env.WECHAT_APP_SECRET));
  assert.equal((await onRequest({request:req,env:{WECHAT_APP_ID:'',WECHAT_APP_SECRET:''}})).status,503);
});

test('A cold signing burst opens one fixed egress transport; a warm ticket opens none', async () => {
  let created=0, closed=0;
  const calls=[];
  const handler=createSigner({
    transport(secret, bindings) {
      assert.equal(bindings, env);
      assert.equal(secret,env.WECHAT_APP_SECRET);
      created++;
      return {
        async send(url,params) {
          const address=new URL(url);
          calls.push([address.hostname,address.pathname,params.method]);
          if (params.method==='POST') return Response.json({ access_token:'server-test-only' });
          return Response.json({ticket:'ticket-test-only',expires_in:7200,errcode:0});
        },
        close(){closed++},
      };
    },
  });
  const results=await Promise.all(['/', '/track/', '/classroom/'].map(p=>handler(request(campus+p))));
  for(const r of results) assert.equal(r.status,200);
  assert.equal((await handler(request(campus + '/'))).status,200);
  assert.equal(created,1);
  assert.equal(closed,1);
  assert.deepEqual(calls,[
    ['api.weixin.qq.com','/cgi-bin/stable_token','POST'],
    ['api.weixin.qq.com','/cgi-bin/ticket/getticket','GET'],
  ]);
});

test('Production bindings accept a single-line trust anchor and preserve the exact certificate', async () => {
  const { rootCertificates } = await import('node:tls');
  const { X509Certificate } = await import('node:crypto');
  const { serverOrigin } = await import('../../src/server/wechat-egress.mjs');
  const cert = new X509Certificate(rootCertificates[0]);
  const pem = cert.toString().trim(), singleLine = cert.raw.toString('base64');
  const origin = (value, address = '192.0.2.1') =>
    serverOrigin({ YUSS_ORIGIN_ADDRESS: address, YUSS_ORIGIN_CERT: value });
  for (const value of [pem, pem.replaceAll('\n', '\\n'), singleLine]) {
    assert.deepEqual(origin(value), { hostname: '192.0.2.1', ca: pem });
  }
  for (const invalid of ['', 'not-a-certificate', singleLine + '!', singleLine.slice(0, -8)]) {
    assert.throws(() => origin(invalid), /Origin not configured|Invalid origin certificate/);
  }
  assert.throws(() => origin(singleLine, 'https://example.org'), /Origin not configured/);
});

test('The origin cannot be used for arbitrary destinations or exposed in the client build',async()=>{
  const {wechatTransport}=await import('../../src/server/wechat-egress.mjs');
  const bridge=wechatTransport('local-only-transport-test');
  try{
    for(const url of ['https://example.org/', 'https://api.weixin.qq.com/other', 'http://api.weixin.qq.com/cgi-bin/stable_token']){
      await assert.rejects(bridge.send(url,{method:'POST'}),/Invalid WeChat destination/);
    }
  }finally{bridge.close()}
  for(const page of ['dist/index.html','dist/track/index.html','dist/classroom/index.html','offline/云大附中-2012.html']){
    const html=readFileSync(page,'utf8');
    for(const internal of ['yuss-wx.internal','X-Yuss-Proof','BEGIN CERTIFICATE','YUSS_ORIGIN_','origin-public-key-v1','WECHAT_APP_SECRET']) assert(!html.includes(internal));
  }
});
test('An egress failure closes the connection and does not fall back to a different IP',async()=>{
  let attempts=0,closed=0;
  const lines=[];
  const signer=createSigner({report:v=>lines.push(v),transport:()=>({
    async send(){attempts++;throw Object.assign(new Error('Private detail'),{transportStatus:403})},
    close(){closed++},
  })});
  for(let i=0;i<3;i++){
    const res=await signer(request(campus+'/'));
    assert.equal(res.status,503);
    assert.deepEqual(await res.json(),{error:'unavailable'});
  }
  assert.deepEqual(lines,['[wechat-share] egress code=403']);
  assert.deepEqual([attempts,closed],[1,1]);
});

test('Legacy image URLs and the root favicon remain readable without a script',()=>{
  const jpeg = readFileSync('assets/cards/campus-thumb.jpg');
  for (const root of ['dist','dist'+schoolPath]) {
    for(const name of ['campus-steps.jpg',thumbnailName('campus')])
      assert.deepEqual(readFileSync(root+'/'+name),jpeg);
    const icon=readFileSync(root+'/favicon.ico');
    assert.equal(icon.readUInt16LE(2),1);
    assert.equal(icon.readUInt16LE(4),2);
    assert.ok(icon.length < 32768);
    for (const [i,side] of [32,64].entries()) {
      const offset=6+16*i;
      const first=icon.readUInt32LE(offset+12);
      assert.equal(icon[offset],side);
      assert.equal(icon.toString('ascii',first+1,first+4),'PNG');
      assert.equal(icon.readUInt32BE(first+16),side);
      assert.equal(icon.readUInt32BE(first+20),side);
    }
  }
});
