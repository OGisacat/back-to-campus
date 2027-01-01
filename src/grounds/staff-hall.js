// The low building and closed gate form one street frontage. Use the
// photographed roofline and alumni recollections for the proportions.
// The interior, including the stair position, is illustrative.
import { half, PI, labelTexture, liveSurface } from '../engine/kit.js';
import { kunming } from '../shared/campus-time.js';

export const HALL = Object.freeze({ x: 49, z: -60.4, w: 21.6, d: 12, upper: 4.36, roof: 8.02,
  foot: -2.085, head: -8.88, stairZ: 4.438, stairWidth: 1.774 });
export const insideHall = (x, z) => Math.abs(x - HALL.x) < HALL.w / 2 && Math.abs(z - HALL.z) < HALL.d / 2;

export function staffHall(k) {
  const { box, wall, deck, ground, mat, board, local, contact, pole } = k;
  const { x, z, w, d } = HALL;
  const cream = 0xe8decb,
    trim = 0xe0d7c6,
    plaster = 0xcec3ae,
    tile = 0xcbd1c6,
    stone = 0x837e75,
    metal = 0x738084,
    silver = 0xc2c8c2,
    dark = 0x324643,
    steel = 0x929a9b;
  const beam = (x, y, z, w, h, d, c, m = mat.base) => box(x, y, z, w, h, d, c, m, false);
  const sign = (s, x, y, z, w, h, ink, bg) =>
    board(
      x,
      y,
      z,
      w,
      h,
      labelTexture(s, {
        w: 768,
        h: 144,
        ink,
        bg,
        brush: false,
        size: 100,
        margin: 0.085,
      }),
    );
  local(x, 0, z, 0, () => {
    k.layout.push(k.footprint(0, 0, w, d));
    ground(0, 0, w, d, 0xd6cfbf, 0.055, mat.tile);
    deck(0, 0, w, d, 0.055);
    const { upper, roof, foot, head, stairZ, stairWidth } = HALL;
    const height = roof - upper, halfWidth = w/2, halfDepth = d/2;
    // The slab has a real cut-out along the south wall. A single slab
    // through the entire stair would trap a walker halfway up the flight.
    function slab(left, right, back, front) {
      const a=(left+right)/2, b=(front+back)/2;
      box(a, upper-.102, b, right-left,.204,front-back,cream,mat.facade);
      box(a, upper-.013, b, right-left,.026,front-back,0xdad6ca,mat.tile,false);
      deck(a,b,right-left,front-back,upper);
    }
    const inside=stairZ-stairWidth/2, outside=stairZ+stairWidth/2;
    slab(-halfWidth, halfWidth, -halfDepth, inside);
    slab(-halfWidth, head, inside, halfDepth);
    slab(foot, halfWidth, inside, halfDepth);
    slab(head, foot, outside, halfDepth);
    const span=foot-head, mid=(foot+head)/2, count=25, tread=span/count;
    local(mid,0,stairZ,-half,()=>k.ramp(0,-span/2,span/2,stairWidth,.055,upper));
    for (let i=0;i<count;i++) {
      const x=foot-tread*(i+.5), top=.055+(i+1)*(upper-.055)/count;
      // The visible stair is masonry, not an open flight. The ramp
      // carries the walker, while the solid risers block lower entries
      // from the high end without introducing bumps on the walking plane.
      if(i>0)wall(x,stairZ,tread+.002,stairWidth,0,top-(upper-.055)/count-.024).pad=.018;
      box(x,top/2,stairZ,tread+.002,top,stairWidth,0xc4bcad,mat.granite,false);
      box(x+.009,top-.021,stairZ,tread+.021,.04,stairWidth+.018,cream,mat.granite,false);
      beam(x+tread*.32,top+.004,stairZ,.025,.008,stairWidth-.08,stone);
      for (const z of [inside,outside]) {
        if(i%2===0) pole(x,top+.398,z,.021,.98,metal);
        wall(x,z,tread,.063,.03,top).pad=.07;
        k.railing(x,z,tread,.057,top-.02,top+.954).pad=.112;
      }
    }
    for(const z of [inside,outside]) {
      for(const h of [.39,.95])
        k.stick([foot,.055+h,z],[head,upper+h,z],h>.5?.036:.017,metal,false);
      // The guard continues around the stair opening upstairs.
      k.railing(mid,z,span,.096,upper-.01,upper+1.064).pad=.104;
      for(let j=0;j<=16;j++) pole(head+j*span/16,upper+.522,z,.019,1.05,metal,7);
      for(const h of [.22,.548,1.052]) beam(mid,upper+h,z,span,.044,.062,h>1?0x744e38:metal);
    }
    k.railing(foot,stairZ,.094,stairWidth,upper-.01,upper+1.066).pad=.104;
    for(let j=0;j<=4;j++) pole(foot,upper+.522,inside+j*stairWidth/4,.019,1.05,metal,7);
    for(const h of [.22,.548,1.052]) beam(foot,upper+h,stairZ,.062,.044,stairWidth,h>1?0x744e38:metal);
    // Warm plaster, recessed window bands and a shallow flat roof.
    function upperWall(length, bays) {
      const unit=length/bays, sill=1.047, top=2.715;
      wall(0,0,length,.263,upper,roof);
      box(0,upper+sill/2,0,length,sill,.276,0xe1d9c6,mat.facade);
      box(0,roof-(height-top)/2,0,length,height-top,.276,cream,mat.facade);
      for (const [y,h,t,c] of [[-.159,.31,.093,trim],[.062,.146,.201,cream],[sill,.079,.147,0xece7db],
          [top+.076,.126,.129,trim],[height-.106,.195,.279,cream]]) {
        box(0,upper+y,.134,length+.3,h,t,c,mat.facade,false);
      }
      for(let j=0;j<bays;j++) {
        const a=unit*(j+.5)-length/2;
        const width=unit-.624, mid=upper+(top+sill)/2;
        for (const s of [-1,1]) {
          box(a+s*(unit-.312)/2,mid,0,.312,top-sill,.275,cream,mat.facade);
          beam(a+s*width/2,mid,.052,.079,top-sill,.162,silver);
        }
        k.put('plane',a,mid,.026,width,top-sill,1,0xe4edef,mat.sash,0,false,true);
        for (const h of [sill+.033,top-.437,top-.03]) beam(a,upper+h,.065,width,.052,.138,trim);
        for (let n=-1;n<=1;n++) beam(a+n*width/4,mid,.071,.059,top-sill,.123,trim);
        box(a,upper+sill-.015,.061,width+.215,.09,.483,0xf2ecdd,mat.granite,false);
      }
    }
    for (const s of [-1,1]){
      local(0,0,s*(halfDepth-.13),s>0?0:PI,()=>upperWall(w,6));
      local(s*(halfWidth-.13),0,0,s*half,()=>upperWall(d,3));
    }
    box(0,roof+.021,0,w+.72,.238,d+.72,trim,mat.facade);
    box(0,roof+.191,0,w+.873,.112,d+.873,cream,mat.facade);
    box(0,roof+.264,0,w-.22,.06,d-.22,0xaaa79c,mat.granite);
    wall(0,0,w+.873,d+.873,roof-.1,roof+.287);
    for(const s of [-1,1]) {
      for(const [a,b,W,D] of [[0,s*(halfDepth-.105),w,.215],[s*(halfWidth-.105),0,.215,d]]){
        box(a,roof+.475,b,W,.481,D,0xd8d0bf,mat.facade);
        box(a,roof+.729,b,W+.101,.087,D+.101,cream,mat.granite);
        wall(a,b,W,D,roof+.216,roof+.78).pad=.09;
      }
    }
    // Paired transoms above tall screened openings. The eye-level glazing
    // is open between bars, so you can see the dining tables from the lane.
    function bay(mid, span, closed = false) {
      local(mid, 0, 0, 0, () => {
        box(0, 0.49, 0, span, 0.98, 0.24, 0xa7a79e, mat.gray);
        box(0, 0.19, 0.042, span, 0.38, 0.25, stone, mat.gray);
        beam(0, 0.57, -0.127, span, 0.95, 0.034, tile, mat.tile);
        box(0, 3.723, 0, span, 0.997, 0.245, plaster, mat.facade);
        box(0, 2.09, 0, 0.36, 4.2, 0.42, trim, mat.facade);
        for (const s of [-1, 1]) {
          const a = s * span * 0.25,
            W = span * 0.5 - 0.28;
          box(a, 1.0, 0, W + 0.19, 0.108, 0.54, cream);
          beam(a, 2.98, 0, W, 0.48, 0.057, 0xb6ced0, mat.glass);
          if (closed) beam(a, 1.88, 0, W, 1.73, 0.062, 0x87999a, mat.glass);
          for (const y of [1.06, 2.72, 3.2]) beam(a, y, 0, W, 0.063, 0.15, silver);
          for (let j = -1; j <= 1; j++) beam(a + j * W * 0.49, 2.13, 0, 0.07, 2.23, 0.132, silver);
          for (let j = 1; j < 8; j++) beam(a + W * (j / 8 - 0.5), 1.915, 0.119, 0.021, 1.68, 0.026, metal);
          beam(a, 1.55, 0.125, W, 0.024, 0.028, metal);
        }
        for (const s of [-1, 1]) box(s * (span / 2 - 0.102), 2.11, 0, 0.203, 4.2, 0.35, trim, mat.facade);
        wall(0, 0, span, 0.38, 0, 4.23);
      });
    }
    for (const side of [-1, 1]) {
      local(side * (w / 2 - 0.133), 0, 0, side * half, () => {
        for (const j of [-3, 3]) bay(j, 6, j * side > 0);
      });
      local(0, 0, d / 2 - 0.128, 0, () => bay(side * 6.59, 8.42));
    }
    local(0, 0, -d / 2 + 0.128, PI, () => {
      for (const a of [-7.2, 0, 7.2]) bay(a, 7.2, true);
    });
    // A shallow entrance canopy and two open aluminium door leaves.
    box(0, 3.92, 5.87, 4.87, 0.58, 0.29, plaster, mat.facade);
    beam(0, 3.27, 5.87, 4.8, 0.76, 0.093, 0xc0d5cf, mat.glass);
    for (const a of [-2.32, -1.24, 0, 1.24, 2.32]) beam(a, 3.248, 5.87, 0.06, 0.85, 0.16, silver);
    beam(0, 2.88, 5.87, 4.9, 0.094, 0.21, silver);
    wall(0, 5.87, 4.83, 0.26, 2.81, 4.24);
    ground(0, 6.95, 5.84, 2.134, 0xbfb5a2, 0.047, mat.granite);
    deck(0, 6.95, 5.84, 2.134, 0.047);
    for (const side of [-1, 1]) {
      box(side * 2.32, 1.58, 5.87, 0.32, 3.16, 0.54, stone, mat.gray);
      box(side * 1.86, 1.46, 5.87, 0.72, 2.87, 0.128, 0xb4c6c7, mat.glass);
      for (const y of [0.18, 1.01, 2.74]) beam(side * 1.86, y, 5.87, 0.72, 0.084, 0.166, silver);
      wall(side * 1.98, 5.87, 1.065, 0.5, 0, 3.24);
      local(side * 1.495, 0, 5.93, side * half, () => {
        const a = -side * 0.731;
        beam(a, 1.46, 0, 1.453, 2.79, 0.083, 0x90a8a9, mat.glass);
        for (const y of [0.112, 0.882, 2.794]) beam(a, y, 0, 1.498, 0.093, 0.141, silver);
        for (const offset of [-0.728, 0.728]) beam(a + offset, 1.455, 0, 0.075, 2.82, 0.146, silver);
        beam(a, 0.527, 0, 1.417, 0.69, 0.133, 0xafb7b6);
        for (const dz of [-0.123, 0.123]) beam(a - side * 0.56, 1.247, dz, 0.035, 0.52, 0.043, cream);
        wall(a, 0, 1.53, 0.22, 0, 2.84);
      });
      box(side * 2.55, 1.544, 7.493, 0.286, 3.07, 0.286, 0xc9c0ad, mat.granite);
      box(side * 2.55, 0.315, 7.493, 0.399, 0.62, 0.399, stone, mat.gray);
      wall(side * 2.55, 7.493, 0.4, 0.4, 0, 3.1);
      for (const a of [-10.43, 10.43]) {
        pole(a, 2.16, side * 6.19, 0.062, 4.32, metal);
        for (const y of [0.52, 2.16, 3.99]) pole(a, y, side * 6.19, 0.081, 0.061, silver);
      }
    }
    box(0, 3.177, 6.957, 6.77, 0.221, 2.52, cream, mat.facade);
    box(0, 3.377, 8.17, 6.85, 0.273, 0.157, trim, mat.granite);
    box(0, 3.486, 8.142, 6.98, .079, .29, cream, mat.granite);
    wall(0, 6.96, 7.18, 2.71, 3.045, 3.516);
    // The kitchen is behind a continuous counter. A broad central aisle
    // leads straight here and both side aisles clear the seated diners.
    box(0, 0.554, -3.39, 21.24, 1.0, 0.65, 0xb6c8be, mat.tile);
    box(0, 1.096, -3.255, 21.25, 0.114, 1.046, steel, mat.granite);
    box(0, 3.391, -3.49, 21.25, 1.68, 0.173, cream, mat.facade);
    beam(0, 2.586, -3.299, 21.274, 0.116, 0.5, metal);
    wall(0, -3.39, 21.37, 1.3, 0, 4.15);
    for (let i = -3; i <= 3; i++) {
      const a = i * 2.966;
      for (const side of [-1, 1]) beam(a + 1.462 * side, 1.877, -3.358, 0.063, 1.46, 0.119, silver);
      sign(
        ['餐具回收', '米饭', '热菜', '素菜', '小炒', '汤品', '餐具'][i + 3],
        a,
        2.983,
        -3.389,
        2.54,
        0.541,
        '#fdf1d5',
        '#2b5a51',
      );
      beam(a, 1.985, -3.337, 2.93, 0.058, 0.142, metal);
      beam(a, 1.195, -4.89, 2.821, 0.16, 1.255, silver);
      for (const side of [-1, 1]) {
        if (Math.abs(i) === 3) {
          for (let j = 0; j < 8; j++) {
            beam(a + side * 0.471, 1.174 + j * 0.032, -3.12, 0.62, 0.024, 0.454, j % 2 ? silver : steel);
          }
          continue;
        }
        beam(a + side * 0.493, 1.24, -3.374, 0.797, 0.171, 0.467, steel);
        beam(a + side * 0.493, 1.334, -3.374, 0.848, 0.044, 0.506, silver);
        beam(a + side * 0.493, 1.36, -3.374, 0.73, 0.017, 0.401, 0x667471);
        beam(a + side * 0.493, 1.382, -3.374, 0.677, 0.035, 0.365, silver);
        beam(a + side * 0.493, 1.412, -3.374, 0.14, 0.046, 0.026, metal);
      }
      // Trays, metal bowls and a lower rail break up the serving ledge.
      beam(a, 1.092, -2.719, 2.979, 0.074, 0.036, silver);
      for (const s of [-1, 1]) {
        if (i === -2 || i === 2) {
          for (let j = 0; j < 6; j++)
            pole(a + s * 0.244, 1.19 + 0.032 * j, -2.926, 0.141, 0.044, j % 2 ? steel : silver, 12);
        }
        beam(a + s * 1.012, 1.58, -4.98, 0.762, 0.661, 0.598, steel);
        beam(a + s * 1.012, 1.935, -4.98, 0.78, 0.068, 0.615, silver);
      }
    }
    // A clock above the centre window follows the same local time as the gate.
    const face = liveSurface(256, 256);
    let minute = -1;
    k.refreshHall = (now) => {
      const bucket = Math.floor(now / 60000);
      if (bucket === minute) return;
      minute = bucket;
      const t = kunming(now);
      const g = face.image.getContext('2d');
      g.save();
      g.translate(128, 128);
      for (const [r, c] of [
        [127, '#283a37'],
        [117, '#fff7e2'],
      ]) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(0, 0, r, 0, 2 * PI);
        g.fill();
      }
      g.fillStyle = '#3f3931';
      for (let j = 0; j < 12; j++) {
        g.fillRect(-4, -108, 8, 19);
        g.rotate(PI / 6);
      }
      for (const [turn, length, breadth] of [
        [(t.hour + t.minute / 60) / 12, 65, 13],
        [t.minute / 60, 93, 8],
      ]) {
        g.save();
        g.rotate(turn * PI * 2);
        g.fillRect(-breadth / 2, -length, breadth, length + 13);
        g.restore();
      }
      g.fillStyle = '#ae4b32';
      g.beginPath();
      g.arc(0, 0, 8, 0, 2 * PI);
      g.fill();
      g.restore();
      face.needsUpdate = true;
    };
    k.refreshHall(Date.now());
    board(0, 3.703, -3.38, 0.742, 0.742, face);
    function table(a, b) {
      contact(a, b, 2.12, 2.1, 0.061);
      beam(a, 0.818, b, 1.634, 0.067, 0.791, 0x537c6d);
      beam(a, 0.774, b, 1.654, 0.041, 0.805, 0x9ca9a4);
      for (const s of [-1, 1]) {
        beam(a + s * 0.578, 0.465, b, 0.048, 0.62, 0.055, metal);
        beam(a + s * 0.578, 0.158, b, 0.054, 0.061, 1.43, metal);
        beam(a, 0.519, b + s * 0.678, 1.575, 0.069, 0.326, 0x935b36);
        for (const end of [-1, 1]) beam(a + s * 0.578, 0.279, b + end * 0.676, 0.054, 0.44, 0.052, metal);
      }
      wall(a, b, 1.68, 1.715, 0.04, 0.835);
    }
    for (const s of [-1, 1])
      for (const a of [2.882, 5.766, 8.65]) {
        for (const b of [0.07, 3.376]) if (s>0 || b<1) table(a * s, b);
      }
    for (const a of [-8.32, -4.16, 0, 4.16, 8.32]) {
      const length=a<0 ? 9.16 : 11.69;
      beam(a, 4.051, (length-11.69)/2, 0.241, 0.271, length, trim);
      for (const b of (a<0?[-1.04]:[-1.04, 3.413])) {
        beam(a, 3.822, b, 1.686, 0.102, 0.313, metal);
        beam(a, 3.761, b, 1.555, 0.043, 0.252, 0xfff8d8);
      }
    }
    local(0,upper-.055,0,0,()=>{
      for (const a of [-7.13,-3.77,1.87,5.23,8.59]) {
        for(const b of [-3.264,.42])table(a,b);
        for(const b of [-2.87,1.913]){
          beam(a,height-.153,b,1.642,.085,.327,metal);
          beam(a,height-.208,b,1.525,.036,.257,0xfff9d8);
        }
      }
    });
  });
}
