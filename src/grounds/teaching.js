import { mediaHall } from './media-hall.js';
import { classroomMarker, signSize } from '../rooms/class-sign.js';
import { innerPassage, doorTransom, schoolDisplay, wallTile } from '../rooms/inner-passage.js';
import { galleryBoard, minPassage, pierNotice } from '../min/min-gallery.js';
import { buildCounter } from './snack-window.js';
import { washroomBuilder, serviceRuns } from '../rooms/washrooms.js';
import { pairedSashes } from '../rooms/sash.js';
import { deskLayout, registerDesks } from '../rooms/desk-layout.js';
// Local coordinates for a school wing: +Z faces its gallery. The centre
// section of Cheng Yuan has two banks of rooms and a through corridor.
import * as T from 'three';
import { PI, half, labelTexture, paintLabel, seededLayout } from '../engine/kit.js';
import { level, LOW, isMin, MIN_RISE, MIN_STAFF, MIN_ROOM, WEST_PIERS, withoutParking, WEST_STORE, GARAGE, MIN_SECOND, MIN_FIRST, MIN_PIERS, MIN_ATRIUM, MIN_NORTH, MIN_HALL, MIN_TURN, MIN_WEST, MIN_LINK, YI_NORTH, YI_SOUTH, YI_RETURN, MIN_PASSAGE } from './terrain.js';
import { signSheets } from '../engine/sign-sheets.js';
import { makeDirectory } from '../engine/directory.js';

const white = 0xf5f1df,
  stone = 0xd1c8b9,
  brick = 0xca806e,
  rail = 0x883832,
  blue = 0x31676a;
const pose = (p, yaw, pitch = 0) => [p.x, p.z, yaw, pitch, p.y - level(p.x, p.z) + 0.008];

export function schoolWings(k, { cornice, arcades, windowBay }) {
  const { box, mat, board, local, put, wall, at, stick, deck, ramp } = k;
  const addWashrooms = washroomBuilder(k);
  const smokeGlass = new T.MeshBasicMaterial({
    color: 0x375158,
    transparent: true,
    opacity: 0.306,
    depthWrite: false,
  });
  const pane = new T.MeshBasicMaterial({
    color: 0x9bc5d2,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const lamp = new T.MeshBasicMaterial({ color: 0xfff9db });
  const dayLamp = new T.MeshLambertMaterial({ color: 0xdddcd3 });
  const names = signSheets(k, 'Class names', signSize.w, signSize.h, 4, 8, .695);
  const numbers = signSheets(k, 'Door numbers', 192, 76, 8, 10, 0.75);
  const signCache = new Map();
  const lettering = (txt, w = 320, h = 100, size = 66, bg = '#236363') => {
    const id = [txt, w, h, bg].join('-');
    if (!signCache.has(id)) {
      const map = labelTexture(txt, { bg, ink: '#fffdee', w, h, size, brush: false, margin: 0.09 });
      signCache.set(id, new T.MeshBasicMaterial({ map }));
    }
    return signCache.get(id);
  };
  const fixture = { w: 1.46, h: 0.095, d: 0.277 };
  const light = (x, y, z) => {
    box(x, y, z, fixture.w, fixture.h, fixture.d, 0xacaea6, mat.base, false);
    for (const a of [-0.068, 0.068])
      box(x, y - 0.064, z + a, 1.29, 0.05, 0.056, 0xffffff, y > 5 ? dayLamp : lamp, false, false);
  };
  function floorPad(x, z, w, d, y, ground = false) {
    if (w < 0.01 || d < 0.01) return;
    deck(x, z, w, d, y);
    // Finish and structural concrete used to have two coincident top
    // surfaces. Keep the full underside, with a continuous 62 mm finish.
    box(x, y - 0.148, z, w, 0.172, d, 0xe6dfd0, mat.base, !ground);
    box(x, y - 0.031, z, w, 0.062, d, ground ? 0xdfdbd1 : 0xeadac5, ground ? mat.paving : mat.tile, false);
  }
  function floorSlices(w, d, y, cores) {
    let prev = -w / 2;
    for (const stair of [...cores].sort((a, b) => a.x - b.x)) {
      const { x, width, lip, back } = stair;
      let end = x - width / 2;
      floorPad((end + prev) / 2, 0, end - prev, d, y);
      floorPad(x, (lip + d / 2) / 2, width, d / 2 - lip, y);
      floorPad(x, (back - d / 2) / 2, width, back + d / 2, y);
      prev = x + width / 2;
    }
    floorPad((prev + w / 2) / 2, 0, w / 2 - prev, d, y);
  }
  // One visible stair tread per riser, with a smooth walking surface
  // coincident with the nosings. Adjacent storeys share the same opening.
  function stairwell(b, core) {
    const { x, width, lip, back, n, plan } = core;
    const length = lip - back, run = plan?.run ?? Math.min(4.24, length - 1.74);
    const halfW = width / 2,
      offset = width / 4;
    const west = plan===MIN_WEST;
    const enclosed=!!plan;
    const bottom=enclosed ? GARAGE.upper-b.y : -b.rise;
    const hasLower=plan===MIN_SECOND;
    const foot=hasLower ? GARAGE.lower-b.y : bottom;
    const title = (n ? n + ' 号' : '') + '楼梯';
    const bounds = k.footprint(x, (lip + back) / 2, width, length);
    const item = { ...bounds, title, run, enclosed, landingOffset:plan?.turn ?? .84, risers: Math.round(b.step / .334), levelPoses: [], paths: [], number: n };
    b.stairs.push(item);
    k.flights.push(item);
    local(x, 0, lip, 0, () => {
      for (const side of [-1, 1]) {
        const v = side * (halfW + 0.054);
        const start = Math.min(0,foot);
        box(v, (b.height+start)/2, -length/2, .135, b.height-start, length+.04, 0xebe7d7);
        wall(v, -length/2, .135, length, start, b.height);
        for (let i = 0; i < b.floors; i++) {
          const startY = !i && !enclosed ? bottom : i * b.step;
          box(v - side * 0.084, startY + 0.57, -length / 2, 0.044, 1.14, length, 0xacc3b2, mat.tile, false);
          box(v - side * 0.084, startY + 1.16, -length / 2, 0.07, 0.057, length, 0x66827d, mat.base, false);
        }
      }
      // Ground-floor folding grille and blue vertical number plates are
      // visible both in the 2014 stair photograph and the 2017 corridor view.
      const enamel = 0xe9e7d7;
      // Continuous foot plates and recessed wheels at the folded grille.
      if (b.step >= 4 && !enclosed) local(0,bottom,0,0,()=>{
        for (let a of [-1, 1]) {
          box(0, 0.048, 0.113 + 0.047 * a, width, 0.024, 0.038, 0x898a75, mat.base, false);
          for (let q = 0; q < 6; q++) {
            const x = a * (halfW - 0.05 - 0.05 * q);
            put('cyl', x, 0.108, 0.124, 0.099, 0.051, 0.099, 0x514e48, mat.base, [half, 0, 0], false);
          }
        }
        for (const s of [-1, 1]) {
          const v = s * (halfW - 0.051);
          for (let j = 0; j < 6; j++) {
            box(v, 1.17 + 0.22 * j, -0.955, 0.018, 0.019, 1.732, 0xbfb9ac, mat.base, false);
          }
        }
        // Broader edge treads have paired black anti-slip strips.
        for (let j = 0; j < 9; j++)
          box(-halfW - 0.285, 0.228 + j * 0.14, 0.15, 0.557, 0.006, 0.014, 0x9e9680, mat.base, false);
        box(0, 3.017, 0.061, width + 0.053, 0.088, 0.152, enamel, mat.base, false);
        box(0, 3.674, 0.061, width + 0.053, 0.064, 0.144, enamel, mat.base, false);
        for (let j = 0; j <= 21; j++) {
          const u = width * (j / 21 - 0.5);
          box(u, 3.343, 0.046, 0.028, 0.673, 0.041, enamel, mat.base, false);
          if (j < 21)
            for (const sign of [-1, 1]) {
              stick(
                [u, 3.337 + sign * 0.168, 0.067],
                [u + width / 21, 3.337 - sign * 0.168, 0.067],
                0.014,
                enamel,
                false,
                mat.base,
                false,
              );
            }
        }
        for (const sign of [-1, 1]) {
          for (let i = 0; i < 7; i++)
            box(
              sign * (halfW - 0.058 - i * 0.041),
              1.514,
              0.083 + (i % 2) * 0.041,
              0.028,
              2.992,
              0.033,
              enamel,
              mat.base,
              false,
            );
          for (let j = 0; j < 5; j++)
            for (let n of [-1, 1]) {
              stick(
                [sign * (halfW - 0.061), 0.34 + j * 0.565 + n * 0.186, 0.15],
                [sign * (halfW - 0.33), 0.34 + j * 0.565 - n * 0.186, 0.15],
                0.013,
                0xb6b7aa,
                false,
                mat.base,
                false,
              );
            }
        }
        box(-halfW - 0.292, 0.654, 0.045, 0.588, 1.302, 0.209, 0xb9b9a6, mat.tile);
        box(-halfW - 0.29, 0.089, 0.058, 0.591, 0.175, 0.212, 0x636054, mat.granite);
        box(-halfW - 0.288, 1.59, 0.041, 0.581, 3.16, 0.19, 0xe1decf);
        wall(-halfW - 0.288, 0.041, 0.588, 0.193, 0, 3.18);
        board(
          -halfW - 0.289,
          2.15,
          0.152,
          0.456,
          1.41,
          labelTexture(n + '号楼梯', {
            w: 180,
            h: 568,
            margin: 0.06,
            size: 114,
            bg: '#f7f5e9',
            ink: '#284575',
            brush: false,
            vertical: true,
          }),
        );
      });
      if (b.key === 'cc' && n === 2) {
        // Closed side bay with a cream door, left of the concertina grille.
        // Both this wall and its collision end before the north cross-gallery.
        const u = -halfW - 1.81;
        const extent = 2.37;
        box(u,1.892,-length/2,extent,3.784,length,0xdedace,mat.base,false);
        wall(u,-length/2,extent,length,.027,3.784);
        box(u,.559,.017,extent,1.08,.042,0xd5d7c9,mat.tile,false);
        box(u,.093,.046,extent,.159,.06,0x635c53,mat.granite,false);
        box(u-.22,1.09,.052,1.034,2.13,.095,0x827c68,mat.base,false);
        box(u-.22,1.083,.111,.956,2.061,.041,0xd4d0b3,mat.base,false);
        put('cyl',u+.16,.927,.181,.071,.075,.071,0x95865e,mat.base,[half,0,0],false);
        for(const h of [.18,.26])box(u-.22,h,.136,.6,.017,.013,0xaaa58e,mat.base,false);
      }
      k.railing(0, -run / 2, 0.115, run - 0.03, foot+.01, b.step * (b.floors - 1) + 1);
      // Extend the same two runs into the e-bike level. Keep the six
      // public floors and their indexes stable in the picker and map.
      for (let i = hasLower ? -1 : 0; i < b.floors; i++) {
        const basement=i<0;
        const base=basement ? foot : i ? i*b.step : bottom;
        const top=basement ? bottom : (i+1)*b.step;
        const r=(top-base)/2, lowHeader=enclosed && i<=0;
        if (hasLower && i > 0) {
          // Keep the sign above stair 2 clear of the phone HUD. Aim through
          // the opening towards the rising flight (descending at the top).
          const dx = i === b.floors - 1 ? -2.82 : 2.82;
          const distance = 2.46;
          const eye = at(dx,base,MIN_SECOND.front+distance);
          const yaw = -k.bearing() - Math.atan2(dx,distance);
          item.levelPoses.push(pose(eye,yaw,.246));
          item.portraitPoses ??= [null];
          item.portraitPoses.push(pose(eye,yaw,.32));
        } else if(!basement)item.levelPoses.push(
          pose(
            at(
              west ? 2.894 : enclosed ? .045 : i === b.floors - 1 ? offset : i === 0 && b.name === '诚苑' && b.key !== 'cc' ? -1.78 : -offset,
              base,
              west ? plan.front + (i ? 2.011 : 2.302) : enclosed ? 2.538 : i === 0 && b.name === '诚苑' ? (b.key === 'cc' ? 6.38 : 2.4) : 1.46,
            ),
            -k.bearing() + (west ? (i ? -.955 : -.899) : enclosed ? -.248 : 0),
            west ? (lowHeader?.066:.204) : i === b.floors - 1 ? -0.32
              : i === 0 && b.name === '诚苑' ? (b.key === 'cc' ? 0.016 : 0.176)
              : 0.085,
          ),
        );
        const no = basement ? '电动车棚' : i + 1 + ' F';
        // One double door opens onto a shared landing. The rail and both
        // flights start behind it. Keep the whole turn free of door posts.
        if (enclosed) {
          const { opening, front } = plan;
          const jamb=opening/2;
          // The West parking door has a shorter head. Its jambs and
          // lintel end at the soffit, not in the floor above.
          const height=top-base-(lowHeader?.225:.08);
          for (const side of [-1,1]) {
            // Close the narrow joints to the washroom and first classroom
            // without narrowing the stair or extending into the gallery.
            const end=west && i>0 ? (side<0 ? x-plan.wc1 : plan.rooms-x) : halfW;
            const u=side*(end+jamb)/2, wallWidth=end-jamb, edge=side*(halfW+.054);
            box(edge,base+height/2,front/2,.135,height,front+.1,0xebe7d7);
            wall(edge,front/2,.135,front+.074,base,base+height).pad=.16;
            box(u,base+height/2,front,wallWidth,height,.208,0xeee8d9,mat.facade);
            box(u,base+.563,front,wallWidth,1.134,.234,0xc6cec0,mat.tile,false);
            box(u,base+1.144,front,wallWidth,.052,.254,0x8d9a8f);
            box(u,base+.062,front,wallWidth,.118,.249,0x746c62);
            wall(u,front,wallWidth,.22,base,base+height).pad=.16;
            box(side*jamb,base+1.196,front,.074,2.39,.267,0x776454);
          }
          box(0,base+(height+2.387)/2,front,opening,height-2.387,.19,0xf2ebd9,mat.facade);
          wall(0,front,opening,.2,base+2.396,base+height).pad=.04;
          if(!lowHeader) {
            box(0,base+2.74,front,opening-.071,.511,.226,0x536c74,mat.glass,false);
            for (let j=-2;j<=2;j++) box(j*(jamb-.06)/2,base+2.743,front,.052,.559,.255,0xdfdfcc);
            for(const h of [2.46,3.02])box(0,base+h,front,opening,.058,.248,0xebe5d0);
          }
          box(0,base+2.395,front,opening+.118,.085,.268,0x776454);
          // One shared proximity centre keeps the leaves in sync, even
          // when approached diagonally. Both fold back against the wall.
          const centre=at(0,base,front);
          for (const side of [-1,1]) {
            (k.doors??=[]).push({
              id:b.key+'-stair'+n+'-'+i+(side < 0 ? '-L':'-R'), center:centre,
              axis:west?'x':'z',
              origin:at(side*(jamb-.04),base+.025,front-.176),
              yaw:k.bearing()+(side<0 ? PI:0),
              openAngle:-side*(PI-.064), leafScale:(jamb-.043)/1.225, approach:1.36,
            });
          }
          board(0,base+(basement?2.475:lowHeader?2.532:3.359),front+.15,lowHeader?1.306:2.42,basement?.145:lowHeader?.221:.417,
            lettering(no+'　'+n+' 号楼梯',490,90,54,'#245278'));
          box(0,base+.033,front,opening,.026,.357,0xb9b2a5,mat.granite,false);
        }
        if (!enclosed && (i > 0 || b.step < 4)) box(0, base + b.step - 0.49, 0.023, width, 0.56, 0.29, 0xf5ecdb);
        if (!enclosed && (i > 0 || b.step < 4))
          board(
            0,
            base + b.step - 0.49,
            0.18,
            2.57,
            0.443,
            lettering(i === 0 ? b.name + '　' + title : no + '　' + title, 480, 94, 55),
          );
        if (i === 0 && b.key === 'cc') {
          // The recess in the 2017 and 2019 photos is behind the vertical
          // number plate. The small blue notice is on the inside face.
          board(-halfW + .12, 2.02, -.72, .53, .72, lettering('靠右行', 196, 231, 52, '#245278'), half);
        } else {
          board(-halfW + 0.08, base + 1.98, -0.76, 0.92, 0.85, lettering(no, 176, 168, 94, '#91382c'), half);
        }
        if(lowHeader && (!hasLower || basement)){
          // Only the lowest doorway has a blind return. The bicycle
          // level at stair 2 opens both up to 2F and down to the e-bikes.
          box(offset,base+1.297,-.082,halfW,2.598,.142,0xf1ebdd,mat.facade);
          box(offset,base+.529,.004,halfW,1.059,.045,0xc1d3c5,mat.tile);
          wall(offset,-.083,halfW,.136,base,base+2.598).pad=.129;
          board(offset,base+1.691,.024,1.357,.36,lettering(basement?'电动车棚':'自行车棚',346,103,67,basement?'#2c526e':'#235c51'));
        }
        if (i === b.floors - 1) {
          for (let h of [0.2, 0.6, 1.06]) box(-offset, base + h, 0, halfW, 0.06, 0.066, rail);
          for (let j = 0; j <= 7; j++) box(-halfW + (halfW * j) / 7, base + 0.51, 0, 0.045, 1.08, 0.051, rail);
          k.railing(-offset, 0, halfW, 0.11, base, base + 1.1);
          break;
        }
        const rise=base+r;
        const land = (length + run) / 2;
        deck(0, -land, width, length - run, rise);
        const slab = 0.22;
        box(0, rise - slab / 2, -land, width, slab, length - run, 0xd1cabd, mat.granite);
        box(0, rise + 0.007, -run - 0.09, width, 0.014, 0.113, 0x90483a, mat.base, false);
        if(enclosed) light(0, i===b.floors-2 ? b.height-.58 : top+b.step/2-.303, -land);
        else if (b.openGround) {
          // Mount beneath the next landing, or the lowest cornice slab at the roof.
          const ceiling = i === b.floors - 2 ? b.height - 0.505 : top + b.step / 2 - slab;
          light(0, ceiling - fixture.h / 2, -land);
        } else light(0, rise + 2.61, -land);
        // Window sill / wall below the upper-storey window. Enclose the end of
        // the landing, including the lintel of the ground-floor arcade.
        const inset = -length + 0.211;
        box(0, rise + 1.256, inset, width, 2.515, 0.122, 0xf3ecdd);
        box(0, rise + 0.536, inset + 0.075, width, 1.072, 0.047, 0xc4d2c2, mat.tile, false);
        box(0, rise + 1.077, inset + 0.095, width, 0.067, 0.058, 0x607d76, mat.base, false);
        wall(0, inset, width, 0.164, rise - 0.18, rise + 2.54);
        const caption = i % 2 === 0 ? '读好书　交好友' : '行远路　做大事';
        box(0, rise + 1.781, inset + 0.09, 2.32, 0.571, 0.084, 0x8c6444);
        board(0, rise + 1.781, inset + 0.146, 2.232, 0.499, lettering(caption, 600, 135, 79, '#224440'));
        board(
          halfW - 0.116,
          rise + 1.743,
          -land,
          1.39,
          0.459,
          lettering('上楼　' + (i + 2) + ' F　→', 414, 136, 75, '#21615d'),
          -half,
        );
        board(
          -halfW + 0.116,
          rise + 1.743,
          -land,
          1.39,
          0.459,
          lettering(basement?'下楼　电动车棚 →':'下楼　' + (i + 1) + ' F　→', 414, 136, 75, '#21615d'),
          half,
        );
        const flight=[
          at(-offset, base, item.landingOffset),
          at(-offset, rise, -land),
          at(offset, rise, -land),
          at(offset, top, item.landingOffset),
        ];
        if(basement)item.lowerPath=flight;
        else item.paths.push(flight);
        for (let side of [-1, 1]) {
          let start = side === -1 ? 0 : -run,
            end = side === -1 ? -run : 0;
          let y0 = side === -1 ? base : rise;
          const count = Math.round(r/.167);
          ramp(side * offset, start, end, halfW, y0, y0 + r);
          // Render the plastered underside seen from the open hall beneath
          // the return flight. The walkable slope and headroom stay matched.
          if (b.key === 'cc' || b.key === 'cn' || b.key === 'cs' || enclosed) {
            put('box', side*offset, y0 + r/2 - .208, -run/2, halfW-.034, .171, Math.hypot(run,r),
              0xe4decc, mat.base, [-side*Math.atan2(r,run),0,0], false);
          }
          for (let j = 0; j < count; j++) {
            const z = start + ((j + 0.5) * (end - start)) / count;
            const y = y0 + (r * (j + 1)) / count;
            // The stone cap owns the tread. End the riser below it so the
            // two finishes do not alternate when approaching the stairs.
            box(side * offset, y - 0.182, z, halfW - 0.025, 0.276, run / count + 0.009, 0xbeb5a7, mat.granite);
            box(
              side * offset,
              y - 0.022,
              z,
              halfW - 0.021,
              0.044,
              run / count + 0.039,
              0xe2dacc,
              mat.granite,
              false,
            );
            box(
              side * offset,
              y + 0.005,
              z - side * ((run / count) * 0.5 - 0.028),
              halfW - 0.051,
              0.012,
              0.045,
              0x7f7b70,
              mat.base,
              false,
            );
            const h = 1.01;
            box(side * 0.077, y + 0.497, z, 0.033, h, 0.044, 0x89382a, mat.base, false);
          }
          for (let h of [0.18, 0.97, 1.075]) {
            const x = side * 0.077;
            stick(
              [x, y0 + h, start],
              [x, y0 + r + h, end],
              h === 1.075 ? 0.056 : 0.027,
              h === 1.075 ? 0x73322c : rail,
              false,
              mat.base,
              false,
            );
          }
          stick(
            [side * (halfW - 0.12), y0 + 0.95, start],
            [side * (halfW - 0.12), y0 + r + 0.95, end],
            0.045,
            rail,
            false,
            mat.base,
            false,
          );
        }
        for (let t of [0, -run]) box(0, (t ? rise : base) + 0.56, t, 0.224, 1.12, 0.14, 0x793028);
      }
    });
  }
  // Exterior reflection is front-sided; from a desk the camera sees through
  // the windows, across the real three-dimensional playground.
  function elevation(width, distance, base, height, bays, tint, material, options = {}) {
    const size = width / bays,
      sill = options.sill || 0.87,
      top = height - 0.77;
    const h = top - sill;
    const y = base + (sill + top) / 2;
    const glassWidth = size * 0.795;
    const z = distance;
    box(0, base + sill / 2, z, width, sill, 0.285, tint, material);
    box(0, base + height - 0.385, z, width, 0.77, 0.285, tint, material);
    wall(0, z, width, 0.22, base, base + height);
    // Interior finish follows the sill, header and jambs without masking glass.
    box(0, base + sill / 2, z - 0.151, width, sill, 0.034, 0xd7ded3, mat.tile, false);
    box(0, base + height - 0.385, z - 0.151, width, 0.77, 0.034, 0xf2ebdb, mat.base, false);
    box(0, base + sill - 0.03, z + 0.025, width + 0.079, 0.103, 0.465, white);
    if (base < 5 || base >= 16) box(0, base + height - 0.12, z + 0.085, width + 0.12, 0.185, 0.44, white);
    for (let j = 0; j <= bays; j++) {
      const x = -width / 2 + size * j;
      box(
        x + (j === 0 ? 1 : j === bays ? -1 : 0) * size * 0.05125,
        y,
        z,
        size * 0.205 * (j === 0 || j === bays ? 0.5 : 1),
        h,
        0.286,
        tint,
        material,
      );
      box(
        x + (j === 0 ? 1 : j === bays ? -1 : 0) * size * 0.05125,
        y,
        z - 0.151,
        size * 0.205 * (j === 0 || j === bays ? 0.5 : 1),
        h,
        0.035,
        0xf2ebdb,
        mat.base,
        false,
      );
      if (j === bays) break;
      const v = x + size / 2;
      pairedSashes(k, v, y, z, glassWidth, h, tint, material);
    }
  }

  function balustrade(a, b, z, y, h, clr, finish, solid = false, min = false) {
    if (b - a < 0.01) return;
    const x = (a + b) / 2,
      wid = b - a;
    k.railing(x, z, wid, 0.23, y, y + 1.28);
    // The lower grey sill is one course shorter. Both bands have a cap,
    // with only short iron posts visible above it. Keep the exterior face
    // proud of the piers so their colours cannot bleed into the bands.
    if (min) {
      const sill = y === 4 ? .668 : .925;
      const grey = y <= 8;
      box(x,y+(sill-.197)/2,z+.125,wid,sill+.197,.314,grey?0x929d9e:0xc37b66,grey?mat.gray:mat.brick);
      box(x,y+sill+.039,z+.121,wid,.122,.399,0xeee7d7);
      box(x,y-.191,z+.123,wid,.199,.441,0xe8e1d4);
      box(x,y-.309,z+.114,wid,.059,.391,0xbdb6a6);
      const top=1.143, start=sill+.077;
      box(x,y+top,z+.078,wid,.049,.061,rail,mat.base,false);
      if(y===4)box(x,y+(start+top)/2,z+.078,wid,.034,.046,rail,mat.base,false);
      for(let u=a+.218;u<b;u+=1.226)
        box(u,y+(start+top)/2,z+.078,.041,top-start,.052,rail,mat.base,false);
      return;
    }
    if (solid) {
      // Brick parapet, a pale coping and a thin red handrail at Min Yuan.
      const gray = y < 5;
      const rough = gray ? mat.gray : mat.brick;
      const shade = gray ? 0x929d9e : 0xc37b66;
      box(x, y + 0.364, z + 0.121, wid, 1.122, 0.279, shade, rough);
      box(x, y + 0.934, z + 0.104, wid, 0.125, 0.372, 0xeee7d7);
      box(x, y - 0.191, z + 0.099, wid, 0.199, 0.439, 0xe8e1d4);
      box(x, y - 0.309, z + 0.109, wid, 0.059, 0.383, 0xbdb6a6);
      box(x, y + 1.143, z + 0.078, wid, 0.047, 0.056, rail, mat.base, false);
      for (let u = a + 0.2; u < b; u += 1.28)
        box(u, y + 1.062, z + 0.078, 0.039, 0.171, 0.05, rail, mat.base, false);
      return;
    }
    box(x, y + 0.402, z, wid, 0.804, 0.233, clr, finish);
    box(x, y + 0.84, z, wid, 0.11, 0.318, white);
    for (let ht of [1.03, 1.23]) box(x, y + ht, z, wid, 0.048, 0.072, rail, mat.base, false);
    for (let t = a; t < b; t += 1.16) box(t, y + 1.03, z, 0.045, 0.39, 0.047, rail, mat.base, false);
    box(x, y - 0.08, z, wid, 0.237, 0.456, white);
  }
  function entry(x, z, w, y, h, title, windowed = false) {
    const a = (w - 3.8) / 2;
    for (const s of [-1, 1]) {
      const xx = x + (s * (a + 3.8)) / 2;
      if (!windowed) box(xx, y + h / 2, z, a, h, 0.29, 0xc0b9ac, mat.facade);
      wall(xx, z, a, 0.29, y, y + h);
      const cap = x + s * 1.9;
      box(cap, y + 1.23, z, 0.15, 2.48, 0.32, 0x553d2c);
      local(cap, y, z, s * 1.29, () => {
        box(-s * 0.59, 1.18, 0, 1.18, 2.36, 0.074, 0x6b503a);
        wall(-s * 0.59, 0, 1.18, 0.074, 0, 2.36);
        box(-s * 0.59, 1.62, 0.043, 0.94, 1.19, 0.025, 0x90acad, mat.glass, false);
        box(-s * 1.088, 1.1, 0.09, 0.055, 0.59, 0.093, 0xc0b594);
      });
    }
    box(x, y + 2.421 + (h - 2.421) / 2, z, 3.81, h - 2.421, 0.3, 0xe0dac9, mat.facade);
    if (title) board(x, y + 2.85, z + 0.177, 2.24, 0.472, lettering(title, 448, 91, 58, '#773228'));
  }
  function classroom(b, index, floor, cx, cz, w, d, angle, code, kind = 'class', subject = '自习室') {
    const h = b.step,
      y = (floor - 1) * h;
    local(cx, y, cz, angle, () => {
      const pos = k.footprint(0, 0, w, d),
        yaw = -k.bearing(),
        edge = d / 2;
      const isClass = kind==='class', inner=b.key==='cc';
      const staff = kind==='office' && b.key==='mn';
      const officeOne = staff && index===7, officeTwo = staff && index===8;
      const dw = isClass ? 1.316 : 1.38;
      // Line up the doors of Yi's narrower meeting room with the clear
      // strips around its two long tables.
      const inset = b.key==='cm' ? 1.52
        : officeOne ? .824 : staff ? MIN_STAFF.secondInset
        : kind==='class' && isMin(b.key) ? MIN_ROOM.inset
        : kind==='meeting' && b.key==='yn' ? .911
        : w < 7.5 && (kind === 'class' || kind === 'lecture' || kind === 'lab') ? .962 : 1.13;
      const a = w / 2 - inset;
      // The hall adjoins the right hand of a pupil facing the board.
      const facing = isClass ? -1 : 1;
      // Office 1 faces the lobby. Office 2 has its sign at the end
      // adjoining the classroom, immediately left of the black panel.
      const rear = officeOne ? -a : a*facing;
      // Move the boards and teaching platform out to the end walls while
      // keeping the same size desks in all three north bays.
      const endSpace = b.key==='mn' && isClass ? (w-MIN_ROOM.length)/2 : 0;
      const furnitureScale = (w-2*endSpace)/8.4;
      const frameColour=isClass?0xb7bca8:0x805945;
      const room = {
        ...pos,
        block: b,
        angle: k.bearing(),
        width: w,
        depth: d,
        furnitureScale,
        endSpace,
        aisleX: a,
        kind,
        subject,
        initial: code || 0,
        canAssign: kind === 'class',
        floor,
        number: floor * 100 + index,
        id: b.key + '-' + (floor * 100 + index),
        door: pose(
          at(rear, 0, edge + (b.key === 'mn' ? 1.71 : b.step < 4 ? 1.81 : 2.31)),
          yaw - facing * 0.083,
          b.step < 4 ? 0.224 : 0.154,
        ),
        enter: pose(
          at(rear + 0.15 * facing, 0, edge - 0.78),
          yaw + facing * (-half + Math.min(0.78, Math.atan2(edge - 0.78, w * 0.84) + 0.063)),
          kind === 'class' ? -0.084 : -0.125,
        ),
        front: pose(at(-rear, 0, edge - 0.88), yaw + facing * (half - 0.41), -0.13),
        seat: pose(at(facing * 1.642 * furnitureScale, 0, deskLayout(d, isMin(b.key)?'early':'').seats[1]), yaw + facing * (-half + 0.224), 0.078),
      };
      if(b.key==='mn') room.threshold=at(rear,0,edge);
      if(staff){
        const side = Math.sign(rear);
        room.door=pose(at(rear,0,edge+(index===8 ? 1.453 : 1.614)),yaw,.241);
        room.enter=pose(at(rear-side*.046,0,edge-.83),yaw-side*.478,-.128);
        room.front=pose(at(-rear+side*.04,0,edge-.83),yaw+side*.45,-.15);
        if(officeOne) room.otherDoor=at(-rear,0,edge);
        else room.singleEntry=true;
      }
      b.rooms.push(room);
      k.rooms.push(room);
      // Office 2 only opens beside the black panel at its east end.
      for (const s of [-1, 1]) {
        box(s * (w / 2 - 0.054), h * 0.5, 0, 0.108, h, d, 0xeee9dd);
        box(s * (w / 2 - 0.117), 0.613, 0, 0.031, 1.224, d - 0.036, 0xe4e4d9, mat.tile, false);
        box(s * (w / 2 - 0.136), 0.103, 0, 0.046, 0.206, d - 0.03, 0x6b6661, mat.base, false);
        wall(s * (w / 2 - 0.054), 0, 0.109, d, 0, h);
        if (officeTwo && s<0) continue;
        const outer = w / 2 - a - dw / 2;
        box(s * (w * 0.5 - outer * 0.5), h / 2, edge, outer, h, 0.18, 0xf5f1e7,isClass?wallTile():mat.base);
        wall(s * (w * 0.5 - outer * 0.5), edge, outer, 0.186, 0, h);
        const door = s * a;
        for(const dir of [-1,1])
          box(door+dir*dw/2,1.222,edge,.077,2.445,.235,frameColour,mat.base,false);
        box(door,2.4,edge,dw+.111,.093,.235,frameColour,mat.base,false);
        if(isClass) doorTransom(k,door,edge,h,dw);
        else {
          box(door,(h+2.445)/2,edge,dw,h-2.445,.18,0xe9e4d7);
          box(door,2.652,edge,dw-.042,.35,.211,0x506868,mat.base,false);
          box(door,2.652,edge,.048,.37,.234,0xe6ded0,mat.base,false);
        }
        box(door, 0.019, edge, dw, 0.038, 0.23, 0x80685a, mat.base, false);
        // Ivory doors with an inspection light and painted lower panels.
        if (kind === 'class' && s === 1) {
          // At walking distance the front leaf is folded against the
          // inside wall. Keep the swept doorway open but protect the leaf.
          local(door + dw / 2 - 0.041, 0, edge, -half + 0.106, () => wall(-0.614, 0, 1.223, 0.069, 0, 2.343));
          (k.doors ??= []).push({
            origin: at(door + dw / 2 - 0.041, 0, edge),
            center: at(door, 0, edge),
            yaw: k.bearing(),
            id: room.id,
          });
          continue;
        }
        // Office 1 has narrow jambs. Leave the leaf slightly short of a
        // quarter turn so neither handle goes through the side partition.
        const swing = officeOne ? half + .128 : half - .156;
        local(door + s * (dw / 2 - 0.037), 0, edge - 0.095, s * swing, () => {
          const u = s * 0.61;
          wall(u, 0, 1.22, 0.072, 0, 2.34);
          box(u, 1.171, 0, 1.22, 2.34, 0.07, isClass?0xeeeedd:0xe6e3c9);
          for (const e of [-1, 1]) {
            box(u, 1.591, e * 0.043, 0.542, 0.397, 0.025, 0xf8f0ce, mat.base, false);
            box(u, 1.591, e * 0.062, 0.435, 0.292, 0.026, 0x637476, mat.base, false);
            box(u, 0.669, e * 0.044, 0.908, 0.854, 0.023, 0xdcd4c1, mat.base, false);
            box(u, 2.067, e * 0.045, 0.796, 0.131, 0.022, 0xeae7cd, mat.base, false);
          }
          box(s * 1.086, 1.026, 0.027, 0.17, 0.048, 0.21, 0x917347, mat.base, false);
        });
      }
      const mid = 2 * a - dw;
      if (officeTwo) {
        // Full-height solid wall between the west end and the single
        // signed door. Carry the corridor skirting around the return.
        const span = w/2 + a - dw/2, panelX = (span-w)/2;
        wall(panelX,edge,span,.18,0,h);
        box(panelX,h/2,edge,span,h,.18,0xf1ebe0,mat.facade);
        for(const side of [-1,1]) {
          box(panelX,.62,edge+side*.102,span,1.24,.032,0xe4e2d8,mat.tile,false);
          box(panelX,1.238,edge+side*.12,span,.056,.029,0xc3b5a1,mat.base,false);
          box(panelX,.067,edge+side*.12,span,.134,.044,0x736c61,mat.granite,false);
        }
      } else {
        wall(0, edge, mid, 0.18, 0, h);
        box(0, 0.614, edge, mid, 1.228, 0.184, 0xd8decf, mat.tile);
        box(0, 0.111, edge, mid, 0.222, 0.204, 0x80756a, mat.base, false);
        box(0, 1.247, edge, mid + 0.04, 0.082, 0.286, 0xbbae99);
        box(0, (h + 2.83) * 0.5, edge, mid, h - 2.83, 0.18, 0xf0e9db);
        put('plane', 0, 2.027, edge, mid, 1.559, 1, 0xf0fffc, pane, 0, false, false);
        const lights=officeOne ? 2 : 6;
        for (let j = 0; j <= lights; j++)
          box((j / lights - 0.5) * mid, 2.038, edge, 0.057, 1.614, 0.126, 0xeee4cb, mat.base, false);
        for (let y of [2.392, 2.814]) box(0, y, edge, mid, 0.063, 0.145, 0xeee7d8, mat.base, false);
        if (inner && isClass) schoolDisplay(k,mid,edge);
        if (officeOne) {
          // Through the wide toplights above the bookshelf the white
          // ceiling panels are visible from the passage.
          box(0,2.384,edge+.077,.068,.794,.123,0xf1eee0,mat.base,false);
          box(0,2.829,edge+.046,mid,.083,.217,0xf1eee0,mat.base,false);
        } else if (b.key === 'mn' || b.key === 'mw') {
          const transom = mid / 4;
          for (let j = 0; j < 4; j++) {
            const x = (j - 1.5) * transom;
            box(x, 2.625, edge + 0.077, transom - 0.06, 0.384, 0.038, j % 3 ? 0x37444b : 0x303936, mat.base, false);
            put('plane', x, 1.882, edge + 0.036, transom - 0.079, 1.063, 1, 0x536264, smokeGlass, 0, false, false);
            box(x, 2.441, edge + 0.114, transom - 0.052, 0.032, 0.087, 0xeee9d8, mat.base, false);
          }
        }
        if (!officeOne && ['mn', 'mw', 'yn', 'ys', 'cn', 'cs'].includes(b.key)) {
          // Narrow ventilation windows above the doors, in the shaded gallery.
          for (let j = -2; j <= 2; j++) {
            const xx = j * mid * 0.186;
            box(xx, 3.074, edge + 0.104, mid * 0.176, 0.359, 0.068, 0x3e504f, mat.base, false);
            for (let k = 0; k < 3; k++)
              box(xx, 2.944 + k * 0.105, edge + 0.143, mid * 0.174, 0.032, 0.037, 0x849491, mat.base, false);
          }
          box(0, 3.308, edge + 0.121, mid * 0.953, 0.064, 0.171, 0xede7d4, mat.base, false);
        }
      }
      // Fixed labels (offices, labs, etc.) can share a tile. Give every
      // assignable classroom its own tile, including initially empty rooms.
      if(isClass){
        classroomMarker(k,names,numbers,room,a,edge,h,pose);
      } else {
        const title=room.subject;
        names.add(rear,2.682,edge+.177,1.193,.38,'#155657',g=>{
          g.strokeStyle='#d9e6d7';
          g.lineWidth=3;
          g.strokeRect(6,7,signSize.w-12,signSize.h-14);
          g.textBaseline='middle';
          g.textAlign='center';
          g.fillStyle='#fffdeb';
          g.font='bold 61px "PingFang SC",Arial,sans-serif';
          g.fillText(title,signSize.w/2,signSize.h/2+3,signSize.w-32);
        },title);
        box(rear,2.683,edge+.135,1.241,.416,.071,0x46605d,mat.base,false);
        const number=String(room.number);
        if (!officeTwo) numbers.add(-rear,2.665,edge+.119,.684,.299,'#236363',g=>
          paintLabel(g, number, { ink:'#fffdee', w:192, h:76, size:52, brush:false, margin:.09 }),number);
      }
      // The front and back aisles and central walkway remain navigable.
      // Proportion matches the shared near-camera furniture in classroom.js.
      const sx = furnitureScale,
        sz = d / 6.3;
      if (kind === 'class' || kind === 'lab' || kind === 'lecture' || kind === 'auditorium') {
        if(kind==='class') {
          registerDesks(k,room,wall,facing);
        }else if(kind==='lab'){
          // The benches run from -2.003 to 2.003 in the furniture model.
          // Include the backs of the chairs at 2.306, not the door aisle.
          for(const s of [-1,1])wall(.155*sx,1.534*s*sz,4.38*sx,1.878*sz,.02,.995);
        }else {
          for(const s of [-1,1]) wall(facing*.16*sx,1.586*s*sz,5.07*sx,2.179*sz,.02,.995);
        }
        wall(-facing * (3.621*sx+endSpace), 0, 0.42 * sx, 1.51 * sz, 0.01, 0.995);
      } else if (kind === 'reading' || kind === 'office' || kind === 'meeting') {
        for (let s of [-1, 1]) {
          if (staff) wall(0,1.52*s,5.228*sx,1.448,.01,1.46).pad=.155;
          else wall(0, 1.61 * sz * s, 4.47 * sx, 1.44 * sz, 0.01, 1.09);
        }
        // Both walls carry tall bookcases. Keep space for the open doors
        // while stopping the visitor at the fronts of the shelves.
        if (kind !== 'meeting') for (let s of [-1, 1]) {
          wall(3.937*s*sx,0,.381*sx,4.775*sz,0,2.515);
        }
      }
      if (kind === 'office') {
        // Flat white office light panels, clear of the upper cabinets.
        for (const side of [-1,1]) for(let j=-1;j<=1;j++){
          const px=w*j*.298, pz=side*d*.239;
          box(px,h-.224,pz,1.293,.074,.497,0x98978f,mat.base,false);
          box(px,h-.265,pz,1.213,.019,.421,0xfffaee,lamp,false,false);
        }
        wall(0,-d/2+.26,w*.858,.364,0,1.04).pad=.082;
      } else if (kind !== 'class')
        for (const side of [-1, 1]) for (let j = -1; j <= 1; j++) light(w * j * 0.282, h - 0.49, side * d * 0.24);
      else {
        box(0, 0.008, 0, w - 0.23, 0.016, d - 0.218, 0xe4d8b7, mat.granite, false);
        for (const s of [-1, 1])
          box(w * 0.245 * s, h - 0.292, 0, 0.235, 0.158, d - 0.144, 0xebe8d9, mat.base, false);
        if ((b.key==='mn'||b.key==='mw') && floor<6)
          local(-.89,0,0,0,()=>galleryBoard(k,room,edge,mid-1.82));
        box(0, 1.759, edge - 0.006, mid - 0.054, 0.958, 0.139, 0xefeadd, mat.base, false);
        box(0, 1.27, edge - 0.089, mid - 0.044, 0.138, 0.062, 0xc2bbad, mat.base, false);
        for (let j = 0; j < 4; j++) {
          let x = (j - 1.5) * mid * 0.204;
          box(x, 1.766, edge - 0.099, 0.497, 0.594, 0.024, 0xd8d9c9, mat.base, false);
          box(x, 1.918, edge - 0.115, 0.352, 0.054, 0.016, j % 2 ? 0xa14137 : 0x428695, mat.base, false);
          for (let m = 0; m < 5; m++)
            box(
              x,
              1.83 - 0.051 * m,
              edge - 0.116,
              0.286 + (m % 2) * 0.044,
              0.016,
              0.012,
              0x929389,
              mat.base,
              false,
            );
        }
      }
      box(0, 0.096, -edge + 0.182, w - 0.215, 0.192, 0.041, 0x7b736a, mat.base, false);
    });
  }

  function gallery(w, x0, y, z, span, h, n, cores, ground = false) {
    // The open arcade has continuous pale paving. Keep its ceiling lamps,
    // but reserve the red runner and its border lines for the floors above.
    const y0 = y + .01;
    if(!ground){
      box(x0, y0 - 0.018, z, w, 0.036, span, 0xbd6652, mat.tile, false);
      for (const s of [-1, 1]) {
        box(x0, y0 + 0.002, z + s * (span / 2 - 0.3), w, 0.009, 0.154, 0xf3dcb5, mat.base, false);
        box(x0, y0 + 0.003, z + s * (span / 2 - 0.446), w, 0.009, 0.045, 0xf2d9b2, mat.base, false);
      }
    }
    for (let j = 0; j < n; j++) {
      const x = x0 - w / 2 + ((j + 0.5) * w) / n;
      // The ceiling follows the floor above, including its stair openings.
      const overStairs = cores.some(c =>
        Math.abs(x - c.x) < (c.width + fixture.w) / 2 &&
        z + fixture.d / 2 > c.back && z - fixture.d / 2 < c.lip);
      if (!overStairs) light(x, y + h - 0.423, z);
      if (!ground) box(x - w / n / 2, y0 + 0.002, z, 0.094, 0.01, span - 0.611, 0xebdaba, mat.base, false);
    }
  }
  function wing(cfg) {
    const {
      key,
      name,
      wing: side,
      x,
      z,
      w,
      d,
      rot = 0,
      n,
      floors = 6,
      step = 4,
      central = false,
      sign = '',
      compact = false,
      frontage = false,
    } = cfg;
    const height = floors * step,
      halfDepth = d / 2,
      halfWidth = w / 2;
    const hall = central ? 3.28 : compact ? 2.52 : key==='mn' ? MIN_NORTH.hall : key==='yn' ? YI_NORTH.hall : key==='ys' ? YI_SOUTH.hall : 3.18;
    const corridor = central ? 0 : halfDepth - hall/2;
    const lip = corridor - hall / 2,
      reach = halfDepth + lip;
    const cores = cfg.stairs.map(([x, id]) => {
      const plan = key==='mn' && id===2 ? MIN_SECOND : key==='mw' && id===3 ? MIN_WEST : null;
      const mouth = lip - (plan?.front ?? 0);
      return {
        x, n: id, plan,
        width: plan?.width ?? 4.36,
        lip: mouth,
        back: mouth - (plan?.length ?? Math.min(6.14, reach - .19)),
      };
    });
    // Both teaching blocks have the same raised upper floors. Keep the
    // courtyard, entrances, landings and the first step on the ground.
    const min = isMin(key), rise = (min || key==='yn' || key==='ys') ? MIN_RISE : 0;
    const baseOffset = (compact ? 0.035 : 0.026)-rise;
    // Leave the deep bike shed below the classrooms. Its outside edge
    // becomes a ledge behind the windows, not extra classroom depth.
    const setback = key==='mw' ? reach-MIN_ROOM.depth : 0;
    const upperDepth = d-setback, staffSpan=MIN_STAFF.east-(x-halfWidth);
    local(x, 0, z, rot, () => {
      const bounds = k.footprint(0, 0, w, d);
      const b = {
        ...bounds,
        name,
        wing: side,
        key,
        height,
        floors,
        step,
        rooms: [],
        stairs: [],
        groundName: key==='mw' ? '自行车棚' : compact ? '门厅' : '架空层',
        openGround: !compact,
        rise,
      };
      k.blocks.push(b);
      k.layout.push(bounds);
      if (key === 'mn' || key === 'mw') {
        withoutParking(x - bounds.w/2, x + bounds.w/2, z - bounds.d/2, z + bounds.d/2, (l, r, back, front) => {
          if (key === 'mw') floorPad(z - (back+front)/2, (l+r)/2 - x, front-back, r-l, baseOffset, true);
          else floorPad((l + r) / 2 - x, (front + back) / 2 - z, r - l, front - back, baseOffset, true);
        });
      } else floorPad(0, 0, w, d, baseOffset, true);
      deck(0, setback/2, w, upperDepth, height + 0.24);
      if (!frontage) cornice(0, height, setback/2, w, upperDepth);
      // The west offices and stair landing project into the courtyard.
      // The other end is flush with the north gallery at stair 2.
      if (key==='mn') {
        const returns = [];
        const a=MIN_ATRIUM;
        const addReturn=(left,right)=>{
          const w=right-left, depth=a.back-MIN_NORTH.front;
          const cx=(left+right)/2-x, cz=halfDepth+depth/2;
          const shape=k.footprint(cx,cz,w,depth);
          returns.push(shape);
          k.layout.push(shape);
          deck(cx,cz,w,depth,height+.24);
          cornice(cx,height,cz,w,depth);
        };
        addReturn(x-halfWidth,a.right);
        b.returns=returns;
      }
      const slices = cores.slice();
      if (key === 'mn') {
        const stair = MIN_FIRST, atrium = MIN_ATRIUM;
        // The clear well stops before the shared landing. Do not cut
        // through either the hall slab or the through gallery.
        // Terminate the slab inside the enclosure, away from the
        // visible plaster on both side walls and the rear landing.
        slices.push({x:(stair.left+stair.right)/2-x, width:stair.right-stair.left+.12,
          lip:Math.min(stair.front-z,halfDepth), back:stair.back-z-.06});
        b.annex = k.footprint((atrium.left+atrium.right)/2-x,
          (atrium.front+atrium.back)/2-z, atrium.right-atrium.left, atrium.front-atrium.back);
        k.layout.push(b.annex);
      } else if(key==='mw') {
        // Include the thin threshold spanning the 20 cm joint. In first
        // person it must not flash back to the outdoor map mid-turn.
        b.annex=k.footprint(halfWidth+.1,corridor,.24,hall);
      } else if (key==='yn') {
        const joint = YI_SOUTH.north - YI_NORTH.front;
        b.annex = k.footprint(YI_SOUTH.west+hall/2-x, halfDepth+joint/2, hall, joint+.02);
      }
      for(let i=1;i<floors;i++){
        const y=i*step;
        if(!min || i===1 || !setback) floorSlices(w,d,y,slices);
        else {
          const cut=slices.map(s=>({...s,lip:s.lip-setback/2,back:s.back-setback/2}));
          local(0,0,setback/2,0,()=>floorSlices(w,upperDepth,y,cut));
        }
        if(key==='mn'){
          const a=MIN_ATRIUM, c=MIN_FIRST, front=MIN_NORTH.front;
          // The stair hole straddles the junction. Cover only the landing
          // in front of the two flights, not the open well itself.
          const pad=(l,r,from,to)=>floorPad((l+r)/2-x,(from+to)/2-z,r-l,to-from,y);
          pad(x-halfWidth,c.left,front,a.back);
          // The 24 cm joint between the old west slab and the tower
          // continues beside the wall all the way to the first window.
          pad(MIN_TURN.x+MIN_TURN.width/2,c.left,a.back,a.front);
          pad(c.left,c.right,c.upperFront,a.back);
          pad(c.right,a.right,front,a.back);
        }
      }
      for (const a of cores) stairwell(b, a);
      if (!compact) {
        // The rear bike racks keep their own depth, independently of the
        // gallery. Their low cover stays on the service lane side only.
        const garageRear = key==='mn' ? GARAGE.back-.18-z : -halfDepth;
        if (garageRear < -halfDepth) {
          const strip=-halfDepth-garageRear, mid=garageRear+strip/2;
          b.apron=k.footprint(0,mid,w,strip);
          box(0,step-.122,mid,w,.244,strip,0xd4ccbc,mat.base,false);
          wall(0,mid,w,strip,step-.244,step+.016).pad=.032;
          box(0,step-.06,garageRear,w+.07,.22,.148,white,mat.base,false);
        }
        for (const s of [-1, 1])
          local(0, 0, s<0 ? garageRear : halfDepth, s > 0 ? 0 : PI, () => {
            if (key === 'ys' && s < 0) {
              // Blue notices on the two piers facing the drill court.
              for (const j of [4,5]) {
                const u = (j/n-.5)*w;
                box(u, 1.65, .335, .391, .536, .041, 0x245889, mat.base, false);
                box(u, 1.847, .364, .313, .024, .016, 0xe2ebdf, mat.base, false);
                for(let a=-2;a<=2;a++)box(u+a*.061,1.607,.365,.016,.296,.018,0xaac2d2,mat.base,false);
              }
            }
            if(key==='mw' && s>0)return arcades(w,WEST_PIERS.length-1,WEST_PIERS,null,rise);
            if (key !== 'mn' || s < 0) return arcades(w,n,null,null,rise);
            const arcade=(piers,offset)=>{
              const mid=(piers[0]+piers.at(-1))/2;
              local(mid-x,0,offset,0,()=>arcades(piers.at(-1)-piers[0],
                piers.length-1,piers.map(v=>v-mid),null,rise));
            };
            // Stack the courtyard piers. No exposed shelf between floors.
            arcade(MIN_PIERS.filter(v=>v>=MIN_HALL.right),0);
            arcade([x-halfWidth,-53.29,-50.47,MIN_HALL.left],MIN_ATRIUM.back-MIN_NORTH.front);
          });
        for (let j = 0; j <= n; j++) {
          const cx = -halfWidth + (j * w) / n;
          const overStair = cores.some((c) => Math.abs(cx - c.x) < c.width / 2 + 0.19);
          const end = overStair ? lip : garageRear;
          // Terminate the parking beam at the shaft. The vestibule has
          // its own ceiling and cross-beam, clear of the lift indicator.
          const overCore = key==='mn' && cx+x > MIN_FIRST.left-.19 && cx+x < MIN_HALL.right+.19;
          const beamEnd = overCore ? MIN_FIRST.back - z : halfDepth;
          if ((key==='mw'||key==='mn') && overStair) continue;
          box(cx, 3.59, (end + beamEnd) / 2, 0.332, 0.34, beamEnd - end, 0xe5dbcd);
          if (
            cores.some((c) => Math.abs(cx - c.x) < 2.93) ||
            (key === 'cs' && cx > cfg.row[0] - 0.3 && cx < cfg.row[0] + (cfg.row[1] - cfg.row[0]) / 3 + 0.3)
          )
            continue;
          if (j % 2 === 1 && j < n) continue;
          if (key === 'mn' && cx + x > WEST_STORE.left && cx + x < GARAGE.r) continue;
          if (key === 'mw' && z - cx < WEST_STORE.end) continue;
          box(cx, 1.87-rise/2, 0.17, 0.493, 3.74+rise, 0.51, 0x9da4a2, mat.gray);
          box(cx, .338-rise, 0.17, 0.576, 0.676, 0.596, 0x817e79, mat.granite);
          wall(cx, 0.17, 0.56, 0.56, -rise, 3.77);
          k.contact(cx, 0.17, 2.21, 2.16, baseOffset + 0.019);
        }
        for (const s of [-1, 1]) {
          if (key !== 'mn' && key !== 'mw') gallery(w, 0, -rise, s * d * 0.243, 2.93, 4+rise, n, cores, true);
        }
      }
      const facilities = cfg.facilities || serviceRuns[key];
      if (facilities) addWashrooms(b, facilities, lip, reach-setback);
      if (key === 'cn') buildCounter(k, b, lip);
      if (key === 'cs') {
        // A localised tiered room leaves the adjoining first storey open.
        const span = (cfg.row[1] - cfg.row[0]) / 3,
          center = cfg.row[0] + span / 2;
        classroom(b, 13, 1, center, -hall / 2, span, reach, 0, 0, 'lecture', '阶梯教室');
        local(center, 0, -halfDepth + 0.385, PI, () => elevation(span, 0, 0, 4, 2, 0xa5a5a0, mat.gray));
      }
      for (let levelIndex = compact ? 0 : 1; levelIndex < floors; levelIndex++) {
        const floor = levelIndex + 1,
          y = step * levelIndex;
        let col = levelIndex === 1 ? 0x9ea3a2 : levelIndex === floors - 1 ? white : brick;
        let finish = levelIndex === 1 ? mat.gray : levelIndex === floors - 1 ? mat.base : mat.brick;
        if (compact) {
          col = 0xe3ddcd;
          finish = mat.facade;
        }
        if (!frontage) {
          local(0, 0, -halfDepth, PI, () => {
            if (central) {
              const end = 25.41,
                gap = 3.18;
              local(0, 0, 0, 0, () => elevation(2 * end, 0, y, step, 10, col, finish, { plain: true }));
              for (const s of [-1, 1]) {
                const start = end + gap;
                const width = halfWidth - start;
                local(s * (start + width / 2), 0, 0, 0, () =>
                  elevation(width, 0, y, step, 2, col, finish, { plain: true }),
                );
              }
            } else if(min) {
              // Keep each window group inside the same bay as its classroom.
              const [start,end,count]=cfg.row;
              const outer=key==='mn'?-halfWidth+staffSpan:-halfWidth;
              const face=(a,b,z,panes)=>{
                if (b-a>.05)local(-(a+b)/2,0,z,0,()=>elevation(b-a,0,y,step,panes,col,finish));
              };
              if(key==='mn'){
                face(-halfWidth,outer,0,3);
                face(start,MIN_NORTH.roomEdges[1]-x,0,4);
                face(MIN_NORTH.roomEdges[1]-x,end,0,4*(count-1));
              }else{
                face(outer,start,-setback,2);
                face(start,end,-setback,3*count);
              }
              face(end,halfWidth,-setback,3);
            } else elevation(w, 0, y, step, n, col, finish);
          });
          for (const s of [-1, 1]) {
            // Yi's west gable has a single opening, opposite Min's
            // gallery. Its return to the labs is entirely indoors.
            if (key==='yn' && s===-1) continue;
            if (key==='mn' && s===-1) {
              // Only the offices have outside windows. A solid return
              // closes the west end of the short passage between them.
              const {split}=MIN_STAFF;
              const run=split-MIN_NORTH.lip, end=(MIN_NORTH.lip+split)/2-z;
              box(-halfWidth,y+step/2,end,.284,step,run,col,finish);
              wall(-halfWidth,end,.22,run,y,y+step);
              box(-halfWidth+.152,y+step/2,end,.035,step,run,0xf2ecdf,mat.facade,false);
              box(-halfWidth+.17,y+.62,end,.035,1.24,run,0xe4e2d8,mat.tile,false);
              box(-halfWidth+.19,y+.067,end,.052,.134,run,0x736c61,mat.granite,false);
              for (const [back,front,bays] of [[MIN_NORTH.rear,MIN_NORTH.lip,2],[split,MIN_ATRIUM.back,2]]) {
                local(-halfWidth,0,(back+front)/2-z,-half,
                  ()=>elevation(front-back,0,y,step,bays,col,finish,{ plain:true }));
              }
              continue;
            }
            const endOpen = cfg.joint === s;
            const recess=setback;
            local(s * halfWidth, 0, (recess - (endOpen ? hall : 0))/2, s * half, () => {
              const size = d - recess - (endOpen ? hall : 0);
              if (key === 'mw' && !endOpen) {
                // In the school's wide view the gallery end opens to
                // the field. Only the bay behind the toilets is blind.
                const stop = size/2-hall, sideWidth=size-hall, sideX=-hall/2;
                box(sideX,y+step/2,0,sideWidth,step,.285,col,finish);
                wall(sideX,0,sideWidth,.22,y,y+step);
                box(sideX,y+step/2,-.151,sideWidth,step,.034,0xf0eada,mat.base,false);
                box(sideX,y+.604,-.178,sideWidth,1.177,.037,0xd5dbd0,mat.tile,false);
                box(sideX,y+1.194,-.188,sideWidth,.072,.068,0xb8aa95,mat.base,false);
                box(sideX,y+.074,-.191,sideWidth,.126,.075,0x80796b,mat.granite,false);
                balustrade(stop,size/2,0,y,step,col,finish,true,true);
                for(const [px,colWidth] of [[stop,.431],[size/2,.446]]) {
                  box(px,y+2,0,colWidth,4,.431,col,finish);
                  wall(px,0,colWidth,.431,y,y+step);
                }
              } else if (central || compact || !endOpen) {
                elevation(size, 0, y, step, 3, col, finish, { plain: true });
              } else {
                box(0, y + step / 2, 0, size, step, 0.23, col, finish);
                wall(0, 0, size, 0.23, y, y + step);
              }
            });
          }
          if (central) {
            // Track elevation of Cheng Yuan. The last full bay on each side
            // recedes behind the pillars and the short open balustrade.
            const unit = w / n;
            elevation(w - 4 * unit, halfDepth, y, step, n - 4, col, finish);
            for (const s of [-1, 1]) {
              const cx = s * (halfWidth - 2 * unit);
              local(cx, 0, 0, 0, () => {
                local(s * unit, 0, 0, 0, () =>
                  elevation(2 * unit, halfDepth - 1.62, y, step, 2, col, finish),
                );
                const z = halfDepth + 0.19;
                // The recessed glass no longer bounds the outer corner.
                // Match both reveals and the projecting end wall explicitly.
                wall(0, z - 0.82, 0.535, 2.39, y, y + step);
                wall(s * unit, z - 0.82, 0.362, 2.7, y, y + step);
                wall(1.5 * s * unit, halfDepth + 0.25, unit + 0.52, 0.59, y, y + step);
                k.railing((s * unit) / 2, z, unit, 0.212, y, y + 1.16);
                box(0, y + step / 2, z - 0.82, 0.535, step, 2.39, col, finish);
                box(s * unit, y + step / 2, z - 0.82, 0.362, step, 2.7, col, finish);
                box((s * unit) / 2, y + 0.446, z + 0.047, unit - 0.083, 0.919, 0.395, col, finish);
                box((s * unit) / 2, y + 0.893, z + 0.082, unit, 0.087, 0.482, white);
                box((s * unit) / 2, y + 3.728, z + 0.106, unit, 0.534, 0.403, col, finish);
                box((s * unit) / 2, y + 3.436, z + 0.078, unit, 0.092, 0.408, white);
                box((s * unit) / 2, y + 1.119, z + 0.02, unit, 0.053, 0.079, rail);
                for (let j = 1; j <= 4; j++)
                  box((s * j * unit) / 5, y + 1.026, z + 0.02, 0.036, 0.217, 0.044, rail);
              });
            }
          } else if (key === 'yn') {
            // Two groups of sashes above the first arch, then an open
            // passage into the blue return and the south gallery. The
            // north end of the adjoining classroom supplies the party wall.
            const face = (from, to, bays) => local((from+to)/2-x, 0, 0, 0, () => {
              const width = to - from;
              elevation(width, halfDepth, y, step, bays, col, finish, { sill: 1.12 });
              for (const side of [-1, 1]) {
                box(side*(width/2-.103), y+step/2, halfDepth+.067, .256, step, .301, col, finish);
              }
              box(0, y+.046, halfDepth+.168, width+.054, .149, .188, white);
            });
            face(YI_NORTH.wall, YI_RETURN.west, 2);
            face(YI_SOUTH.east, YI_NORTH.east, 3);
            const joint = YI_SOUTH.north - YI_NORTH.front;
            const start = YI_SOUTH.west - x;
            floorPad(start+hall/2, halfDepth+joint/2, hall, joint, y);
            box(start+hall/2, y+.003, halfDepth+joint/2, hall, .025, joint, 0xbd6652, mat.tile, false);
            const span = YI_SOUTH.depth - hall, mid = start + hall + span/2;
            // Let the plaster turn around the exposed end of the
            // classroom wall instead of stopping on its brick end face.
            const finishWidth = span + .05;
            box(mid, y+step/2, halfDepth, finishWidth, step, .104, 0xf1ece0, mat.facade, false);
            box(mid, y+.604, halfDepth-.061, finishWidth, 1.19, .029, 0xd8dfd6, mat.tile, false);
            box(mid, y+1.19, halfDepth-.07, finishWidth, .065, .057, 0xb9a796, mat.base, false);
            box(mid, y+.062, halfDepth-.082, finishWidth, .124, .067, 0x81796c, mat.granite, false);
          } else if (key === 'ys' && levelIndex > 0) {
            // The enclosed gallery beside the curved blue glass has broad
            // window groups. Keep the lower arcade and corridor continuous.
            const bay=w/n;
            // The first bay opens onto the covered return. Next is the
            // broad end panel visible behind the narrow curtain wall.
            const left=-halfWidth+bay;
            const back=left+bay/2;
            box(back,y+step/2,halfDepth,bay,step,.296,col,finish);
            box(back,y+step/2,halfDepth-.16,bay,step,.039,0xede7da,mat.facade);
            box(back,y+.047,halfDepth+.169,bay,.134,.19,white);
            wall(back,halfDepth,bay,.263,y,y+step);
            const windows=6;
            seededLayout(7753 + levelIndex, () =>
              local(bay,0,0,0,()=>elevation(
                w-2*bay,halfDepth,y,step,windows,
                levelIndex===1?0xb58a77:col,levelIndex===1?mat.brick:finish,
              )));
            for (let j=0;j<windows;j++) {
              const a = left+bay+j*(w-2*bay)/windows;
              box(
                a,
                y + 2,
                halfDepth + 0.234,
                0.47,
                4,
                0.46,
                levelIndex === 5 ? white : brick,
                levelIndex === 5 ? mat.facade : mat.brick,
              );
              box(a, y + 0.211, halfDepth + 0.261, 0.644, 0.173, 0.491, white);
            }
          } else if (key === 'q' && levelIndex > 0) {
            // The pale window wall faces the fire-drill court. Preserve
            // the original gallery, room addresses and stair behind it.
            elevation(w, halfDepth, y, step, n+1, 0xcfc6b2, mat.facade, { sill: .968 });
            box(0, y-.159, halfDepth+.155, w+.116, .103, .387, 0xc1b9a8, mat.granite);
          } else if (!compact || levelIndex > 0) {
            const minParapet = ['mn', 'mw', 'cs', 'cn'].includes(key);
            const minWing=key==='mn'||key==='mw';
            if(key==='mn'){
              const a=MIN_ATRIUM, north=MIN_NORTH;
              // Continue the classroom parapet past stair 2. The red
              // runner meets the forward-facing portal, not a return bay.
              balustrade(a.right-x, halfWidth, halfDepth, y,step,col,finish,true,true);
              const h = y===4 ? .668 : .925;
              const length=halfWidth-(a.right-x), cx=halfWidth-length/2;
              box(cx,y+h/2,halfDepth-.05,length,h,.064,0xf1ebde,mat.tile,false);
              box(cx,y+.046,halfDepth-.091,length,.092,.027,0x958c7c,mat.granite,false);
              const face=(cx,from,to,c)=>{
                box(cx-x,y+step/2,(from+to)/2-z,.17,step,to-from,c,finish);
                wall(cx-x,(from+to)/2-z,.17,to-from,y,y+step).pad=.123;
              };
              face(a.right,north.front,MIN_HALL.back,col);
              const staffRight=MIN_STAFF.east;
              box((x-halfWidth+staffRight)/2-x,y+step/2,a.back-z,staffRight-x+halfWidth,step,.15,col,finish);
              wall((x-halfWidth+staffRight)/2-x,a.back-z,staffRight-x+halfWidth,.15,y,y+step);
              floorPad(MIN_TURN.x-x,a.back-z+.11,MIN_TURN.width,.22,y);
            } else {
              const end=key==='mw'?z-MIN_ATRIUM.front:halfWidth;
              balustrade(-halfWidth,end,halfDepth,y,step,col,finish,minParapet,minWing);
            }
            const piers = key==='mn' ? MIN_PIERS.map(v=>v-x)
              : key==='mw' ? WEST_PIERS : Array.from({length:n+1},(_,j)=>-halfWidth+j*w/n);
            for(const [j,a] of piers.entries()) {
              if(key==='mn' && a<MIN_ATRIUM.right-x)continue;
              if(key==='mw' && a>z-MIN_ATRIUM.front)continue;
              if ((j === 0 && (cfg.joint === -1||key==='mw')) || (j === piers.length-1 && cfg.joint === 1)) continue;
              // Stop the pier behind the outer skin of the spandrel.
              const firstPier = key==='mn' && piers[j]===MIN_HALL.right-x;
              const depth = firstPier ? .919 : .47;
              const offset = (depth-.47)/2 + (minWing ? .021 : 0);
              box(a, y+step/2, halfDepth-offset, .429, step, depth, col, finish);
              wall(a, halfDepth-offset, .43, depth, y, y+step);
              if(firstPier) pierNotice(k,a,y,halfDepth);
            }
          }
        }
        if (min) {
          const cut=key==='mn'?MIN_HALL.right-(x-halfWidth):0;
          const bays=key==='mn'?Math.round(n*(w-cut)/w):n;
          local(cut/2,0,0,0,()=>minPassage(k,w-cut,y,corridor,hall,step,bays,key==='mn'?MIN_PASSAGE.alongZ-MIN_NORTH.lip:null));
          for(let j=0;j<bays;j++) light(cut/2+(w-cut)*((j+.5)/bays-.5),y+step-.423,corridor+.22);
        } else if(central)innerPassage(k,w,y,corridor,hall,step);
        else gallery(w,0,y,corridor,hall,step,n,cores);
        if (key === 'mw') {
          // Extend the gallery paving across the short joint to the north
          // wing. The field end has a level floor and light from the west.
          box(halfWidth + 0.099, y - 0.008, corridor, 0.205, 0.036, hall, 0xbd6652, mat.tile, false);
        }
        // Return beam at the corridor soffit and the darker strip of clerestory
        // glass visible from below in the old Min Yuan courtyard photo.
        if (key === 'mn' || key === 'mw') {
          const cx = key==='mn' ? (MIN_HALL.right-(x-halfWidth))/2 : 0;
          const length = w - 2*cx;
          box(cx, y + step - 0.36, halfDepth - 0.463, length, 0.448, 0.519, 0xe6dfce);
          box(cx, y + step - 0.364, halfDepth - 1.607, length, 0.165, 1.851, 0xada8a1, mat.base, false);
          box(cx, y + step - 0.187, lip + 0.442, length, 0.38, 0.843, 0xb8b3a6, mat.base, false);
        }
        if (central) {
          for (const s of [-1, 1]) {
            for (let u = 0; u < 4; u++) {
              let no = 2 * u + (s === -1 ? 4 : 3);
              classroom(
                b,
                no,
                floor,
                (u - 1.5) * 8.4,
                s * (halfDepth / 2 + hall / 4),
                8.4,
                halfDepth - hall / 2,
                s === -1 ? 0 : PI,
                chengClass(floor, no),
              );
            }
            // A pair of rest bays overlooks the track at each end.
            for (let v = 0; v < 2; v++) {
              const xx = s * (23.56 + v * 9.22);
              for (const t of [-1, 1]) {
                const z = 5.51 + t * 0.42;
                box(xx, y + 0.433, z, 3.395, 0.08, 0.67, 0xa67353);
                for (let n of [-1, 1]) box(xx + n * 1.18, y + 0.21, z, 0.135, 0.429, 0.51, 0x52575c);
                wall(xx, z, 3.45, 0.67, y, y + 0.48);
              }
              box(xx, y + 0.822, 5.51, 3.42, 0.79, 0.107, 0xa56b45);
            }
          }
        } else {
          if (key === 'mn') {
            const a=MIN_STAFF, cx=(a.east+a.west)/2-x;
            classroom(b,7,floor,cx,a.firstZ-z,a.span,a.east-a.west,half,0,'office','教师办公室（一）');
            classroom(b,8,floor,cx,a.secondZ-z,a.east-a.west,MIN_ROOM.depth,0,0,'office','教师办公室（二）');
            // Cap the narrow joints on either side of the stair walls.
            // The three sets of door jambs all stay on the gallery line.
            const halfStair = MIN_SECOND.width / 2;
            for (const [left,right] of [
              [MIN_NORTH.roomsEnd, MIN_SECOND.x - halfStair],
              [MIN_SECOND.x + halfStair, MIN_NORTH.wc0],
            ]) {
              box((left+right)/2-x, y+step/2, lip, right-left, step, .186, 0xeee8d9, mat.facade);
            }
            const returnWidth = MIN_LINK.left - MIN_NORTH.wc1;
            const returnX = halfWidth - returnWidth/2;
            box(returnX, y+step/2, lip, returnWidth, step, .177, 0xf1eee5, mat.facade);
            box(returnX, y+.66, lip+.071, returnWidth, 1.32, .071, 0xe7e4dc, mat.tile, false);
            box(returnX, y+1.32, lip+.08, returnWidth, .043, .092, 0xb8b2a5, mat.base, false);
            box(returnX, y+.073, lip+.08, returnWidth, .146, .102, 0x80786d, mat.granite, false);
            wall(returnX,lip,returnWidth,.183,y,y+step);
          }
          const [start, end, count] = cfg.row;
          const edges = key==='mn' ? MIN_NORTH.roomEdges : null;
          for (let j = 0; j < count; j++) {
            const content = cfg.assign(floor, j);
            const width = edges ? edges[j+1]-edges[j] : (end-start)/count;
            const center = edges ? (edges[j]+edges[j+1])/2-x : start + width*(j+.5);
            classroom(
              b,
              content[0],
              floor,
              center,
              (setback - hall) / 2,
              width,
              reach-setback,
              0,
              ...content.slice(1),
            );
          }
        }
      }
      if (!compact) {
        // Isolated piers and projecting mouldings preserve the historic
        // rhythm without filling the classrooms with the old façade boxes.
        if (central) {
          const size = (w / n) * 2.24;
          // The narrow blank end bay carries the white school ethos in
          // the 2019 view taken across the north court.
          for (const [j, words] of ['刻苦', '奋争', '活泼', '谨严'].entries()) {
            board(
              -halfWidth + (w / n) * 0.49,
              17.96 - j * 2.027,
              halfDepth + 0.608,
              3.834,
              1.601,
              labelTexture(words, {
                w: 432,
                h: 192,
                size: 145,
                margin: 0.048,
                ink: '#f6ecdb',
                relief: true,
                font: '600 145px "Kaiti SC",STKaiti,serif',
              }),
            );
          }
          for (const s of [-1, 1]) {
            const u = s * (halfWidth - (0.49 * w) / n);
            box(u, 13.95, halfDepth + 0.25, w / n + 0.48, 12.07, 0.522, brick, mat.brick);
            box(u, 6, halfDepth + 0.25, w / n + 0.48, 4, 0.528, 0x9aa1a1, mat.gray);
            for (const y of [4.065, 4.885, 7.24, 8.02, 19.96])
              box(u, y, halfDepth + 0.291, w / n + 0.59, 0.113, 0.687, 0xf1e6d4, mat.granite);
            local(s * (halfWidth - 0.019), 0, halfDepth - 3.112, s * half, () => {
              box(0, 13.904, 0.128, 6.896, 12.158, 0.335, brick, mat.brick);
              box(0, 6, 0.13, 6.896, 4, 0.334, 0x9ca2a3, mat.gray);
              for (const y of [4.065, 4.885, 7.24, 8.02, 19.96]) box(0, y, 0.14, 6.947, 0.117, 0.47, 0xeee8d8);
            });
            box(u, 22.11, halfDepth + 0.302, w / n + 0.51, 3.91, 0.561, white);
            box(u,height+.286,halfDepth-1.78,w/n+.644,.955,5.27,white,mat.facade);
            cornice(u, height + 1.098, halfDepth - 1.78, w/n+.75,5.419);
            box(s*(halfWidth-1.5*w/n),height+.116,halfDepth-1.98,w/n,.355,5,white,mat.facade);
            cornice(s*(halfWidth-1.49*w/n),height+.389,halfDepth-1.966,w/n+.03,5.051);
            box((s * size) / 2, 14, halfDepth + 0.31, 0.37, 20, 0.73, white);
          }
          for (let i = 1; i < 6; i++) {
            const h = i * 4;
            const z = halfDepth + 0.423;
            box(0, h + 0.118, z, size, 0.345, 0.927, 0xf8edd2, mat.facade);
            box(0, h + 0.52, z, size, 0.582, 0.664, 0xe5dfcf, mat.facade);
            box(0, h + 3.63, z, size, 0.698, 0.64, white, mat.facade);
            for (let a = 0; a <= 12; a++) {
              const cx = size * (a / 12 - 0.5);
              box(cx, h + 2.038, z + 0.169, a % 6 ? 0.062 : 0.403, 2.643, 0.457, white, mat.base, false);
              if (a < 12)
                put(
                  'plane',
                  cx + size / 24,
                  h + 2.036,
                  z + 0.266,
                  size / 12 - 0.032,
                  2.422,
                  1,
                  0xd1ebef,
                  mat.glass,
                  0,
                  false,
                );
            }
            box(0, h + 2.598, z + 0.341, size, 0.077, 0.123, 0xf4eedc);
          }
          for (let j = 1; j < n; j++) {
            const a = w * (j / n - 0.5);
            if (Math.abs(a) < size * 0.5) continue;
            box(a, 14, halfDepth + 0.156, 0.268, 11.985, 0.386, 0xb6705c, mat.brick);
            box(a, 22, halfDepth + 0.192, 0.287, 3.86, 0.418, white);
            box(a, 6, halfDepth + 0.136, 0.27, 3.79, 0.381, 0x969b9c, mat.gray);
            for (let h of [8, 12, 16, 20])
              box(a, h, halfDepth + 0.241, 0.411, 0.113, 0.573, white, mat.base, false);
          }
          // Short returns and a projecting cap over the centre.
          for(const s of [-1,1]){
            const xx=s*size/2;
            box(xx,14.11,halfDepth+.612,.423,20.22,1.06,0xefe9d6,mat.facade);
            const a=s*(halfWidth-2*w/n);
            box(a,14.08,halfDepth+.493,.457,11.89,.994,brick,mat.brick);
            box(a,22,halfDepth+.49,.476,4,.96,white,mat.facade);
            for(let yy of [8,12,16,20,23.48])box(a,yy,halfDepth+.594,.751,.159,.979,white);
            box(a/2+xx/2,24.153,halfDepth-2.64,Math.abs(a-xx),.452,6.681,white,mat.facade);
            cornice(a/2+xx/2,height+.417,halfDepth-2.74,Math.abs(a-xx)+.031,6.614);
          }
          cornice(0, height + 4, halfDepth - 2.33, size+.339, 7.325);
          box(0, height + 2, halfDepth - 2.41, size, 4, 5.83, white);
          wall(0, halfDepth - 2.41, size, 5.83, height, height + 4);
          for (const s of [-1, 1])
            windowBay(s * size * 0.237, height + 1.879, halfDepth + 0.54, size * 0.415, 2.88, 4, false);
        }
        if (sign) {
          const sx = central ? halfWidth - (0.49 * w) / n : -halfWidth + 2.49;
          if (!central) {
            box(sx, 14.05, halfDepth + 0.372, 5, 20, 0.395, brick, mat.brick);
            box(sx, 22.13, halfDepth + 0.422, 5, 3.83, 0.431, white);
          }
          board(
            sx,
            16.2,
            halfDepth + (central ? 0.664 : 0.68),
            2.55,
            5.18,
            labelTexture(sign, { w: 256, h: 512, size: 158, vertical: true, ink: '#ffdf91', relief: true }),
          );
        }
        for (let a of cores) {
          box(a.x, height + 1.19, a.lip - 2.91, 5.06, 2.2, 5.56, 0xdccfbb);
          box(a.x, height + 2.38, a.lip - 2.91, 5.52, 0.19, 5.88, white);
          wall(a.x, a.lip - 2.91, 5.12, 5.69, height, height + 2.5);
          for (let j = -1; j <= 1; j++)
            box(a.x + 1.29 * j, height + 1.09, a.lip - 0.124, 0.89, 0.71, 0.19, 0x8d9696);
        }
        for (let a = 0; a < 4; a++)
          local(0, height + 0.25, setback/2, a * half, () =>
            box(0, 0.33, (a % 2 ? w : upperDepth) / 2 - 0.21, a % 2 ? upperDepth : w, 0.68, 0.25, white),
          );
      }
    });
  }

  // Twelve indicative positions per Cheng floor and six per Min floor.
  // No date-specific roster or private student data is used.
  function chengClass(floor, slot) {
    return floor > 5 || slot > 12 ? 0 : (floor < 4 ? 100 : 200) + (floor % 2) * 12 + slot;
  }
  function minClass(floor, slot) {
    return floor>=2 && floor<=5 ? 300 + (floor - 2) * 6 + slot : 0;
  }
  const science = (floor, j) =>
    floor === 3 && j === 1
      ? [j + 1, 0, 'meeting', '会议室']
      : [
          j + 1,
          0,
          'lab',
          ['物理实验室', '化学实验室', '生物实验室', '科学活动室', '综合实验室'][Math.max(0, floor - 2)],
        ];
  return {
    northWest() {
      wing({
        key: 'mn',
        name: '敏苑',
        wing: '北楼',
        x: -30,
        z: (MIN_NORTH.rear+MIN_NORTH.front)/2,
        w: 56,
        d: MIN_NORTH.front-MIN_NORTH.rear,
        n: 10,
        joint: 1,
        // Stair 1 is the glazed portico stair, created in corner-stair.js.
        stairs: [[MIN_SECOND.x + 30, 2]],
        row: [MIN_NORTH.rooms + 30, MIN_NORTH.roomsEnd + 30, 3],
        assign: (f,i) => [4+i,minClass(f,4+i)],
      });
      wing({
        key: 'mw',
        name: '敏苑',
        wing: '西楼',
        x: -52,
        z: -59,
        w: 36,
        d: 13,
        rot: half,
        // Nine bays on the long elevation in the school's banner.
        n: 9,
        joint: 1,
        // From the field: washrooms, the stair bay, then three classrooms
        // in ascending order toward the staff rooms.
        stairs:[[MIN_WEST.stair,3]],
        row:[MIN_WEST.rooms,18,3],
        assign:(f,i)=>[i+1,minClass(f,i+1)],
      });
    },
    northEast() {
      wing({
        key: 'yn',
        name: '毅苑',
        wing: '北楼',
        x: (YI_NORTH.east+YI_NORTH.wall)/2,
        z: (YI_NORTH.front+YI_NORTH.back)/2,
        w: YI_NORTH.east-YI_NORTH.wall,
        d: YI_NORTH.front-YI_NORTH.back,
        n: YI_NORTH.bays,
        stairs: [[12.754, 1]],
        row: [YI_NORTH.entry-(YI_NORTH.east-YI_NORTH.wall)/2, serviceRuns.yn.a, 3],
        assign: science,
      });
      wing({
        key: 'ys',
        name: '毅苑',
        wing: '南楼',
        x: YI_SOUTH.x,
        z: YI_SOUTH.z,
        w: YI_SOUTH.length,
        d: YI_SOUTH.depth,
        n: 6,
        rot: -half,
        joint: -1,
        // The blue corner has a plain end panel above the open arcade.
        stairs: [[12.34, 2]],
        row: [-15.08, 9.98, 3],
        assign: (f, i) => [4 + i, 0, 'class', '多媒体教室'],
      });
    },
    east() {
      wing({
        key: 'cc',
        name: '诚苑',
        wing: '中楼',
        x: 21,
        z: 13,
        w: 76,
        d: 16,
        rot: -half,
        n: 14,
        central: true,
        sign: '诚苑',
        stairs: [
          [-20.17, 2],
          [20.17, 1],
        ],
      });
      wing({
        key: 'cn',
        name: '诚苑',
        wing: '北翼',
        x: 46,
        z: -19,
        w: 34,
        d: 13,
        n: 7,
        joint: -1,
        stairs: [[13.49, 4]],
        row: [-17, serviceRuns.cn.a, 3],
        assign: (f, i) => (i === 0 ? [14, 0, 'office', '教师办公室'] : [3 - i, chengClass(f, 3 - i)]),
      });
      wing({
        key: 'cs',
        name: '诚苑',
        wing: '南翼',
        x: 46,
        z: 45,
        w: 34,
        d: 13,
        rot: PI,
        n: 7,
        joint: 1,
        stairs: [[-13.49, 3]],
        row: [serviceRuns.cs.b, 17, 3],
        assign: (f, i) => [13 - i, chengClass(f, 13 - i)],
      });
      seededLayout(1212004,()=>mediaHall(k,{classroom,floorPad,light}));
    },
    ancillary(x, z, w, d, floors, name) {
      wing({
        name,
        key: 'q',
        wing: '主楼',
        compact: true,
        x,
        z,
        w,
        d,
        floors,
        step: 3.65,
        n: 7,
        stairs: [[-w / 2 + 2.64, 1]],
        row: [-w / 2 + 5.1, serviceRuns.q.a, 2],
        assign: (f, i) => [i + 1, 0, 'reading', f === 1 ? '阅览室' : '自习室'],
      });
    },
    zheng(x, z, w, d, west) {
      wing({
        name: '正苑',
        key: west ? 'zw' : 'ze',
        wing: west ? '西楼' : '东楼',
        compact: true,
        frontage: true,
        x,
        z,
        w,
        d,
        rot: PI,
        n: 8,
        floors: west ? 4 : 6,
        step: west ? 3.75 : 3.27,
        stairs: [
          [-w / 2 + 2.79, 1],
          [w / 2 - 2.79, 2],
        ],
        facilities: { a: w / 2 - 11.084, b: w / 2 - 5.192, men: 1 },
        row: [-w / 2 + 5.17, w / 2 - 11.084, west ? 3 : 5],
        assign: (f, i) =>
          west && f === 2 && i === 1
            ? [i + 1, 0, 'auditorium', '报告厅']
            : !west && f === 5 && i === 2
              ? [i + 1, 0, 'meeting', '会议室']
              : [i + 1, 0, west ? 'reading' : 'office', west ? (f === 1 ? '阅览室' : '图书室') : '办公室'],
      });
    },
    entry,
    finish() {
      k.directory = makeDirectory(k.rooms);
      names.bake();
      numbers.bake();
    },
  };
}
