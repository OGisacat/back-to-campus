import { smoothRoute } from './class-walk.js';
import {
  GARAGE as g,
  LOW, MIN_RISE, minDeck, WEST_MOUTH as mouth,
  level,
  WEST_BIKES as west,
  garageJoin as join,
  MIN_SECOND as two,
  MIN_NORTH as north, MIN_WEST, MIN_PASSAGE as path, MIN_HALL as hall,
  MIN_ACCESS as ramp,
  MIN_TURN as turn,
} from '../grounds/terrain.js';
import { corner as c } from '../min/corner-stair.js';
import { clamp } from '../engine/kit.js';

// A single continuous walk from the field, through both parking levels and
// back out to the portico stair. Short links play a portion of the same route.
export const minSeconds = 105;
// x04 is the first north classroom after the common landing. This is
// the centreline of its back door, not a point in the old recessed bay.
const firstDoor = north.firstDoor;

// The two gallery centre lines meet once at the end of the wash trough.
// One continuous right turn opens a clear view down the entire north row.
const { westX, alongZ } = path;
const bendToNorth = [
  [0,westX,hall.sideDoor,.025,.022],
  [1.76,westX,-79.97,-.328,-.091],
  [2.992,westX,-81.13,.022,-.102],
  [4.184,westX,-82.24,.335,-.112],
  [5.34,westX,alongZ+.764,.474,-.043],
  [6.12,westX+.119,alongZ+.215,.889,.018],
  [6.915,westX+.967,alongZ,1.39,.046],
];
const elbow = [
  ...bendToNorth,
  [8.774,-43.612,alongZ,1.558,.017],
  [10.414,-41.911,alongZ,1.553,.013],
  [12.092,-40.324,alongZ,1.494,.036],
  [13.2,-38.84,alongZ,1.431,.018],
];
const throughElbow = (start,angle=0) =>
  elbow.map(([t,x,z,a,v])=>[start+t,x,z,angle+a,v]);
const insideDoor = two.lip + two.turn;
const keys = [
  [0, 0.635, -27.671, 0.276, 0.121],
  [1.19, 0.635, -27.671, 0.276, 0.121],
  [2.72, 1.193, -30.39, 0.146, 0.041],
  [4.18, 1.717, -33.684, -0.051, -0.094],
  [5.63, 1.643, -36.715, -0.98, -0.131],
  [6.623, 0.802, -37.701, -1.621, -0.086],
  [7.181, 0.18, -38.123, -1.586, -0.076],
  [8.323, -0.908, -39.334, -0.331, -0.161],
  [9.404, -1.023, -41.958, -0.027, -0.284],
  [10.755, -1.104, -44.712, -0.295, -0.22],
  [11.844, -2.741, -47.189, -0.872, -0.008],
  [13.433, -7.574, -50.137, -1.016, 0.126],
  [16.02, -15.991, -53.449, -0.584, 0.283],
  [17.22, -18.362, -55.434, -0.5205, 0.334],
  [19.47, -22.296, -62.412, -0.366, 0.129],
  // Pass west of the former tree pit, then east of the newer basket.
  [20.78, -23.746, -66.85, -0.287, .089],
  [21.98, -23.54, -71.005, -0.232, 0.057],
  [23.398, -24.76, -75.791, -0.233, -0.056],
  [24.62, g.motorX, g.door+2.815, -0.042, -0.159],
  [26.117, g.motorX, g.door, 0, -0.293],
  [29.964, g.motorX, g.lip, 0, -0.202],
  [31.242, g.motorX, g.stairZ, .495, -.056],
  [32.91, -21.55, g.stairZ, 1.455, -.027],
  [34.075, -20.81, g.stairZ, 2.789, -.086],
  [35.172, -22.416, g.stairZ, 4.46, -.072],
  [36.472, g.motorX, g.stairZ, 3.644, .013],
  [37.781, g.motorX, g.lip, 3.151, .103],
  [41.041, g.motorX, g.door, 3.221, -.018],
  [41.89, g.motorX, g.door+1.542, 3.855, -.148],
  [42.854, -26.451, g.door+1.657, 4.753, -.146],
  [43.85, g.cycleX, g.door+1.542, 5.662, -.045],
  [44.721, g.cycleX, g.door, 6.267, .021],
  [48.029, g.cycleX, g.lip, 6.28, -.064],
  [49.516, g.cycleX, g.stairZ, 5.752, -.077],
  [51.861, -33.41, g.stairZ, 4.829, -.043],
  [52.845, -33.932, g.stairZ, 3.57, -.06],
  [54.184, -31.414, g.stairZ, 1.778, -.078],
  [55.591, g.cycleX, g.stairZ, 2.057, -0.129],
  [56.869, g.cycleX, (g.stairZ+g.lip)/2, 3.241, -0.15],
  [57.947, g.cycleX, g.lip, -3.142, -0.231],
  [61.507, g.cycleX, g.door, -3.149, -0.176],
  [63.538, g.cycleX, -73.932, -3.012, .029],
  [64.911, -28.47, -67.553, -2.443, .078],
  [65.845, -30.374, -66.15, -1.89, 0.073],
  [67.012, -34.479, -64.271, -1.165, 0.265],
  [69.137, -39.413, -63.707, -0.213, 0.393],
  [70.253, c.entry, -64.395, 0, 0.221],
  [72.079, c.entry, -69.919, 0, -0.124],
  [73.73, c.entry, c.foot, .025, .033],
  [74.971, c.entry, -76.171, .061, .052],
  [76.141, -41.108, -77.816, -.423, .044],
  [77.073, c.upX, c.landingZ, -.104, .075],
  [77.637, c.upX, c.front, 0, .136],
  [79.689, c.upX, c.endZ, -.494, -.021],
  [80.305, c.upX, c.turnZ, -1.319, -.154],
  [81.132, c.splitX, c.turnZ, -2.071, -.142],
  [81.926, c.downX, c.turnZ, -2.73, .025],
  [82.597, c.downX, c.endZ, -3.011, .157],
  [84.622, c.downX, c.upperFront, -3.129, .043],
  [85.206, c.downX, c.upperLandingZ, -3.174, .013],
  [86.114, c.downX+.308, hall.sideDoor+.12, -2.266, .103],
  [87.286, hall.left+.281, hall.sideDoor, -1.56, .149],
  [88.227, westX+.194, hall.sideDoor, -.884, .041],
  // Approach the back door straight from West. Glance left at office 2
  // before stepping into the adjoining classroom, without doubling back.
  ...bendToNorth.slice(0,3).map(([t,x,z,a,v])=>[88.8+t*1.442,x,z,2*Math.PI+a,v]),
  [95.81,westX,-82.39,2*Math.PI-.568,.082],
  [98.31,westX,alongZ+.42,2*Math.PI-.869,.125],
  [99.94,firstDoor+.28,alongZ,2*Math.PI-.55,.16],
  [101.52,firstDoor,alongZ,2*Math.PI,.167],
  [103,firstDoor,north.lip+.939,2*Math.PI+.047,.115],
  [104.09,firstDoor,north.lip-.942,2*Math.PI+.268,-.036],
  [minSeconds,firstDoor-.037,north.lip-2.219,2*Math.PI+.879,-.077],
];
for (const key of keys) if (key[0] >= 57.947 && key[0] < 88.8) key[3] += Math.PI * 2;
export function minPose(t) {
  const [x, z, yaw, pitch] = smoothRoute(keys, t);
  const base = level(x, z);
  let y = base;
  if (t > 29 && t < 59 && z <= g.lip) {
    y = t < 42 ? g.lower : g.upper;
  } else if (t > 70 && z <= c.toe) {
    const porch = clamp((c.toe - z) / (c.toe - c.porch), 0, 1);
    // After the return, the next doorway goes north again at floor height.
    const front = t < 81.132 ? c.front : c.upperFront;
    const q = t >= 84.622 ? 0 : clamp((front - z) / (front - c.endZ), 0, 1);
    const flight = t < 81.132 ? q / 2 : 1 - q / 2;
    y = LOW + 0.025 + porch * (c.porchY - 0.025) + flight * (4 + MIN_RISE - c.landing);
  }
  return [x, z, yaw, pitch, y - base + 0.004];
}
export function minPhase(t) {
  if (t < 3.3) return ['上操场 · 树下', 'Under the trees'];
  if (t < 5.92) return ['白墙边的弯道', 'The bend by the wall'];
  if (t < 7.39) return ['前方通西门', 'West gate ahead'];
  if (t < 10.9) return ['右转下宽阶', 'Court steps on the right'];
  if (t < 21.5) return ['初三水泥院', 'The old concrete court'];
  if (t < 26) return ['敏苑 · 两条推车坡', 'Twin ramps'];
  if (t < 36.46) return ['下层 · 电动车', 'Lower · Electric bikes'];
  if (t < 41.1) return ['沿原坡回到院子', 'Back up to the court'];
  if (t < 44.7) return ['换到旁边的单车坡', 'Across to the bicycle ramp'];
  if (t < 48.2) return ['推车上坡', 'Up to the bicycle deck'];
  if (t < 58) return ['上层 · 自行车', 'Upper · Bicycles'];
  if (t < 65.1) return ['顺坡回到院子', 'Back to the court'];
  if (t < 71.53) return ['白柱雨棚', 'The portico'];
  if (t < 73.6) return ['门前宽阶', 'Wide front steps'];
  if (t < 77.6) return ['敏苑大厅 · 1 号楼梯在电梯左边', 'Lobby · Stair 1 is left of the lift'];
  if (t < 80.1) return ['1 号楼梯 · 从右侧直上', 'Stair 1 · Up the right flight'];
  if (t < 85.3) return ['在平台向左折返', 'Turn left on the landing'];
  if (t < 88.8) return ['出大厅 · 常开的双扇门', 'Through the open double doors'];
  if (t < 93.1) return ['左边书架，右边洗手台', 'Bookshelves and washbasin'];
  if (t < 99.94) return ['黑屏左边是办公二', 'Staff office B, left of the screen'];
  if (t < 104) return ['隔壁就是北楼第一间教室', 'First north classroom, next door'];
  return ['初三教室 · 班牌示意', 'Classroom · Sample label'];
}
export const minRoutes = {
  min: { offset: 0, end: minSeconds },
  parking: { offset: 0, end: 64 },
  tower: { offset: 67, end: minSeconds },
};
export function minView(t) {
  const [x, z, yaw, pitch, lift] = minPose(t);
  const bob = t > 1.2 && t < minSeconds-.16 ? 0.011 * Math.sin(t * 10.241) : 0;
  return { x, z, yaw, pitch, y: level(x, z) + 1.69 + lift + bob };
}

const firstX = two.x - two.width / 4,
  secondX = two.x + two.width / 4;
const bend = two.lip - (two.length + two.run) / 2;
const back = two.lip - two.run;
function fromParking(motor=false) {
  const z=g.stairZ, x=join.laneX;
  const route = [
    [0,motor?g.motorX:g.cycleX,z,1.573,-.067],
    [3.98,(x+(motor?g.motorX:g.cycleX))/2,z,1.572,-.044],
    [6.816,x-.823,z,1.916,-.081],
    [7.38,x,z+.416,2.808,-.068],
    [8.39,x,g.lip,3.11,-.022],
    [10.721,x,join.lobby-.479,2.539,-.05],
    [11.469,x+.73,join.lobby,1.254,.081],
    [12.151,two.x-.092,join.lobby,.158,.036],
    [12.372,two.x,insideDoor,-.117,.013],
    [12.882, firstX, insideDoor, -0.308, 0.096],
    [13.16, firstX, two.lip, 0.037, 0.102],
    [15.42, firstX, back, 0.23, 0.096],
    [16.03, firstX, bend, 1.02, -0.051],
    [16.87, secondX, bend, 2.208, -0.043],
    [17.47, secondX, back, 3.034, 0.103],
    [19.72, secondX, two.lip, 3.352, 0.094],
    [20.04, secondX, insideDoor, 3.946, .073],
    [20.54, two.x, insideDoor, 4.028, .044],
    [21.18, two.x, join.lobby, 3.96, 0.016],
    [21.64, two.x-1.274, join.lobby, 4.739, -0.031],
    [27.07, -22.305, join.lobby, 4.582, -0.052],
    [30.33,-35.704,join.lobby,4.562,-.047],
    ...elbow.slice().reverse().map(([t,x,z,a,v])=>[45.34-t,x,z,a+Math.PI,v]),
    [46.517,turn.x,turn.z+.617,3.121,-.061],
    [49.419,turn.x,-70.919,3.048,-.046],
    [51,turn.x,-69.793,2.838,-.058],
  ];
  return route;
}
const middleY=(g.upper+minDeck(2))/2;
function stairHeight(t,change,q) {
  return t<change ? g.upper+(middleY-g.upper)*q : minDeck(2)-(minDeck(2)-middleY)*q;
}
function stairWalk(offset = 0) {
  const keys=fromParking();
  return {
    end:keys.at(-1)[0]-offset,
    pose(time) {
      const t=time+offset;
      const [x,z,yaw,pitch]=smoothRoute(keys,t);
      const q=t<12.88 || t>=20.04?0:clamp((two.lip-z)/two.run,0,1);
      const h=stairHeight(t,16.45,q);
      return [x,z,yaw,pitch,h-level(x,z)+.016];
    },
    phase(time){
      const t=time+offset;
      if(t<7)return ['自行车棚 · 向东走','Bicycle deck · East'];
      if(t<12.38)return ['车棚内的 2 号梯','Stair 2 inside the bike store'];
      if(t<20.163)return ['敏苑 · 2 号楼梯','Min · Stair 2'];
      if(t<33.2)return ['沿北楼外廊向西','West along the north wing'];
      if(t<41.7)return ['沿北楼外廊左转去西楼','Left into the west wing'];
      if(t<46.45)return ['办公室旁的外廊转角','Open gallery by the office'];
      return ['敏苑 · 西楼外廊','Min · West gallery'];
    },
  };
}
const viaCycle=stairWalk();
// Walk the same landing twice at different elevations. At the bicycle
// level cross from the arriving flight to the next one, inside the doors.
const motorKeys = fromParking(true).filter(k=>k[0]<=20.04);
motorKeys.push([20.71,two.x,insideDoor,4.712,.028],
  [21.45,firstX,insideDoor,2*Math.PI-.308,.096]);
const nextFlight=21.45-12.882;
const fromMotor={
  end:viaCycle.end+nextFlight,
  pose(t){
    if(t>=21.45)return viaCycle.pose(t-nextFlight);
    const [x,z,yaw,pitch]=smoothRoute(motorKeys,t);
    const q=t<12.882 ? 0 : clamp((two.lip-z)/two.run,0,1);
    const progress=t<16.45 ? .5*q : 1-.5*q;
    return [x,z,yaw,pitch,g.lower+(g.upper-g.lower)*progress-level(x,z)+.016];
  },
  phase(t){
    if(t<7)return ['电动车棚 · 向东走','E-bike deck · East'];
    if(t<12.38)return ['下层 · 2 号楼梯口','E-bike deck · Stair 2'];
    if(t<19.75)return ['2 号楼梯 · 上到自行车层','Stair 2 · Up to the bicycle deck'];
    if(t<21.45)return ['转身，继续上二楼','Turn and continue to 2F'];
    return viaCycle.phase(t-nextFlight);
  },
};
const wX=west.laneX, wZ=west.stairZ;
const insideX=MIN_WEST.lip+MIN_WEST.turn, westRunEnd=MIN_WEST.lip-MIN_WEST.run;
const westBend=MIN_WEST.lip-(MIN_WEST.length+MIN_WEST.run)/2;
const westKeys=[
  [0,g.cycleX,g.stairZ,-1.57,-.067],[6.904,wX+1.754,g.stairZ,-1.673,-.034],
  [7.692,wX,g.stairZ+.06,-2.338,-.041],[8.184,wX,g.stairZ+1.412,-3.101,-.036],
  [17.366,wX,-56.242,-3.427,-.051],[18.318,wX,west.turnZ,-3.921,-.095],
  [19.014,wX+1.521,west.turnZ,-4.573,-.139],
  [20.904,west.apronX-.931,west.turnZ,-4.151,-.058],
  [21.453,west.apronX,west.turnZ+.421,-3.453,-.058],
  [22.361,west.apronX,-51.651,-2.719,.058],
  [23.671,west.apronX,wZ,-1.612,.037],
  [24.542,insideX,wZ,-1.959,-.014],
  [25.092,insideX,wZ+MIN_WEST.width/4,-1.704,.063],
  [25.541,MIN_WEST.lip,wZ+MIN_WEST.width/4,-1.557,.048],
  [27.371,westRunEnd,wZ+MIN_WEST.width/4,-1.357,.017],
  [28.16,westBend,wZ+MIN_WEST.width/4,-.761,-.078],
  [28.833,westBend,wZ,.032,-.104],
  [29.58,westBend,wZ-MIN_WEST.width/4,.787,-.036],
  [30.31,westRunEnd,wZ-MIN_WEST.width/4,1.413,.094],
  [32.195,MIN_WEST.lip,wZ-MIN_WEST.width/4,1.725,.029],
  [32.675,insideX,wZ-MIN_WEST.width/4,2.161,-.043],
  [33.419,insideX,wZ,1.673,-.035],[34.249,west.apronX,wZ,.984,-.061],
  [35.32,west.apronX,wZ-1.544,.042,-.014],[38,west.apronX,-56.269,-.548,.141],
];
const westStairWalk={
  end:38,
  pose(t){
    const [x,z,yaw,pitch]=smoothRoute(westKeys,t);
    const q=t<25?0:clamp((MIN_WEST.lip-x)/MIN_WEST.run,0,1);
    return [x,z,yaw,pitch,stairHeight(t,28.833,q)-level(x,z)+.015];
  },
  phase(t){
    if(t<7.38)return ['自行车棚 · 往西楼','Towards the west wing'];
    if(t<21.36)return ['上层 · 沿车棚过道走','Upper bicycle aisle'];
    if(t<33.42)return ['西楼 · 3 号楼梯','West · Stair 3'];
    return ['二楼 · 西楼外廊','West gallery · 2F'];
  },
};
// Both slopes follow the portico's axis. Look into each turn before
// crossing the level platform, and finish beside the lift call button.
const accessKeys = [
  [0, ramp.upX, ramp.startZ + 1.39, 0, -0.102],
  [1.27, ramp.upX, ramp.startZ, 0, -0.114],
  [3.42, ramp.upX, -73.42, -0.038, -0.049],
  [4.73, ramp.upX, ramp.turnZ, -0.386, -0.138],
  [5.36, ramp.upX, ramp.landingZ, -1.136, -0.176],
  [5.96, ramp.dividerX, ramp.landingZ, -1.949, -0.128],
  [6.55, ramp.returnX, ramp.landingZ, -2.757, -0.052],
  [7.18, ramp.returnX, ramp.turnZ, -3.091, -0.053],
  [8.622, ramp.returnX, ramp.finishZ - 0.332, -2.78, -0.079],
  [9.41, ramp.returnX, -72.47, -1.957, -0.06],
  [10.19, -35.34, -72.47, -1.539, 0.004],
  [11.8, -38.424, -72.551, -1.051, 0.021],
  [12.681, c.entry, -72.582, -0.337, -0.026],
  [13.477, c.entry, c.foot, 0, 0.006],
  [14.93, c.entry, -76.306, .19, .014],
  // Come to a stop on the clear side of the freestanding mirror.
  [16, hall.liftXs[0], -77.58, 0, -.014],
];
export const accessWalk = {
  end: accessKeys.at(-1)[0],
  pose(t) {
    const [x, z, yaw, pitch] = smoothRoute(accessKeys, t);
    let h = ramp.high;
    if (t < 5.96)
      h = ramp.low + (ramp.rest - ramp.low) * clamp((ramp.startZ - z) / (ramp.startZ - ramp.turnZ), 0, 1);
    else if (t < 9.41)
      h = ramp.rest + (ramp.high - ramp.rest) * clamp((z - ramp.turnZ) / (ramp.finishZ - ramp.turnZ), 0, 1);
    return [x, z, yaw, pitch, LOW + h - level(x, z) + 0.006];
  },
  phase(t) {
    if (t < 4.81) return ['宽阶右侧 · 沿外侧上坡', 'Right of the steps · Outer ramp'];
    if (t < 7.11) return ['侧窗旁 · 向左折返', 'Turn left by the window'];
    if (t < 9.7) return ['沿内侧回到门前平台', 'Inner ramp · Return to the porch'];
    if (t < 13.4) return ['白柱旁 · 进入双开门', 'Portico · Through the double doors'];
    return ['敏苑大厅 · 电梯', 'Min lobby · Lift'];
  },
};
// Step out of the lift, pause by the windows and pass through the
// west doors into the staff room opposite. All five teachers are here by day.
const carX = hall.liftXs[1];
const staffKeys = [
  [0, carX, hall.back-1.1, Math.PI, -0.019],
  [0.78, carX, hall.back-1.083, Math.PI, -0.032],
  [2.25, carX, -78.761, 3.149, -0.067],
  [4.21, -40.221, -75.481, 3.421, -0.072],
  [5.34, -40.791, -75.365, 4.051, -0.029],
  [6.61, -42.405, -75.94, 5.261, 0.029],
  [8.12, -43.412, -78.317, 5.01, 0.027],
  [8.77, -44.561, hall.sideDoor, 4.734, 0.026],
  [10.063, -46.437, hall.sideDoor, 4.653, 0.032],
  [10.879, -47.416, -78.456, 4.661, -0.012],
  [11.763, -48.774, -78.354, 4.912, -0.061],
  [12.511, -49.449, -78.554, 5.276, -0.086],
  [14.454, -49.504, -80.455, 4.549, -0.11],
  [16, -49.504, -80.455, 4.549, -0.11],
];
const staffWalk = {
  end: 16,
  pose(t) {
    const [x, z, yaw, pitch] = smoothRoute(staffKeys, t);
    return [x, z, yaw, pitch, minDeck(3) - level(x, z) + 0.022];
  },
  phase(t) {
    if (t < 2.47) return ['三楼 · 走出电梯', '3F · Out of the lift'];
    if (t < 6.24) return ['窗下是白柱门廊和初三院子', 'The courtyard through the windows'];
    if (t < 9.67) return ['穿过门厅，去西楼', 'Through the lobby to West'];
    if (t < 11.777) return ['办公室就在过道对面', 'Across the gallery'];
    return ['三楼 · 教师办公室', 'Staff office · 3F'];
  },
};

function westGrades(down) {
  const z = down ? mouth.motorZ : mouth.cycleZ;
  const times = [
    [0, -39.04, mouth.z, -1.565, 0.078],
    [1.445, -41.679, z, -1.612, -0.028],
    [3.253, -45.796, z, -1.571, down ? -0.181 : -0.048],
    [6.977, mouth.lip, z, down ? -1.284 : -1.924, down ? -0.112 : -0.064],
    [7.927, wX, z, down ? -0.757 : -2.633, -0.053],
    ...(down
      ? [
          [8.824, wX, z - 1.926, -0.161, -0.071],
          [15.526, wX, g.stairZ+2.513, 0.118, -0.061],
          [16.687, wX, g.stairZ, 0.973, -0.024],
          [17.833, wX + 2.254, g.stairZ, 1.553, -0.049],
          [26.218, g.motorX - 1.921, g.stairZ, 1.608, -0.088],
          [27.421, g.motorX, g.stairZ, 2.412, -0.093],
          [28.67, g.motorX, g.lip, 3.125, 0.096],
          [32.84, g.motorX, g.door, 3.218, 0.018],
          [34, g.motorX, g.door+3.08, 3.277, 0.037],
        ]
      : [
          [8.908, wX, west.turnZ - 0.865, -3.506, -0.074],
          [9.742, wX + 0.163, west.turnZ, -4.309, -0.051],
          [10.812, wX + 2.87, west.turnZ, -4.753, -0.062],
          [13.647, west.apronX - 0.376, west.turnZ, -4.012, 0.027],
          [14.549, west.apronX, -52.951, -3.017, 0.033],
          [16.024, west.apronX, -49.744, -2.008, 0.095],
          [17, west.apronX, wZ, -1.566, 0.125],
        ]),
  ];
  return {
    end: times.at(-1)[0],
    pose(t) {
      const [x, z, yaw, pitch] = smoothRoute(times, t),
        ground = level(x, z);
      const h = t > 6.977 && (!down || t < 28.67) ? (down ? g.lower : g.upper) : ground;
      return [x, z, yaw, pitch, h - ground + 0.007];
    },
    phase(t) {
      if (t < 2.28) return ['西楼中段 · 上下坡口', 'West entrance'];
      if (!down)
        return t < 7.885
          ? ['左边上坡 · 自行车', 'Left ramp · Bicycles']
          : t < 14
            ? ['上层停车区 · 向左转', 'Turn left in the bike store']
            : ['3 号楼梯 · 上层入口', 'Stair 3 · Upper deck'];
      if (t < 7.885) return ['右边下坡 · 电动车', 'Right ramp · Electric bikes'];
      if (t < 16.688) return ['沿西楼下层往北走', 'North along the lower aisle'];
      if (t < 27.486) return ['转入北楼电动车棚', 'East through the e-bike store'];
      return ['从北楼坡口回到院子', 'Return by the north ramp'];
    },
  };
}

// A continuous version of the landing turn in the reference footage.
// Pause on the blue 3F sign, then look along the windows to both lifts.
const landingKeys = [
  [0,c.downX,c.turnZ,Math.PI,.161],
  [1.758,c.downX,c.upperFront,3.166,.014],
  [2.704,c.downX+.083,c.upperLandingZ,3.391,-.036],
  [4.211,-43.112,-78.976,4.202,.087],
  [5.104,-42.924,-78.689,4.394,.068],
  [6.53,-42.863,-76.611,3.135,.038],
  [7.965,-40.005,-75.317,1.57,-.011],
  [9.51,-38.854,-75.331,.164,.013],
  [10.12,-38.751,-75.33,.047,.014],
  [11.74,-41.937,-76.638,-1.176,.118],
  [12.929,-44.277,hall.sideDoor+.061,-1.563,.099],
  [13.955,hall.left,hall.sideDoor,-1.636,.071],
  [14.732,westX+.138,hall.sideDoor,-.804,-.014],
  ...throughElbow(15.58),
  [30,-35.11,alongZ,1.568,-.031],
];
const landingWalk = {
  end:landingKeys.at(-1)[0],
  pose(t) {
    const [x,z,yaw,pitch]=smoothRoute(landingKeys,t);
    const flight=t<1.758?clamp((c.upperFront-z)/(c.upperFront-c.endZ),0,1):0;
    return [x,z,yaw,pitch,minDeck(3)+.026-2*flight-level(x,z)];
  },
  phase(t) {
    if (t<3.13) return ['1 号楼梯 · 上到三楼','Stair 1 to level 3'];
    if (t<5.81) return ['蓝白楼层牌下，门一直开着','Open doors below the 3F sign'];
    if (t<8.06) return ['窗外是初三院子','Courtyard windows'];
    if (t<11.18) return ['楼梯旁并排的两部电梯','Two lifts beside stair 1'];
    if (t<15.18) return ['出门，过道对面是办公室','Staff office across the passage'];
    if (t<19.62) return ['左边是书架，右边是洗手台','Books on the left, taps on the right'];
    if (t<21.11) return ['左前方是办公二，旁边是十班','Staff office B beside Class 10'];
    if (t<27.64) return ['过了洗手台，右转就是北楼','Turn right at the washbasin'];
    return ['敏苑三楼 · 北楼外廊','North gallery · 3F'];
  },
};

export const linkWalks = {
  landing: landingWalk,
  staff: staffWalk,
  weststore: westGrades(false),
  westmotor: westGrades(true),
  ramp: accessWalk,
  second: fromMotor,
  cycle: viaCycle,
  third: westStairWalk,
  gallery: stairWalk(32),
};

// Walk the actual doorway order, from the field end of West to stair 2.
// Each look along the corridor moves gradually towards the next wall plaque.
// All floors share these axes. Read any locally edited labels on the fly.
export function minFloorWalk(requested, directory) {
  const f = Number.isInteger(requested) && requested>=2 && requested<=6 ? requested : 2;
  const rooms = Array.from({length:6}, (_,j)=>
    directory.byId.get((j<3?'mw-':'mn-')+(100*f+j+1)));
  const x=turn.x+.486, z=alongZ+.13;
  const keys=[
    [0,x,-42.151,-.543,.018],
    [1.4,x,-43.367,-.715,.083],
    [3.38,x,-47.656,-.667,.103],
    [4.8,x,-50.304,-.297,.036],
  ];
  for (let j=0;j<3;j++){
    const t=6.991+j*4.439, sign=rooms[j].signCenter.z;
    keys.push([t,x,sign+2.64,-.601,.174],
      [t+.793,x,sign+1.423,-.758,.191],
      [t+2.233,x,sign-1.63,-.222,.061]);
  }
  keys.push([18.749,-47.016,-77.456,.881,.108],
    [19.534,westX,hall.sideDoor,1.292,.127],
    ...throughElbow(20.57).slice(0,3),
    [24.728,westX,-82.236,-.71,.092],
    [25.79,westX,alongZ+.776,-.853,.15],
    [26.71,westX,alongZ+.25,-.31,.126],
    [27.5,westX+.289,alongZ,.688,.098],
    ...throughElbow(20.57).slice(7,8));
  // Follow the actual spacing of the signs. Walk up to stair 2 just
  // after the final door, then give each washroom entrance its own beat.
  const northStart=30.95;
  const signs=rooms.slice(3).map(r=>r.signCenter.x);
  const visits=signs.map(x=>northStart+(x-signs[0])/2);
  for(const [j,sign] of signs.entries()){
    const t=visits[j];
    keys.push([t,sign-2.71,z,.958,.17],
      [t+.893,sign-1.313,z,.777,.19],
      [t+2.31,sign+1.59,z,1.344,.064]);
  }
  const stairsAt=visits[2]+3.48, washAt=stairsAt+2.90, linkAt=washAt+4.31;
  keys.push([stairsAt,two.x-1.58,z,.943,.224],
    [stairsAt+1.41,two.x+.302,z+.152,1.279,.164],
    [washAt,north.wc0+.09,z+.236,.931,.211],
    [washAt+1.49,north.wc0+2.43,z+.046,1.255,.124],
    [washAt+2.82,north.wc1-3.47,z,.878,.187],
    [linkAt,north.wc1-1.19,z,1.292,.069],
    [linkAt+1.383,north.wc1-.12,alongZ,1.569,.015]);
  return {
    end: keys[keys.length-1][0],
    pose(t) {
      const [x,z,yaw,pitch]=smoothRoute(keys,t);
      return [x,z,yaw,pitch,minDeck(f)+.027-level(x,z)];
    },
    phase(t) {
      const prefix=f+'F · ';
      if(t<2.395)return [prefix+'西楼端头 · 卫生间',prefix+'West end · Restrooms'];
      if(t<5.06)return [prefix+'西楼楼梯',prefix+'West stairs'];
      if(t>18.46 && t<20.4)return [prefix+'外廊转角',prefix+'Gallery corner'];
      if(t>=20.4 && t<24.65)return [prefix+'书架与洗手台',prefix+'Book corner and washbasin'];
      if(t>=24.65 && t<27.15)return [prefix+'黑屏左侧 · 办公二',prefix+'Office B, left of the screen'];
      if(t>=27.15 && t<30.35)return [prefix+'右转，直走到北楼',prefix+'Right into the north gallery'];
      if(t>linkAt)return [prefix+'北楼 · 短廊',prefix+'North · Passage'];
      if(t>washAt-.45)return [prefix+'北楼卫生间',prefix+'North · Restrooms'];
      if(t>stairsAt-.47)return [prefix+'北楼 · 2 号楼梯',prefix+'North · Stair 2'];
      const j=t<18.5 ? (t<9.585?0:t<14.05?1:2) : (t<visits[1]-1.51?3:t<visits[2]-1.51?4:5);
      const r=rooms[j];
      return [prefix+r.block.wing+' · '+r.label,
        prefix+(j<3?'West':'North')+(r.code?' · Class '+r.code%100:' · Study room')];
    },
  };
}
