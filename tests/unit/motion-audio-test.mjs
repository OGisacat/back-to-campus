import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderQuality } from '../../src/engine/render-quality.mjs';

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
