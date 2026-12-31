import * as T from 'three';
import { festival } from './festival.js';
import { half } from '../engine/kit.js';
import { addJubileeStools } from './jubilee-stools.js';
export function anniversary(k) {
  festival(k);
  const { box, local, stick } = k;
  const event = new T.MeshLambertMaterial();
  event.userData.event = true;
  const stepTop = 0.61,
    oak = 0xd0a268;
  // Pale wooden lectern with a gooseneck microphone. This and the small blue
  // seats are separable from the permanent flag platform.
  local(-1.43, stepTop, 11.68, -half, () => {
    box(0, 0.058, 0, 1.02, 0.116, 0.62, 0xb69166, event);
    box(0, 0.555, 0, 0.858, 1.02, 0.404, oak, event);
    box(0, 1.039, 0, 1.19, 0.269, 0.666, 0xf2d9ac, event);
    box(0, 1.18, 0, 1.206, 0.038, 0.68, 0xa87845, event);
    for (let s of [-1, 1]) {
      box(s * 0.44, 0.54, 0, 0.045, 0.92, 0.441, 0xb7824c, event);
      stick([s * 0.22, 1.19, -0.15], [s * 0.175, 1.399, 0.011], 0.014, 0x252224, false, event);
      stick([s * 0.175, 1.399, 0.011], [s * 0.124, 1.41, -0.08], 0.026, 0xd53926, false, event);
    }
    for (let i = -8; i <= 8; i++) box(i * 0.049, 0.486, 0.214, 0.026, 0.775, 0.025, 0xdcb57b, event, false);
  });
  addJubileeStools(k);
}
export function eventSwitch(scene, renderer, kit) {
  const special = [];
  scene.traverse((o) => {
    if (o.material?.userData?.event) special.push(o);
  });
  let shown;
  return (value) => {
    if (shown === value) return;
    shown = value;
    kit.showFestival(value);
    kit.setLayer('jubileeSeats', value);
    special.forEach((o) => (o.visible = value));

    renderer.shadowMap.needsUpdate = true;
  };
}
