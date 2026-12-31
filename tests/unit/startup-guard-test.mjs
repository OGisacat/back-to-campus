import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startGuard, wechatIOS } from '../../src/shared/startup-guard.mjs';
const home = new URL('https://school.example/campus?book=card&year=2012&group=6');
const original=home.href;
function space(){
  const data = new Map();
  return {
    data,
    getItem:k=>data.get(k) ?? null,
    setItem:(k,v)=>data.set(k,v),
    removeItem:k=>data.delete(k),
  };
}
function browser(session=space(),local=space(),type='navigate'){
  const win=new EventTarget();
  win.navigator={userAgent:'iPhone; Mobile MicroMessenger/8.0'};
  win.performance={getEntriesByType:()=>[{type}]};
  win.sessionStorage=session;
  win.localStorage=local;
  win.document=new EventTarget();
  win.document.hidden=false;
  win.reloads=0;
  win.location={reload(){win.reloads++;}};
  return win;
}

test('Only iOS WeChat opts into the small startup budget',()=>{
  assert.equal(wechatIOS(browser().navigator),true);
  assert.equal(wechatIOS({userAgent:'Mozilla Mobile MicroMessenger',platform:'MacIntel',maxTouchPoints:5}),true);
  for(const userAgent of ['Android MicroMessenger/8.0','Macintosh Safari','iPad Safari','iPhone Mobile']){
    const win=browser();win.navigator={userAgent};
    assert.equal(startGuard(win,home),null);
  }
  assert.equal(startGuard(browser(),new URL(home.origin+'/campus?tour=1')),null);
});
test('Only a pending attempt escalates, clean leaves and fresh tabs stay normal',()=>{
  let time=10;
  const s=space(), l=space();
  const enter=(win=browser(s,l),url=home)=>startGuard(win,url,()=>time);
  const w=browser(s,l), first=enter(w);
  assert.equal(first.strikes,0);
  first.arm();
  first.arm();
  assert.equal(enter().strikes,1);
  assert(![...s.data.values(),...l.data.values()].join().includes('2012'));
  assert.equal(enter(browser(space(),l)).strikes,0);
  assert.equal(enter(browser(space(),l,'reload')).strikes,1);
  assert.equal(enter(browser(s,l,'back_forward')).strikes,0);
  assert.equal(enter(browser(s,l),new URL(home.origin+'/different')).strikes,0);
  assert.equal(enter(browser(s,l),new URL(home.origin+'/campus/index.html')).strikes,1);
  w.document.hidden=true;w.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(enter().strikes,0);
  w.document.hidden=false;w.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(enter().strikes,1);
  w.dispatchEvent(new Event('pagehide'));
  assert.equal(enter().strikes,0);
  w.dispatchEvent(new Event('pageshow'));
  first.settle();
  assert.equal(s.data.size+l.data.size,0);
  first.arm();
  time+=36000;
  assert.equal(enter().strikes,0);
  time=0;
  assert.equal(enter().strikes,0);
  assert.equal(home.href,original);
  assert.equal(w.reloads,0);
});
test('The first interruption gets a light retry. The next opens the album until a manual retry',()=>{
  const s=space(), l=space(), make=()=>browser(s,l,'reload');
  const a=startGuard(make(),home);
  a.arm();
  const b=startGuard(make(),home);
  assert.equal(b.strikes,1);b.arm();a.settle();
  const win=make(),c=startGuard(win,home);
  assert.equal(c.strikes,2);
  assert.equal(win.reloads,0);c.settle();
  assert.equal(s.data.size+l.data.size,0);
  c.retry();win.dispatchEvent(new Event('pagehide'));
  assert.equal(win.reloads,1);
  assert.equal(startGuard(make(),home).strikes,1);
  assert.equal(home.href,original);
});
test('Blocked storage cannot block the game or trigger an automatic reload',()=>{
  const w=browser();
  for(const store of ['localStorage','sessionStorage'])
    Object.defineProperty(w,store,{get(){throw new Error('disabled')}});
  const g=startGuard(w,home);
  assert.equal(g.strikes,0);g.arm();g.settle();
  assert.equal(w.reloads,0);
});
