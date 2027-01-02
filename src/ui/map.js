import { paintNorthCourt } from '../grounds/court-finish.js';
import { constrained } from '../engine/viewport.mjs';
import { MEDIA } from '../grounds/media-hall.js';
import { GARDEN } from '../grounds/east-garden.js';
import { EAST_RETURN as eastReturn } from '../grounds/east-court.js';
import { EAST } from '../grounds/east-gate.js';
import { faceOfBend } from '../grounds/motto-bank.js';
import { SOUTH, GATE, edgeRun } from '../grounds/south-grade.mjs';
import { wenhua, lanePoint, lanes } from '../streets/wenhua-path.mjs';
import { BED, benchX, benchZ } from '../grounds/flower-terrace.js';
import { PRACTICE, APRON, onBadminton } from '../grounds/courtyard.js';
import { fieldLines } from '../grounds/field-edge.js';
import { where, facilityAt } from '../engine/directory.js';
import {
  BRIDGES,
  routes,
  withinBounds,
  onBridge,
  level,
  NORTH as lane, TRACK,
  YARD,
  wenchangX,
  GARAGE as g,
  MIN_SECOND as two, MIN_WEST, MIN_SIDE_ROOM as store,
  MIN_ACCESS as access, onMinRamp,
  MIN_HALL as hall, MIN_FIRST as first, MIN_TURN as turn, MIN_ATRIUM as atrium, MIN_ROOM, MIN_STAFF, WEST_MOUTH as mouth, MIN_NORTH as north,
  MIN_LINK as link, YI_NORTH as yi, WEST_STORE, YI_RETURN as elbow, YI_SOUTH as south, inYiReturn,
  garageJoin as join,
  WEST_BIKES as route, westBikeAisles,
  parkingPart,
} from '../grounds/terrain.js';
import { findSpot, spots, rampEntrance } from './spots.js';
import { pitches } from '../grounds/volleyball.js';
import { clamp, PI, TAU } from '../engine/kit.js';
import { icon } from './icons.js';

const $ = (id) => document.getElementById(id);
// In the west wing the flights run along X. Include the level landing
// between the first riser and the doorway on all three maps.
const westDepth = MIN_WEST.length + MIN_WEST.front;
const westStair = {x:route.doorX-westDepth/2, z:route.stairZ, w:westDepth, d:MIN_WEST.width};
const westPins = new Set(['sidegate', 'yardlane', 'wenchang', 'alley']);
const courtPins = new Set(['mediahall','badminton', 'terrace', 'bloom', 'basin', 'innergame']);
const primaryPins = new Set(
  'gate zheng track cheng walk wenhua hotel motto min yi court aerial anniversary arcade qinxue eastgate eastwalk terrace avenue westbridge weststeps eastbridge northlane slope bikes sidegate streetview bridgewalk bridgeface racks garden'.split(
    ' ',
  ),
);
const streetPins = new Set(
  'avenue traffic wenhua hotel streetview westbridge weststeps eastbridge bridgewalk bridgeface noodles crossing'.split(' '),
);
// A quarter circle, drawn in both world and minimap coordinates.
function glassCurve(c, x, z, radius, color) {
  c.beginPath();
  c.moveTo(x,z);
  c.arc(x,z,radius,Math.PI,Math.PI/2,true);
  c.closePath();
  c.fillStyle=color;
  c.fill();
}
function baseMap(ctx, k) {
  const c = ctx;
  const rect = (x, z, w, h, col, r = 0, line = 0) => {
    c.beginPath();
    if (c.roundRect) c.roundRect(x - w / 2, z - h / 2, w, h, r);
    else c.rect(x - w / 2, z - h / 2, w, h);
    if (line) {
      c.lineWidth = line;
      c.strokeStyle = col;
      c.stroke();
    } else {
      c.fillStyle = col;
      c.fill();
    }
  };
  rect(0, 0, 1200, 1200, '#283e3b');
  for (let row = -13; row < 14; row++)
    for (let col = -12; col < 13; col++) {
      let x = col * 35,
        z = row * 31;
      if ((Math.abs(x) < 80 && z > -119 && z < 135) || (z > 74 && z < 146)) continue;
      rect(x, z, 34.2, 30.2, '#2c4642', 2);
      rect(x - 2, z - 3, 24, 18, '#40574f', 1);
      rect(x - 2, z - 3, 24, 18, '#4c6256', 1, 0.38);
    }
  for (let x of [-65.5, 70]) rect(x, 1, 10, 205, '#74786b');
  c.strokeStyle = '#74786b';
  c.lineWidth = 12.34;
  c.beginPath();
  for (const z of [-100, YARD.turnZ, YARD.joinZ, 102]) c.lineTo(wenchangX(z), z);
  c.stroke();
  rect((YARD.laneX + YARD.alleyX) / 2, YARD.turnZ, YARD.laneX - YARD.alleyX, 9.12, '#aaa38e');
  for (const s of [-1, 1]) {
    rect(YARD.outerX, YARD.turnZ + s * 3.89, 1.47, 2.78, '#cd8157', 0.12);
    for (let i = 0; i < 7; i++) rect(-119.6 + 7.43 * i, YARD.turnZ + s * 4.93, 2.98, 3.04, '#658548', 1.43);
  }
  for(const a of lanes){
    for(const side of [-1,1]){
      c.save();
      c.translate(a.x,a.z);
      c.rotate(-a.angle);
      rect(side*10.71,a.length/2,8.55,a.length-.42,'#976951',.18);
      rect(side*10.68,a.length/2,7.89,a.length-.98,'#d3a46d',.18);
      c.restore();
    }
  }
  c.lineJoin='round';
  c.beginPath();
  for(const [x,z] of wenhua)c.lineTo(x,z);
  c.strokeStyle='#e4c99c';c.lineWidth=12;c.stroke();
  c.strokeStyle='#847e72';c.lineWidth=6.44;c.stroke();
  for(let i=0;i<13;i++){
    const [x,z]=lanePoint(18.73+i*9.48,(i%2?-1:1)*4.04);
    rect(x,z,3.14,3.14,'#6d8b46',1.55);
  }
  c.save();c.translate(-143,253);c.rotate(.16);rect(0,0,13,22,'#ffe5ba',1);
  rect(0,0,12,21,'#b97249',1);c.restore();
  rect(0, 116.76, 980, 46, '#bcb390');
  for (let z of [105.8, 127.65]) rect(0, z, 980, 3.12, '#988e78');
  for (let z of [108.44, 124.83]) rect(0, z, 980, 2.49, '#62804a');
  rect(0, 116.69, 980, 14.26, '#77776d');
  rect(0, 120.21, 980, 0.63, '#dcc26a');
  for (let x = -254; x < 260; x += 8) for (let z of [113.16, 116.78]) rect(x, z, 4, 0.27, '#cfc7ac');
  for (let x of [-204, -186, -164, -127, -103, -81, 83, 105, 128, 151, 174, 197]) {
    rect(x, 81, 20, 17, '#877660', 0.5);
    rect(x, 81, 18.8, 15.7, '#a09580', 0.6);
  }
  for (let x of [-207, -184, -117, -92, -67, -24, 0, 38, 82, 107, 132, 174, 197]) {
    rect(x, 149, 22, 20, '#877660', 0.5);
    rect(x, 149, 20.6, 18.7, '#9b9587', 0.6);
  }
  for (const r of routes) {
    const w = Math.abs(r.x1 - r.x0) || 3.7,
      d = Math.abs(r.z1 - r.z0) || 3.7,
      x = (r.x0 + r.x1) * 0.5,
      z = (r.z0 + r.z1) * 0.5;
    rect(x + 0.7, z + 1.2, w + 1.4, d + 1.4, '#323d3bbf', 0.4);
    rect(x, z, w + 0.8, d + 0.8, '#fcf1d1', 0.33);
    rect(x, z, w - 0.4, d - 0.4, r.deck ? '#d2b897' : '#b4755c', 0.3);
    if (!r.deck) for (let i = 0; i < w; i += 1.3) rect(x - w * 0.5 + i, z, 0.13, d - 0.7, '#fff5dd');
  }
  rect(3, -5, 127, 186, '#57786b', 3);
  rect(3, 1, 122, 178, '#c6b990', 1);
  rect(2, 95, 129, 12, '#c0b593', 1);
  rect(2, -3, 11, 165, '#e1cea0');
  rect(42, -44, 35.5, 11.26, '#bfb38f', 1.6);
  rect(5, 13.32, 18, 78, '#d7cba4');
  for (const [x, steps, delta] of [
    [-4.16, 3, 0.57],
    [12, 2, 0.525],
  ]) {
    for (let j = 0; j < steps; j++) rect(x + j * delta, 13.32, 0.236, 78, '#a79477');
  }
  rect(4.2, 13.85, 2.66, 80.6, '#83a06b');
  const { left: yardL, right: yardR, start: yardN, end: yardS, drain } = APRON;
  rect((yardL + yardR) / 2, (yardN + yardS) / 2, yardR - yardL, yardS - yardN, '#b66454', 0.1);
  rect((yardL + yardR) / 2, drain, yardR - yardL, 0.229, '#8b7765');
  for(const z of PRACTICE.centres){
    const {x,w,d}=PRACTICE;
    rect(x,z,w,d,'#418471');
    rect(x,z,w,d,'#f6e7bf',0,.22);
    for(const sign of [-1,1]){
      rect(x,z+sign*1.98,w,.18,'#f6e7bf');
      rect(x+sign*(w/2-.46),z,.126,d,'#f6e7bf');
      rect(x,z+sign*(d/2-.76),w,.097,'#f6e7bf');
      rect(x,z+sign*(d/4+.99),.117,d/2-1.98,'#f6e7bf');
    }
  }
  rect(BED.x, BED.z, BED.w + 0.65, BED.d + 0.43, '#93382d', 0.86);
  rect(BED.x, BED.z, BED.w - 0.66, BED.d - 0.61, '#708f41', 0.54);
  for (const z of benchZ) rect(benchX, z, 0.78, 2.67, '#846341', 0.143);
  for (const p of pitches) {
    c.save();
    c.translate(p.x, p.z);
    c.rotate(-p.a);
    rect(0, 0, 20.45, 11.58, '#ba5f4f', 0.1);
    rect(0, 0, 18, 9, '#428879');
    rect(0, 0, 18, 9, '#f6e7bf', 0, 0.271);
    for (let x of [-3, 0, 3]) rect(x, 0, 0.221, 9, '#f6e7bf');
    rect(0, 0, 0.453, 10.492, '#224948');
    c.restore();
  }
  rect(36.55, 69.83, 36.68, 0.76, '#ac8741');
  {
    const {west,east,north:trackN,length:trackLength,lanes:count,inset,pitch}=TRACK;
    const width=east-west, tx=(east+west)/2,tz=trackN+trackLength/2;
    rect(tx,tz,width,trackLength,'#66968a',1);
    rect(tx,tz,width-2*inset,trackLength-2*inset,'#ba6249',width/2-inset);
    rect(west+inset+count*pitch/2,trackN+inset+width/4,count*pitch,width/2,'#ba6249');
    const inside=inset+count*pitch;
    rect(tx,tz,width-2*inside,trackLength-2*inside,'#669d82',width/2-inside);
    for(let j=0;j<=count;j++){
      const offset=inset+j*pitch;
      rect(tx,tz,width-2*offset,trackLength-2*offset,'#edab79',width/2-offset,.21);
      rect(west+offset,trackN+inset+width/4,.19,width/2,'#edab79');
    }
  }
  // The overview and the model share the post-2016 court drawing.
  rect(-20.2, -56.4, 49.75, 39.75, '#cfc7ac', 0.6);
  if (k.modernCourt) paintNorthCourt(c, true);
  else {
    rect(-30.14, -55.422, 15, 26.344, '#f8f3d7', 0.23, 0.46);
    rect(-30.14, -55.422, 15, 0.35, '#f5f0d7');
    rect(-30.14, -55.422, 3.6, 3.6, '#ede9d0', 1.8, 0.31);
    for (const [x, z, w, d] of [
      [-30.14, -65.70, 4, 5.7],
      [-30.14, -45.1, 4, 5.7],
      [-12.78, -68.79, 4, 5.7],
      [-7.98, -51.66, 5.7, 4],
    ])
      rect(x, z, w, d, '#fff7e1', 0.27, 0.366);
  }
  for (let [a, b] of [
    [-30, 0.5],
    [-30, 31.5],
  ])
    for (let d of [-8.25, 8.25]) {
      const x = a + d;
      rect(x, b, 15, 28, '#468176');
      rect(x, b, 15, 28, '#d7ddae', 0, 0.48);
      rect(x, b, 15, 0.32, '#d7ddae');
      rect(x, b, 3.6, 3.6, '#d7ddae', 1.8, 0.3);
      for (let s of [-1, 1]) rect(x, b + s * 11, 5, 5.8, '#c09664');
    }
  for (let { x, z, w, d } of k.layout) {
    rect(x + 1.6, z + 1.8, w, d, '#28382d93', 0.5);
    rect(x, z, w, d, '#fbe0a6', 0.55);
    rect(x, z, w - 1.34, d - 1.34, '#d79562', 0.5);
    rect(x, z, w - 2.89, d - 2.89, '#d9aa6e', 0.3);
  }
  rect((g.l + g.r) / 2, (g.lip+g.back)/2, g.r - g.l, g.lip - g.back, '#526c6c', 0.45);
  const {foot,head,stair,width:stairWidth}=MEDIA;
  rect((foot+head)/2,stair,head-foot,stairWidth,'#ba7248');
  for(let n=0;n<13;n++)rect(foot+(head-foot)*(n+.5)/13,stair,.146,stairWidth,'#f7dcaa');
  for (const [x, color, direction] of [
    [g.cycleX, '#2d745a', -1],
    [g.motorX, '#436c8e', 1],
  ]) {
    rect(x, (g.door + g.lip) / 2, g.lane + 0.39, g.door - g.lip, color);
    rect(x, (g.door + g.lip) / 2, 0.207, 5.132, '#ffedc6');
    for (let i = 0; i < 5; i++)
      rect(x, (g.door + g.lip) / 2 + direction * (2.34 - i * 0.241), 0.321 * (1 + i), 0.263, '#ffedc6');
  }
  rect((join.left+g.r)/2,(g.door+g.lip)/2,g.r-join.left,g.door-g.lip,'#526c6c');
  rect(join.laneX,(join.lobby+g.stairZ)/2,1.32,join.lobby-g.stairZ,'#efd098');
  rect((join.laneX+two.x)/2,join.lobby,two.x-join.laneX+1.31,1.37,'#efd098');
  rect(two.x,two.lip-two.length/2,two.width,two.length,'#ae6140',.23);
  const bank = k.layers.get('bank');
  if (bank?.visible) for (const { x, z, w, d } of bank.walls) {
    rect(x, z, w, d, '#9a4234', 0.236);
    rect(x, z + d / 2, w, 0.467, '#698640');
  }
  const southZ=(SOUTH.front+SOUTH.field)*.5;
  rect((SOUTH.west+SOUTH.right)/2,southZ,SOUTH.right-SOUTH.west,SOUTH.front-SOUTH.field,'#c0b7a5',.08);
  rect((SOUTH.west+SOUTH.left)/2,SOUTH.field,SOUTH.left-SOUTH.west,.319,'#758784');
  if(k.modernCourt)for(let j=0;j<32;j++){
    const [x,z]=faceOfBend((j+.5)/32);
    rect(x,z,1.74,1.74,'#a38d71',.602);
  }
  for(let j=0;j<SOUTH.lowerCount;j++){
    rect((SOUTH.left+SOUTH.right)/2,SOUTH.field+(j+.5)*SOUTH.tread,SOUTH.right-SOUTH.left, .287,'#f7e3bb');
    rect(SOUTH.right+edgeRun-(j+.5)*SOUTH.tread,southZ,.287,SOUTH.front-SOUTH.field,'#f7e3bb');
  }
  // Show the closed east gate at the end of the lane, not at the dining doors.
  rect(eastReturn.x,eastReturn.z,eastReturn.w,eastReturn.d,'#dfc390',.145);
  rect(EAST.x,EAST.z,.78,4.27,'#d87148');
  rect(EAST.x-1.024,EAST.z+4.083,2.89,3.81,'#fbefcd');
  rect(EAST.x-1.166,EAST.z+7.332,3.11,3.05,'#436b9a');
  rect(50.3,-76.09,26.12,1.882,'#dfd1b4');
  rect((GARDEN.east+GARDEN.west)/2,GARDEN.z+.92,GARDEN.east-GARDEN.west,2.24,'#ded2ae');
  rect((GARDEN.east+GARDEN.split)/2,GARDEN.z-.69,GARDEN.east-GARDEN.split,1.68,'#627e3e',.37);
  rect((GARDEN.split+GARDEN.west)/2,GARDEN.z-.69,GARDEN.split-GARDEN.west,1.68,'#a88ba4',.37);
  const west=WEST_STORE;
  rect((west.left+west.front)/2, (g.back+west.end)/2, west.front-west.left,west.end-g.back,'#526c6c',.19);
  rect((west.front+west.edge)/2, (g.back+g.door)/2, west.edge-west.front,g.door-g.back,'#526c6c',.19);
  for(let z=g.door+1;z<west.end;z+=2.14)
    if(Math.abs(z-mouth.z)>mouth.half+.37)rect(west.front-2.42,z,3.77,.78,'#91a89b');
  for(const [x0,x1,z0,z1]of westBikeAisles)rect((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,'#bdba9c');
  const mx=(mouth.door+mouth.lip)/2;
  for(const [z,dir,shade] of [[mouth.cycleZ,-1,'#2d745a'],[mouth.motorZ,1,'#436c8e']]){
    rect(mx,z,mouth.door-mouth.lip,mouth.lane+.39,shade);
    rect(mx,z,5.132,.207,'#ffedc6');
    for(let i=0;i<5;i++)rect(mx+dir*(2.34-i*.241),z,.263,.321*(1+i),'#ffedc6');
  }
  rect(westStair.x,westStair.z,westStair.w,westStair.d,'#ae6140',.23);
  // Two lanes behind the same step line, crossed at the rear only.
  const rampLane = (x, end) => {
    const depth=end-access.turnZ;
    rect(x,(end+access.turnZ)/2,access.laneWidth,depth,'#cfba92');
    rect(x,(end+access.turnZ)/2,.21,depth,'#92654b');
  };
  rect(access.dividerX,access.landingZ,access.laneWidth*2,access.turnZ-access.rearZ,'#cfba92');
  rect(access.dividerX,access.landingZ,access.laneWidth+.21,.21,'#92654b');
  rampLane(access.upX,access.startZ);
  rampLane(access.returnX,access.frontZ);
  rect(access.upX,(access.landingZ+access.turnZ)/2,.21,access.turnZ-access.landingZ,'#92654b');
  rect(access.returnX,(access.landingZ+access.turnZ)/2,.21,access.turnZ-access.landingZ,'#92654b');
  rect(0, (link.front+link.rear)/2, link.right-link.left,link.front-link.rear,'#f2deb7');
  rect(elbow.mid,(elbow.back+elbow.bend)/2,elbow.radius,elbow.bend-elbow.back,'#e4c79e');
  glassCurve(c,elbow.x,elbow.bend,elbow.radius,'#5b849e');
  for (const [x, z, x1, z1] of fieldLines)
    rect(
      (x + x1) / 2,
      (z + z1) / 2,
      Math.max(0.293, Math.abs(x - x1)),
      Math.max(0.293, Math.abs(z - z1)),
      '#26594a',
    );
  rect(-3.412, -31.238, 4.795, 4.378, '#fff3d6', 0.32);
  rect(4.615, -30.839, 4.55, 5.195, '#9a7756', 0.181);
  rect(4.891, -31.021, 2.142, 2.646, '#7a7266', 0.869);
  // Two walks share the same level at the junction beside the white wall.
  const mid = (a, b) => (a + b) / 2;
  rect(-26.218, mid(lane.track, lane.court), 69.48, lane.track - lane.court, '#c1b499', 0.12);
  rect(-26.218, lane.axis, 69.48, lane.left - lane.right, '#f6e7cb', 0.14);
  rect(4.051, -35.416, 7.843, 5.553, '#f6e7cb', 0.848);
  const [wallL, wallR] = lane.fieldWall;
  rect(mid(wallL, wallR), lane.track, wallR - wallL, 0.453, '#42694f');
  for (const [a, b] of lane.beds)
    rect(mid(a, b), mid(lane.court, lane.right), b - a, lane.right - lane.court, '#518650', 0.14);
  for (const [l,r] of lane.stairBeds)
    rect(mid(l,r), -41.19, r-l, 1.47, '#4d7443', 0.216);
  for (let i=0;i<10;i++) rect(south.stairX+.254+.532*i, south.stairZ, .22, 1.08, '#a46a47');
  const [left, right, bottom] = lane.steps;
  for (let j = 0; j < 8; j++)
    rect(mid(left, right), bottom + ((lane.court - bottom) * (j + 0.5)) / 8, right - left, 0.198, '#a46a47');
  const lodge=lane.lodge;
  rect(lodge.x, lodge.z, lodge.roofW, lodge.roofD, '#416887', .171);
  rect(lodge.x, lodge.z, 4.906, 2.612, '#eee3ce', .106);
  for (let s of [-1, 1]) rect(-60, lane.axis + s * 2.076, 0.873, 0.986, '#924831', 0.113);
  const entryX=(atrium.left+atrium.right)/2;
  rect(entryX,-72.9,10.34,7.69,'#f7e9c8',.358);
  for(let i=0;i<7;i++)rect(-39.83,-69.805-i*.354,6.266,.151,'#ba926f');
  rect((hall.left+hall.right)/2,(hall.back+hall.entrance)/2,hall.right-hall.left,hall.entrance-hall.back,'#e3d3ad');
  rect(entryX,(atrium.back+atrium.front)/2,atrium.right-atrium.left,atrium.front-atrium.back,'#7f9eaa');
  rect(hall.entry,hall.entrance,hall.opening,.447,'#fff3d9');
  rect(-60, -38.1, 3.2, 3.2, '#f1c07f', 1.6);
  const shop = GATE.shop, shopWidth = shop.right - shop.left;
  rect((shop.left + shop.right) / 2, (shop.back + shop.front) / 2, shopWidth, shop.front - shop.back, '#ebdfb4', 0.114);
  for (let i = 0; i < 13; i++)
    rect(shop.left + (i + 0.5) * shopWidth / 13, shop.front + 0.61, shopWidth / 13, 1.19, i % 2 ? '#477489' : '#fbf0d6');
  rect(0, 91 + GATE.signExtension / 2, 18, 8.5 + GATE.signExtension, '#ffeabd', 0.4);
  rect(0, 82, 9.3, 33, '#e9d6ac');
  const { west: wing, upper, lower } = GATE;
  rect((wing.left + wing.right) / 2, (wing.back + wing.face) / 2,
    wing.right - wing.left, wing.face - wing.back, '#c8825b', 0.15);
  rect(0, GATE.frontZ, GATE.width, GATE.platformDepth, '#fff1cd');
  for (const run of [upper, lower]) {
    rect(0, (run.start + run.end) / 2, GATE.width, run.end - run.start, '#d6b790');
    for (let i = 0; i < run.count; i += 2) rect(0, run.start + (i + 0.5) * run.run, GATE.width, 0.19, '#ffedcb');
  }
  for (const s of [-1, 1]) for (const { x, z } of GATE.columns)
    rect(s * x, z, 1.34, 1.34, '#966043', 0.6);
  c.beginPath();
  c.moveTo(2.6, 6.11);
  c.lineTo(-2.61, 6.11);
  c.quadraticCurveTo(-6.67, 13, -2.61, 19.89);
  c.lineTo(2.6, 19.89);
  c.fillStyle = '#eee1c4';
  c.fill();
  rect(-0.39, 13, 2.73, 4.64, '#a84231', 0.16);
  rect(-0.39, 13, 1.3, 1.3, '#fff5db', 0.65);
  for (let { x, z, purple, r, cementPit, paintedCourt } of k.trees) {
    if ((cementPit && k.modernCourt) || (paintedCourt && !k.modernCourt)) continue;
    if (Math.abs(x - BED.x) < BED.w / 2 && Math.abs(z - BED.z) < BED.d / 2) r = Math.min(2.04, r);
    if (z < lane.track && z >= lane.court && x >= -54 && x < 5.37) r = Math.min(1.704, r);
    c.beginPath();
    c.arc(x + 0.76, z + 0.85, r * 0.86, 0, TAU);
    c.fillStyle = '#193f3690';
    c.fill();
    c.beginPath();
    c.arc(x, z, r * 0.82, 0, TAU);
    c.fillStyle = purple ? '#aa97c9' : '#658c50';
    c.fill();
    c.beginPath();
    c.arc(x - 0.65, z - 0.78, r * 0.57, 0, TAU);
    c.fillStyle = purple ? '#c4b1d9' : '#91af64';
    c.fill();
  }
}
export function makeMap(k, lang, jump, walkTo, getPos, here) {
  const mini = $('radar'),
    chart = $('chart'),
    places = $('places'),
    atlas = $('atlas'),
    search = $('query');
  const paper = document.createElement('canvas');
  const resolution = constrained ? 2 : matchMedia('(pointer:coarse)').matches ? 3 : 4;
  paper.width = paper.height = 520 * resolution;
  const paperCtx = paper.getContext('2d');
  paperCtx.setTransform(resolution, 0, 0, resolution, 260 * resolution, 175 * resolution);
  let hasBank = k.layers.get('bank')?.visible, coloured=k.modernCourt;
  baseMap(paperCtx, k);
  let street = false,
    yard = false,
    courtDetail = false,
    zoom = 1,
    dx = 0,
    dz = 7,
    highlight = null,
    hits = [],
    touches = new Map(),
    moved = false,
    lastDraw = 0;
  function size(el) {
    const r = el.getBoundingClientRect(),
      ratio = Math.min(constrained ? 1.8 : 2.5, devicePixelRatio * 1.4);
    const w = r.width,
      h = r.height;
    if (w < 3 || h < 3) return;
    if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) {
      el.width = Math.round(w * ratio);
      el.height = Math.round(h * ratio);
    }
    const c = el.getContext('2d');
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    return { w, h, c, ratio };
  }
  function scale(w, h) {
    if (yard) return Math.min((w - 42) / 177, (h - 69) / 141) * zoom;
    if (street) return Math.min((w - 18) / 420, (h - 76) / 213) * zoom;
    return Math.min((w - 17) / 180, (h - 66) / 264) * zoom;
  }
  function draw(el, anchor = null) {
    if (hasBank !== k.layers.get('bank')?.visible || coloured!==k.modernCourt) {
      coloured=k.modernCourt;
      hasBank = k.layers.get('bank')?.visible;
      baseMap(paperCtx, k);
    }
    const dims = size(el);
    if (!dims) return;
    const { w, h, c } = dims,
      p = getPos(),
      isMini = el === mini;
    const part=isMini && parkingPart(p);
    // Keep the local, player-centred map at both indoor stair landings.
    const parking=part==='turn'||(part==='west'&&p.z>=route.turnZ)?'':part;
    const westSide=!!parking && p.x<g.l;
    const inside = isMini && !parking ? where(k, p) : null;
    const s = parking
      ? (westSide ? Math.min(w/28,h/39) : Math.min(w / 47, h / 28))
      : inside
        ? Math.min(w / 26, h / 29)
        : isMini
          ? (p.z>137?Math.min(w/70,h/84):Math.min(w / 124, h / 135))
          : scale(w, h);
    const ox = parking
        ? (westSide ? clamp(p.x,-51,-47) : (g.l + two.x + 2.55) / 2)
        : inside
          ? p.x
          : isMini
            ? p.z>137?p.x:clamp(p.x - clamp(p.x * 0.115, -9, 9), -200, 188)
            : dx,
      oz = parking ? (westSide ? clamp(p.z,g.stairZ+9,-59) : (g.back+g.door)/2) : inside ? p.z : isMini ? (p.z>137?p.z:p.z * 0.893) : dz;
    const X = (x) => w * 0.5 + (x - ox) * s,
      Y = (z) => h * 0.5 + (z - oz) * s;
    c.fillStyle = '#29403e';
    c.fillRect(0, 0, w, h);
    c.drawImage(paper, X(-260), Y(-175), 520 * s, 520 * s);
    // On a small radar a half-visible room number looks like the wrong class.
    // Leave the current room to the line under the radar when its arrow covers it.
    const miniLabels = [], arrowEdge = w < 142 ? 10 : 13;
    function miniText(label, x, y, limit) {
      const bw = Math.min(limit ?? Infinity, c.measureText(label).width);
      const half = bw / 2;
      if (bw < 4 || x - half < 2 || x + half > w - 2 || y < 6 || y > h - 6) return;
      if (y < (w < 142 ? 23 : 35) && (Math.abs(x - w / 2) < 12 + half || (w >= 142 && x + half > w - 34))) return;
      if (Math.abs(x - X(p.x)) < half + arrowEdge && Math.abs(y - Y(p.z)) < 6 + arrowEdge) return;
      if (miniLabels.some((r) => Math.abs(x - r.x) < half + r.half + 3 && Math.abs(y - r.y) < 12)) return;
      miniLabels.push({ x, y, half });
      c.textBaseline = 'middle';
      c.fillText(label, x, y, bw);
      return true;
    }
    if (parking) {
      const top=parking==='up'||parking==='cycles'||parking==='west';
      const lane = top ? g.cycleX : g.motorX;
      const fill = (x, z, l, d, color) => {
        c.fillStyle = color;
        c.fillRect(X(x - l / 2), Y(z - d / 2), l * s, d * s);
      };
      c.fillStyle = '#172f31ca';
      c.fillRect(0, 0, w, h);
      fill((g.l + g.r) / 2, (g.lip+g.back)/2, g.r - g.l, g.lip - g.back, top ? '#427360' : '#3c637c');
      for (const z of [g.back+1.18])
        for (let i = 0; -42+i < join.left; i++) {
          const x = -42 + i;
          if (z < -90 || Math.abs(x - lane) > 1.49) fill(x, z, 0.6, 1.53, top ? '#9cb28d' : '#92b4c8');
        }
      for (const [x, name] of [
        [g.cycleX, '#316c57'],
        [g.motorX, '#33566e'],
      ]) {
        fill(x, (g.door + g.lip) / 2, g.lane, g.door - g.lip, x === lane ? '#f8dc97' : name);
      }
      const passage = '#f8dc97';
      const activeZ=top?mouth.cycleZ:mouth.motorZ;
      fill((WEST_STORE.left+mouth.door)/2,(g.back+WEST_STORE.end)/2,mouth.door-WEST_STORE.left,
        WEST_STORE.end-g.back,top?'#427360':'#3c637c');
      fill((route.laneX+g.l)/2,g.stairZ,g.l-route.laneX+1.45,1.86,passage);
      const endZ=top?route.turnZ:activeZ;
      fill(route.laneX,(g.stairZ+endZ)/2,1.72,endZ-g.stairZ+1.43,passage);
      for(const z of [mouth.cycleZ,mouth.motorZ]){
        fill((route.laneX+mouth.door)/2,z,mouth.door-route.laneX,mouth.lane,
          z===activeZ?passage:z===mouth.cycleZ?'#396953':'#33566e');
      }
      if(top){
        fill((route.laneX+route.apronX)/2,route.turnZ,route.apronX-route.laneX+1.41,1.392,passage);
        fill(route.apronX,(route.stairZ+route.turnZ)/2,1.47,route.stairZ-route.turnZ+1.38,passage);
        fill((route.doorX+route.apronX)/2,route.stairZ,route.apronX-route.doorX,1.47,passage);
        fill(westStair.x,westStair.z,westStair.w,westStair.d,'#b15f40');
        c.fillStyle='#fff5d8';
        c.font='bold '+(w<140?9:11)+'px system-ui';c.textAlign='center';
        miniText('3',X(westStair.x),Y(westStair.z));
      }
      fill(join.laneX,(g.stairZ+join.lobby)/2,1.69,join.lobby-g.stairZ,passage);
      fill((join.laneX+two.x)/2,join.lobby,two.x-join.laneX+1.56,1.36,passage);
      fill(two.x,two.lip-two.length/2,two.width,two.length,'#b15f40');
      c.fillStyle='#fff5d8';
      c.font='bold '+(w<140?9:11)+'px system-ui';c.textAlign='center';
      miniText('2',X(two.x),Y(two.lip-two.length/2));
      miniText(lang()?'Stair 2':'2 号梯',Math.min(w-19,X(two.x-2.22)),Y(-74.72));
      c.fillStyle = '#fff5d8';
      c.font = '600 ' + (w < 140 ? 9 : 11) + 'px system-ui';
      c.textAlign = 'center';
      if(westSide){
        miniText(lang()?'West': '西楼坡口',X(-43.42),Y(-64.7));
        miniText(lang()?'Court':'院子',X(-43.234),Y(-54.932));
      } else miniText(lang() ? 'Court' : '初三院子', X(ox) - 7, Y(-74.72));
    }
    if (inside) {
      c.fillStyle = '#123c36a8';
      c.fillRect(0, 0, w, h);
      const rect = (o, bg, line) => {
        const x = X(o.x - o.w / 2),
          y = Y(o.z - o.d / 2);
        c.fillStyle = bg;
        c.strokeStyle = line;
        c.lineWidth = 1;
        c.fillRect(x, y, o.w * s, o.d * s);
        c.strokeRect(x, y, o.w * s, o.d * s);
      };
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (const b of k.blocks) {
        if (b.name !== inside.block.name || b.floors < inside.floor) continue;
        rect(b, '#dbc8a9', '#533f34');
        for (const part of b.returns || []) rect(part,'#dbc8a9','#533f34');
        if (inside.floor===1 && b.apron) rect(b.apron,'#495f5d','#533f34');
        if (b.key==='mn' || b.key==='mw') {
          // Fill inaccessible portions before drawing stairs/rooms. The
          // empty colour on the map is reserved for the actual corridors.
          const area=(x0,x1,z0,z1,fill='#756e5f')=>{
            if(x1>x0&&z1>z0) rect({x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0},fill,fill);
          };
          const left=b.x-b.w/2, right=b.x+b.w/2, top=b.z-b.d/2;
          if(inside.floor===1){
            if(b.key==='mw'){
              area(left,right,top,WEST_STORE.end,'#495f5d');
              area(mouth.lip,mouth.door,mouth.cycleZ-mouth.lane/2,mouth.cycleZ+mouth.lane/2,'#48775d');
              area(mouth.lip,mouth.door,mouth.motorZ-mouth.lane/2,mouth.motorZ+mouth.lane/2,'#48748d');
            }
            else {
              area(left,WEST_STORE.edge,top,g.door,'#495f5d');
              area(WEST_STORE.edge,g.r,top,g.lip,'#526c6c');
              area(g.motorX+g.lane/2,g.r,g.lip,g.door,'#526c6c');
              for(const x of [g.cycleX,g.motorX])
                area(x-g.lane/2,x+g.lane/2,g.lip,g.door,x===g.cycleX?'#48775d':'#48748d');
            }
          }else if (b.key==='mn') {
            area(left,MIN_STAFF.east,north.lip,MIN_STAFF.split,'#f0dfbf');
            area(first.right,hall.right,hall.back-hall.liftDepth,hall.back);
            area(MIN_STAFF.east,hall.left,north.lip,atrium.back,'#f0dfbf');
            area(north.roomsEnd,right,top,north.lip);
            // Both legs share one corner. Keep the approach visible
            // behind the stair, rather than drawing a shortcut through it.
            area(hall.left,right,north.lip,first.back,'#f0dfbf');
            area(store.left,store.right,store.front,store.back,'#9f9480');
            area(store.door-store.width/2,store.door+store.width/2,store.front-.18,store.front+.2,'#ffe8ae');
          }else{
            area(left,turn.x-turn.width/2,top,b.z+b.d/2);
          }
        }
        if(inside.floor===1 && (b.key==='mn'||b.key==='mw')){
          const path=(x0,x1,z0,z1)=>{
            c.fillStyle='#f2deb8';
            c.fillRect(X(x0),Y(z0),(x1-x0)*s,(z1-z0)*s);
          };
          if(b.key==='mn'){
            rect({x:(join.left+g.r)/2,z:(g.door+g.lip)/2,w:g.r-join.left,d:g.door-g.lip},'#495f5d','#544b42');
            path(join.left,join.divider,g.stairZ-1,g.door-.31);
            path(join.left,g.r-.6,two.lip,g.door-.31);
            path(g.l,join.left,g.stairZ-.97,g.stairZ+.97);
          }
          for(const [l,r,n,south]of westBikeAisles) {
            if(b.key==='mn' && south<=g.door || b.key==='mw' && south>g.door)path(l,r,n,south);
          }
        }
        if (b.key === 'mn'||b.key==='yn') {
          const {front,rear}=link;
          const z=(front+rear)/2, d=front-rear;
          rect({x:0,z,w:link.right-link.left,d},'#ded3bd','#695845');
          if(inside.floor===1)rect({x:link.gateX,z,w:.41,d},'#a83f24','#fffaf1');
          else {
            rect({x:0,z,w:link.right-link.left+.12,d:d-.45},'#f5e5c6','#f5e5c6');
            rect({x:yi.axis,z:(rear+yi.lip)/2,w:yi.entry,d:yi.lip-rear},'#f5e5c6','#695845');
            rect({x:yi.wall,z,w:.25,d:d-.45},'#f5e5c6','#f5e5c6');
          }
          if(b.key==='yn' && inside.floor>1){
            rect({x:elbow.mid,z:(elbow.back+elbow.bend)/2,w:elbow.radius,d:elbow.bend-elbow.back},'#d7be9d','#75624a');
            glassCurve(c, X(elbow.x), Y(elbow.bend), elbow.radius*s, '#81a1ba');
          }
        }
        if (inside.floor===1 && b.courtPiers) {
          // Use the collision footprints so the eight gaps in the
          // map and the open bays in the court have the same centres.
          for(const pier of b.courtPiers)rect(pier,'#7a7770','#635f56');
        }
        if (b.counter && inside.floor === 1) {
          const box = b.counter;
          rect(box, '#ae693c', '#f2d59b');
          c.fillStyle = '#ffecb2';
          c.fillRect(X(box.center.x) - 1.3, Y(box.center.z - 2.26), 2.6, 4.52 * s);
          c.font = 'bold ' + (w < 140 ? 8 : 10) + 'px system-ui';
          miniText(lang() ? 'Shop' : '售货窗', X(box.x), Y(box.z), box.w * s - 1.5);
        }
        const facility = facilityAt(b, inside.floor);
        if (facility) {
          rect(facility, '#477084', '#f3edcb');
          c.fillStyle = '#fff4da';
          c.font = 'bold ' + (w < 140 ? 8 : 10) + 'px system-ui';
          miniText('WC', X(facility.x), Y(facility.z), facility.w * s - 1.5);
          for (const room of facility.rooms) {
            const [x, z] = room.door;
            c.fillStyle = '#f8d8a2';
            c.fillRect(X((x + room.entry[0]) / 2) - 1.75, Y((z + room.entry[1]) / 2) - 1.75, 3.5, 3.5);
          }
        }
        for (const stair of b.stairs) {
          const a = b.key==='mn' && stair.number===2
            ? { ...stair, z:stair.z+two.front/2, d:stair.d+two.front }
            : b.key==='mw' && stair.number===3 ? { ...stair, ...westStair }
            : inside.floor>1 && stair.upper ? stair.upper : stair;
          rect(a, '#b76142', '#facf97');
          if (b.courtPiers) {
            rect({x:b.courtPiers[0].x,z:a.z,w:.29,d:a.d},'#8bc5dd','#45636b');
          }
          c.strokeStyle = '#ffebcc';
          c.lineWidth = 1;
          for (let j = -2; j <= 2; j++) {
            if ((b.name === '诚苑' || b.key === 'mn' && a.number === 1) && Math.abs(j)<2) continue;
            const x = X(a.x),
              y = Y(a.z + (j * a.d) / 7);
            c.beginPath();
            c.moveTo(x - a.w * s * .24, y);
            c.lineTo(x + a.w * s * .24, y);
            c.stroke();
          }
          if (b.name === '诚苑' || b.name === '敏苑' || b.name === '毅苑') {
            c.fillStyle = '#fff7dc';
            c.font = 'bold ' + (w < 142 ? 8 : 10) + 'px system-ui';
            miniText(String(a.number), X(a.x), Y(a.z), a.w * s - 1);
          }
        }
        if(b.key==='mn') {
          if(inside.floor===1) rect({x:(hall.left+hall.right)/2,z:(hall.entrance+hall.back)/2,
            w:hall.right-hall.left,d:hall.entrance-hall.back},'#e5d9b6','#8a755f');
          if(inside.floor>1){
            rect({x:(atrium.left+atrium.right)/2,z:(first.upperFront+atrium.front)/2,
              w:atrium.right-atrium.left,d:atrium.front-first.upperFront},'#f4e8cb','#977c63');
            rect({x:hall.left,z:hall.sideDoor,w:.4,d:hall.openingWest},'#fff8df','#c58d51');
            c.fillStyle='#775639';c.font='600 10px system-ui';
            miniText(lang()?'Hall':'大厅',(X(atrium.left)+X(atrium.right))/2,Y((first.upperFront+atrium.front)/2));
          }
          const z=hall.back-hall.liftDepth/2;
          for (const x of hall.liftXs) {
            rect({x,z,w:hall.liftWidth,d:hall.liftDepth},'#24584d','#eae8ce');
            c.fillStyle='#fff7dc';c.font='bold 9px system-ui';
            miniText('↕',X(x),Y(z),Math.max(6,hall.liftWidth*s-1));
          }
        }
        for (const r of b.rooms) {
          if (r.floor !== inside.floor) continue;
          const staff = b.key==='mn' && r.kind==='office';
          rect(r, r === inside.room ? '#b15439' : staff ? '#436785' : '#316761', '#f9e9ce');
          c.fillStyle = '#fff2d6';
          c.font = '500 ' + (w < 145 ? 9 : 11) + 'px system-ui';
          const label = staff ? (lang()?'Staff':r.number%100===7?'办公一':'办公二')
            : r.kind==='lecture' ? (lang()?'Hall':'阶梯教室')
            : r.code ? (r.code % 100) + (lang() ? '' : '班') : String(r.number);
          const roomWidth = r.w*s-3;
          const placed = miniText(label,X(r.x),Y(r.z),roomWidth);
          if (staff && !placed && p.x>=MIN_STAFF.east) {
            // Keep both office names legible at the turn. Use the part
            // of the room west of the player's arrow, never a cut-off name.
            const left = X(r.x)-roomWidth/2;
            const available = Math.min(roomWidth, X(p.x)-arrowEdge-left-.5);
            if (available >= 18) miniText(label,left+available/2,Y(r.z),available);
          } else if (!placed && b.key==='mn' && !staff && p.z>=north.lip) {
            // On short screens the first class shares the corner with
            // the arrow. Use the upper half of its own room if it fits.
            const top = Y(r.z-r.d/2)+6;
            const y = Y(p.z)-arrowEdge-6.5;
            if (y>=top && y<Y(r.z)) miniText(label,X(r.x),y,roomWidth);
          }
          const doorX = r.threshold?.x ?? (r.enter[0] * 2.31 + r.door[0] * 0.78) / 3.09,
            doorZ = r.threshold?.z ?? (r.enter[1] * 2.31 + r.door[1] * 0.78) / 3.09;
          c.fillStyle = '#f5db9c';
          c.fillRect(X(doorX) - 2, Y(doorZ) - 2, 4, 4);
          const other=r.classDoor ?? r.otherDoor;
          if(other)c.fillRect(X(other.x)-2,Y(other.z)-2,4,4);
        }
      }
      if (inside.block.name==='毅苑' && inside.floor>1) {
        // Keep the corridor connected at the slab joint after both
        // buildings and their dark perimeter lines have been drawn.
        c.fillStyle = '#f5e5c6';
        c.fillRect(X(elbow.west)+1, Y(yi.front)-1, (elbow.radius+south.hall)*s-2, (south.north-yi.front)*s+2);
        c.fillRect(X(south.west)-1, Y(south.north), 2, (elbow.bend-south.north)*s);
      }
    }
    if (!isMini) {
      c.fillStyle = '#162d2f88';
      c.fillRect(0, 0, w, h);
      c.save();
      c.beginPath();
      c.rect(X(-69), Y(-98), 136 * s, 235 * s);
      c.rect(X(YARD.alleyX), Y(YARD.turnZ - 4.43), (YARD.laneX - YARD.alleyX) * s, 8.86 * s);
      c.rect(X(YARD.joinX - 6.2), Y(YARD.joinZ), 12.4 * s, (91 - YARD.joinZ) * s);
      c.moveTo(X(YARD.alleyX - 6.2), Y(YARD.turnZ));
      for (const [x, z] of [
        [YARD.alleyX + 6.2, YARD.turnZ],
        [YARD.joinX + 6.2, YARD.joinZ],
        [YARD.joinX - 6.2, YARD.joinZ],
      ])
        c.lineTo(X(x), Y(z));
      c.closePath();
      c.rect(X(-224), Y(89), 416 * s, 49 * s);
      for(const a of lanes){
        c.save();
        c.translate(X(a.x),Y(a.z));c.rotate(-a.angle);
        c.rect(-6*s,-s,12*s,(a.length+2)*s);
        c.restore();
      }
      c.clip();
      c.drawImage(paper, X(-260), Y(-175), 520 * s, 520 * s);
      c.restore();
      // All measurements below use CSS pixels, including the overlay controls.
      // Reserve real button bounds so a localized label remains fully tappable.
      const frame = chart.getBoundingClientRect();
      const rects = Array.from(atlas.querySelectorAll('.scope,.zoom,.mapHint,#mapReturn,.close'))
        .map((e) => e.getBoundingClientRect())
        .filter((r) => r.width && r.height)
        .map((r) => ({
          x: r.left - frame.left + r.width / 2,
          y: r.top - frame.top + r.height / 2,
          w: r.width,
          h: r.height,
        }));
      if (X(p.x) >= 0 && X(p.x) <= w && Y(p.z) >= 0 && Y(p.z) <= h)
        rects.push({ x: clamp(X(p.x), 10, w - 10), y: clamp(Y(p.z), 10, h - 10), w: 30, h: 30 });
      const fits = (x, y, bw, bh) =>
        x >= bw / 2 + 5 && x <= w - bw / 2 - 5 &&
        y >= bh / 2 + 5 && y <= h - bh / 2 - 5 &&
        rects.every((r) => Math.abs(x - r.x) >= (bw + r.w) / 2 + 5 ||
                           Math.abs(y - r.y) >= (bh + r.h) / 2 + 5);
      const north = [30, 82].find((y) => fits(29, y, 23, 38));
      if (north) {
        rects.push({ x: 29, y: north, w: 23, h: 38 });
        c.save();
        c.translate(27, north + 6);
        c.fillStyle = '#ffedc3';
        c.font = 'bold 12px system-ui';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('N', 5, -16);
        c.rotate(0.34);
        c.beginPath();
        c.moveTo(0, -9);
        c.lineTo(5, 9);
        c.lineTo(0, 5);
        c.lineTo(-5, 9);
        c.fill();
        c.restore();
      }
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      hits = [];
      if(street){
        c.save();c.strokeStyle='#ffdb87';c.lineJoin='round';c.lineWidth=2.7;c.setLineDash([5,4]);
        c.beginPath();for(const [x,z] of wenhua)c.lineTo(X(x),Y(z));c.stroke();c.restore();
      }
      if (yard) {
        // A single line through the two gates, following the playable bend.
        c.save();
        c.strokeStyle = '#ffdf98';
        c.lineWidth = 3.1;
        c.lineJoin = 'round';
        c.setLineDash([6, 4]);
        c.beginPath();
        c.moveTo(X(-39), Y(lane.axis));
        c.lineTo(X(YARD.laneX), Y(lane.axis));
        c.lineTo(X(YARD.laneX), Y(YARD.turnZ));
        c.lineTo(X(YARD.alleyX), Y(YARD.turnZ));
        c.stroke();
        c.restore();
      }
      // Lay out the selected destination first. Keep an already hovered pin under the pointer.
      const ordered =
        highlight && spots.includes(highlight) ? [highlight, ...spots.filter((s) => s !== highlight)] : spots;
      // Show the two landmarks flanking the east gate. On a small map
      // the player marker can consume all three vertical label slots.
      const eastIds=['eastgate','qinxue','eastwalk'];
      const eastFocus=!yard && !courtDetail && !street &&
        (eastIds.includes(highlight?.id) || highlight?.id==='canteen' ||
          (p.x>35 && p.z<-49 && p.z>-93));
      const priority = eastFocus ? ordered.filter(a=>a===highlight||eastIds.includes(a.id)) : [];
      const display = eastFocus ? [...priority,...ordered.filter(a=>!priority.includes(a))] : ordered;
      for (let a of display) {
        if (courtDetail && !courtPins.has(a.id) && a !== highlight) continue;
        if (a.id === 'canteen' && a !== highlight) continue;
        if (
          yard &&
          !westPins.has(a.id) &&
          !['min', 'court', 'track', 'westwalk'].includes(a.id) &&
          highlight !== a
        )
          continue;
        if (
          !(yard && (westPins.has(a.id) || a.id === 'westwalk')) &&
          !primaryPins.has(a.id) &&
          highlight !== a &&
          zoom < 1.45 &&
          !['volley', 'innergame', 'eastgrade', 'bookshop', 'noodles', 'traffic'].includes(a.id)
        )
          continue;
        if (['aerial', 'bridgewalk', 'bridgeface'].includes(a.id)) continue;
        if (
          !street &&
          [
            'wenhua','hotel',
            'avenue',
            'traffic',
            'streetview',
            'weststeps',
            'westbridge',
            'eastbridge',
            'bridgewalk',
            'bridgeface',
          ].includes(a.id) &&
          zoom < 1.2
        )
          continue;
        if (street && a.pin[1] < 71 && zoom < 1.52) continue;
        if (street && a.id === 'zheng') continue;
        let x = X(a.pin[0]),
          y = Y(a.pin[1]);
        let label = lang() ? a.en : a.short || a.zh;
        if (courtDetail) {
          label = ({
            mediahall: ['多媒体楼','Media hall'],
            badminton: ['羽毛球场', 'Badminton'],
            innergame: ['排球场', 'Volleyball'],
            terrace: ['高花台', 'Garden'],
            bloom: ['长椅', 'Benches'],
            basin: ['南翼前坪', 'Apron'],
          }[a.id] || [label, label])[Number(lang())];
        }
        const show = highlight === a;
        if (x < -7 || y < -7 || x > w + 7 || y > h + 7) continue;
        if (street && zoom < 1.4 && w < 520) {
          const tag = {
            westbridge: -65,
            wenhua: 27,
            weststeps: 41,
            northlane: -29,
            gate: -66,
            streetview: 51,
            avenue: 31,
            eastbridge: -41,
          };
          y += tag[a.id] || 0;
        }
        c.font = '600 ' + (w < 510 ? 11 : 13) + 'px system-ui';
        const bw = c.measureText(label).width + 18,
          bh = w < 510 ? 22 : 26;
        // Keep the gate name visible when the visitor is under its pin.
        if (courtDetail && a.id === 'badminton') x -= bw * 0.5 + Math.min(3.64 * s, 23);
        if (courtDetail && a.id === 'bloom') x += bw * 0.5 + 7;
        if (courtDetail && a.id === 'basin') y += Math.min(4.5 * s, 29);
        if ((yard || courtDetail || street) && Math.abs(X(p.x) - x) < bw / 2 + 12 && Math.abs(Y(p.z) - y) < bh * 0.5 + 15)
          y += y < h * 0.68 ? bh + 8 : -bh - 8;
        x = clamp(x, bw / 2 + 6, w - bw / 2 - 6);
        y = clamp(y, bh / 2 + 7, h - bh / 2 - 7);
        const gap = bh + 6;
        const candidates = [[x, y], [x, y - gap], [x, y + gap]];
        const laneLandmark=eastFocus && eastIds.includes(a.id);
        if (laneLandmark && w<550) {
          const left=x-bw/2-16,right=x+bw/2+16;
          if (a.id==='eastgate') candidates.unshift([right,y],[right,y-gap]);
          if (a.id==='qinxue') candidates.unshift([left,y],[left,y-gap]);
          if (a.id==='eastwalk') candidates.unshift([right,y+8],[x,y+gap]);
        }
        if (anchor?.a === a) candidates.unshift([anchor.x, anchor.y]);
        if (show || laneLandmark || courtDetail || yard || street) {
          for (const dir of [-1, 1]) {
            const side = clamp(x + dir * (bw / 2 + 16), bw / 2 + 6, w - bw / 2 - 6);
            candidates.push([side, y], [side, y - gap], [side, y + gap], [x, y + dir * gap * 2]);
          }
        }
        let place = candidates.find(([ix, iy]) => fits(ix, iy, bw, bh));
        if (!place && (show || laneLandmark)) {
          // Near a corner, choose the nearest unoccupied position for the search result.
          let distance = Infinity;
          for (let iy = bh / 2 + 6; iy < h - bh / 2 - 5; iy += 8) {
            for (let ix = bw / 2 + 6; ix < w - bw / 2 - 5; ix += 10) {
              const d = (ix - x) ** 2 + (iy - y) ** 2;
              if (d < distance && fits(ix, iy, bw, bh)) {
                distance = d;
                place = [ix, iy];
              }
            }
          }
        }
        if (!place) continue;
        [x, y] = place;
        const pin = { x, y, w: bw, h: bh, a, label };
        rects.push(pin);
        hits.push(pin);
      }
      // Leader lines sit under every caption, including neighbouring results.
      for (const { x, y, h: bh, a } of hits) {
        const ux = X(a.pin[0]), uy = Y(a.pin[1]);
        if (Math.hypot(x - ux, y - uy) <= bh * 0.51) continue;
        c.strokeStyle = '#f9eace';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(ux, uy);
        c.stroke();
        c.fillStyle = '#996337';
        c.beginPath();
        c.arc(ux, uy, 3.1, 0, TAU);
        c.fill();
        c.stroke();
      }
      const streetName = lang() ? '121 STREET' : '一 二 一 大 街';
      c.font = '600 13px system-ui';
      c.fillStyle = '#fff3d4';
      if (!street && w > 520 && fits(X(-42), Y(117), c.measureText(streetName).width, 17))
        c.fillText(streetName, X(-42), Y(117));
      c.font = '600 ' + (w < 510 ? 11 : 13) + 'px system-ui';
      for (const { x, y, w: bw, h: bh, a, label } of hits) {
        const show = highlight === a;
        c.save();
        c.beginPath();
        if (c.roundRect) c.roundRect(x - bw / 2, y - bh / 2, bw, bh, 7);
        else c.rect(x - bw / 2, y - bh / 2, bw, bh);
        c.shadowBlur = 8;
        c.shadowOffsetY = 2;
        c.shadowColor = '#0c252479';
        c.fillStyle = show ? '#ffda96' : '#182b2def';
        c.fill();
        c.shadowBlur = 0;
        c.shadowOffsetY = 0;
        c.strokeStyle = '#ffeba052';
        c.lineWidth = 1;
        c.stroke();
        c.fillStyle = show ? '#5d2b1d' : '#fff8df';
        c.fillText(label, x, y + 0.5);
        c.restore();
      }
    }
    const cx = clamp(X(p.x), 10, w - 10),
      cy = clamp(Y(p.z), 10, h - 10);
    if (!isMini && (X(p.x) < 0 || X(p.x) > w || Y(p.z) < 0 || Y(p.z) > h)) return;
    c.save();
    c.translate(cx, cy);
    c.rotate(p.yaw);
    if (w < 142) c.scale(0.73, 0.73);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, isMini ? 34 : 47, -PI * 0.72, -PI * 0.28);
    c.closePath();
    c.fillStyle = '#fff5b867';
    c.fill();
    c.beginPath();
    c.moveTo(0, -12);
    c.lineTo(8.1, 9);
    c.lineTo(0, 5.3);
    c.lineTo(-8.1, 9);
    c.closePath();
    c.shadowColor = '#092834ce';
    c.shadowBlur = 6;
    c.shadowOffsetY = 1;
    c.fillStyle = '#f25131';
    c.fill();
    c.lineJoin = 'round';
    c.strokeStyle = '#fff9dd';
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }
  // Stop redrawing the radar while the view is at rest. Keep doorway
  // motion, cue changes and all explicit refreshes independently observable.
  let lastView, lastWalk;

  function update(force = false) {
    const now = performance.now();
    if (!force && now - lastDraw < 85) return;
    lastDraw = now;
    const p = getPos();
    const walk = document.body.dataset.walk;
    if (!force && lastView && coloured===k.modernCourt && walk === lastWalk && hasBank === k.layers.get('bank')?.visible &&
        p.x === lastView.x && p.z === lastView.z && p.y === lastView.y &&
        p.yaw === lastView.yaw && p.pitch === lastView.pitch) return;
    lastView = {...p};
    lastWalk = walk;
    const a = here();
    const name = lang() ? a.compactEn || a.en : innerWidth <= 610 ? a.short || a.zh : a.zh.replace(/ · (\d) 楼 · /, ' $1F · ');
    if ($('here').textContent !== name) $('here').textContent = name;
    draw(mini);
  }
  function emphasize(s, anchor = null) {
    highlight = s;
    for (let child of places.children) child.classList.toggle('active', child.dataset.id === s?.id);
    $('tip').textContent = s ? s.note[+lang()] : '';
    draw(chart, anchor);
  }
  function go(s) {
    atlas.close();
    jump(s);
  }
  const placeButtons = new Map();
  let menuLanguage;
  function placeButton(a) {
    const number = spots.indexOf(a);
    if (number >= 0 && placeButtons.has(a)) return placeButtons.get(a);
    const b = document.createElement('button');
    b.innerHTML = '<i>' + (number < 0 ? 'B' : String(number + 1).padStart(2, '0')) +
      '</i><b>' + (lang() ? a.en : a.zh) + '</b>' + icon('chevron');
    b.dataset.id = a.id;
    b.addEventListener('pointerenter', () => { if (highlight !== a) emphasize(a); });
    b.onfocus = () => { if (highlight !== a) emphasize(a); };
    b.onclick = () => go(a);
    if (number >= 0) placeButtons.set(a,b);
    return b;
  }
  function list(current) {
    const term = search.value.trim().toLowerCase(),
      found = spots.filter((a) => [a.zh, a.short, a.en, a.alias].join(' ').toLowerCase().includes(term));
    // Let Enter visit the named destination before a viewpoint that merely
    // mentions it. Keep the original itinerary order within each group.
    if (term) {
      const rank = (a) => {
        const names = [a.zh, a.short, a.en].filter(Boolean).map((v) => v.toLowerCase());
        if (names.includes(term)) return 0;
        if (names.some((n) => n.includes(term))) return 1;
        return 2;
      };
      found.sort((a, b) => rank(a) - rank(b));
    }
    const q = term.replace(/[班级 ()（）·-]/g, '');
    if (q) {
      for (const [code, r] of k.directory.index) {
        if (q !== String(code) && q !== r.label.replace(/[班级 ()（）·-]/g, '')) continue;
        found.unshift({
          id: 'class' + code,
          zh: r.label + ' · ' + r.block.name,
          en: 'Class ' + code,
          pose: r.enter,
          note: ['班牌位置为示意，可在「找班级」里调整。', 'Illustrative room. Adjust it under Classes.'],
        });
      }
    }
    if (menuLanguage !== lang()) {
      placeButtons.clear();
      menuLanguage = lang();
    }
    places.replaceChildren(...found.map(placeButton));
    if (!found.length) places.textContent = lang() ? 'No matching place' : '没有找到这个地点';
    if (term && found[0])
      scope(
        streetPins.has(found[0].id) || found[0].id === 'northlane',
        westPins.has(found[0].id),
        courtPins.has(found[0].id),
      );
    else if (courtDetail) scope(false);
    emphasize(term ? found[0] : current || here());
  }
  function scope(on, west = false, court = false) {
    courtDetail = court;
    yard = west;
    street = on && !yard;
    zoom = 1;
    dx = yard ? -81 : street ? -14 : 0;
    dz = yard ? -42 : street ? 171 : 12;
    if (courtDetail) {
      const { width: w, height: h } = chart.getBoundingClientRect();
      zoom = clamp(Math.min((w - 28) / 77, (h - 71) / 68) / scale(w, h), 1.65, 4.45);
      dx = 45;
      dz = 13;
    }
    $('goWenchang').hidden = !yard;
    $('goMin').hidden = yard || street;
    $('goWenhua').hidden = !street;
    $('schoolView').setAttribute('aria-pressed', String(!street && !yard));
    $('yardView').setAttribute('aria-pressed', String(yard));
    $('streetView').setAttribute('aria-pressed', String(street));
  }
  function changeScope(...args) {
    scope(...args);
    draw(chart);
  }
  $('schoolView').onclick = () => changeScope(false);
  $('yardView').onclick = () => {
    scope(false, true);
    emphasize(findSpot('sidegate'));
  };
  $('streetView').onclick = () => changeScope(true);
  function open() {
    search.value = '';
    zoom = 1;
    dx = 0;
    dz = 7;
    atlas.showModal();
    const current = here();
    scope(current.id === 'traffic' || Math.abs(getPos().x) > 72 || streetPins.has(current.id),
      westPins.has(current.id));
    list(current);
    if (!matchMedia('(pointer:coarse)').matches) search.focus();
  }
  function coord(e) {
    const r = chart.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top, r.width, r.height];
  }
  function zoomAt(f, x, y) {
    courtDetail = false;
    const { width: w, height: h } = chart.getBoundingClientRect(),
      before = scale(w, h);
    zoom = clamp(zoom * f, 0.68, 4.5);
    const dd = 1 / before - 1 / scale(w, h);
    dx = clamp(dx + ((x ?? w / 2) - w / 2) * dd, -219, 188);
    dz = clamp(dz + ((y ?? h / 2) - h / 2) * dd, -101, 269);
    draw(chart);
  }
  function pinch() {
    const [a, b] = Array.from(touches.values());
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  chart.onpointerdown = (e) => {
    if (e.button !== 0) return;
    if (!touches.size) moved = false;
    else moved = true;
    let [x, y] = coord(e);
    touches.set(e.pointerId, { x, y, sx: x, sy: y });
    chart.setPointerCapture(e.pointerId);
  };
  chart.onpointermove = (e) => {
    const p = touches.get(e.pointerId);
    let [x, y, w, h] = coord(e);
    if (!p) {
      let a = [...hits].reverse().find((a) => Math.abs(a.x - x) <= a.w / 2 && Math.abs(a.y - y) <= a.h / 2);
      chart.style.cursor = a ? 'pointer' : 'crosshair';
      if (a && highlight !== a.a) emphasize(a.a, a);
      return;
    }
    if (touches.size === 2) {
      let old = pinch();
      p.x = x;
      p.y = y;
      let [a, b] = Array.from(touches.values());
      if (old > 2) zoomAt(pinch() / old, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    if (Math.hypot(p.sx - x, p.sy - y) > 4) moved = true;
    if (moved) {
      courtDetail = false;
      dx = clamp(dx - (x - p.x) / scale(w, h), -219, 188);
      dz = clamp(dz - (y - p.y) / scale(w, h), -101, 269);
      p.x = x;
      p.y = y;
      draw(chart);
    }
  };
  chart.onpointerup = (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.delete(e.pointerId);
    if (moved || touches.size) return;
    let [x, y, w, h] = coord(e);
    const hit = [...hits]
      .reverse()
      .find((r) => Math.abs(x - r.x) <= r.w * 0.5 + 3 && Math.abs(y - r.y) <= r.h * 0.5 + 3);
    if (hit) {
      go(hit.a);
      return;
    }
    let wx = (x - w * 0.5) / scale(w, h) + dx,
      wz = (y - h * 0.5) / scale(w, h) + dz;
    if (!withinBounds(wx, wz)) return;
    if (onBadminton(wx,wz,.19)) {
      go(findSpot('badminton'));
      return;
    }
    const deck = onBridge(wx, wz);
    if (deck !== null) {
      atlas.close();
      walkTo(wx, wz, deck - level(wx, wz));
      return;
    }
    if (Math.abs(wx - BED.x) < BED.w / 2 + 0.39 && Math.abs(wz - BED.z) < BED.d / 2 + 0.39) {
      go(findSpot('terrace'));
      return;
    }
    const counter = k.blocks.find(b => b.counter)?.counter;
    if (counter && Math.abs(wx-counter.x) < counter.w/2 + .95 && Math.abs(wz-counter.z) < counter.d/2) {
      go(findSpot('counter'));
      return;
    }
    if (wx>=MEDIA.west && wx<=MEDIA.east && wz>=MEDIA.back && wz<=MEDIA.front) {
      go(findSpot('mediahall'));
      return;
    }
    const structure = k.layout.find((v) => Math.abs(wx - v.x) < v.w / 2 && Math.abs(wz - v.z) < v.d / 2);
    if(wz>137) {
      atlas.close();
      walkTo(wx,wz);
      return;
    }
    if (onMinRamp(wx,wz)) {
      go(rampEntrance);
      return;
    }
    // The portico used to send visitors straight into bicycle parking.
    if ((wx>hall.left && wx<hall.right && wz>hall.back && wz<atrium.front+.15) ||
        (wx>first.left && wx<hall.right && wz>=first.back && wz<=hall.back)) {
      go(findSpot('minhall'));
      return;
    }
    if(wx>=mouth.lip && wx<mouth.door+1.25 && Math.abs(wz-mouth.z)<=mouth.half+.34){
      go(findSpot('westentry'));
      return;
    }
    if(wx>WEST_STORE.left && wx<WEST_STORE.front && wz>route.turnZ && wz<-41){
      go(findSpot('westbike'));
      return;
    }
    if (structure && wx > WEST_STORE.left && wz >= g.back &&
        ((wx < g.r && wz <= g.door) || (wx < WEST_STORE.front && wz <= WEST_STORE.end))) {
      go(findSpot(wx >= join.left - 0.23 ? 'parkstairs' : 'bikes'));
      return;
    }
    if(wx>56.6&&wz>=-81.66&&wz<=-71.554) {
      go(findSpot('eastgate'));
      return;
    }
    if (inYiReturn(wx,wz)) {
      go(findSpot('blueglass'));
      return;
    }
    if (wx>south.tangent && wx<=south.east && wz>south.south && wz<lane.court) {
      go(findSpot('yicorner'));
      return;
    }
    if (structure && wx > yi.east && wz < -48) {
      go(findSpot(wz < -74 ? 'qinxue' : 'eastwalk'));
      return;
    }
    if (structure && wx > 12 && wx < 30 && Math.abs(wz - 13) < 10) {
      go(findSpot('arcade'));
      return;
    }
    if (structure) {
      go(findSpot(wz > 68 ? 'zheng' : wz < -33 ? (wx < 0 ? 'min' : 'yi') : 'cheng'));
      return;
    }
    atlas.close();
    walkTo(wx, wz);
  };
  chart.onpointercancel = (e) => touches.delete(e.pointerId);
  chart.onwheel = (e) => {
    e.preventDefault();
    let [x, y] = coord(e);
    zoomAt(Math.exp(-clamp(e.deltaY, -150, 150) * 0.0029), x, y);
  };
  $('zoomIn').onclick = () => zoomAt(1.29);
  $('zoomOut').onclick = () => zoomAt(0.77);
  $('resetZoom').onclick = () => {
    changeScope(street, yard);
  };
  search.oninput = () => list();
  search.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      // Closing the map restores focus. Suppress native Enter so it cannot
      // immediately re-open the button that previously owned that focus.
      e.preventDefault();
      e.stopPropagation();
      places.querySelector('button')?.click();
    }
  };
  atlas.onclose = () => {
    touches.clear();
    update(true);
  };
  $('mini').onclick = open;
  return {
    open,
    update,
    resize() {
      update(true);
      if (atlas.open) draw(chart);
    },
  };
}
