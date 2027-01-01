import * as T from 'three';
import {
  GARAGE as g,
  MIN_HALL as hall, MIN_FIRST as core, MIN_ATRIUM,
  WEST_STORE as west, WEST_BIKES as route, WEST_MOUTH as inlet, westCycleAisle, westMotorAisle,
  MIN_RISE, minBase,
  LOW,
  MIN_SECOND as two,
  garageJoin as join,
} from '../grounds/terrain.js';
import { surface, PI, half, labelTexture, seededLayout } from '../engine/kit.js';

// Both floors are drawn at once. The north wing slab is cut out here in
// teaching.js; the open stair and each of the two ramps are real geometry.
const cream = 0xe4deca,
  iron = 0x824339,
  tin = 0xafb4aa,
  amber = 0xdec68b;
const green = 0x357165,
  blue = 0x466681;
const lower = g.lower,
  upper = g.upper;
const entry = (x) => [x - g.lane / 2, x + g.lane / 2];
const [ul, ur] = entry(g.cycleX),
  [dl, dr] = entry(g.motorX);
const rampLen = g.door - g.lip;
const parkingSigns = new Map();
function parkingSign(text, motor, arrow, third) {
  const key = [text, motor, arrow, !!third].join('/');
  if (parkingSigns.has(key)) return parkingSigns.get(key);
  const map = surface(960, 196, (c, w, h) => {
    c.fillStyle = motor ? '#294f68' : '#215a4f';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d7d9bf';
    c.lineWidth = 4;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.strokeStyle = '#faf9dd';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = 7;
    function line(...q) {
      c.beginPath();
      c.moveTo(...q[0]);
      for (let t of q.slice(1)) c.lineTo(...t);
      c.stroke();
    }
    if (!third) {
      for (let x of [65, 172]) {
        c.beginPath();
        c.arc(x, 119, 30, 0, PI * 2);
        c.stroke();
      }
      if (motor) {
        line([41, 95], [55, 79], [91, 79], [107, 111], [129, 111], [152, 62], [173, 117]);
        line([139, 49], [155, 49], [158, 59]);
        line([59, 68], [97, 68]);
        line([47, 93], [84, 92]);
      } else {
        line([65, 119], [100, 80], [119, 120], [65, 119]);
        line([119, 120], [151, 73], [100, 80], [93, 58]);
        line([82, 58], [108, 58]);
        line([172, 119], [147, 54], [166, 54]);
      }
    }
    c.fillStyle = '#fff8dc';
    c.font = '600 93px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, third ? 408 : 515, 104, third ? 750 : 548);
    c.save();
    c.translate(862, 99);
    c.rotate(arrow);
    c.lineWidth = 12;
    line([0, 52], [0, -52]);
    line([-40, -10], [0, -52], [40, -10]);
    c.restore();
  });
  const sign = new T.MeshBasicMaterial({ map });
  parkingSigns.set(key, sign);
  return sign;
}
export function splitParking(k, bike) {
  const { box, ground, local, pole, board, wall, stick, contact, deck, put, mat } = k;
  const light = new T.MeshBasicMaterial({ color: 0xfffbe3 });
  const stone = mat.granite;
  const eaves = (y) => (y === upper ? minBase + 3.58 : upper - 0.304);
  const dry = (a, b, z0, z1, y, color) => ground((a + b) / 2, (z0 + z1) / 2, b - a, z1 - z0, color, y, stone);
  // Only the common ramp mouth reaches pavement level. The rest of
  // the frontage is a retained, raised bicycle deck behind the arches.
  dry(ur, dl, g.lip, g.door, g.court, 0xcfc9bb);
  dry(g.l, g.r, g.back, g.lip, lower, 0xa8a595);
  // The slab wraps around stair 2. Leave the complete flight and its
  // intermediate landing open, with a solid landing at the entrance.
  const westWall=two.x-two.width/2, eastWall=two.x+two.width/2;
  dry(join.left,g.r,g.lip,g.door,lower,0xa8a595);
  function slab(a, b, z0, z1) {
    if (b <= a || z1 <= z0) return;
    const x = (a + b) / 2,
      z = (z0 + z1) / 2,
      w = b - a,
      d = z1 - z0;
    box(x, upper - 0.10225, z, w, 0.2045, d, 0xc2bdaa, stone);
    box(x, upper - 0.216, z, w, 0.023, d, 0xe6ded2, mat.base, false);
    deck(x, z, w, d, upper);
  }
  slab(g.l,westWall,g.back,g.lip);
  slab(dr,westWall,g.lip,g.door);
  slab(westWall,eastWall,g.back,two.lip-two.length);
  slab(westWall,eastWall,two.lip,g.door);
  slab(eastWall,g.r,g.back,g.door);
  function masonry(x0, x1, z0, z1, a, b, tone) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      w = x1 - x0,
      d = z1 - z0;
    box(x, (a + b) / 2, z, w, b - a, d, tone, mat.facade, false);
    wall(x, z, w, d, a, b);
  }
  // Opaque foundation walls, with a band at handlebar height and high windows
  // opening to the lane behind the building.
  const width = g.r - g.l,
    center = (g.r + g.l) / 2;
  masonry(g.l, g.r, g.back - 0.047, g.back + 0.118, lower - 0.102, upper + 0.884, 0xd3cfbf);
  for (const x of [g.r]) {
    masonry(x - 0.065, x + 0.065, g.back, g.lip, lower - 0.12, upper + 0.932, 0xb3ad9e);
    const s = -1;
    for (let z=g.back+.46; z<g.lip; z+=.765)
      pole(x + s * 0.03, upper + 1.421, z, 0.022, 1.047, tin, 7);
    box(x, upper + 1.896, (g.back + g.lip) / 2, 0.055, 0.055, g.lip - g.back, iron);
    k.railing(x, (g.back + g.lip) / 2, 0.082, g.lip - g.back, upper + 0.877, upper + 1.926);
  }
  for (const y of [lower, upper]) {
    const motor = y === lower,
      tone = motor ? blue : green;
    const u = g.back + 0.136;
    box(center, y + 0.536, u, width - 0.131, 1.055, 0.042, motor ? 0x889b9e : 0x759389, mat.tile, false);
    box(center, y + 0.95, u + 0.034, width - 0.095, 0.217, 0.069, tone, mat.base, false);
    box(center, y + 0.068, u + 0.048, width, 0.135, 0.059, 0x615d55, mat.base, false);
    if (!motor) {
      // upper parapet slots
      for (let i = 0; i < 65; i++)
        box(g.l + 0.273 + (i * (width - 0.546)) / 64, y + 1.354, u, 0.034, 0.781, 0.036, iron, mat.base, false);
      box(center, y + 1.771, u, width, 0.065, 0.071, iron);
      k.railing(center, u, width, 0.078, y + 0.758, y + 1.8);
    } else {
      for (let j = 0; j < 8; j++) {
        const x = g.l + 1.956 + j * 3.526;
        box(x, y + 1.951, u + 0.035, 2.589, 0.48, 0.043, 0x575f5c, mat.base, false);
        for (let a = 0; a < 5; a++)
          box(x, y + 1.766 + 0.088 * a, u + 0.069, 2.614, 0.052, 0.052, 0xb8bbb2, mat.base, false);
      }
    }
  }
  // A retaining wall on the lower deck stops at the motor ramp; the upper
  // parapet instead stops at the bicycle ramp.
  for (const [a, b] of [
    [ul, dl],
    [dr, join.left],
    [eastWall, g.r],
  ]) {
    masonry(a, b, g.lip - 0.05, g.lip + 0.136, lower - 0.091, upper - 0.241, 0xc2beae);
    box((a + b) / 2, lower + 0.611, g.lip - 0.061, b - a, 1.17, 0.067, 0x8d9d9c, mat.tile);
    box((a + b) / 2, lower + 1.088, g.lip - 0.109, b - a, 0.181, 0.051, blue);
  }
  function guard(a, b, z, y) {
    const count = Math.ceil((b - a) / 1.83);
    for (let i = 0; i <= count; i++) {
      const x = a + ((b - a) * i) / count;
      pole(x, y + 0.526, z, 0.039, 1.019, iron, 8);
      box(x, y + 0.049, z, 0.13, 0.084, 0.144, 0x877a69);
    }
    for (const h of [0.168, 0.585, 1.021]) box((a + b) / 2, y + h, z, b - a, 0.052, 0.056, iron);
    k.railing((a + b) / 2, z, b - a, 0.088, y - 0.018, y + 1.06);
  }
  seededLayout(9553, () => westStore(k, bike));
  guard(ur, dr, g.lip - 0.066, upper);
  masonry(ur,dl,g.lip,g.lip+.158,lower,upper-.135,0xb9b19a);
  masonry(dr,dr+.102,g.lip,g.door,lower,upper-.2275,0xb1aaa1);
  k.railing(dr+.068,(g.lip+g.door)/2,.135,rampLen,lower,upper+1.029, upper).pad=.085;

  // Carry the same low stone sill and brown rail past the old outside
  // doorway. The latch side of both stair doors is inside this barrier.
  masonry(dr,g.r,g.door-.292,g.door-.088,lower-.047,upper+.038,0xada997);
  box((dr+g.r)/2,upper-.103,g.door-.153,g.r-dr,.255,.381,0xaaa6a0,mat.gray);
  box((dr+g.r)/2,upper+.013,g.door-.184,g.r-dr,.07,.386,0xd5d4bf,mat.granite);
  guard(dr,g.r,g.door-.184,upper+.034);
  for(let i=1;i<=(g.r-dr)/.571;i++)box(dr+i*.571,LOW+.476,g.door-.072,.012,.803,.018,0x817e75,mat.base,false);
  masonry(g.r-.069,g.r+.069,g.lip,g.door,lower,upper+1.11,0xa09c95);
  // On both decks, the aisle turns alongside the same stair enclosure.
  const widthRack=join.left-dr;
  wall((dr+join.left)/2,(g.door+g.lip)/2,widthRack,rampLen,lower-.09,upper+1.36).pad=.16;
  for(const [j,z]of [g.door-1.389,g.door-3.983,g.door-6.79].entries()){
    for(let i=0;i<Math.floor(widthRack/.86);i++){
      const x=dr+.5+i*.86;
      bike(x,z,(j%2?-half:half)+Math.sin(i*4.36)*.087,upper);
    }
  }
  for(const y of [upper,lower]){
    for(const z of [g.stairZ,g.lip+1.02,join.lobby,join.lobby+1.55])
      box(join.laneX,y+.008,z,.047,.01,.96,0xe2d5b1,mat.base,false);
    box((join.laneX+two.x)/2,y+.009,join.lobby,two.x-join.laneX,.012,.048,0xe2d5b1,mat.base,false);
    local(join.divider-.045,y+1.975,two.lip+.136,-half,()=>{
      box(0,0,0,1.937,.415,.083,0xe0dbcf,mat.base,false);
      board(0,0,.054,1.839,.335,parkingSign('2 号楼梯',y===lower,-half,true));
    });
    if(y===lower) for(const [x,z] of [[join.laneX,two.lip-1.08],[two.x,join.lobby]]) {
      box(x,upper-.274,z,1.303,.074,.22,0xc5bfb0,mat.base,false);
      box(x,upper-.321,z,1.17,.027,.116,0xfff6d0,light,false);
    }
  }
  masonry(join.divider,g.r,two.lip-two.length-.054,two.lip-two.length+.054,lower-.16,minBase+3.655,0xc5c3b9);
  masonry(eastWall,g.r,two.lip-two.length,two.lip+two.front,lower-.075,minBase+3.685,0xb4b3ab);
  // The lower landing ends at the retaining wall below the court windows.
  masonry(eastWall,g.r,two.lip+two.front,g.door-.25,lower-.051,upper-.17,0xb4b3ab);
  // The motor ramp already has a full-length 102 mm side lining.
  // Start the fill behind it so its face cannot flicker through the rail.
  masonry(dr+.102,join.left,g.lip+.125,g.door-.283,lower-.05,upper-.2275,0xbfbcb2);
  for (const [x,s] of [[join.left,1],[eastWall,-1]]) {
    box(x+s*.028,lower+.957,(g.lip+g.door)/2,.067,.179,rampLen-.6,blue,mat.base,false);
  }
  for (let i=0;i<4;i++) bike(eastWall+1.081+i*.956,g.door-1.467,-half,upper);
  wall((eastWall+g.r)/2,g.door-1.467,g.r-eastWall-.31,1.831,upper,upper+1.39).pad=.152;
  // Handrail returns, poured curbs, slope grooves and labelled fixed signs.
  function sign(x, y, z, w, h, label, motor, arrow, rot = 0, plain = false) {
    local(x, y, z, rot, () => {
      box(0, 0, 0, w + 0.082, h + 0.062, 0.068, 0x676650, mat.base, false);
      board(0, 0, 0.041, w, h, parkingSign(label, motor, arrow, plain));
      for (let s of [-1, 1])
        box(s * w * 0.36, h * 0.52 + 0.144, 0, 0.022, 0.329, 0.023, 0x535550, mat.base, false);
    });
  }
  // Both entrances have one broad opening and identical ramp widths,
  // rise, grooves, kerbs, railings and sign positions. The west entrance
  // uses the same geometry rotated into the middle bay.
  function pairedGrades(western) {
    // The space between two sets of rails is a curb, never a third lane.
    const middle=(ur+dl)/2,centreZ=(g.lip+g.door)/2;
    wall(middle,centreZ,dl-ur-.064,rampLen-.286,g.lower,g.upper+1.069).pad=.158;
    box(middle,g.court+.063,centreZ,dl-ur-.062,.142,rampLen-.086,0xaca699,stone);
    box(middle,g.court+.146,centreZ,dl-ur-.026,.045,rampLen-.053,0xdad0b7,stone);
    for(const h of [.309,.677,1.025])
      box(middle,g.court+h,g.door-.08,dl-ur,.042,.044,iron);
    for (const motor of [false, true]) {
      const x = motor ? g.motorX : g.cycleX,
        y1 = motor ? lower : upper,
        dy = y1 - g.court;
      const L = Math.hypot(rampLen, dy),
        pitch = Math.atan2(dy, rampLen);
      const cy = (y1 + g.court) / 2,
        z = (g.door + g.lip) / 2;
      const ramp = (dx, y, w, h, color, material = stone) =>
        put('box', x + dx, cy + y, z, w, h, L + 0.014, color, material, [pitch, 0, 0], false);
      ramp(0, -0.077, g.lane, 0.155, 0x98998c);
      for (const s of [-1, 1]) {
        const edge = g.lane * 0.5 * s;
        ramp(s * (g.lane * 0.5 - 0.238), 0.011, 0.071, 0.007, 0xddc47c, mat.base);
        ramp(edge, 0.059, 0.148, 0.142, 0xb6b49e);
        const xx = x + edge;
        const n = 24;
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) / n,
            ht = g.court + dy * t;
          const bottom = Math.min(g.court, ht) - 0.076;
          const top = Math.max(g.court, ht);
          box(
            xx,
            (bottom + top) / 2,
            g.door - rampLen * t,
            0.188,
            top - bottom + 0.078,
            rampLen / n + 0.004,
            0xb1a997,
            mat.gray,
            false,
          );
        }
        for (let j = 0; j <= 6; j++) {
          const t = j / 6,
            ht = g.court + dy * t;
          const base = motor ? g.court : ht;
          pole(xx, base + 0.531, g.door - rampLen * t, 0.041, 1.032, iron, 9);
          pole(xx, base + 0.101, g.door - rampLen * t, 0.062, 0.122, 0x847462, 9);
        }
        for (const h of [0.197, 0.554, 1.014]) {
          const y = g.court + h;
          stick([xx, y, g.door], [xx, motor ? y : y1 + h, g.lip], h > 0.86 ? 0.048 : 0.029, iron, false);
        }
        if (motor) {
          const actual = xx - s * 0.126;
          stick([actual, g.court + 0.875, g.door], [actual, y1 + 0.875, g.lip], 0.042, iron, false);
          for (let j = 0; j <= 6; j++) {
            const t = j / 6;
            stick(
              [xx, g.court + dy * t + 0.87, g.door - rampLen * t],
              [actual, g.court + dy * t + 0.87, g.door - rampLen * t],
              0.027,
              iron,
              false,
            );
          }
        }
        k.railing(xx, z, 0.133, rampLen - 0.044, Math.min(lower, g.court) - 0.031, Math.max(y1, g.court) + 1.06);
      }
      for (let j = 0; j < 38; j++) {
        const t = (j + 0.5) / 38;
        box(
          x,
          g.court + dy * t + 0.009,
          g.door - rampLen * t,
          g.lane - 0.484,
          0.012,
          0.024,
          0x595e58,
          mat.base,
          false,
        );
      }
      const near = g.door - 0.118;
      sign(x, minBase + 2.71, near, 2.374, 0.491, motor ? '下层  电动车' : '上层  自行车', motor, motor ? PI : 0);
      if(!western) sign(
        x,
        y1 + (motor ? 1.956 : 1.858),
        g.back + 0.267,
        2.856,
        0.592,
        motor ? '下层  电动车' : '上层  自行车',
        motor,
        half,
      );
      for (let j = 0; j < 14; j++)
        box(x + (j - 6.5) * 0.152, y1 + 0.009, g.lip - 0.138, 0.084, 0.014, 0.128, amber, mat.base, false);
    }
  }
  pairedGrades(false);
  local(inlet.door,0,inlet.z,half,()=>local(-(g.cycleX+g.motorX)/2,0,-g.door,0,()=>{
    pairedGrades(true);
    guard(ur,dr,g.lip-.062,upper);
    masonry(ul,dl,g.lip-.043,g.lip+.126,lower-.06,upper-.204,0xafafa4);
    masonry(ur+.026,dl-.026,g.lip+.13,g.door-.04,lower-.056,g.court-.015,0xb7b4ad);
    dry(ur,dl,g.lip,g.door,g.court,0xcfc9bb);
    for (const x of [ul-.076,dr+.076]){
      masonry(x-.084,x+.084,g.lip,g.door,lower-.053,upper+.064,0x9fa6a1);
      box(x,upper+.046,(g.lip+g.door)/2,.196,.081,rampLen,0xebe3cb,stone);
      for(const y of [.256,.613,1.014])
        box(x,upper+y,(g.lip+g.door)/2,.05,.048,rampLen,iron);
      for(let i=0;i<=6;i++)box(x,upper+.516,g.lip+rampLen*i/6,.054,1.041,.053,iron);
    }
  }));
  // Perimeter support piers continue to the lower storey. The inside row
  // clears both entries and lets the visitor see along the central aisle.
  for (const x of [-41.15, -35.56, -30.217, -26.53, -22.963, join.left, join.divider, g.r]) {
    for (const z of [g.back + 0.36, g.lip - 0.301]) {
      box(x, (lower + minBase + 3.69) / 2, z, 0.313, minBase + 3.69 - lower, 0.376, 0xaeaaa1, mat.gray);
      wall(x, z, 0.337, 0.369, lower - 0.03, minBase + 3.692);
      for (const y of [lower, upper]) {
        box(x, y + 0.27, z, 0.344, 0.517, 0.43, 0x716d68, stone);
        box(x, y + 0.943, z, 0.327, 0.147, 0.421, y === upper ? green : blue, mat.base, false);
      }
    }
  }
  // One rear row per deck. Keep a straight aisle to the west bays
  // and the side passage at stair 2 clear of parked vehicles.
  for (const motor of [false, true]) {
    const y = motor ? lower : upper,
      spacing = motor ? 1.047 : 0.839;
    {
      const z = g.back+1.18;
      for (let i = 0; i < (join.left + 41.2) / spacing; i++) {
        const x = -42.122 + i * spacing;
        for (const s of [-1, 1])
          box(x + s * spacing * 0.485, y + 0.008, z, 0.031, 0.012, 1.911, 0xe4d7ae, mat.base, false);
        const occupied = (i + (motor ? 0 : 1)) % 8 !== 5;
        if (!occupied) continue;
        bike(x, z, -half + 0.063 * Math.sin(i * 5.13), y, motor);
        wall(x, z, spacing * 0.79, 1.801, y + 0.002, y + (motor ? 1.347 : 1.254));
        if (!motor) {
          for (let s of [-1, 1]) {
            const z1 = z - .624;
            pole(x + s * 0.086, y + 0.262, z1, 0.018, 0.504, tin, 7);
            stick(
              [x + s * 0.086, y + 0.501, z1],
              [x + s * 0.086, y + 0.153, z],
              0.018,
              tin,
              false,
              mat.base,
              false,
            );
          }
        }
      }
    }
    const stripeStart = g.l + .858, stripeEnd = join.divider - .095;
    for (const z of [g.stairZ-.846,g.stairZ+.846])
      box((stripeStart+stripeEnd)/2, y+.009, z, stripeEnd-stripeStart, .015, .05, 0xe0c990, mat.base, false);
    for (let j = 0; -40.404 + 2.453*j < join.laneX-.56; j++)
      box(-40.404 + 2.453 * j, y + 0.011, g.stairZ, 0.891, 0.017, 0.027, 0xe1dcc7, mat.base, false);
    const lightY = eaves(y);
    for (let i = 0; -40.223+2.849*i < join.divider-.712; i++) {
      const x = -40.223 + 2.849 * i;
      box(x, lightY + 0.068, g.stairZ, 1.42, 0.094, 0.22, 0xaaa79e);
      for (const s of [-1, 1]) box(x, lightY, g.stairZ + s * 0.047, 1.346, 0.045, 0.04, 0xffffe7, light, false);
    }
    const label=parkingSign('2 号楼梯',motor,half,true);
    local(join.divider-.044,y+1.45,g.stairZ,-half,()=>{
      box(0,0,0,2.196,.5,.088,0xd9d3c1,mat.base,false);
      board(0,0,.048,2.148,.453,label);
    });
    const dx=join.laneX;
    for (let side of [-1, 1]) {
      put(
        'box',
        dx + side * 0.212,
        y + 0.012,
        g.stairZ - 0.186,
        0.083,
        0.016,
        0.617,
        amber,
        mat.base,
        [0, -side * 0.745, 0],
        false,
      );
    }
    box(dx, y + 0.012, g.stairZ - 0.536, 0.088, 0.016, 0.941, amber, mat.base, false);
  }
  for (const x of [-38.93, -32.73, -26.68, -20.94, -15.66]) {
    box(x, minBase + 3.506, g.door-4.018, 1.266, 0.078, 0.192, 0xbec2bb);
    box(x, minBase + 3.448, g.door-4.018, 1.162, 0.033, 0.154, 0xffffff, light, false);
  }

}

// The west and north aisles meet on both decks. The sloped cut-out
// interrupts only the middle arch on the court side of the west wing.
function westStore(k, bike) {
  const {box, local, mat, put, wall, ground, deck, board}=k;
  const {left,front,end,edge}=west;
  const block=(x,y,z,w,h,d,c,m=mat.base)=>box(x,y,z,w,h,d,c,m,false);
  const bay=(x0,x1,z0,z1,belowLobby=false)=>{
    const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2;
    ground(x,z,w,d,0xaaa594,lower,mat.granite);
    if(!belowLobby) {
      block(x,upper-.067,z,w,.134,d,0xb3b0a6,mat.granite);
      block(x,upper-.185,z,w,.102,d,0xe8e4dc);
    }
    const motors=wall(x,z,w,d,lower-.08,upper-.11);
    motors.pad=.18;
    motors.blocks=(px,pz)=>!westMotorAisle(px,pz);
    if(!belowLobby){
      deck(x,z,w,d,upper);
      const racks=wall(x,z,w,d,upper-.11,minBase+3.61);
      racks.pad=.216;
      racks.blocks=(px,pz)=>!westCycleAisle(px,pz);
    }
  };
  // Keep the full lower storey under the lobby and the continuous west
  // racks. Only the upper racks behind the vestibule retreat one bay.
  const edgeOfLift=hall.right;
  const liftL=hall.liftXs[0]-hall.liftWidth/2;
  const liftR=hall.liftXs[1]+hall.liftWidth/2;
  const liftBack=hall.back-hall.liftDepth;
  // The stair and the paired lifts each need a well on the upper deck. Below
  // these two bays the lower racks are continuous, including the corner.
  const westFront = MIN_ATRIUM.back;
  bay(left,core.left,g.back,westFront);
  bay(core.left,g.l,g.back,g.lip);
  bay(core.left,core.right,g.lip,core.back);
  bay(core.left,core.right,core.back,hall.back,true);
  bay(core.right,liftL,g.lip,hall.back);
  bay(liftR,edgeOfLift,g.lip,hall.back);
  bay(liftL,liftR,g.lip,liftBack);
  bay(liftL,liftR,liftBack,hall.back,true);
  bay(edgeOfLift,edge,g.lip,g.door);
  bay(hall.left,edgeOfLift,hall.back,westFront,true);
  const north=inlet.z-inlet.half,south=inlet.z+inlet.half;
  bay(left,front,westFront,north);
  bay(left,inlet.lip,north,south);
  bay(left,front,south,end);
  const rail=(x,z,yaw,width)=>{
    local(x,0,z,yaw,()=>{
      k.railing(0,0,width,.13,lower-.053,upper+1.08, upper).pad=.167;
      block(0,(lower+upper)/2-.093,0,width,upper-lower-.107,.172,0x9c9b94,mat.gray);
      block(0,LOW+.442,.112,width,.808,.081,0xd0c8b5,mat.tile);
      block(0,LOW+.081,.138,width,.116,.035,0x878079);
      block(0,upper-.125,.052,width,.251,.266,0x92897d,mat.granite);
      block(0,upper-.015,.06,width,.058,.294,0xdccfb6,mat.granite);
      const count=Math.ceil(width/1.32);
      for(let i=0;i<=count;i++) block(width*(i/count-.5),upper+.497,0,.054,.997,.055,iron);
      for(const y of [.245,.634,.949]) block(0,upper+y,0,width,.049,.056,iron);
      block(0,upper+.992,0,width,.027,.069,0xb37650);
      for(let i=0;i<width/.52;i++)block(i*.52-width/2,LOW+.443,.154,.013,.812,.012,0x797467);
    });
  };
  rail(front,(westFront+north)/2,half,north-westFront);
  rail(front,(south+end)/2,half,end-south);
  rail((left+front)/2,end,0,front-left);
  rail((front+hall.left)/2,westFront,0,hall.left-front);
  // A solid return continues the east lobby wall all the way to the
  // first north pier. Close the lower storey as well as the upper racks.
  const wallZ=(g.door+hall.back)/2, wallLength=hall.back-g.door;
  const bottom=lower-.08, top=minBase+3.79;
  block(edgeOfLift,(bottom+top)/2,wallZ,.164,top-bottom,wallLength,0xdedacc,mat.facade);
  wall(edgeOfLift,wallZ,.164,wallLength,bottom,top).pad=.17;
  rail((edgeOfLift+edge)/2,g.door,0,edge-edgeOfLift);
  rail(left,(g.back+end)/2,-half,end-g.back);
  rail((left+g.l)/2,g.back,PI,g.l-left);
  // The lower storey connects to the e-bike aisle on the far side of
  // the posts. This wall is beside the north entry, never across its lane.
  block(edge-.055,(g.court+lower)/2,(g.lip+g.door)/2,.108,g.court-lower,g.door-g.lip,0xb3b1a8,mat.gray);
  for(const z of [-86.5,-82,-76.8,-71.6,-66.45,-62.6,-55.5,-44.68]){
    block(-52.1,LOW+.47+MIN_RISE/2,z,.451,6.556+MIN_RISE,.41,0xaaa9a3,mat.gray);
    for(const h of [lower,upper]){
      block(-52.1,h+.532,z,.466,.15,.438,h===upper?green:blue);
      block(-51.97,h+2.284+(h===upper?MIN_RISE:0),z,1.312,.061,.186,0xc1bdac);
      block(-51.97,h+2.249+(h===upper?MIN_RISE:0),z,1.243,.028,.148,0xfffbea);
    }
  }
  // Painted lines turn around the last stand. Do not continue the red
  // outside pavement through the racks. The landing and the marked lane
  // have exactly the same height, including across the two wing slabs.
  const stripe=(x0,z0,x1,z1)=>{
    const dx=x1-x0,dz=z1-z0,along=Math.abs(dx)>Math.abs(dz);
    const len=Math.hypot(dx,dz);
    for(const side of [-1,1]){
      const x=(x0+x1)/2+(along?0:side*.51), z=(z0+z1)/2+(along?side*.51:0);
      block(x,upper+.006,z,along?len:.036,.01,along?.036:len,0xe2d5b1);
    }
    const count=Math.max(1,Math.floor(len/2.18));
    for(let i=0;i<count;i++){
      const q=(i+.5)/count;
      block(x0+dx*q,upper+.006,z0+dz*q,along?.578:.029,.01,along?.029:.578,0xe6d299);
    }
  };
  stripe(route.apronX,route.stairZ-.43,route.apronX,route.turnZ+.54);
  stripe(route.apronX-.54,route.turnZ,route.laneX+.54,route.turnZ);
  stripe(route.laneX,route.turnZ-.54,route.laneX,g.stairZ+.54);
  stripe(route.laneX+.54,g.stairZ,g.l,g.stairZ);
  stripe(route.laneX+.54,inlet.cycleZ,inlet.lip,inlet.cycleZ);
  for(const x of [route.laneX-.55,route.laneX+.55])
    block(x,lower+.01,-71.4,.034,.013,34.8,0xe0dbbc);
  for(const z of [g.stairZ-.54,g.stairZ+.54])
    block((route.laneX+g.l)/2,lower+.011,z,g.l-route.laneX,.015,.037,0xe2d5b1);
  for(let i=0;i<10;i++){
    const z=-54.831-3.602*i;
    block(route.laneX,lower+.011,z,.047,.013,.93,0xe8dfb5);
    block(route.laneX,upper-.281,z,1.192,.096,.231,0xbbbab4);
    block(route.laneX,upper-.335,z,1.043,.028,.164,0xfff9da);
  }
  local(left+.163,lower+1.55,inlet.motorZ,half,()=>{
    board(0,0,.024,2.37,.485,labelTexture('北楼　电动车棚 →',{w:584,h:122,size:65,bg:'#30546b',ink:'#fff7da',brush:false}));
  });
  for(const side of [-1,1]){
    const x=route.laneX+side*.539;
    block(x,upper+.007,route.turnZ,.049,.011,.968,0xd7be81);
  }
  const face=(x,z,yaw,words)=>{
    local(x,upper+2.234,z,yaw,()=>{
      block(0,0,0,1.91,.366,.078,0x695b40);
      board(0,0,.045,1.875,.339,labelTexture(words,{w:568,h:105,size:69,ink:'#fff7e5',bg:'#20564e',brush:false}));
      for(const s of [-1,1])block(s*.683,.296,0,.019,.29,.024,0x645c53);
    });
  };
  face(route.laneX,-56.58,0,'西楼坡口　→');
  face(route.laneX,-55.67,PI,'←　3 号楼梯');
  face(route.laneX,g.stairZ+.377,0,'北楼坡口　→');
  face(-47.812,g.stairZ,half,'←　3 号楼梯');
  for(let i=0;i<6;i++){
    const z=-58.6-5.22*i;
    block(route.laneX,minBase+3.643,z,1.062,.126,.246,0x8c8d81);
    block(route.laneX,minBase+3.577,z,1.016,.035,.199,0xfffdec);
  }
  // Detailed handlebars at the arches, lighter silhouettes and staggered
  // enameled frames further back. Both decks remain visible from the north.
  k.shapes.rackWheel=new T.TorusGeometry(1,.099,4,12);
  function parked(x,z,yaw,motor,i) {
    const y=motor?lower:upper;
    const coat=[0xbeb6a2,0x357181,0x9f443c,0x304357,0x45716c,0x6d4145][i%6];
    const dark=0x282f32;
    local(x,y+.018,z,yaw+Math.sin(i*2.41)*.082,()=>{
      const r=motor?.247:.333;
      for(const d of [-1,1]){
        put('rackWheel',d*.54,r+.025,0,r,r,r,dark,mat.base,0,false);
        put('box',d*.439,.586,0,.041,.612,.043,coat,mat.base,[0,0,d*.348],false);
      }
      block(.35,1.048,0,.067,.051,.526,0x343e40);
      block(.357,.916,0,.043,.296,.041,tin);
      block(-.306,.903,0,motor?.623:.254,motor?.113:.061,motor?.317:.181,dark);
      if(motor){
        block(-.324,.596,0,.673,.412,.364,coat);
        block(0,.404,0,.673,.091,.317,dark);
        block(.406,.711,0,.181,.457,.31,coat);
        block(.514,.896,0,.064,.097,.187,cream);
        block(-.656,.65,0,.05,.087,.241,0xb24733);
      }else{
        block(0,.795,0,.71,.041,.042,coat);
        put('box',.153,.593,0,.046,.724,.041,coat,mat.base,[0,0,-.83],false);
        block(-.319,.354,0,.48,.043,.04,dark);
        put('box',-.234,.621,0,.041,.546,.041,coat,mat.base,[0,0,.34],false);
      }
    });
  }
  // Render lower rows when either ramp is in sight.
  for (const motor of [false,true]) k.detailLayer(motor?'westElectric':'westCycles',()=>{
    const pitch=motor?.999:.802;
    for(const [j,x] of [-47.05,-50.665,-53.64,-57.067].entries()){
      for(let n=0;;n++){
        const z=end-.537-n*pitch;
        if(z<g.back+.51)break;
        // No bike, wheel or handlebar crosses the landing, the closed
        // stair walls or the bend where the two arms of the store meet.
        if(j<3 && Math.abs(z-inlet.z)<inlet.half+.616)continue;
        if(j<3 && Math.abs(z-g.stairZ)<1.448)continue;
        if(!motor && j<3 && Math.abs(z-route.turnZ)<1.391)continue;
        if(!motor && j===0 && z< -46.421 && z> -55.27)continue;
        if(!motor && (j===1||j===2) && Math.abs(z-route.stairZ)<2.828)continue;

        if(!motor && x>core.left-.95 && z>core.back-.5 && z<hall.back+.5)continue;
        const yaw=j%2?PI:0;
        if(!motor && !j && z>g.door)bike(x,z,yaw+.127*Math.sin(n*2.39),upper);
        else parked(x,z,yaw,motor,n+j*5);
      }
    }
    for(let j=0;j<3;j++)for(let n=0;;n++){
      const x=front+.641+n*pitch;
      if(x>edge-.43 || (j>1 && x>g.l-.2))break;
      const z=g.door-1.265-j*2.576;
      if(!motor && x>hall.left-.32 && x<edgeOfLift+.32 && z>hall.back-1.06)continue;
      if(!motor && x>core.left-.54 && x<core.right+.54 && z>core.back-1.06 && z<hall.back+1.06)continue;
      if(!motor && x>liftL-.58 && x<liftR+.58 && z>liftBack-1.06)continue;
      parked(x,z, j%2?half:-half,motor,2*j+n);
    }
    for(let i=0;g.lip-1.032-i*1.174>g.back+.61;i++){
      const z=g.lip-1.032-i*1.174;
      if(Math.abs(z-g.stairZ)>1.262)parked(-44.371,z,0,motor,i+3);
    }
  });
  k.westVehicles = p => {
    k.setLayer('westElectric',p.z < -38 && p.x < -1 && p.y < upper + 1.9);
    k.setLayer('westCycles',p.z < 21 && p.x < 42 && p.y < 25);
  };
}
