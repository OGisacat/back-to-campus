import { slopingMotto } from './motto-bank.js';
import { NORTH, LOW } from './terrain.js';
import { raisedWalkways } from './zheng-terrace.js';
import * as T from 'three';
import { half, PI, TAU, paintMat, surface } from '../engine/kit.js';

// The upper field has continuous mesh facing Min Yuan. The long steps
// opposite Cheng Yuan open directly onto the running surface for their
// full length. The map and collision builder use this same list.
export const fieldLines = [
  [NORTH.fenceX, NORTH.track, NORTH.fenceX, NORTH.fenceZ],
  [NORTH.fenceX, NORTH.track, NORTH.fieldWall[1], NORTH.track],
];
const meshGreen = 0x205047,
  bar = 0x285044;
export function fieldEdge(k) {
  const { box, board, pole, wall, put, local, mat, stick } = k;
  raisedWalkways(k);
  slopingMotto(k);
  const texture = surface(
    128,
    128,
    (c) => {
      c.lineWidth = 4.1;
      c.strokeStyle = '#2b4a3d';
      c.beginPath();
      for (let n = -1; n < 3; n++) {
        c.moveTo(n * 64 - 64, 0);
        c.lineTo(n * 64 + 64, 128);
        c.moveTo(n * 64 - 64, 128);
        c.lineTo(n * 64 + 64, 0);
      }
      c.stroke();
      c.lineWidth = 1.49;
      c.strokeStyle = '#6c8c73';
      c.stroke();
    },
    true,
  );
  texture.repeat.set(9, 9.52);
  texture.anisotropy = 5;
  const mesh = paintMat(texture, {
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.058,
    opacity: 0.794,
  });
  const h = NORTH.meshTop;
  for (const [x0, z0, x1, z1] of fieldLines) {
    const len = Math.hypot(x1 - x0, z1 - z0),
      n = Math.ceil(len / 3.153);
    local(x0, 0, z0, -Math.atan2(z1 - z0, x1 - x0), () => {
      for (let j = 0; j <= n; j++) {
        const u = (len * j) / n;
        if (j || z0!==z1) {
          pole(u, h / 2 + 0.026, 0, j === 0 || j === n ? 0.058 : 0.044, h + 0.021, meshGreen, 9);
          pole(u, h + 0.055, 0, 0.062, 0.059, 0x3c6151, 9);
          box(u, 0.073, 0, 0.177, 0.146, 0.186, 0x999486, mat.granite);
          for (const y of [0.144, 0.677, h - 0.031]) pole(u, y, 0, 0.061, 0.036, 0x44685a, 9);
        }
        if (j === n) continue;
        const x = u + len / (n * 2);
        board(x, h / 2 + 0.046, 0, len / n - 0.025, h - 0.132, mesh);
      }
      for (const y of [0.166, h - 0.053]) box(len / 2, y, 0, len, 0.049, 0.047, bar, mat.base, false);
      if (z0 === z1) box(len / 2, 0.675, 0, len, 0.031, 0.031, 0x45695a, mat.base, false);
      box(len / 2, 0.057, 0, len, 0.102, 0.162, 0xa7a498, mat.granite);
      // The kerb is wider than the pipe. Use the whole width along
      // the drop so a walker cannot balance on its outside edge.
      if (z0===z1) k.railing(len/2,0,len,.083,-.036,h+.019);
      else k.railing(len/2,0,len,.862,LOW,h+.019).pad=.164;
    });
  }
  // Tie the southwest post of the lower gate into the taller field
  // fence. Nothing projects over the route out of the school.
  const postZ=NORTH.axis+2.17, dz=NORTH.track-postZ;
  const angle=-Math.atan2(dz,NORTH.fenceX-NORTH.gateX);
  local(NORTH.gateX,LOW,postZ,angle,()=>{
    const w=Math.hypot(dz,NORTH.fenceX-NORTH.gateX);
    board(w/2,1.28,0,w,2.409,mesh);
    for(const y of [.085,2.501])box(w/2,y,0,w,.058,.063,bar);
    k.railing(w/2,0,w,.071,.016,2.519).pad=.129;
  });
  // A few of the coloured cloth pennants seen along the far fence. The
  // anniversary switch removes them with the other event decorations.
  const flagMat = new T.MeshLambertMaterial({ side: T.DoubleSide });
  flagMat.userData.event = true;
  const tints = [0xcf3542, 0x42aba2, 0xddd35a, 0xc84988, 0xe5735a, 0x65a4cc];
  const pennants = [];
  function pennant(x, z, bottom, i) {
    const h = bottom + 0.058;
    pole(x, h + 0.494, z, 0.022, 1.285, 0x687269, 8, flagMat);
    put('ball', x, h + 1.146, z, 0.044, 0.044, 0.044, 0xd3af63, flagMat, 0, false);
    const cloth = new T.PlaneGeometry(0.47, 0.858, 6, 5);
    cloth.translate(0.235, -0.435, 0);
    const m = new T.Mesh(cloth, flagMat.clone());
    m.material.color.set(tints[i % tints.length]);
    m.position.set(x, h + 1.038, z);
    m.rotation.y = -0.684 + i * 0.081;
    m.userData.hem = cloth.attributes.position.array.slice();
    k.scene.add(m);
    pennants.push(m);
  }
  for (let i = -4; i <= 10; i++) pennant(-40.37 + i * 3.331, NORTH.track, h, i + 6);
  for (let i = 0; i < 10; i++) pennant(NORTH.fenceX+.051, -27.858 + i * 8.877, h, i + 3);
  k.fenceTime = (t) => {
    for (const [i, m] of pennants.entries()) {
      if (!m.visible) continue;
      const p = m.geometry.attributes.position,
        save = m.userData.hem;
      for (let j = 0; j < p.count; j++) {
        const x = save[j * 3],
          v = save[j * 3 + 1];
        p.setZ(
          j,
          x * (0.187 * Math.sin(x * 12.09 + t * 2.927 + i * 3.532) + 0.082 * Math.sin(v * 3.041 + t * 1.536)),
        );
        p.setY(j, v - 0.124 * x + x * 0.072 * Math.sin(x * 7.317 + t * 1.363 + i));
      }
      p.needsUpdate = true;
    }
  };
}
