import { MIN_HALL as hall, MIN_LINK as link, LOW, minBase, MIN_RISE, level } from '../grounds/terrain.js';
import { half } from '../engine/kit.js';

// The landing by the staff rooms leads through a pair of doors into the lobby.
export function galleryPose(i) {
  // From the lobby show both folded leaves, the level and the office beyond.
  const x = hall.left + 3.41, z = hall.sideDoor;
  return [x, z, -half, .082, minBase + 4*i - level(x,z) + .026];
}

export function linkPose(floor = 2, fromYi = false) {
  const z = (link.front + link.rear) / 2,
    x = fromYi ? 4.4 : -4.63;
  return [x, z, fromYi ? -half : half, -0.037, (fromYi ? LOW : minBase) + (floor - 1) * link.step - level(x, z) + 0.026];
}

// The steel gate spans the short covered passage, without obstructing the
// stair doors, the bicycle ramps or the western return. No per-frame work.
export function connectingGallery(k) {
  const { box, wall, local, mat, put, stick } = k;
  const white = 0xeeeadd,
    enamel = 0xf5f4eb,
    steel = 0x999e99,
    red = 0x8a4333;
  const w = link.right - link.left,
    d = link.front - link.rear;
  const cx = (link.right + link.left) / 2,
    z = (link.front + link.rear) / 2;
  const floors = k.blocks.find((b) => b.key === 'mn').floors;
  k.joinFloors = [];
  for (let i = 0; i < floors; i++) {
    // The short locked link absorbs the difference between the taller
    // Min arcade and Yi. Each end meets its gallery at the exact floor.
    const delta = i ? MIN_RISE : 0;
    const pitch=-Math.atan2(delta,w);
    const length=Math.hypot(w,delta);
    const y = LOW + i * link.step + delta/2;
    local(cx, y, z, 0, () => {
      if(i) local(0,0,0,half,()=>k.ramp(0,-w/2,w/2,d,delta/2+.008,-delta/2+.008));
      const beam=(h,v,l,a,b,tone,m=mat.base,casts=true)=>put('box',0,h,v,l+(length-w),a,b,tone,m,[0,0,pitch],casts);
      beam(-0.102, 0, w + 0.03, 0.216, d + 0.16, 0xbcb8ac, mat.granite);
      beam(0.012, 0, w + 0.01, 0.018, d - 0.075, 0xb97561, mat.tile, false);
      if(i===floors-1)beam(3.878,0,w+.08,.226,d+.21,white,mat.facade);
      for (const s of [-1, 1]) {
        const v = (s * d) / 2;
        beam(3.754, v, w, 0.352, 0.19, 0xf2e9d6);
        beam(0.034, v - s * 0.26, w, 0.012, 0.057, 0xeee4bf, mat.tile, false);
        if (i > 0 || s < 0) {
          beam(0.118, v, w, 0.241, 0.168, 0xa9a394, mat.granite);
          for (let j = 0; j <= 21; j++)
            box(
              w * (j / 21 - 0.5),
              0.617-delta*(j/21-.5),
              v,
              j % 7 === 0 ? 0.061 : 0.023,
              0.951,
              j % 7 === 0 ? 0.067 : 0.025,
              red,
              mat.base,
              false,
            );
          for (const h of [0.289, 0.856, 1.062]) beam(h, v, w, 0.055, 0.059, red);
          wall(0, v, w, 0.138, -delta/2, 1.13+delta/2).pad = 0.218;
        }
      }
      for (const a of [-1, 1]) {
        const x = a * (w / 2 - 0.035);
        for (const s of [-1, 1]) {
          box(x, 1.955-a*delta/2, (s * d) / 2, 0.153, 3.91, 0.192, white, mat.facade);
          wall(x, (s * d) / 2, 0.154, 0.19, 0, 3.98).pad = 0.109;
        }
      }
      beam(3.641, 0, 1.03, 0.054, 0.281, 0xcec8b9);
      beam(3.606, 0, 0.941, 0.031, 0.211, 0xfcf8e1);
    });
    local(link.gateX, y, z, half, () => {
      // Both leaves close against the centre latch. Iron rods have real depth.
      wall(0, 0, d + 0.13, 0.102, 0, link.step).pad = 0.173;
      k.joinFloors.push({ x: link.gateX, y, z, width: d });
      for (const s of [-1, 1]) {
        const edge = s * (d / 2 - 0.041);
        box(edge, 1.85, 0, 0.106, 3.66, 0.144, white);
        for (const h of [0.29, 1.23, 2.33]) box(edge - s * 0.062, h, 0, 0.072, 0.119, 0.132, steel);
        box(s * 0.039, 1.324, 0, 0.06, 2.584, 0.082, enamel);
        for (let j = 1; j <= 7; j++)
          box((s * j * (d / 2 - 0.063)) / 8, 1.303, 0, 0.031, 2.487, 0.034, enamel, mat.base, false);
        for (const h of [0.071, 0.297, 1.078, 1.174, 2.248, 2.553])
          box((s * d) / 4, h, 0, d / 2 - 0.054, 0.046, 0.06, enamel);
        for (let j = 0; j < 4; j++) {
          const u = ((j + 0.5) * s * (d / 2 - 0.18)) / 4;
          put('ring', u, 2.419, 0, 0.099, 0.107, 0.107, enamel, mat.base, 0, false);
        }
      }
      box(0, 2.642, 0, d, 0.093, 0.119, white);
      for (let i = -7; i <= 7; i++)
        box((i * (d - 0.297)) / 14, 3.112, 0, 0.028, 0.893, 0.034, enamel, mat.base, false);
      for (const side of [-1, 1]) {
        box(0, 1.129, 0.064 * side, 0.299, 0.092, 0.05, 0x737670);
        for (const h of [-1, 1]) box(0.081 * h, 1.127, 0.102 * side, 0.029, 0.096, 0.108, 0xa2a59b);
        for (const a of [-1, 1])
          stick([a * 0.042, 1.02, side * 0.142], [a * 0.042, 1.137, side * 0.142], 0.011, 0x45483f, false);
        box(0, 1.154, side * 0.142, 0.084, 0.018, 0.02, 0x45483f);
        box(0, 1.006, side * 0.142, 0.138, 0.125, 0.066, 0xc79950);
        box(0, 1, side * 0.18, 0.022, 0.044, 0.015, 0x574831, mat.base, false);
      }
    });
  }
  // The narrow grey arch at the end of the flower bank is set back
  // from the Yi façade. A mesh panel closes the court face below the
  // open-sided crossing. The crosswise gate still divides the two wings.
  local(cx,LOW,-77.289,0,()=>{
    put('arch',0,2.548,-.21,w-.246,1.219,1.26,0xa1a7a7,mat.gray);
    for(const s of [-1,1]){
      box((w/2-.128)*s,1.82,0,.313,3.644,.439,0x9aa1a3,mat.gray);
      box((w/2-.128)*s,1.741,.22,.061,1.661,.026,0xe3e2d8);
      wall((w/2-.128)*s,0,.322,.44,0,3.993).pad=.12;
      const x=s*w*.215;
      for(const y of [.101,1.206,2.609,3.414])
        box(x,y,-.277,w*.431,.051,.071,steel,mat.base,false);
      for(let n=0;n<=2;n++)
        box(s*(.028+(w*.414)*n/2),1.722,-.28,.052,3.434,.067,steel,mat.base,false);
      box(s*.097,1.22,-.202,.026,.27,.031,0x716659);
    }
    for(let j=-16;j<=16;j++)box(j*.103,1.693,-.293,.011,3.216,.018,0x756f64,mat.base,false);
    for(let j=1;j<=22;j++)box(0,j*.147,-.294,w-.49,.011,.017,0x716f67,mat.base,false);
    wall(0,-.28,w-.192,.083,0,3.733).pad=.131;
    // Upper reveal, projecting sill and red guard above the narrow arch.
    box(0,3.751,-.171,w+.029,.356,.642,0x9fa5a4,mat.gray);
    box(0,3.946,-.125,w+.066,.115,.745,white);
    box(0,3.84,-.119,w+.012,.293,.819,0xadaea6,mat.granite);
    box(0,3.995,-.17,w+.077,.061,.878,white,mat.facade);
    box(-1.681,.45,.297,.222,.72,.24,0x97352a);
    box(-1.68,.438,.432,.175,.161,.023,white);
  });
  // At ground level the open court remains the route around the two buildings.
  // A narrow service fence closes the rear shortcut beneath the covered walk.
  const rear = -92.75;
  const len = link.rear - rear;
  wall(link.gateX, (link.rear + rear) / 2, 0.13, len, LOW - 0.06, LOW + 3.99);
  box(link.gateX, LOW + 0.61, (link.rear + rear) / 2, 0.177, 1.238, len, 0xa9a49c, mat.gray);
  for (let j = 0; j < 64; j++)
    box(link.gateX, LOW + 1.995, rear + ((j + 0.5) * len) / 64, 0.04, 1.643, 0.039, steel, mat.base, false);
  box(link.gateX, LOW + 2.813, (link.rear + rear) / 2, 0.082, 0.093, len, steel);
}
