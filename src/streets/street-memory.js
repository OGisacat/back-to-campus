import { BRIDGES, level } from '../grounds/terrain.js';

// On the 121 Street model the school is north of the road (-Z). Neither
// the cycle lanes nor the planted dividers count as a pavement.
export function returnPose(count, approach, p, limits) {
  if (count >= 3) return [-.12, 103.33, .012, .415];
  const { south, x } = approach;
  const z = south ? 132.28 : 101.17;
  // Return close to the actual approach, including from the west end of
  // the street. Avoid poles, shop walls, planters, steps and bridge feet.
  for (const offset of [0, -.7, .7, -1.5, 1.5, -2.5, 2.5, -4, 4, -7, 7, -11, 11]) {
    const px = x + offset;
    const eye = level(px,z) + 1.69;
    if (![0, -.45, .45].every(d => {
      const here = limits(px + d,z,eye);
      return here && Math.abs(here.min-eye)<.06;
    })) continue;
    return [px, z, p.yaw, Math.min(.32,Math.max(-.08,p.pitch))];
  }
  return south ? [-1.62,132.28,.03,.19] : [0,102.61,Math.PI,.075];
}

// A live footstep must enter the centre strip. A bookmark on the bridge
// or crossing its footprint on the road below is not a visit on foot.
export function reachedBridge(p, previousZ) {
  if (p.y < 6 || p.z < 115 || p.z > 119 || previousZ === p.z) return false;
  return BRIDGES.some(b => {
    const centre = (b.z1 + b.z2) / 2;
    return Math.abs(p.x-b.x)<1.68 && Math.abs(p.y-b.top-1.69)<.045 &&
      Math.abs(previousZ-centre)>1.24 && Math.abs(p.z-centre)<=1.24;
  });
}

export function streetMemory(foley) {
  const caption = document.getElementById('roadNote');
  const shade = document.getElementById('roadBlink');
  const hud = document.getElementById('hud');
  let timer;
  function clear() {
    clearTimeout(timer);
    if (shade.classList.contains('closing')) shade.classList.remove('closing');
    hud.removeAttribute('data-street-note');
    caption.replaceChildren();
  }
  function show(lines, kind) {
    clear();
    if (!lines.length) return;
    for (const line of lines) {
      const ink = document.createElement('span');
      ink.textContent = line;
      caption.append(ink);
    }
    hud.dataset.streetNote = kind;
    timer = setTimeout(clear, kind === 'bridge' ? 6800 : 3840);
  }
  return {
    clear,
    contact() {
      clear();
      foley.horn();
      if (!matchMedia('(prefers-reduced-motion:reduce)').matches) shade.classList.add('closing');
    },
    returned(count) {
      show(count === 1 ? ['这位同学，过马路要走天桥！'] :
        count === 2 ? ['哪个班的？班主任是谁？'] : [], 'crossing');
    },
    bridge() {
      show(['那时候，每天都要走一遍这座桥。','后来，却很久没有走过了。'], 'bridge');
    },
  };
}
