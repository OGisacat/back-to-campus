import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { framePacing, renderQuality } from '../../src/engine/render-quality.mjs';

const sound = await import('data:text/javascript;base64,' + readFileSync('src/audio/footfalls.js').toString('base64'));
const { materials, shoeRate, shoePrint, defaultFootLevel } = sound;
test('walk, run and step samples stay soft, bounded and different across surfaces', () => {
  assert.equal(Object.keys(materials).length, 13);
  assert.equal(defaultFootLevel, 0.4);
  const energies = new Map();
  for (const material of Object.keys(materials)) {
    let sum = 0;
    for (const running of [false, true])
      for (const slope of [-1, 0, 1])
        for (let v = 0; v < 6; v++) {
          const data = shoePrint(material, running, v, slope);
          assert(data.length < 0.4 * shoeRate);
          assert.equal(Math.abs(data[0]), 0);
          assert.equal(Math.abs(data.at(-1)), 0);
          let power = 0,
            peak = 0;
          for (let i = 0; i < data.length; i++) {
            const value = data[i] * defaultFootLevel;
            power += value * value;
            peak = Math.max(peak, Math.abs(value));
          }
          const level = Math.sqrt(power / data.length);
          assert(peak < 0.07 && level < 0.011 && level > 0.0015, material + ' ' + v);
          sum += power;
        }
    energies.set(material, sum);
  }
  assert(energies.get('track') < energies.get('concrete'));
  assert(energies.get('carpet') < energies.get('granite'));
  assert.equal(new Set(energies.values()).size, 13);
});
test('render resolution changes gradually after sustained load and recovers at rest', () => {
  const q = renderQuality();
  let time = 5000;
  function frame(delta, moving = true, elapsed = delta, shifting = false) {
    return q({ time: (time += elapsed), delta, elapsed, moving, shifting, reduced: false });
  }
  assert.equal(frame(5000), 1);
  for (let i = 0; i < 20; i++) assert.equal(frame(56, true, 56, true), 1);
  for (let i = 0; i < 13; i++) assert.equal(frame(56), 1);
  assert.equal(frame(56), 0.82);
  for (let i = 0; i < 8; i++) assert.equal(frame(56), 0.82);
  for (let i = 0; i < 120; i++) frame(60);
  assert.equal(frame(60), 0.58);
  for (let i = 0; i < 22; i++) assert.equal(frame(16, false, 50), 0.58);
  for (let i = 0; i < 255; i++) frame(16, false, 50);
  assert.equal(frame(16), 1);
  for (let i = 0; i < 100; i++) assert.equal(frame(i % 2 ? 18 : 48), 1);
});

test('a quiet phone recovers full resolution even at 30 Hz after the opening', () => {
  const choose=renderQuality(.61,true);
  let time=15000;
  const frame=(moving=false,delta=33.4,elapsed=moving?delta:100)=>
    choose({time:time+=elapsed,delta,elapsed,moving,shifting:false,reduced:false});
  for(let i=0;i<16;i++)assert.equal(frame(),.61);
  assert.equal(frame(),1);
  for(let i=0;i<80;i++)frame(true,33.4);
  assert.equal(frame(true,33.4),1);
  for(let i=0;i<200;i++)frame(true,59);
  assert.equal(frame(true,59),.77);
  for(let i=0;i<52;i++)frame();
  assert.equal(frame(),1);
  for(let i=0;i<120;i++)assert.equal(frame(true,i%3?32:51),1);
});

test('phone quality ceilings keep the iOS reveal small and preserve the recovery budget',async()=>{
  const url=new URL('../../src/engine/viewport.mjs',import.meta.url);
  const old=globalThis.campusBoot;
  try{
    for(const mode of ['normal','safe']){
      globalThis.campusBoot={light:true,mode};
      const {firstScale,pixelRatio}=await import(url+'?test='+mode);
      const cap=mode==='safe'?440000:1160000;
      for(const [w,h] of [[402,777],[430,932],[393,844],[740,360],[1024,1366]]){
        assert(w*h*pixelRatio(w,h,3,true,firstScale)**2<490000);
        assert(w*h*pixelRatio(w,h,3,true,1)**2<=cap+1);
      }
      if(mode==='normal'){
        assert(pixelRatio(402,777,3,true,.77)>1.4);
        assert(pixelRatio(402,777,3,true,1)>=1.85);
      }
    }
  }finally{
    if(old===undefined)delete globalThis.campusBoot;
    else globalThis.campusBoot=old;
  }
});

test('ambient frames retain their cadence at 30, 60, 90 and 120 Hz and input is immediate',()=>{
  for(const [hz,target] of [[30,30],[30,60],[60,30],[60,60],[90,30],[120,60],[120,30]]){
    const due=framePacing(target), frames=[];
    for(let i=0;i<hz*6;i++) {
      const t=1000*i/hz+.43*Math.sin(2.3*i);
      if(due(t,false))frames.push(t);
    }
    assert.equal(frames.length,Math.min(target,hz)*6);
    for(let j=1;j<frames.length;j++)
      assert(Math.abs(frames[j]-frames[j-1]-1000/Math.min(target,hz))<1);
    assert(due(6080,true));
    assert(due(6082,true));
    assert(!due(6083,false));
    assert(due(58000,false));
    assert(!due(58002,false));
  }
});

test('the opening counts toward phone warmup without resizing during the wink',()=>{
  const choose=renderQuality(.61,true);
  const tick=elapsed=>choose({time:14500+elapsed,delta:16.67,elapsed:33.3,moving:false,shifting:false,reduced:false,revealedAt:14500});
  assert.equal(tick(625),.61);
  assert.equal(tick(770),1);
});

test('a long GPU slowdown at rest eases the pixel load once, then recovers on a stable display',()=>{
  for(const mobile of [true,false]){
    const choose=renderQuality(1,mobile);
    let time=6000;
    const idle=delta=>choose({time:time+=delta,elapsed:delta,delta,moving:false});
    for(let i=0;i<120;i++)assert.equal(idle(i%7===0?55:33.34),1);
    for(let i=0;i<150;i++)idle(55);
    assert.equal(idle(55),mobile ? .89 : .82);
    for(let i=0;i<120;i++)idle(33.34);
    assert.equal(idle(33.34),1);
  }
});
