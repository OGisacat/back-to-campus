import { counterView, counterPortrait } from '../grounds/snack-window.js';
import { galleryPose } from '../min/gallery-gate.js';
import { laneView, wallView } from '../walks/west-walk.js';
import { courtView, approachView } from '../walks/north-walk.js';
import { HALL, insideHall } from '../grounds/staff-hall.js';
import { BED, benchX, benchZ } from '../grounds/flower-terrace.js';
import { PRACTICE, onBadminton } from '../grounds/courtyard.js';
import { YARD, MIN_ACCESS as access, onMinRamp, minViewPose, atWestMouth, WEST_MOUTH as mouth, WEST_BIKES, MIN_SECOND, MIN_ROOM, MIN_NORTH as north, northWashroomView, YI_NORTH as yi, YI_RETURN as elbow, YI_SOUTH as south, MIN_HALL as hall, MIN_FIRST as first, MIN_STAFF as staff, GARAGE as g } from '../grounds/terrain.js';
// Local, campus-aligned coordinates in metres. The map pins and camera positions
// are intentionally separate so a person arrives facing the selected building.
import { SOUTH, GATE } from '../grounds/south-grade.mjs';
import { EAST } from '../grounds/east-gate.js';
import { MEDIA } from '../grounds/media-hall.js';
// Room links and floor buttons share an unobstructed view down the
// central aisle. Keep the walk-in point just inside the door for navigation.
const lectureView = floor => [
  MEDIA.east - 1.54, (MEDIA.front + MEDIA.back) / 2, -Math.PI / 2, -.103, (floor-1)*MEDIA.step + .008,
];
export function roomPose(room, how = 'enter') {
  if (how === 'door') return room.signedEntry ?? room.door;
  if (how === 'enter' && room.block.key === 'cm') return lectureView(room.floor);
  return room[how];
}

export const spots = [
  {
    id: 'gate',
    zh: '一二一大街 · 正门',
    en: 'Front Gate',
    short: '正门',
    alias: '门口 一二一大街 正苑 121 zheng 校门',
    pin: [0, 92],
    pose: [-2.417, 134.56, 0.042, 0.181, 0],
    portrait: [-1.627, 135.86, 0.032, 0.214, 0],
    note: ['石阶分两段。两旁各有三根白柱，门楣上是「雲大附中」。', 'Two flights of steps lead between two groups of three columns.'],
  },
  {
    id: 'zheng',
    zh: '正苑',
    en: 'Zheng Yuan',
    alias: 'zheng 校门 内侧',
    pin: [29, 82],
    pose: [-3, 57.8, 2.99, 0.321, 0.24],
    note: ['回头看看校门，门外就是一二一大街。', 'Behind the colonnade lies 121 Street.'],
  },
  {
    id: 'track',
    zh: '田径场',
    en: 'Running Track',
    alias: '操场 运动场 跑道 tianjing',
    pin: [-30, 38],
    pose: [-51.2, 46.4, 0.293, 0.116, 0.14],
    note: [
      '沿着红色跑道跑一圈，弯道里是四块篮球场。',
      'Four basketball courts sit inside the red running track.',
    ],
  },
  {
    id: 'cheng',
    zh: '诚苑教学楼',
    en: 'Cheng Yuan',
    short: '诚苑',
    alias: 'cheng 诚院 诚苑教学楼',
    pin: [21, 12],
    pose: [-33, 47, 1.05, 0.17, 0.47],
    note: [
      '拱廊沿着操场延伸，抬头就能看见金色的「诚苑」。',
      'The arched walkway faces the track. Look up for the gold lettering.',
    ],
  },
  {
    id: 'walk',
    zh: '林荫道',
    en: 'Tree Walk',
    alias: '树 路 长椅 林荫道 过道 拱廊',
    pin: [2, 44],
    pose: [9.16, 51.44, -0.035, 0.047, 0],
    note: [
      '左手是操场，右手是教室。课间出来，沿着树荫走一段。',
      'A shaded walk between the classrooms and the playground.',
    ],
  },
  {
    id: 'motto',
    zh: '校训墙',
    en: 'Motto Wall',
    alias: '楚图南 读好书 交好友 行远路 做大事 操场校训斜墙',
    pin: [-46.11, 74.31],
    pose: [-35.51, 54.65, -2.716, 0.318, 1.151],
    note: [
      '读好书，交好友，行远路，做大事。切到 2016 年后，还能看到弯道边的校训斜墙。',
      'Read good books, make good friends, travel far and do great things.',
    ],
  },
  {
    id: 'min',
    zh: '敏苑教学楼',
    en: 'Min Yuan',
    short: '敏苑',
    alias: 'min 敏院 初三 年级楼',
    pin: [-30, -85],
    pose: [-28.641,-46.821,-.351,.313,.016],
    note: [
      '从院子望过去，左侧是西楼，右侧是北楼。白柱雨棚在两翼相接的拐角，车棚入口在雨棚右边。',
      'West and North meet at the portico. The bike ramps are to its right.',
    ],
  },
  {
    id: 'yi',
    zh: '毅苑教学楼',
    en: 'Yi Yuan',
    short: '毅苑',
    alias: 'yi 毅院',
    pin: [south.x-1, -57],
    pose: [-3.68, -53.83, 1.756, 0.226, 0.12],
    portrait: [-6.351, -55.576, 1.794, .24, 0],
    note: [
      '低矮的弧形转角朝着操场，拱廊里能看见初三的篮球场。',
      'At the north end of campus, across the passage from Min Yuan.',
    ],
  },
  {
    id: 'court',
    zh: '初三院子 · 水泥篮球场',
    short: '初三院子',
    en: 'Grade 9 · Concrete court',
    alias: '北篮球场 小操场 硬地 老照片 旧照 老校区 敏苑 初三年级',
    pin: [-21, -57],
    pose: courtView,
    portrait: [-13.27, -44.73, -0.59, 0.222, 0.012],
    note: [
      '从院子看白色雨棚与转角电梯厅。小地图下方可以切换水泥地与 2016 年后的红绿球场。',
      'A schoolyard photograph inspired this view of a braced tree, a pale portico and the old concrete court.',
    ],
  },
  {
    id: 'aerial',
    zh: '校园全景',
    en: 'Bird’s-eye View',
    alias: '高空 俯瞰 鸟瞰 飞 3d',
    pin: [-43, 83],
    pose: [-57, 124, 0.438, -0.671, 107],
    note: ['从一二一大街上空，看看四座教学楼和操场。', 'Take in all four teaching blocks from above 121 Street.'],
  },
  {
    id: 'anniversary',
    zh: '校庆日 · 升旗台',
    short: '升旗台',
    en: 'Anniversary',
    alias: '国旗 旗杆 台阶 校庆 纪念日 蓝色椅子 蓝凳 方凳 蓝色座椅 会场 校庆蓝凳 云纹坐垫 红毯',
    pin: [-2, 13],
    pose: [-14.85, 13, Math.PI / 2, -0.03, 0.1],
    portrait: [-20.25, 13, Math.PI / 2, -0.02, 0.23],
    note: [
      '沿中央红毯走到升旗台。两侧的蓝凳从深蓝渐变到湖蓝，每张坐垫都绣着云和朝阳。',
      'Follow the red runner to the flagpole, between rows of blue seats embroidered with a cloud and the rising sun.',
    ],
  },
  {
    id: 'arcade',
    zh: '诚苑拱廊',
    short: '拱廊',
    en: 'Arcade',
    alias: '走廊 底层 架空层 天井 教室',
    pin: [29, -3],
    pose: [8.12, 17.31, 1.42, 0.026, 0],
    note: ['走过底层拱廊，就能望见诚苑内院。', 'Look through the archways to the courtyard inside Cheng Yuan.'],
  },
  {
    id: 'qinxue',
    zh: '勤学楼',
    en: 'Qinxue Hall',
    alias: '勤学楼 qinxue 北边',
    pin: [49, -87],
    pose: [43.17, -72.23, 0.428, 0.376, 0],
    portrait: [45.9, -71.58, .225, .314, 0],
    note: [
      '沿教工食堂西侧的小路往北走，绕过食堂就能看到勤学楼。',
      'Qinxue Hall is at the north end of the old campus plan.',
    ],
  },
  {
    id: 'terrace',
    zh: '诚苑内院 · 高花台',
    short: '高花台',
    en: 'Cheng · Raised flower bed',
    alias: '花坛 花台 高台 花池 花圃 长椅 诚苑 排球场 小花园 红砖 围栏',
    pin: [BED.x, BED.z],
    pose: [30.73, 6.24, 2.819, 0.09, 0.01],
    portrait: [32.43, 4.08, 2.865, 0.086, 0.01],
    note: [
      '从排球场往南看，红砖花台在左，诚苑拱廊在右，中间是前后两片羽毛球场。',
      'Looking south from the volleyball court, the two badminton courts are between the garden and the arcade.',
    ],
  },
  {
    id: 'avenue',
    zh: '一二一大街',
    short: '大街',
    en: '121 Street',
    alias: '121 车道 街景 师范大学 门口 公交 老街',
    pin: [37, 116],
    pose: [56.2, 130.35, -1.244, -0.07, 6.1],
    note: [
      '朝西望向文昌巷。校门前有分隔绿带，普通机动车向西，南侧有反向公交车道。',
      'Look west along the planted dividers and the opposite-direction bus lane.',
    ],
  },
  {
    id: 'westbridge',
    zh: '文昌巷天桥',
    en: 'Wenchang Bridge',
    alias: '过街天桥 人行桥 西桥 文昌路口',
    pin: [-173, 116.3],
    pose: [-172.48, 115.73, 1.556, -0.089, 0],
    note: [
      '从桥上向东看一二一大街。向北侧走，顺着长引桥下到学校这一侧。',
      'Look east down 121 Street. The long north approach leads to the school side.',
    ],
  },
  {
    id: 'weststeps',
    zh: '文昌巷 · 桥下',
    short: '桥下',
    en: 'Wenchang Lane',
    alias: '桥头 天桥下 小锅米线 文昌路 电动车',
    pin: [-126, 97],
    pose: [-118.31, 97.53, -1.213, 0.09, 0.4],
    note: [
      '沿铺面往西走，能看见白色栏杆与钢梁。桥下的小吃店参考旧报道。',
      'Walk along the shopfronts towards the white railings and exposed steel.',
    ],
  },
  {
    id: 'eastbridge',
    zh: '电脑城天桥',
    en: 'Computer Market Bridge',
    alias: '东桥 天桥 东陆园 新世纪 数码城',
    pin: [143, 116.71],
    pose: [142.48, 116.38, -1.471, -0.128, 0.046],
    note: [
      '沿东边的过街桥往回看，校门和临街楼在右前方。桥名是位置提示。',
      'Look back from the eastern crossing. The school is ahead on the right.',
    ],
  },
  {
    id: 'northlane',
    zh: '云大北院巷口',
    short: '北院',
    en: 'North Court Lane',
    alias: '小巷 东西 书店 幼儿园 北院',
    pin: [-60.3, 93.8],
    pose: [-59.11, 107.28, -0.027, 0.104, 0.39],
    note: [
      '附中西边是北院和幼儿园之间的巷子，沿巷子往里走可以到小门旁。',
      'North Court Lane runs past the kindergarten and along the west of the school.',
    ],
  },
  {
    id: 'slope',
    zh: '初三院子 · 上操场围网',
    short: '上操场围网',
    en: 'Field wall from Min',
    alias: '围网 挡墙 西门路 红栏杆 初三院子 西侧 篮球场 上操场 西侧坡口',
    pin: [-44.76, -34.94],
    pose: [-39.96, -51.66, -2.938, -0.155, 0],
    note: [
      '这里隔着西门路，挡墙和围网一路连到白墙转角。面向围网往左走，经宽台阶和白墙才能到上操场。',
      'A continuous retaining wall and mesh fence run along the lane. Head left to the broad steps and turn past the white wall for the field.',
    ],
  },
  {
    id: 'bikes',
    zh: '敏苑 · 双层车棚',
    short: '双层车棚',
    en: 'Min · Split parking',
    alias: '推车坡 停车 单车 自行车 电动车 电单车 下层 上层 敏苑 架空层 初三',
    pin: [-26.525, g.door-.98],
    pose: [-26.506, g.door+5.328, 0.021, -0.089, 0],
    portrait: [-26.481, g.door+6.575, 0.016, -0.073, 0],
    note: [
      '北楼拱门内，左坡上到自行车层，右坡下到电动车层。2 号楼梯连着上下两层，西楼的 3 号楼梯通上层。',
      'Take the left ramp up to bicycles, the right ramp down to electric bikes. Stair 2 connects both levels. Stair 3 reaches the bicycle level.',
    ],
  },
  {
    id: 'sidegate',
    zh: '西门 · 敏苑西楼旁',
    short: '西门',
    en: 'West gate',
    alias: '附中西门 西门小门 北院 西侧门 校门 蓝白值班室 小门 篮球场 单车停车 westgate',
    pin: [-60, -38.073],
    pose: [-48.884, -38.136, -1.604, -0.056, 0],
    note: [
      '上操场和初三水泥院之间的路往西走到头，右边是敏苑西楼。出西门就到了云大北院。',
      'The school gate is between the two courts, beside Min Yuan. It opens into the university’s North Yard.',
    ],
  },
  {
    id: 'yardlane',
    zh: '云大北院 · 巷内转角',
    short: '北院巷内',
    en: 'North Yard bend',
    alias: '北院家属区 北院转角 北院小路 北院巷内 文昌巷转角',
    pin: [YARD.laneX, YARD.turnZ],
    pose: [YARD.laneX, -86.78, -1.592, 0.018, 0],
    note: [
      '北院里的转角。往西是文昌巷侧门，向南回到附中西门旁。',
      'The west branch leads to Wenchang Alley. The south branch returns to the school gate.',
    ],
  },
  {
    id: 'wenchang',
    zh: '云大北院 · 文昌巷侧门',
    short: '北院侧门',
    en: 'North Yard gate',
    alias: '文昌巷侧门 北院西门 北院侧门 家属区 北院 文昌巷门 外门 文昌巷小门 wenchang',
    pin: [YARD.outerX, YARD.turnZ],
    pose: [-142.24, -87.28, 1.51, 0.039, 0],
    portrait: [-138.82, -86.2, 1.414, 0.02, 0],
    note: [
      '这是北院临文昌巷的出入口。穿过北院才能到附中西门。门楼外观和路宽是示意。',
      'This is the outer gate of the university yard. The school’s west gate is farther inside. The design is illustrative.',
    ],
  },
  {
    id: 'alley',
    zh: '文昌巷',
    en: 'Wenchang Alley',
    alias: '文昌路 文昌巷内 巷子 文昌巷北段',
    pin: [-145.08, -11.4],
    pose: [-147.67, 8.54, -0.114, 0.041, 0],
    note: [
      '沿巷子向南接一二一大街和天桥，往北是北院侧门。巷内街景为示意。',
      'Walk south towards 121 Street and the bridge, or north towards the North Yard gate. The streetscape is illustrative.',
    ],
  },
  {
    id: 'wenhua',
    zh: '文化巷',
    en: 'Wenhua Alley',
    short: '文化巷',
    alias: '文化巷口 天君殿巷 天桥南侧 天桥南端 wenhua',
    pin: [-149.4,151.2],
    pose: [-148.94,134.45,3.026,.127,0],
    portrait: [-146.91,133.84,3.014,.143,0],
    note: [
      '从一二一大街的天桥南端下来，往南进文化巷。沿街走到云大宾馆附近。文昌巷在街对面。',
      'From the south landing, walk along Wenhua Alley to the university hotel. Wenchang is across 121 Street.',
    ],
  },
  {
    id: 'hotel',
    zh: '文化巷 · 云大宾馆',
    en: 'Yunda Hotel',
    short: '云大宾馆',
    alias: '云南大学宾馆 文化巷 云大宾馆 旅馆 酒店',
    pin: [-151.7,251.02],
    pose: [-158.38,245.73,2.034,.171,0],
    portrait: [-159.47,249.12,2.044,.171,0],
    note: [
      '宾馆在巷子东侧。这里是本次复原的南端，沿原路往北走可以回天桥。店面和建筑外观为示意。',
      'The hotel on the east side marks the southern end of this walk. Return north for the footbridge. Facades are approximate.',
    ],
  },
  {
    id: 'streetview',
    zh: '校门斜俯瞰',
    short: '校门俯瞰',
    en: 'Front Elevation',
    alias: '正门 航拍 斜视 学校宣传片',
    pin: [-24, 130],
    pose: [-31.6, 136.74, 0.537, -0.026, 13.49],
    note: [
      '参照学校影片里的斜俯拍，左侧低楼和右侧高楼在校名门楣后相接。',
      'The lower hall and the high east wing seen together from across the avenue.',
    ],
  },
  {
    id: 'bridgewalk',
    zh: '天桥上 · 过街',
    short: '过街',
    en: 'Cross the Bridge',
    alias: '天桥步行 西天桥 文昌巷 人行桥',
    pin: [-173, 130],
    pose: [-173.06, 129.41, 0, -0.077, 0.02],
    note: [
      '沿白色栏杆向前走。到桥头右转，走下长引桥就是学校一侧。',
      'Follow the white railing, then turn right at the far landing towards the school.',
    ],
  },
  {
    id: 'bridgeface',
    zh: '天桥全景',
    short: '天桥全景',
    en: 'Bridge Profile',
    alias: '一二一大街 天桥侧面 文昌路 车道',
    pin: [-147, 128],
    pose: [-147.73, 127.42, -1.111, 0.048, 2.72],
    note: [
      '文昌巷附近的钢桥跨过单行车道、公交车道和绿化带。',
      'The steel footbridge crosses the avenue’s planted dividers and bus lanes.',
    ],
  },
  {
    id: 'racks',
    zh: '上层 · 自行车',
    short: '上层自行车',
    en: 'Upper · Bicycles',
    alias: '自行车 单车 上层 架空层 车棚 敏苑 车架',
    pin: [-35.81, g.stairZ],
    pose: [-28.27, g.stairZ, -1.414, -0.074, 2.78],
    note: [
      '沿上层过道往东接北楼 2 号梯，往西绕过转角接西楼 3 号梯。两处都只能从车棚内部进出。',
      'Use the upper bicycle aisle for stair 2 to the east and stair 3 along the west wing.',
    ],
  },
  {
    id: 'garden',
    zh: '诚苑内院',
    short: '内院',
    en: 'Inner Courtyard',
    alias: '花台 排球场 乒乓球 南翼拱廊',
    pin: [42, 33],
    pose: [40.955, 29.876, 2.485, 0.209, 0.021],
    portrait: [49.826, 29.23, 2.687, .245, .019],
    note: [
      '从架空层穿到内院，能看到排球场、树下的高花台和南翼连成一排的拱门。',
      'The volleyball courts and raised garden face the long arcade of the south wing.',
    ],
  },
  {
    id: 'stairs',
    zh: '诚苑 · 一楼楼梯口',
    en: 'Cheng · Stairs',
    short: '楼梯口',
    alias: '中楼 1号楼梯 一号楼梯 楼梯间 阶梯 上楼 架空层 挑空 内院 网窗',
    pin: [22.64, 33.17],
    pose: [8.8, 32.08, 1.571, 0.04, 0],
    note: [
      '从架空层进 1 号楼梯，沿左侧上楼。到内院大窗前右转，再沿另一跑上二楼。',
      'Enter Stair 1 from the arcade. Climb the left flight and turn right at the courtyard window to reach the second floor.',
    ],
  },
  {
    id: 'landing',
    zh: '诚苑 · 三楼转梯',
    en: 'Third-floor stairs',
    short: '转梯',
    alias: '扶手 楼梯 平台',
    pin: [24, -7.17],
    pose: [21.18, -8.26, 1.571, 0.085, 8.008],
    note: ['两跑楼梯共用一个转角，抬头可以看见下一层的窗户。', 'Two flights meet at a landing by the window.'],
  },
  {
    id: 'hall',
    zh: '二楼 · 教室走廊',
    en: 'Cheng · Corridor',
    short: '走廊',
    alias: '诚苑 班门口 班牌 楼道 长廊 内走廊 内部过道 中楼过道',
    pin: [21, 24],
    pose: [21, 31.1, 0, -0.033, 4.008],
    note: [
      '两侧都是教室。靠近门口，轻点班牌或下方的电子屏可放大，再点「进教室」。',
      'Classrooms line both sides. Turn into the wings at either end. Class labels are illustrative.',
    ],
  },
  {
    id: 'classroom',
    zh: '教室 · 后门看黑板',
    en: 'Classroom',
    short: '教室',
    alias: '课桌 黑板 诚苑 班级 座位',
    pin: [16.18, 0.4],
    pose: [17.04, 3.48, -0.14, -0.083, 4.008],
    note: [
      '走进教室，点「坐下」回到课桌前。班号与教室配对为示意。',
      'Choose Sit down to take a seat. Class assignments are illustrative.',
    ],
  },
  {
    id: 'gallery',
    zh: '北翼 · 外廊',
    en: 'North gallery',
    short: '外廊',
    alias: '排球场 诚苑 红栏杆',
    pin: [47, -14],
    pose: [44.88, -13.647, 1.436, .018, 4.008],
    note: [
      '沿红色扶手走，右侧能看到内院，前面是四号楼梯。',
      'Walk by the red handrail, past the courtyard, to staircase four.',
    ],
  },
  {
    id: 'desk',
    zh: '敏苑 · 三楼教室',
    en: 'Min · Classroom',
    short: '敏苑教室',
    alias: '敏苑 教室 黑板 班级',
    pin: [(north.rooms+north.roomEdges[1])/2,north.lip-MIN_ROOM.depth/2],
    pose: minViewPose(3,north.rooms+.746,north.lip-2.396,1.35,-.124),
    note: [
      '三楼十班紧挨办公二，两道门都在楼梯间背后。向东经过十一班就能看见院子。',
      'Both doors of Class 10 are behind the stair tower. Staff office B is next door to the west.',
    ],
  },
  {
    id: 'lab',
    zh: '毅苑 · 实验室',
    en: 'Yi · Lab',
    short: '实验室',
    alias: '实验桌 物理 化学',
    pin: [5.435 + yi.entry * 5/6, -86.59],
    pose: minViewPose(2,8.046+yi.entry*2/3,-81.16,-.791,-.125),
    note: [
      '长实验台、黑板和记录表是按当时常见陈设推定的。',
      'Lab benches and blackboard are an interpretation of the period.',
    ],
  },
  {
    id: 'reading',
    zh: '正苑 · 阅览室',
    en: 'Zheng · Reading room',
    short: '阅览室',
    alias: '图书馆 西楼 阅读',
    pin: [-29, 83.8],
    pose: [-33.36, 77.93, -3.94, -0.145, 0.04],
    note: [
      '从操场一侧走进正苑西楼。阅览室的位置和陈设为示意。',
      'The reading room opens off the west wing facing the track. Its location is illustrative.',
    ],
  },
  {
    // Retain the old bookmark. The entrance is under the southern arcade.
    id: 'outersteps',
    zh: '诚苑南翼 · 3 号楼梯',
    en: 'Cheng · Stair 3',
    short: '南翼 3 号梯',
    alias: '诚苑 南翼 楼内楼梯 3号楼梯 三号楼梯 拱门 楼梯间',
    pin: [59.49, 41.68],
    pose: [60.441, 33.311, -3.091, 0.2, 0.017],
    portrait: [60.396, 34.756, -3.135, 0.088, 0.015],
    note: ['从内院穿过东端拱门，进楼内 3 号楼梯。到平台折返，二楼外廊正对着球场。', 'Enter through the eastern arch and take stair 3 inside the building to the second-floor gallery.'],
  },
  {
    id: 'lecture',
    zh: '诚苑内院 · 一楼阶梯教室',
    en: 'Cheng · Ground-floor lecture hall',
    short: '一楼阶梯教室',
    alias: '多媒体楼 讲台 排椅 诚苑 一楼阶梯教室',
    pin: [MEDIA.east - 1.5, MEDIA.front - 1.3],
    pose: lectureView(1),
    note: [
      '从排球场往东北走，到多媒体楼一楼。校方记载了阶梯教室的楼层，具体位置和室内布置为推定。',
      'The first-floor lecture hall is shown in the northeast annex. Its exact location and furnishings are estimates.',
    ],
  },
  {
    id: 'assembly',
    zh: '正苑 · 报告厅',
    en: 'Auditorium',
    short: '报告厅',
    alias: '正苑报告厅 阶梯座椅 读书会',
    pin: [-26.2, 85.08],
    pose: [-29.417,77.93,2.351,-.125,3.758],
    note: [
      '校方读书会照片中可以看到报告厅的投影幕。楼层和室号为推定。',
      'A school reading event shows the projection screen. The floor and room number are illustrative.',
    ],
  },
  {
    id: 'northview',
    zh: '从初三院子回望操场',
    short: '北场远眺',
    en: 'View towards Cheng',
    alias: '地图照片 旧照 操场 挡墙 台阶 初三 回望',
    pin: [-15.217, -61.584],
    pose: [-15.217, -61.584, 2.605, -0.088, 6.656],
    note: [
      '看台阶旁的树列、石墙和弧形拱廊。较晚照片里的彩色地面在这里还原成早年的水泥场。',
      'Compare the parapet, steps and curved arcade with a later image looking across the courts.',
    ],
  },
  {
    id: 'eastgrade',
    zh: '白墙转角 · 西门坡道',
    short: '西门坡道',
    en: 'West gate slope',
    alias: '上操场 下坡 转弯 树荫路 西门路 白墙 通道 毅苑 敏苑',
    pin: [3.305, -37.1],
    pose: [3.305, -37.099, -1.553, -0.094, 0],
    portrait: [2.192, -37.641, -1.565, -0.106, 0],
    note: [
      '左侧是上操场围网，沿树荫下坡到西门。右手栏杆缺口的台阶通向初三水泥院。',
      'The track is to your left. Follow the tree-lined slope to the west gate or turn right down the steps to the court.',
    ],
  },
  {
    id: 'bay',
    zh: '敏苑 · 白柱门廊',
    short: '白柱门廊',
    en: 'Min · Portico',
    alias: '白柱 转角窗 雨篷 雨棚 初三 玻璃 1号楼梯 门口 台阶 无障碍通道',
    pin: [-40.25, -70.77],
    pose: [-32.28, -60.43, -0.508, 0.265, 0.01],
    note: [
      '雨棚上方的宽窗后面是各层电梯厅。台阶右侧的坡口朝向院子，两段坡沿门厅侧墙折返。',
      'The lift lobbies overlook the portico. The ramp on the right leads into the same lobby as the broad steps.',
    ],
  },
  {
    id: 'curved',
    zh: '弧形拱廊与宽台阶',
    short: '球场宽阶',
    en: 'Steps by the arcade',
    alias: '初三院子 石墙 西门坡道 栏杆 低处 台阶 毅苑 拱门',
    pin: [-0.948, -43.289],
    pose: [-13.46, -54.411, 2.273, 0.09, 0],
    note: [
      '从低处的水泥院沿宽阶上去，右边通西门，左边是毅苑转角。',
      'From the lower court, climb to the lane. Turn right for the west gate and left for Yi Yuan.',
    ],
  },
  {
    id: 'bloom',
    zh: '花台边的长椅',
    short: '长椅',
    en: 'Garden bench',
    alias: '花台 花带 花坛 休息 绿化',
    pin: [benchX, benchZ[1]],
    pose: [60.46, 13.2, 2.96, 0.023, 0.008],
    note: [
      '沿花台靠围栏的一边走，经过两张长椅，就到南翼拱廊前。',
      'The benches face into the courtyard along the raised flower bed.',
    ],
  },
  {
    id: 'volley',
    zh: '正苑前排球场',
    short: '南排球场',
    en: 'South volleyball courts',
    alias: '排球场 正苑 球网 诚苑 南场 paiqiu 排球网',
    pin: [27.895, 61.88],
    pose: [16.7, 62.36, 1.419, 0.078, 0],
    note: [
      '正苑与诚苑之间并排两片球场，沿北面的宽台阶走进架空层。',
      'Between Zheng and Cheng, broad steps run the length of the courts.',
    ],
  },
  {
    id: 'innergame',
    zh: '诚苑内院排球场',
    short: '内院球场',
    en: 'Courtyard volleyball',
    alias: '内院 排球场 诚苑 排球 球网',
    pin: [40.24, -.47],
    pose: [32.118, 4.926, 1.135, .104, 0],
    note: [
      '北翼前是一片排球场。球网对面的红砖楼有六扇高窗，再往南是花台旁的两片羽毛球场。',
      'A volleyball court faces the tall windows of the media building. Two badminton courts lie south of it.',
    ],
  },
  {
    id: 'galleryend',
    zh: '从二楼外廊看内院',
    short: '外廊俯瞰',
    en: 'View from the gallery',
    alias: '阳台 观赛 二楼 内院 俯瞰 外廊 楼梯',
    pin: [51, 39.4],
    pose: [40.047, 39.66, -0.203, -0.241, 4.01],
    note: [
      '从 3 号楼梯出来，越过红栏杆就能看到排球场和两排梧桐。',
      'The gallery outside stair 3 looks over the courtyard and two rows of plane trees.',
    ],
  },
  {
    id: 'rostrum',
    zh: '弧形升旗台',
    short: '升旗台',
    en: 'Flag platform',
    alias: '升旗台 国旗 主席台 司令台 排水沟 领奖台 台阶 国旗下讲话',
    pin: [-2.1, 17.38],
    pose: [-8.83, 28.53, 0.98, 0.081, 0],
    note: [
      '台前是弧形的石沿，台阶分列两侧。再往前是梧桐树下的步道。',
      'Stone steps flank the curved platform beside the track.',
    ],
  },
  {
    id: 'hedge',
    zh: '操场西侧的绿篱',
    short: '西侧绿篱',
    en: 'West of the track',
    alias: '住宅 操场 家属楼 运动标语 爬山虎 绿篱 篮球场 西围栏 栅栏',
    pin: [-54, 14],
    pose: [-14.84, -4.96, -2.03, 0.11, 0],
    note: [
      '绿篱上是蓝底的体育标语，树后露出几排住宅的阳台。',
      'Blue sports signs line the hedge below the apartment blocks.',
    ],
  },
  {
    id: 'basin',
    zh: '诚苑南翼 · 拱廊前坪',
    short: '南翼前坪',
    en: 'South arcade',
    alias: '诚苑 南翼 空地 前坪 拱廊 排球 高花台',
    pin: [42.81, 33.95],
    pose: [42.12, 34.78, -0.427, 0.093, 0.01],
    portrait: [39.274, 34.716, -0.216, 0.139, 0.01],
    note: [
      '站在南翼拱廊前回望，左边拱廊旁是小球场，右边是高花台。穿过两片羽毛球场，就到北翼前的排球场。',
      'Facing north from the arcade, the two badminton courts are on the left and the raised garden on the right.',
    ],
  },
  {
    id: 'badminton',
    zh: '诚苑内院 · 羽毛球场',
    short: '羽毛球场',
    en: 'Badminton courts',
    alias: '羽球场 羽毛球 小球场 练习场 内院 拱廊 长台阶 badminton',
    pin: [PRACTICE.x, PRACTICE.centres[0]],
    pose: [34.9, 37.88, .13, -.069, 0],
    portrait: [34.8, 37.79, .152, -.055, 0],
    note: [
      '两片小球场沿着拱廊前后排开。顺着花台边的过道往北走，能看到排球网。',
      'Two courts run end to end between the arches and the raised garden.',
    ],
  },
  {
    id: 'livingwall',
    zh: '敏苑 · 云纹花坡',
    short: '云纹花坡',
    en: 'Min Yuan · Cloud flower bed',
    alias: '初三 红花 敏苑花坡 绿墙 云字花台 云字花坡 花坛 斜面花带 车棚 校庆日 2019 对照',
    pin: [-16, g.door+1.3],
    pose: [-16, -63, 0, 0.105, 0],
    note: [
      '北楼车棚旁的红叶间嵌着带圆点的绿色云纹。校庆日可以看到这片花坡。',
      'A green cloud motif curls across red foliage beside the bike ramps.',
    ],
  },
  {
    id: 'bikeramp',
    zh: '敏苑 · 自行车上坡',
    short: '推车上坡',
    en: 'Bicycle ramp',
    alias: '架空层 自行车道 上坡 推车坡 车棚 斜坡',
    pin: [-28.27, g.door-4.964],
    pose: [-28.27, g.door+2.888, 0, 0, 0],
    note: [
      '沿黄色线把单车推到上层。隔壁的电动车坡道朝下。',
      'Follow the yellow lines to the upper deck. The adjacent ramp goes down.',
    ],
  },
  {
    id: 'pingpong',
    zh: '诚苑一楼乒乓球台',
    short: '乒乓球台',
    en: 'Table tennis',
    alias: '乒乓球 台子 诚苑 一楼 球台 架空层 挑空',
    pin: [15.92, 42.079],
    pose: [16.702, 45.263, -0.234, -0.229, 0],
    portrait: [16.506, 47.984, -0.101, -0.126, 0],
    note: [
      '从球台旁穿过一楼，拱门外就是沿着跑道的林荫道。',
      'Beyond the table tennis area, the arches open onto the tree-lined walk.',
    ],
  },
  {
    id: 'grille',
    zh: '一号楼梯的伸缩门',
    short: '一号梯',
    en: 'Stair No. 1',
    alias: '一号楼梯 白色伸缩门 铁栅门 铁门 楼梯牌 诚苑 楼梯间',
    pin: [22.8, 33.2],
    pose: [18.42, 33.27, 1.491, 0.076, 0],
    note: [
      '白色伸缩门收在两边，竖牌下是上楼的第一跑。编号为示意。',
      'The folding gate opens onto the first flight. Stair numbers are illustrative.',
    ],
  },
  {
    id: 'bookshop',
    zh: '校门旁的强林书店',
    short: '书店',
    en: 'Bookshop',
    alias: '强林书店 一二一店 买书 文具 课本 教辅 书摊 放学 校门右手',
    pin: [13.08, 94.16],
    pose: [9.59, 100.727, 0.337, 0.064, 0],
    note: [
      '台阶右边的条纹雨棚下摆着两排书摊。走到中间，能进店看书。店名及陈设参考较晚的资料。',
      'The striped canopy shelters two book bins and an open entrance. The shop is based on later records.',
    ],
    portrait: [11.347, 101.405, 0.091, 0.14, 0],
  },
  {
    id: 'shelves',
    zh: '书店里 · 教辅书架',
    short: '教辅书架',
    en: 'Inside the bookshop',
    alias: '练习册 书店 教辅书架 书摊 语文 课本 文具',
    pin: [12.33, 91.99],
    pose: [12.233, 93.106, 0.332, -0.163, 0],
    note: [
      '从书架回头能看到正苑的台阶和街边的树。书目和内部摆设均为场景创作。',
      'Turn around to look out over 121 Street. Titles, stock and shelf arrangement are illustrative.',
    ],
  },
  {
    id: 'portico',
    zh: '仰望校名和圆柱',
    short: '正门石阶',
    en: 'Steps below the sign',
    alias: '楚图南 楚圖南 雲大附中 大门 仰望 石阶 平台 双柱 三柱 门头 校门口 正门',
    pin: [0.18, 97.923],
    pose: [-1.43, 102.113, 0.127, 0.635, 0],
    note: [
      '站在一二一大街的台阶下抬头，能看到校名的厚度和侧影。题字为重新绘制。',
      'Look up from the pavement to see the raised strokes under the projecting cornice.',
    ],
    portrait: [-1.371, 104.002, 0.126, 0.591, 0],
  },
  {
    id: 'irongate',
    zh: '正苑门厅 · 铁花门',
    short: '正苑门厅',
    en: 'Entrance hall',
    alias: '电子屏 电子屏幕 校门 年份 周年 校庆 大门 铁门 门厅 门柱 迎新 正苑 内台阶',
    pin: [0, 87.53],
    pose: [0.01, 94.69, 0, 0.306, 0],
    portrait: [0.011, 103.32, 0, 0.278, 0],
    note: [
      '穿过两扇敞开的铁门，下完内侧台阶，左边是跑道，右边是排球场。',
      'Behind the open gates a second flight descends toward the track and the volleyball courts.',
    ],
  },
  {
    id: 'playball',
    zh: '初三院子 · 课间打球',
    short: '课间打球',
    en: 'Recess on the concrete court',
    alias: '篮球 初三 打球 课间 运动 同学 运球 校服 水泥球场',
    pin: [-30.336, -62.584],
    pose: [-28.3, -65.12, -2.34, -0.313, 0],
    note: [
      '从绿色篮架旁回看雨棚和旧树。在「漫游设置」里点「显示同学」，可切换课间和空场。',
      'From the movable hoop, look back at the covered entrance. Toggle People for a quiet view.',
    ],
    portrait: [-27.874, -59.383, -0.838, -0.142, 0],
  },
  {
    id: 'noodles',
    zh: '西天桥脚的小吃铺',
    short: '桥下小吃',
    en: 'Noodle shops',
    alias: '青和 小锅米线 青豆饭 一二一 小摊 早点 天桥 文昌巷',
    pin: [-134.91, 90.13],
    pose: [-132.663, 97.34, -0.562, 0.074, 0],
    note: [
      '2014 年的考点指南提到了天桥附近的小锅米线和青豆饭。这里按报道重建了几间小店。',
      'A 2014 guide mentions small-pot rice noodles and green pea rice near the footbridge.',
    ],
  },
  {
    id: 'crossing',
    zh: '文昌巷天桥 · 长引桥',
    short: '长引桥',
    en: 'Eastern approach',
    alias: '西桥 桥下 天桥 学生 上学 放学 文昌巷 斜坡 过街 一二一 过街桥 走桥梯',
    pin: [-145.72, 102.28],
    pose: [-152.3, 102.474, 1.776, -0.21, 5.73],
    note: [
      '沿着引桥往东走，下桥后顺着街边走到北院巷口，再往前就是校门。',
      'Follow the approach east and down to the pavement. The lane beside the campus comes before the main gate.',
    ],
  },
  {
    id: 'corner',
    zh: '毅苑转角 · 回望初三',
    short: '坡口白墙',
    en: 'Yi · The bend',
    alias: '圆弧窗 坡道 树 石头 白墙 下坡 布告栏 操场 初三 绿篱',
    pin: [0.227, -29.863],
    pose: [0.635, -27.671, 0.276, 0.121, 0],
    note: [
      '白墙外是围起来的上操场。右手是木台和坐石，再往前能看到毅苑的圆弧窗。',
      'The white notice wall, timber bench and curved windows mark the entrance to the slope.',
    ],
  },
  {
    id: 'bench',
    zh: '上操场 · 树下坐石',
    short: '树下坐石',
    en: 'Trees by the track',
    alias: '树荫 石头 座椅 木平台 围网 操场 围栏 铁网 看台',
    pin: [5.146, -30.81],
    pose: [8.796, -33.856, -2.02, -0.032, 0],
    note: [
      '隔着树和两块石头看操场的围网。绕过白墙，左转是通往西门的坡道。',
      'Beyond two boulders and whitewashed trunks is the fenced track. The slope begins beside the wall.',
    ],
  },
  {
    id: 'lookup',
    zh: '初三院子 · 回望坡顶',
    short: '坡脚回望',
    en: 'Up to the lane',
    alias: '上坡 仰视 坡顶 坡脚 上操场 高差 初三院子 西门台阶',
    pin: [0.53, -46.377],
    pose: [0.371, -46.331, 3.114, 0.124, 0],
    note: [
      '上宽台阶到树荫路，往右沿围网下坡到西门。',
      'Climb the steps to the lane, then turn right and follow the fence downhill.',
    ],
  },
  {
    id: 'motorbay',
    zh: '下层 · 电动车',
    short: '下层电动车',
    en: 'Lower · Electric bikes',
    alias: '电动车 电单车 停车 车棚 架空层 下层 地下 敏苑',
    pin: [-24.764, g.stairZ],
    pose: [g.motorX, g.stairZ, 1.562, -0.092, 0],
    note: [
      '往东走，沿 2 号楼梯的指示右转。下层可以直接上到自行车层，再往上走就到北楼二楼。',
      'Walk east and turn right at the Stair 2 sign. Climb to the bicycle deck and continue to the second floor.',
    ],
  },
  {
    id: 'parkstairs',
    zh: '车棚 · 2 号楼梯口',
    short: '2 号梯',
    en: 'Parking · Stair 2',
    alias: '停车 车棚 上下楼梯 单车 车库 2号楼梯 二号楼梯 敏苑北楼',
    pin: [MIN_SECOND.x,MIN_SECOND.lip+MIN_SECOND.front],
    pose: [MIN_SECOND.x-3.907,MIN_SECOND.lip+2.345,1.129,.075,2.794],
    portrait: [MIN_SECOND.x-3.422,MIN_SECOND.lip+2.237,1.176,.195,2.794],
    note: [
      '一楼双开门开向自行车棚。进门往左上二楼，往右下到电动车棚。',
      'From the bicycle deck turn left inside the doors for the second floor, or right for the e-bike deck.',
    ],
  },
  {
    id:'westbike',
    zh:'西楼自行车棚 · 3 号楼梯',
    short:'西楼自行车棚',
    en:'West bike store · Stair 3',
    alias:'单车 西楼 3号梯 三号楼梯 3号楼梯 停车 双开门',
    pin:[WEST_BIKES.doorX,WEST_BIKES.stairZ],
    pose:[-46.378,-52.258,-2.42,.033,1.119],
    portrait:[-46.378,-52.258,-2.475,.163,1.119],
    note:[
      '从 3 号梯下到自行车层。西楼中段和北楼各有一对坡道，下单车坡可回院子。',
      'Stair 3 ends upstairs in the bike store. Follow the marked aisle to the West or North ramp.',
    ],
  },
  {
    id: 'minwc',
    zh: '敏苑北楼 · 卫生间',
    short: '北楼卫生间',
    en: 'Min · Restrooms',
    alias: '初三楼 敏苑北楼 2号梯 厕所 男厕 女厕 小便池 蹲位 隔间 洗手间 wc',
    pin: [(north.wc0+north.wc1)/2,north.lip-.87],
    pose: northWashroomView(2),
    portrait: northWashroomView(2),
    note: [
      '从六班过 2 号楼梯，男女卫生间各有入口，进门是洗手区，里面是隔间。沿红色走道往前，穿过收起的伸缩门可以去毅苑。',
      'Past Stair 2, separate entrances lead to the sinks and the stalls beyond. Follow the red strip through the folded gate to Yi.',
    ],
  },
  {
    id: 'baysteps',
    zh: '敏苑 · 门前宽阶',
    short: '雨棚台阶',
    en: 'Min · Entrance steps',
    alias: '初三 门厅 门廊 门口 入口 白柱 玻璃楼梯 宽台阶',
    pin: [-40.783, -69.755],
    pose: [-39.71, -62.434, -.016, .117, 0],
    note: [
      '穿过白柱，从宽阶进大厅。双开门左边是一排窗，门内 1 号楼梯和两部电梯共用一个平台。',
      'The steps lead past the white pillars into a shared lobby for the stairs and two lifts.',
    ],
  },
  {
    id: 'minhall',
    zh: '敏苑 · 一楼大厅与电梯',
    short: '敏苑大厅',
    en: 'Min · Lobby and lifts',
    alias: '敏苑大厅 电梯 一楼 门厅 无障碍 双电梯 左梯 右梯 乘电梯 1号楼梯 初三 lift elevator',
    pin: [(hall.liftXs[0]+hall.liftXs[1])/2,hall.back],
    pose: [-39.79,-74.81,.295,-.041,1.11],
    portrait: [-38.62,-74.71,.227,-.064,1.11],
    note: [
      '进门右手边是整衣镜，点镜子可以捏脸。正面两部电梯，点梯门选楼层。左边的 1 号楼梯在平台处向左折返。',
      'Tap the mirror on the right to edit your avatar. Two lifts face the entrance. Stair 1 is on their left.',
    ],
  },
  {
    id: 'windowstairs',
    zh: '敏苑 · 1 号楼梯',
    short: '1 号楼梯',
    en: 'Min · Stair 1',
    alias: '初三 楼梯间 折返 转角 玻璃窗 雨棚 二楼 楼梯口 走廊',
    pin: [first.splitX,first.turnZ],
    pose: minViewPose(2,first.splitX,-77.018,.041,.105),
    portrait: minViewPose(2,first.upX,-76.519,0,.166),
    note: [
      '这里是二楼。右边向里上楼，左边下楼。背后是临窗空厅。左边穿过双开门，外廊对面是办公室。',
      'On floor two, go up on the right or down on the left. The open lobby is behind you. Turn left through the doors to reach the staff rooms.',
    ],
  },
  {
    id: 'blueglass',
    zh: '毅苑 · 蓝玻璃转角',
    short: '蓝玻璃',
    en: 'Yi · Blue glass',
    alias: '圆弧玻璃 蓝色玻璃 初三 小操场 毅苑 交界 教学楼',
    pin: [elbow.mid, elbow.bend+1.573],
    pose: [-24.326, -46.213, 0.835, 0.252, 0],
    portrait: [-22.837, -48.439, .782, .239, 0],
    note: [
      '从敏苑短廊往右数，先是两组白框窗，再到毅苑的蓝玻璃转角。上到三楼，从弧窗能望回初三院子。',
      'Two banks of windows separate the link to Min from Yi’s blue glass corner. Look back at the court from the third floor.',
    ],
  },
  {
    id: 'uniform',
    zh: '课间 · 三色袖标和黑礼服',
    short: '校服',
    en: 'School uniforms',
    alias: '校服 黄橙蓝 黑色礼服 右袖 袖标 运动服 黑白运动服 胸标 同学 红领巾 学生 返校簿 校友 衣服',
    pin: [-32.57, -66.54],
    pose: [-32.581, -64.191, 0, -0.349, 0],
    portrait: [-32.58, -61.938, 0, -0.159, 0],
    note: [
      '白色运动服的右袖和“云”纹圆点同色。袖标随毕业届别变化，也能在「捏脸」里改色或换上黑礼服。保存后，返校卡和敏苑的整衣镜都会更新。',
      'Your graduation year sets the default trim. Edit your avatar to change it or wear a black blazer. The card and the lobby mirror share your saved look.',
    ],
  },
  {
    id: 'traffic',
    zh: '一二一大街 · 车流互动',
    short: '车流互动',
    en: '121 Street · Traffic',
    alias: '撞车 被车撞 车流 汽车 出租车 面包车 公交车 过马路',
    pin: [46.463, 111.504],
    pose: [46.463, 111.504, 1.574, -0.059, 0],
    note: [
      '一二一大街上，车从身边开过。还记得那座每天上学都要走的天桥吗？',
      'Traffic rolls along 121 Street. Do you remember the footbridge on the walk to school?',
    ],
  },
  {
    id: 'wallturn',
    zh: '绕过白墙 · 向西看',
    short: '白墙转角',
    en: 'By the notice wall',
    alias: '转角 白墙 布告栏 小路 西门 树荫 坡口',
    pin: [2.9, -36.7],
    pose: wallView,
    note: [
      '站在弧形路缘旁往西看，围网下方的步道一直通向西门。',
      'Face west at the curved kerb. The lane continues along the field fence to the gate.',
    ],
  },
  {
    id: 'westwalk',
    zh: '上操场边 · 西门路',
    short: '西门路',
    en: 'West gate walk',
    alias: '西门 林荫道 绿荫路 白墙后 西坡 红栏杆 行道树 坡道',
    pin: [-22.262, -38.073],
    pose: laneView,
    note: [
      '沿着两排刷白的树走，左边是高处跑道，右边是低处的初三院子。',
      'Walk between the rows of whitewashed trees. The track is above you and the court is below.',
    ],
  },
  {
    id: 'turncourt',
    zh: '西门路口 · 右转下台阶',
    short: '右转下阶',
    en: 'Junction at Yi',
    alias: '转弯 路口 西门 树台 下坡 毅苑外梯 绿篱',
    pin: [5.71, -38.18],
    pose: [5.763, -37.907, -1.227, -0.102, 0],
    note: [
      '前方沿着铁网通往西门，绿篱和红栏杆之间有一处通往球场的开口。',
      'Go straight to the west gate. The gap beside the hedge leads down into the court.',
    ],
  },
  {
    id: 'yicorner',
    zh: '毅苑 · 弧窗与外梯',
    short: '毅苑弧窗',
    en: 'Yi · Curved bay',
    alias: '白门 小楼梯 绿篱 毅苑 树台转角 小广场',
    pin: [south.x+.343, -43.04],
    pose: [10.83, -30.47, 0.224, 0.062, 0],
    portrait: [9.94, -24.14, .424, .152, 0],
    note: [
      '外梯旁有白色小门和两排绿篱。转向左手边可以看见树荫下的西门路。',
      'The pale door sits above the hedge. Turn left for the shaded lane to the gate.',
    ],
  },
  {
    id: 'eastwalk',
    zh: '毅苑东侧 · 教工食堂',
    short: '教工食堂',
    en: 'Staff dining hall',
    alias: '毅苑东侧 勤学楼前 食堂 教职工食堂 职工食堂 坡顶 食堂正门 dining cafeteria canteen',
    pin: [HALL.x, HALL.z + 2],
    pose: approachView,
    portrait: [48.13, -42.87, 0.073, 0.112, 0],
    note: [
      '从毅苑上坡到教工食堂，穿过敞开的双门可以进餐厅。沿左侧小路绕到后面就是勤学楼。',
      'Enter the staff dining hall through the open double doors. The lane on the left leads to Qinxue Hall.',
    ],
  },
  {
    id: 'canteen',
    zh: '教工食堂 · 餐厅内',
    short: '餐厅内',
    en: 'Inside the dining hall',
    alias: '餐厅 打饭窗口 食堂里 内部 食堂内 饭堂 饭厅 canteen interior',
    pin: [HALL.x, HALL.z - 2.4],
    pose: [49, -55.36, -0.417, -0.095, 0],
    note: [
      '从中间的过道可以走到打饭窗口。餐桌、窗口和室内陈设为示意。',
      'The central aisle leads to the counter. The furniture and service windows are illustrative.',
    ],
  },
  {
    id: 'eastgate',
    zh: '东门 · 教工食堂旁',
    short: '东门',
    en: 'East Gate',
    alias: '校东门 学校东门 东侧门 东边小门 铁门 勤学楼南面 教工食堂旁 教职工食堂 职工食堂 白屋 蓝棚 东门口',
    pin: [EAST.x, EAST.z],
    pose: EAST.landmark,
    portrait: EAST.portrait,
    note: [
      '从勤学楼和食堂之间往东走，尽头是铁门、白屋和蓝棚。回头望向毅苑，左边是竹丛和花墙，右边是勤学楼的窗。',
      'Look back from the gate towards Yi Yuan. Bamboo and flowers line the left of the lane, with the windows of Qinxue Hall on your right.',
    ],
  },
  {
    id: 'stairtwo',
    zh: '诚苑中楼 · 2 号楼梯',
    short: '2 号楼梯',
    en: 'Cheng · Stair 2',
    alias: '2号楼梯 二号楼梯 北侧 伸缩门 架空层 楼梯口 两号梯 Cheng stairs 2',
    pin: [22.64, -7.17],
    pose: [16.26, -8.26, 1.5708, .016, 0],
    note: [
      '从主操场一侧进中楼，2 号梯在北，1 号梯在南。左边白底蓝字的竖牌和浅色伸缩门可见于校方的演练照片。',
      'Approach from the track. Stair 2 is north of stair 1. The blue number plate and folding grille appear in the school’s drill photos.',
    ],
  },
  {
    id: 'counter',
    zh: '诚苑北翼 · 售货窗',
    short: '售货窗',
    en: 'Cheng · Snack window',
    alias: '小卖部 小卖铺 小店 小铺 柜台 窗口 零食 课间 水 诚苑一楼 商店 4号楼梯 snack counter kiosk',
    pin: [49.91, -21.78],
    pose: counterView,
    portrait: counterPortrait,
    note: [
      '诚苑北翼架空层，柱子旁的窗口朝向中楼。沿内院一侧继续走是 4 号楼梯。',
      'The counter faces the centre wing. Follow the gallery on the courtyard side to stair 4.',
    ],
  },
  {
    id: 'washroom',
    zh: '诚苑二楼 · 4 号楼梯旁',
    short: '卫生间',
    en: 'Cheng · Restrooms',
    alias: '厕所 洗手间 卫生间 女厕 男厕 小便池 蹲位 隔间 WC 工具房 诚苑北翼 4号楼梯',
    pin: [53.58, -19.02],
    pose: [56.88,-13.24,-.95,.10,4.019],
    portrait:[56.88,-13.24,-.326,.38,4.019],
    note: [
      '这里是二楼。北翼从 4 号楼梯往教室依次是男卫生间、工具房、女卫生间。南翼在 3 号楼梯旁。',
      'From stairs 4 and 3, the men’s room, utility closet and women’s room precede the classrooms. Based on later plans.',
    ],
  },
  {
    id: 'minwest',
    zh: '敏苑 · 西楼端头',
    short: '西楼端头',
    en: 'Min · West gallery end',
    alias: '敏苑 初三 西楼 端头 西楼梯 3号楼梯 三号梯 厕所 卫生间 操场 外廊',
    pin: [-47.09,-45.64],
    pose: minViewPose(3,-46.669,-53.413,-2.849,.046),
    note: [
      '沿外廊往操场走，先是 3 号梯的双开门，再到端头卫生间。下楼只通上层自行车棚。',
      'Walk towards the track past the west stairs to the restrooms. Turn back for the classrooms.',
    ],
  },
  {
    id: 'minoffice',
    zh: '敏苑 · 西楼教师办公室',
    short: '教师办公室',
    en: 'Min · Staff office',
    alias: '敏苑 初三 转角 教师办公室（一） 教师办公室1 教师办公室一 办公一 办公1 老师 办公桌 木地板',
    pin: [(staff.west+staff.east)/2,staff.firstZ],
    pose: minViewPose(3, -49.504, -80.455, -1.734, -0.11),
    portrait: minViewPose(3, -49.29, -80.437, -1.771, -0.118),
    note: [
      '这是办公一，正对电梯厅的双扇门。沿书架走到底，黑屏左边是办公二，右边是十班后门。',
      'Office A faces the lift lobby. Past the bookshelves, the black panel separates office B from the rear door of Class 10.',
    ],
  },
  {
    id: 'minfoyer',
    zh: '敏苑 · 临窗电梯厅',
    en: 'Min · Window lobby',
    short: '临窗电梯厅',
    alias: '初三 玻璃 空地 大厅 转角 电梯出来 临窗 办公室对面',
    pin: [-40.16, -76.986],
    pose: minViewPose(3, -37.15, -77.63, -1.924, -0.075),
    portrait: minViewPose(3, -36.82, -78.37, -2.045, -0.084),
    note: [
      '两部电梯正对临院大窗。穿过蓝白楼层牌下的常开门，左转去西楼，右转沿门外过道去北楼。',
      'Leave the two lifts through the open double doors. Turn left for West or right for North.',
    ],
  },
  {
    id: 'westentry',
    zh: '敏苑 · 西楼车棚坡口',
    en: 'West wing · Bike ramps',
    short: '西楼车棚坡口',
    alias: '西楼中间 上下坡口 自行车 电动车 西侧车棚 下坡 上坡',
    pin: [mouth.door, mouth.z],
    pose: [-38.6, mouth.z, -1.571, 0.083, 0.016],
    portrait: [-35.3, mouth.z, -1.571, 0.041, 0.016],
    note: [
      '面朝西楼，左边通上层自行车棚，右边通下层电动车棚。两层都和北楼相连。',
      'Left for bicycles, right for electric bikes. Both aisles continue to the north wing.',
    ],
  },
  {
    id: 'minfive',
    zh: '敏苑 · 二楼五班',
    en: 'Min · Class 5',
    short: '五班教室',
    alias: '初三五班 5班 五班 教室 长边 课桌 座位 排数 2016',
    pin: [north.middle, north.lip-MIN_ROOM.depth/2],
    pose: minViewPose(2, north.roomEdges[1]+.731, north.lip-.833, 1.162, -0.122),
    portrait: minViewPose(2, north.roomEdges[1]+.687, north.lip-2.251, 1.344, -0.106),
    note: [
      '从过道往窗外看，讲台在右手。切换年代，双人桌从四列八排换成五列六排。',
      'The board is to your right from the corridor. Switch eras to see the two desk layouts.',
    ],
  },
  {
    id: 'gallerygate',
    zh: '敏苑 · 西楼外廊转角',
    short: '外廊转角',
    en: 'Min · Open gallery',
    alias: '西楼 北楼 外廊 转角 初三 走廊 办公室 书架 洗手台 常开门',
    pin: [-47.09, -76.93],
    pose: galleryPose(2),
    note: [
      '办公室对面的双扇门常开，里面是电梯厅。去北楼沿门外过道走，经过书架和洗手台，右转就能看见北楼整排教室。',
      'The two wings meet outside the lobby. Follow the passage past the bookshelves and taps.',
    ],
  },
  {
    id: 'access',
    zh: '敏苑 · 无障碍通道',
    short: '无障碍通道',
    en: 'Min · Access ramp',
    alias: '坡道 轮椅通道 红棕扶手 白柱 门厅 无障碍通道 侧窗',
    pin: [access.upX, access.startZ],
    pose: [-26.04, -72.815, -1.565, -.006, .016],
    portrait: [-23.47, -72.854, -1.558, .004, .016],
    note: [
      '靠绿藤的一段从院子往里上，到窗边折返，沿内侧回到白柱旁的平台。',
      'Start on the courtyard side by the vines. Turn at the window and follow the inner ramp back to the entrance.',
    ],
  },
  {
    id: 'mediahall',
    zh: '诚苑内院 · 多媒体教室楼',
    short: '多媒体楼',
    en: 'Cheng · Multimedia building',
    alias: '多媒体 多媒体楼 阶梯教室 多媒体阶梯教室 诚苑 北翼 讲台 排椅 放映 室外楼梯',
    pin: [57.35, -4.615],
    pose: [33.925, 3.295, 1.068, .148, .018],
    portrait: [42.104, 7.666, .957, .218, .018],
    note: [
      '排球场旁有一排高窗。绕到楼的南面可以进教室，沿外梯上二楼。入口、楼梯和室内布置为推定。',
      'The tall windows face the volleyball court. Enter on the south side or take the outside stair. The interior and entrance are estimates.',
    ],
  },
  {
    id: 'officeb',
    zh: '敏苑 · 教师办公室（二）门口',
    short: '办公二',
    en: 'Min · Staff office B entrance',
    alias: '教师办公室2 教师办公室二 办公2 北楼 转角 书架 过道 黑屏',
    pin: [staff.east-staff.secondInset,north.lip],
    pose: minViewPose(3,-47.242,-82.373,-.509,.085),
    portrait: minViewPose(3,-46.805,-81.86,-.5,.109),
    note: [
      '办公二只有黑屏左边这扇门，右边是北楼第一间教室的后门。过道尽头和办公二靠过道一侧都是实墙。',
      'The only door to Staff Office B is just left of the black panel. The door to its right belongs to the first classroom.',
    ],
  },
  {
    id: 'mirror',
    zh: '敏苑 · 一楼整衣镜',
    short: '整衣镜',
    en: 'Min · Lobby mirror',
    alias: '敏苑一楼 镜子 右手边 试衣镜 照镜子 捏脸 校服 更换形象 mirror avatar',
    pin: [hall.mirror.x,hall.mirror.z],
    pose: [hall.mirror.x-4.44,hall.mirror.z,Math.PI/2,-.105,1.116],
    note: [
      '进敏苑大厅往右看。点镜面就能捏脸，保存后返校卡上的形象也会更新。',
      'On the right as you enter Min. Tap the glass to edit your look, then save it to your return card.',
    ],
  },
  {
    id: 'rollwall',
    zh: '上操场 · 返校榜',
    short: '返校榜',
    en: 'Track · Roll call',
    alias: '百年校庆 庆生榜 返校榜 返校人数 操场白墙 校庆展板 榜单',
    pin: [-3.412,-29.032],
    pose: [-4.81,-24.485,.286,-.086,.016],
    portrait: [-3.412,-23.15,0,-.065,.016],
    note: [
      '跑道旁的白墙上，金边亮起的那块就是返校榜。轻点展板，看看哪些班的同学回来了。',
      'Tap the gold-lit board beside the track to see which classes have returned.',
    ],
  },
];
const places = new Map(spots.map((s) => [s.id, s]));
export const findSpot = (id) => places.get(id === 'dining' || id === 'eastupper' ? 'eastwalk' : id === 'westgate' ? 'sidegate' : id);
// The atlas shows the side elevation. A jump from Floor 1 should
// instead land on the court, facing straight up the outer run.
export const rampEntrance = {
  ...findSpot('access'),
  pose: [access.upX, access.startZ + 1.39, 0, -0.102, 0.015],
  portrait: [access.upX, access.startZ + 1.57, 0, -0.145, 0.015],
};

export function nearby(x, z, h, bank = false) {
  if (h<2.61 && onMinRamp(x,z)) return findSpot('access');
  if(x < -140 && z>133 && (z>137 || x>=-157))return findSpot(z>232?'hotel':'wenhua');
  if (h > 31) return findSpot('aerial');
  if (x < -115 && z < 88.82) return findSpot(z < -77.55 ? 'wenchang' : 'alley');
  if (x < -61.05 && z < -41) return findSpot('yardlane');
  if (x < -61.05 && z <= -33) return findSpot('sidegate');
  if (h < 5 && z > -40.6 && z < -34 && x >= -61 && x <= 11.6) {
    if (x < -47.8) return findSpot('sidegate');
    if (x < -3.84) return findSpot('westwalk');
    if (x > 4.43) return findSpot('turncourt');
    return findSpot('eastgrade');
  }
  if (h < 7.6 && x >= south.west-1 && x < south.east+.25 && z > -43.325 && z < -33.59) return findSpot('yicorner');
  if (h < 3.13 && x >= -3.92 && x <= 1.947 && z < -40.482 && z > -45.45) return findSpot('curved');
  if (h < 3.61 && z > 109.41 && z < 123.76) return findSpot('traffic');
  if (h < 3.81 && x > -3.421 && x < 2.8 && z > -33 && z < -26.12) return findSpot('corner');
  if (h < 4 && x >= 2.8 && x < 10.533 && z > -34.619 && z < -27.185) return findSpot('bench');
  if (z > 89.5 && z < 99.18 && x < -119.6 && x > -142.7 && h < 2.08) return findSpot('noodles');
  if (z > 100.4 && z < 104.1 && x > -170.3 && x < -121.1 && h > 1.09) return findSpot('crossing');
  if (x > GATE.shop.left && x < GATE.shop.right && z > GATE.shop.back && z < 99.86 && h < 4) return findSpot(z < 93.9 ? 'shelves' : 'bookshop');
  if (Math.abs(x) < SOUTH.right && z > SOUTH.gateTop && z < GATE.upper.start && h < 9.33) return findSpot('irongate');
  if (Math.abs(x) < SOUTH.right && z >= GATE.upper.start && z < GATE.lower.end) return findSpot('portico');
  if (z > 93 && z < 137.3 && x < -116) return findSpot(x > -141 ? 'weststeps' : 'westbridge');
  if (z > 92 && x > 110) return findSpot('eastbridge');
  if (h < 20 && z > 102 && Math.abs(x) > 19) return findSpot('avenue');
  if (x < -57 && z > -33) return findSpot('northlane');

  if (x < -48 && z < -33 && z > -41) return findSpot('sidegate');
  if (atWestMouth(x, z, h)) return findSpot('westentry');
  if (x > -30.48 && x < -26.58 && z < g.door+2.34 && z > g.lip-.7 && h < 4) return findSpot('bikeramp');
  if (bank && x > -23.9 && x < -8 && z < g.door+7.7 && z > g.door-.04 && h < 4) return findSpot('livingwall');
  if (x < -12 && x > -46 && z < g.door-.8) return findSpot('bikes');
  if (x < -39.4 && x >= -47 && z < -33 && z > -44.21) return findSpot('slope');
  if (x > -3.79 && x < 4.67 && z <= -45.45 && z > -49.27) return findSpot('lookup');

  if (x > -46 && x < -34 && z < -69.67 && z > -77.61) return findSpot('bay');
  if (x>54.2 && z>=-81.77 && z< -70.91 && h<5.7) return findSpot('eastgate');
  if (insideHall(x, z) && h < 4.4) return findSpot('canteen');
  if (x > 31.28 && z < -42 && z > -68.3) return findSpot('eastwalk');
  if (x < -41 && x > -48 && z < -51 && z > -71) return findSpot('bay');
  if (x > 16 && x < 59.7 && z > 55.4 && z < 69.08) return findSpot('volley');
  if (x>51.42 && x<63.21 && z> -11 && z<7.06) return findSpot('mediahall');
  if (onBadminton(x,z,.22)) return findSpot('badminton');
  if (x > 29 && x < 51.41 && z > -11.4 && z < 10.46) return findSpot('innergame');
  if (x > 34.6 && x < 55 && z > 30.1 && z < 37.84) return findSpot('basin');
  if (x > -6.8 && x < 2.12 && z > 5.41 && z < 20.46) return findSpot('rostrum');
  if (x < -50.9 && x > -57 && z > -27.75 && z < 58.12) return findSpot('hedge');
  if (x < -32 && x > -52 && z > 62.74 && z < 71.38) return findSpot('motto');
  if (x > 29 && x < 64.67 && z > 11.38 && z < 30.12) {
    if (x > BED.x + BED.w / 2) return findSpot('bloom');
    return findSpot(x < PRACTICE.x + PRACTICE.w / 2 + 0.07 ? 'badminton' : 'terrace');
  }
  if (x > 29 && z > -10 && z < 38) return findSpot('garden');
  if (z > 91 && Math.abs(x) < 23) return findSpot('gate');
  if (z > 71) return findSpot('zheng');
  if (x < -4 && z > -35 && z < 68) return findSpot('track');
  if (x > yi.east && z <= -68.3) return findSpot('qinxue');
  if (x > 29 && z < -34) return findSpot('eastwalk');
  if (x > 10 && x < 30 && Math.abs(z - 13) < 12) return findSpot('arcade');
  if (Math.abs(x) < 4 && Math.abs(z - 13) < 6) return findSpot('anniversary');
  if (z < -71) return x < 0 ? findSpot('min') : findSpot('yi');
  if (z < -34 && x < 0) return findSpot('court');
  if (z > 69 && x > 12) return findSpot('zheng');
  if (x > 10 && z > -34) return findSpot('cheng');
  if (x > 0 && z < -35) return findSpot('yi');
  return findSpot('walk');
}
