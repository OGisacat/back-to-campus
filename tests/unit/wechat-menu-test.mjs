import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { timelineTitle } from '../../src/shared/centennial.cjs';
import { hub, schoolPath, schoolBase, inviteURL, thumbnailName } from '../../src/shared/school-address.cjs';

const cards = JSON.parse(readFileSync('src/shared/invites.json','utf8'));
const tick = () => new Promise(resolve=>setImmediate(resolve));
const title = timelineTitle();
const summary = '还记得一二一大街226号吗？校门开了，回来走走吧。';
const ordinary = '那年在云大附中，你坐第几排？';
const methods = ['onMenuShareAppMessage','onMenuShareTimeline'];

async function session({now=1000,site=hub,scope=schoolPath,entry=cards[0],configError,legacy=true,mixed=false,signature=true,probe='',version='',search,unbound=false,beforeReady,timeout=setTimeout}={}) {
  const html=readFileSync('dist'+scope+entry.path+'index.html','utf8');
  const early=html.match(/<head>[\s\S]*?<script>([\s\S]*?)<\/script>/)[1];
  const suffix='?from=timeline&key=one%2Ftwo&entry=%E4%BA%91'+(probe?'&wxcheck='+probe:'')+(version?'&v='+version:'')+'#fragment';
  const location=new URL(site+scope+(scope && entry.path==='/' ? '' : entry.path)+(search ?? suffix));
  let clock = now;
  const calls=[], headers=new Map(), registered={}, callbacks={}, unexpected=[];
  let configured, state;
  const wx={
    config(c) {
      configured=c;
      if(configError) this.onError({errMsg:configError});
      this.onReady();
    },
    ready(fn){this.onReady=fn},error(fn){this.onError=fn},
    updateAppMessageShareData(){unexpected.push("friend")},
    updateTimelineShareData(){unexpected.push("timeline")},
  };
  if(legacy){
    wx.onMenuShareAppMessage = o => { if(registered.friend)unexpected.push("duplicate friend");registered.friend=o; };
    if(!mixed) wx.onMenuShareTimeline = o => { if(registered.timeline)unexpected.push("duplicate timeline");registered.timeline=o; };
  }
  const document={
    title:'',documentElement:{dataset:{invite:entry.id}},
    querySelector(key){return {setAttribute:(k,v)=>headers.set(key+':'+k,v)}},
    addEventListener(k,fn){callbacks[k]=fn},
    head:{append(){throw Error('SDK is preloaded')}},
  };
  const window={wx,addEventListener(k,fn){callbacks[k]=fn}};
  const fetch=async(url,o)=>{
    calls.push([url,JSON.parse(o.body)]);
    return Response.json(signature?{appId:'fixture',nonceStr:'nonce',timestamp:1,signature:'local-test'}:{},{status:signature?200:503});
  };
  vm.runInNewContext(early,{
    location, window, document, fetch, navigator:{userAgent:'iPhone MicroMessenger/8.0'},
    URLSearchParams,URL,AbortController,setTimeout:timeout,clearTimeout,Date:{now:()=>clock,parse:Date.parse},
  });
  if (site!==hub) {
    assert(!window.__yussMenu);
    assert.equal(calls.length,0);
    return;
  }
  assert(window.__yussMenu);
  window.__yussMenu.observe(s=>{state=s});
  beforeReady?.(window.__yussMenu);
  await tick();await tick();
  assert.deepEqual(calls,unbound ? [] : [['/api/wechat',{url:location.href.split('#')[0]}]]);
  assert.deepEqual(unexpected, []);
  if (configured) assert.deepEqual([...configured.jsApiList], methods);
  return {window,document,headers,calls,registered,configured,unexpected,select:window.__yussMenu.select,read:()=>state,callbacks,advance:ms=>{clock+=ms}};
}

test('Every cover uses just the two menu handlers and restores the original invitation', async () => {
  for (const scope of ['',schoolPath]) for (const entry of cards) {
    const s = await session({scope,entry});
    const {registered, document, headers} = s;
    assert.equal(s.read().phase,'verified');
    assert.equal(s.read().friend.menu,'bound');
    assert.equal(s.read().timeline.menu,'bound');
    assert.equal(registered.friend.link, inviteURL(entry));
    for (const card of cards) {
      s.select(card.id);
      assert.equal(document.title, ordinary);
      for (const name of ['meta[name=description]', 'meta[property="og:description"]',
        'meta[name="twitter:description"]', 'meta[itemprop="description"]'])
        assert.equal(headers.get(name + ':content'), summary);
      assert.equal(headers.get('meta[property="og:url"]:content'), inviteURL(card));
      for (const o of Object.values(registered)) {
        o.trigger();
        assert.equal(o.title, ordinary);
        assert.equal(o.link, inviteURL(card));
        assert.equal(o.imgUrl, schoolBase() + '/' + thumbnailName(card.base));
        o.success();
      }
      assert.equal(registered.friend.desc,summary);
      assert.equal(registered.timeline.desc,undefined);
      assert.equal(s.read().friend.menu,'shared');
    }
    assert.equal(s.calls.length,1);
    assert.deepEqual(s.unexpected,[]);
  }
});

test('The original URL is signed. Diagnostics never leak into a recipient link or title',async()=>{
  for (const [scope,probe,base] of [['','root',hub],['','',schoolBase()],[schoolPath,'path',schoolBase()],
    [schoolPath,'legacy',schoolBase()],[schoolPath,'root',schoolBase()],[schoolPath,'',schoolBase()]]) {
    const s=await session({scope,probe});
    const page=new URL(s.calls[0][1].url);
    assert.equal(page.pathname,scope||'/');
    assert(!page.hash);
    assert.equal(page.searchParams.get('wxcheck'),probe||null);
    assert.equal(s.read().diagnostic,probe==='legacy');
    for(const item of cards) {
      s.select(item.id);
      for(const c of Object.values(s.registered)){
        c.trigger();
        assert.equal(c.link,base===hub?hub+item.path:inviteURL(item));
        assert.equal(c.imgUrl,base+'/'+thumbnailName(item.base));
        assert.equal(c.title,ordinary);
        assert(!c.link.includes('wxcheck'));
      }
      assert.equal(s.registered.friend.desc,summary);
      if(base===hub) assert.equal(s.headers.get('link[rel=canonical]:href'),hub+item.path);
    }
    assert.deepEqual(s.unexpected,[]);
  }
});

test('A denied menu still leaves the dated invitation and square gate image in the document',async()=>{
  const s=await session({now:Date.parse('2027-04-20T11:00:00+08:00'),configError:'permission denied'});
  assert.equal(s.read().phase,'failed');
  assert.equal(s.document.title,'今天，云大附中100岁了，走，回去看看！');
  assert.equal(s.headers.get('meta[property="og:description"]:content'),summary);
  assert.equal(s.headers.get('meta[property="og:image"]:content'),schoolBase()+'/campus-entry.jpg');
  assert.deepEqual(s.registered,{});
  s.advance(86400000);s.callbacks.visibilitychange();
  assert.equal(s.document.title,'我们的云大附中100岁了，走，回去看看！');
  assert.equal(s.calls.length,1);
});

test('Returning from the native sheet preserves choice, callback and single binding',async()=>{
  const s=await session();
  const {friend, timeline}=s.registered;
  friend.trigger();
  assert.equal(s.read().friend.menu,'triggered');
  friend.cancel();
  assert.equal(s.read().friend.menu,'cancelled');
  timeline.fail({errMsg:'shareTimeline:permission denied'});
  s.document.hidden=true;
  s.callbacks.visibilitychange();
  s.advance(11000);
  s.document.hidden=false;
  s.callbacks.visibilitychange();
  s.callbacks.pageshow({persisted:true});
  assert.equal(s.read().timeline.menu,'permission');
  assert.equal(s.read().friend.menu,'cancelled');
  friend.trigger();friend.success();
  s.select('gate');
  assert.equal(s.read().friend.menu,'shared');
  s.select('classroom');
  assert.equal(s.read().friend.menu,'bound');
  assert.equal(s.read().timeline.menu,'permission');
  assert.equal(s.registered.friend,friend);
  assert.equal(s.registered.timeline,timeline);
  assert.deepEqual(s.unexpected,[]);
  assert.equal(s.calls.length,1);
});

test('Unavailable old APIs report unsupported without switching to update APIs',async()=>{
  for(const opts of [{mixed:true},{legacy:false}]){
    const s=await session(opts);
    assert.equal(s.read().timeline.menu,'unsupported');
    assert.equal(s.read().friend.menu,opts.mixed?'bound':'unsupported');
    s.select('track');
    s.advance(1200);
    s.callbacks.visibilitychange();
    const close=s.window.__yussMenu.inviteClass(2012,7);
    close();
    assert.deepEqual(s.unexpected,[]);
  }
});

test('A failed SDK verification never claims success, even if ready fires afterwards',async()=>{
  for(const [reason,tag] of [['config:invalid signature','signature'],['config:invalid url domain','domain']]) {
    const s=await session({configError:reason});
    assert.equal(s.read().phase,'failed');
    assert.equal(s.read().failure,tag);
    assert(!s.registered.friend && !s.registered.friend);
  }
  const offline=await session({signature:false});
  assert.equal(offline.read().failure,'server');
});
test('Offline, root and nested links use the same new destination. The retired host gets no signature.', async () => {
  await session({site:'https://yuss121.back-to-campus.acegamers.top'});
  for(const item of cards){
    const url=new URL(inviteURL(item));
    assert.equal(url.origin,hub);
    assert.equal(url.pathname, item.id==='gate' ? '/yuss121' : '/yuss121/'+item.id+'/');
    assert(!url.search&&!url.hash);
  }
});

test('Class invitation is scoped to its sheet, uses the existing signature and restores the chosen cover',async()=>{
  const c=await session({entry:cards[2]});
  const menu=c.window.__yussMenu;
  let phase;
  const share=menu.inviteClass(2012,7,report=>phase=report.friend.menu);
  assert.equal(phase,'bound');
  for(const name of ['friend','timeline']){
    const data=c.registered[name];
    data.trigger?.();
    assert.equal(data.link,schoolBase()+'?book=card&year=2012&group=7');
    assert.equal(data.imgUrl,schoolBase()+'/classroom-thumb.jpg');
    assert.match(data.title,/2012届7班/);
    assert(!data.link.includes('entry='));
  }
  c.advance(810);c.callbacks.visibilitychange();
  assert.equal(c.registered.friend.link,schoolBase()+'?book=card&year=2012&group=7');
  assert.equal(c.calls.length,1);
  share();
  assert.equal(c.document.title,ordinary);
  for(const name of ['friend','timeline'])
    assert.equal(c.registered[name].link,inviteURL(cards[2]));
  const first=menu.inviteClass(2014,15);
  const second=menu.inviteClass(2016,8);
  first();
  assert.equal(c.registered.timeline.link,schoolBase()+'?book=card&year=2016&group=8');
  menu.select('gate');
  second();
  assert.equal(c.registered.friend.link,inviteURL(cards[0]));
  assert.equal(c.calls.length,1);
  assert.deepEqual(c.unexpected, []);
});
test('Class sharing does not accept a custom link or leak state on permission refusal',async()=>{
  const c=await session();
  c.registered.friend.fail({errMsg:'permission denied'});
  const m=c.window.__yussMenu;
  for(const data of [['2011&name=leak',1],[2020,'9'],[2011,100],[2020,0],[1926,1],[{},5]]){
    assert.equal(m.inviteClass(...data),null);
    assert.equal(c.registered.friend.link,schoolBase());
  }
  let result;
  const close=m.inviteClass(2007,9,s=>result=s.friend.menu);
  assert.equal(result,'permission');
  close();
  assert.equal(c.registered.friend.link,schoolBase());
  assert.equal(c.calls.length,1);
  assert.deepEqual(c.unexpected, []);
});

test('Both menus and the page change at Beijing midnight without replacing class invitations',async()=>{
  let now=Date.parse('2026-12-31T23:59:59+08:00');
  const s=await session({now});
  for (const [date, expected] of [
    ['2026-12-31T23:59:59','明年，云大附中就满100岁了，走，回去看看！'],
    ['2027-01-01T00:00:00','今年，云大附中就满100岁了，走，回去看看！'],
    ['2027-04-19T23:59:59','今年，云大附中就满100岁了，走，回去看看！'],
    ['2027-04-20T00:00:00','今天，云大附中100岁了，走，回去看看！'],
    ['2027-04-20T23:59:59','今天，云大附中100岁了，走，回去看看！'],
    ['2027-04-21T00:00:00','我们的云大附中100岁了，走，回去看看！'],
    ['2027-12-31T23:59:59','我们的云大附中100岁了，走，回去看看！'],
    ['2028-01-01T00:00:00',ordinary],
  ]) {
    const next=Date.parse(date+'+08:00');
    s.advance(next-now);now=next;
    s.callbacks.visibilitychange();
    assert.equal(s.document.title,expected);
    for(const selector of ['meta[property="og:title"]','meta[name="twitter:title"]','meta[itemprop="name"]'])
      assert.equal(s.headers.get(selector+':content'),expected);
    assert.equal(s.registered.friend.title,expected);
    assert.equal(s.registered.friend.desc,summary);
    assert.equal(s.registered.timeline.title,expected);
    assert.equal(s.read().timelineTitle,expected);
  }
  const end=s.window.__yussMenu.inviteClass(2013,12);
  s.advance(86400000);s.callbacks.visibilitychange();
  assert.match(s.registered.timeline.title,/2013届12班/);
  assert.match(s.registered.friend.title,/2013届12班/);
  end();
  assert.equal(s.registered.friend.title,ordinary);
  assert.equal(s.registered.friend.desc,summary);
  assert.equal(s.calls.length,1);
  assert.deepEqual(s.unexpected,[]);
});

test('A class chosen before signature completion keeps the class card until dismissal', async()=>{
  let close;
  const s = await session({beforeReady(menu){close=menu.inviteClass(2012,7);}});
  assert.match(s.registered.friend.title,/2012届7班/);
  assert.equal(s.registered.timeline.link,schoolBase()+'?book=card&year=2012&group=7');
  close();
  assert.equal(s.registered.friend.desc,summary);
  assert.equal(s.registered.friend.title,ordinary);
  assert.deepEqual(s.unexpected,[]);
});

test('Dismissing a class while waiting for WeChat must not send stale data',async()=>{
  const s=await session({beforeReady(menu){
    menu.select('track');
    const close=menu.inviteClass(2012,7);
    close();
  }});
  assert.equal(s.registered.friend.link,schoolBase()+'/track/');
  assert.equal(s.registered.friend.desc,summary);
  assert.equal(s.registered.timeline.title,ordinary);
  assert.equal(s.headers.get('meta[property="og:url"]:content'),schoolBase()+'/track/');
});

test('The static preview is complete even without scripts, across campus, covers and map aliases',()=>{
  for (const scope of ['',schoolPath]) {
    for (const page of ['index.html','map.html','map/index.html','classroom/index.html','track/index.html']) {
      const full=readFileSync('dist'+scope+'/'+page,'utf8');
      const head=full.split('<script>')[0];
      assert.ok(head.includes('<title>'+title+'</title>'));
      assert.ok(head.includes('property="og:title" content="'+title+'"'));
      assert.ok(head.includes('name="description" content="'+summary+'"'));
      assert.ok(head.includes('property="og:description" content="'+summary+'"'));
      assert.doesNotMatch(full,/旧版分享测试|updateAppMessageShareData|updateTimelineShareData/);
    }
  }
});

test('Both open menus advance at midnight, keeping the original friend summary', async () => {
  for (const [edge, expected] of [
    ['2027-01-01', '今年，云大附中就满100岁了，走，回去看看！'],
    ['2027-04-20', '今天，云大附中100岁了，走，回去看看！'],
    ['2027-04-21', '我们的云大附中100岁了，走，回去看看！'],
    ['2028-01-01', ordinary],
  ]) {
    let refresh;
    const s = await session({
      now: Date.parse(edge + 'T00:00:00+08:00') - 700,
      timeout(fn,ms) {
        if (ms === 700) { refresh=fn;return; }
        return setTimeout(fn,ms);
      }
    });
    assert.notEqual(s.registered.timeline.title,expected);
    assert.equal(typeof refresh,'function');
    s.advance(700);
    refresh();
    assert.equal(s.registered.timeline.title,expected);
    assert.equal(s.registered.friend.title,expected);
    assert.equal(s.registered.friend.desc,summary);
    assert.equal(s.document.title,expected);
    assert.equal(s.calls.length,1);
    assert.deepEqual(s.unexpected,[]);
  }
});

test('A versioned entry uses a direct JPEG and a clean campus link, never carries private data into a class invite',async()=>{
  for (const [v,suffix] of [['2','?v=2'],['3','?v=3'],['5','?v=5'],['4',''],['unlistedName',''],['2%26id%3Dtest','']]) {
    const s=await session({version:v});
    for(const c of cards) {
      s.select(c.id);
      for(const key of ['friend','timeline']) {
        const card=s.registered[key];
        card.trigger();
        assert.equal(card.link,inviteURL(c)+suffix);
        assert.equal(card.imgUrl,schoolBase()+'/'+thumbnailName(c.base));
        assert.equal(s.headers.get('meta[property="og:image"]:content'),card.imgUrl);
        assert.equal(s.headers.get('meta[property="og:image:secure_url"]:content'),card.imgUrl);
      }
      const end=s.window.__yussMenu.inviteClass(2012,7);
      assert.equal(s.registered.friend.link,schoolBase()+'?book=card&year=2012&group=7');
      assert.equal(s.registered.timeline.imgUrl,schoolBase()+'/classroom-thumb.jpg');
      end();
      assert.equal(s.registered.friend.link,inviteURL(c)+suffix);
    }
    assert.deepEqual(s.unexpected,[]);
  }
});

test('The native preview control is opt-in and only for plain public URLs',async()=>{
  for (const search of ['?v=4','?v=4&from=timeline&isappinstalled=0']) {
    const s=await session({search,unbound:true});
    s.callbacks.DOMContentLoaded();
    s.callbacks.visibilitychange();
    s.select('gate');
    assert.equal(s.read().phase,'native');
    assert.deepEqual(s.registered,{});
    assert.equal(s.calls.length,0);
    assert.equal(s.headers.get('meta[property="og:image:url"]:content'),schoolBase()+'/'+thumbnailName('campus'));
    assert.equal(s.headers.get('link[rel=canonical]:href'),schoolBase());
    assert.equal(s.document.title,ordinary);
    s.select('track');
    await tick(); await tick();
    assert.deepEqual(s.calls,[['/api/wechat',{url:schoolBase()+search}]]);
    assert.equal(s.registered.timeline.imgUrl,schoolBase()+'/track-thumb.jpg');
    assert.equal(s.registered.timeline.link,schoolBase()+'/track/');
    assert.deepEqual(s.unexpected,[]);
  }
  for(const suffix of ['&v=4','&from=other','&book=card&year=2012&group=3','&id=test','#local','&wxcheck=legacy']){
    const s=await session({search:'?v=4'+suffix});
    assert.equal(s.read().phase,'verified');
    assert.equal(s.registered.timeline.link,schoolBase());
  }
  const s=await session({search:'?v=4',unbound:true});
  const end=s.window.__yussMenu.inviteClass(2012,7);
  await tick();await tick();
  assert.equal(s.registered.timeline.link,schoolBase()+'?book=card&year=2012&group=7');
  assert.equal(s.calls.length,1);
  end();
  assert.equal(s.registered.timeline.link,schoolBase());
  assert.equal(s.read().phase,'verified');
  assert.deepEqual(s.unexpected,[]);
});
