import { hallWindows } from './glass-office.js';
import { glazedStair } from './corner-stair.js';
import * as T from 'three';
import { LOW, minBase, MIN_RISE, YI_RETURN as elbow, YI_SOUTH as south, MIN_LINK as link } from '../grounds/terrain.js';
import { PI, half } from '../engine/kit.js';

// Old courtyard elevation. The southwest-facing entrance has a light stone
// canopy, a narrow glazed return and a taller stair bay set into the corner.
export function courtFronts(k) {
  const { box, local, put, mat, wall, pole, contact, stick } = k;
  const white = 0xf2ead4,
    edge = 0xd6d0bd,
    tile = 0xb66b58,
    slate = 0x7b939b;
  glazedStair(k);
  hallWindows(k);

  // The window ribbon meets the blue glazed corner. Behind the solid
  // gable the route to Min runs inside the teaching wing.
  const blueShell=new T.MeshPhongMaterial({
    color:0x4994be,transparent:true,opacity:.69,depthWrite:false,side:T.FrontSide,
    specular:0xafc7da,shininess:23,emissive:0x28516c,emissiveIntensity:.42,
  });
  const insidePane=new T.MeshBasicMaterial({
    color:0x457da3,transparent:true,opacity:.26,depthWrite:false,side:T.BackSide,
  });
  k.shapes.yiElbow = new T.CylinderGeometry(.5,.5,1,32,1,false,-half,half);
  const run=elbow.bend-elbow.back;
  const span=elbow.radius;
  // The west gable stays by the original Min landing. Its two piers
  // are the bridge jamb and the first pier of the north arcade.
  local(link.right,minBase,elbow.back,0,()=>{
    const opening=elbow.back-link.front;
    local(0,0,-opening/2,-half,()=>put('arch',0,2.474,-.191,opening-.3,1.258,1.23,0x9ca6a5,mat.gray));
    box(.01,3.745,-opening/2,.481,.313,opening+.36,0xa6afac,mat.gray);
    box(-.04,3.926,-opening/2,.528,.145,opening+.42,white);
    box(.048,1.837-MIN_RISE/2,-opening,.389,3.733+MIN_RISE,.439,0xa6afac,mat.gray);
    wall(.048,-opening,.413,.463,-MIN_RISE,3.82).pad=.123;
  });
  local(elbow.west,minBase,elbow.back,0,()=>{
    // A solid grey parapet caps the broad arcade on the court side.
    local(0,0,run/2,-half,()=>put('arch',0,2.488,-.189,run-.22,1.241,1.19,0x939d9d,mat.gray));
    for(const z of [.071,run-.041]){
      box(.126,1.854-MIN_RISE/2,z,.407,3.717+MIN_RISE,.417,0x9da5a2,mat.gray);
      wall(.126,z,.431,.471,-MIN_RISE,3.82);
      box(.126,.266-MIN_RISE,z,.508,.533,.476,0x777a78,mat.granite);
    }
    // The small blue notice is fastened over the cream strip on the pier.
    local(0,-MIN_RISE,0,0,()=>{
      box(.128,1.694,run+.171,.065,1.642,.028,white,mat.base,false);
      box(.128,1.849,run+.186,.292,.389,.024,0x245c9d,mat.base,false);
      box(.128,2.001,run+.201,.238,.019,.008,0xe2ebdf,mat.base,false);
      for(let j=0;j<4;j++)box(.046+j*.055,1.83,run+.201,.011,.208,.008,0x9cc2dc,mat.base,false);
    });
    for(let i=1;i<=6;i++){
      const y=i*4;
      const tone=i===1?0xb0bfc6:i===6?white:0xb56351;
      box(span/2,y-.129,run/2,span+.079,.254,run+.067,0xe5dbcb,mat.facade);
      box(.014,y-.23,run/2,.206,.433,run+.131,tone,i===1?mat.gray:mat.brick);
      box(-.044,y-.078,run/2,.301,.159,run+.205,white);
      k.deck(span/2,run/2,span+.045,run+.047,y+.015);
      if(i===6){
        box(.002,y+.22,run/2,.31,.64,run+.155,white);
        box(.006,y+.604,run/2,.439,.122,run+.233,white);
        break;
      }
      box(span/2,y+.003,run/2,span,.03,run,0xc08a74,mat.tile,false);
      for(const x of [.213,span-.306])
        box(x,y+.022,run/2,.061,.009,run,0xe8dec7,mat.granite,false);
      for(const z of [.085,run-.093]){
        box(.121,y+1.933,z,.327,3.874,.299,i===5?white:tone,i===1?mat.gray:mat.brick);
        wall(.129,z,.324,.293,y,y+4).pad=.143;
      }
      // This is an enclosed bay, with no access onto the outer wall.
      const finish=i===5?mat.facade:mat.brick;
      const colour=i===5?white:tile;
      wall(.054,run/2,.259,run+.05,y,y+4).pad=.144;
      box(.048,y+.586,run/2,.27,1.191,run+.137,i===1?tone:colour,i===1?mat.facade:finish);
      box(.059,y+3.526,run/2,.283,.939,run+.042,colour,finish);
      box(.044,y+1.147,run/2,.403,.131,run+.212,white);
      box(.065,y+3.076,run/2,.377,.103,run+.047,white);
      box(.193,y+.594,run/2,.04,1.174,run,0xe2dfd8,mat.tile,false);
      box(.196,y+3.541,run/2,.042,.894,run,0xf1eee6,mat.facade,false);
      // This window is reachable from the gallery. As with the two
      // south-facing groups, the exterior shader faces outwards only.
      local(.057,y,run/2,-half,()=>{
        const width=run-.46, height=1.854;
        put('plane',0,2.12,.048,width,height,1,0xf4f7f9,mat.sash,0,false,true);
        for(let j=0;j<=6;j++)
          box(width*(j/6-.5),2.12,.066,j%3===0?.088:.058,height+.021,.118,white,mat.base,false);
        for(const h of [1.216,2.644,3.029])
          box(0,h,.067,width+.068,.066,.132,white,mat.base,false);
        for(const h of [1.331,1.494])
          box(0,h,-.059,width,.029,.044,0x733b32,mat.base,false);
      });
      box(span/2,y+3.482,run/2,.251,.071,1.194,0xefebdf,mat.base,false);
    }
  });
  local(elbow.x,minBase,elbow.bend,0,()=>{
    const radius=elbow.radius;
    const sector=(y,h,r,color,m)=>put('yiElbow',0,y,0,2*r,h,2*r,color,m,0,false);
    // The 2017 and 2021 court photographs show a rounded stone base
    // directly below the blue panes. The arches on either side stay open.
    const baseHeight=3.75+MIN_RISE, centerY=baseHeight/2-MIN_RISE;
    sector(centerY,baseHeight,radius,0x929c9d,mat.gray);
    sector(.16-MIN_RISE,.32,radius+.036,0x787872,mat.granite);
    for (const [x,z,w,d] of [[-.071,radius/2,.142,radius],[-radius/2,.071,radius,.142]]) {
      box(x,centerY,z,w,baseHeight,d,0x929c9d,mat.gray);
      box(x,.16-MIN_RISE,z,w+.055,.32,d+.055,0x787872,mat.granite);
    }
    const plinth=wall(-radius/2,radius/2,radius,radius,-MIN_RISE,3.75);
    plinth.blocks=(x,z)=>Math.hypot(x-elbow.x,z-elbow.bend)<radius+.31;
    for(let i=1;i<=6;i++){
      const y=4*i;
      sector(y-.153,.279,radius+.073,0xdddbca,mat.facade);
      sector(y-.33,.097,radius+.066,0xb5b3a2,mat.granite);
      if(i<6){
        // Only the round edge stops the visitor. The inside can be reached
        // directly from the east end of the bridge, on every upper storey.
        sector(y-.013,.064,radius-.018,0xdac9b9,mat.tile);
        for(let n=0;n<13;n++){
          const dz=radius/13,z=dz*(n+.5),w=Math.sqrt(radius*radius-z*z);
          k.deck(-w/2,z,w,dz,.019+y);
          // Near the tangents a strip parallel to the other axis closes the
          // last chord. Neither the outside nor the inside edge can be clipped.
          if(z<2.53){
            wall(-w,z,.164,dz+.022,y-.263,y+3.867).pad=.223;
            wall(-z,w,dz+.022,.164,y-.263,y+3.867).pad=.223;
          }
        }
        box(-1.187,y+3.462,1.123,.839,.069,.212,0xe9e8da,mat.base,false);
        box(-1.187,y+3.414,1.123,.782,.036,.143,0xfffae8,mat.base,false);
      }
    }
    for(const [y,h,r]of [[3.693,.198,.194],[3.836,.096,.154],[7.807,.12,.186],
                          [23.733,.124,.244],[24.02,.432,.267],[24.295,.098,.375],[24.482,.289,.182],
                          [24.668,.117,.333]])sector(y,h,radius+r,white,mat.facade);
    // Thin panes, actual floor edges and continuous mullions. A solid
    // drum here used to obscure the view from within the building.
    const n=12,size=2*radius*Math.tan(half/n/2);
    for(let j=0;j<n;j++)local(0,0,0,((j+.5)/n-1)*half,()=>{
      // Only the outer faces carry the belt course. A filled sector
      // here would put a horizontal slab across the second-floor bay.
      box(0,5.433,radius+.137,size*1.07,.174,.142,white,mat.facade,false);
      const plain=j<2||j>8;
      box(0,4.687,radius,size+.004,1.523,.197,0x8d9b9d,mat.gray);
      box(0,6.644,radius,size+.007,2.321,.196,plain?0xb56b56:0x8d9999,plain?mat.brick:mat.gray);
      if(plain){
        box(0,13.901,radius,size+.007,12.19,.196,0xb36754,mat.brick);
        box(0,21.873,radius,size+.007,3.922,.206,white,mat.facade);
        for(const h of [8,12,16,20])box(0,h,radius+.097,size*1.067,.131,.213,white);
      }else{
        for(let i=2;i<6;i++){
          const y=i*4;
          box(0,y+.31,radius,size+.027,.624,.105,0x214567);
          box(0,y+3.765,radius,size+.028,.479,.101,0x234964);
          put('plane',0,y+2.085,radius+.048,size+.008,2.968,1,
            [0x7faadc,0x91bde4,0x86b0dd][j%3],blueShell,0,false);
          put('plane',0,y+2.085,radius+.031,size+.008,2.968,1,0xffffff,insidePane,0,false);
          for(const h of [.579,2.308,3.536])
            box(0,y+h,radius+.064,size+.036,.042,.089,0x234357,mat.base,false);
        }
        for(const a of [-.5,.5])box(a*size,15.786,radius+.072,.036,16.062,.091,0x1c3c52,mat.base,false);
      }
      if(j===2 || j===8)box((j===2?-.49:.49)*size,15.79,radius+.073,.108,16.071,.167,0xd4d5c5);
      box(0,6.018,radius-.144,size+.011,3.853,.091,0xe8e4d8,mat.facade,false);
      for(let i=2;i<6;i++)box(0,i*4+1.067,radius-.171,size+.018,.05,.07,0x896055,mat.base,false);
    });
  });

  // Low Yi return. The open arcade faces the lower court. At the south
  // tangent the wall straightens into two banks of windows and a pale door.
  // This keeps the western approach to the court visible beyond the hedge.
  k.shapes.yiFan = new T.CylinderGeometry(0.5, 0.5, 1, 32, 1, false, -half, half);
  // Limit the upper fanlight to the exterior arc. A complete cylinder
  // protruded backwards through the windows into the occupied third floor.
  k.shapes.yiLight = new T.CylinderGeometry(0.5, 0.5, 1, 32, 1, false, -1.425, 2.85);
  const R = 3.741,
    straight=south.east-south.tangent, projection=3.03, returnLength=6.426;
  const glassHead = new T.MeshLambertMaterial({ emissive: 0x9ab6b8, emissiveIntensity: 0.19 });
  local(south.tangent, LOW, south.south, 0, () => {
    function arc(y, h, off, color, m = mat.base) {
      const r = R + off;
      put('yiFan', -projection, y, 0, 2 * r, h, 2 * r, color, m);
      // Each course already steps out on the road side. Set its return
      // back as well so the trim never shares a face inside the arcade.
      const inset = (off + .028) * .6;
      box((straight + off-projection) / 2, y, (r+inset)/2, straight + off+projection, h, r-inset, color, m);
      box(-R-(projection+off+inset)/2,y,-(returnLength+off)/2,projection+off-inset,h,returnLength+off,color,m);
    }
    arc(3.518, 0.26, 0.021, 0xb3b0a5, mat.gray);
    arc(4.528, 1.872, -0.018, 0x829399, mat.facade);
    arc(7.111, 3.432, -0.028, 0xc76e57, mat.brick);
    for (const [y, h, d, c] of [
      [3.57, 0.105, 0.127, edge],
      [3.659, 0.066, 0.078, white],
      [5.418, 0.164, 0.195, white],
      [5.519, 0.077, 0.093, 0xbaa689],
      [8.566, 0.067, 0.155, edge],
      [8.685, 0.147, 0.294, white],
      [8.796, 0.055, 0.337, 0xd3cbbe],
      [8.932, 0.263, 0.299, 0xeadfce],
      [9.118, 0.086, 0.372, white],
      [9.326, 0.34, 0.271, 0xf1ecdc],
      [9.532, 0.081, 0.327, white],
    ]) {
      arc(y, h, d, c, mat.facade);
    }
    function pane(w) {
      box(0, 6.775, 0.024, w, 2.503, 0.09, 0x666964, mat.base, false);
      box(0, 6.51, 0.089, w - 0.042, 1.863, 0.064, 0xcee3ee, mat.glass, false);
      box(0, 7.761, 0.082, w - 0.04, 0.573, 0.063, 0xb5c8c8, glassHead, false);
      for (const edge of [-1, 1]) box((edge * w) / 2, 6.797, 0.15, 0.041, 2.578, 0.088, white, mat.base, false);
      for (const h of [5.542, 7.332, 7.504, 8.059])
        box(0, h, 0.162, w + 0.051, 0.052, 0.087, white, mat.base, false);
      box(0, 5.488, 0.178, w + 0.035, 0.071, 0.263, 0xe9e9de);
    }
    local(-projection,0,0,0,()=>{
    for (let j = 0; j < 9; j++) {
      const a = (-1 + (j + 0.5) / 9) * half;
      if (j === 4 || j === 8) {
        local(0, 0, 0, a, () => {
          box(0, 7.006, R, 0.407, 3.261, 0.253, 0x9f4d3c, mat.brick);
          box(0, 4.5, R, 0.316, 1.663, 0.181, slate, mat.facade);
        });
      } else if (j < 4) {
        local(0, 0, 0, a, () => local(0, 0, R, 0, () => pane(0.662)));
      }
    }
    });
    // Two additional shaded arches support the low return on the court
    // side. The portal underneath and the passage to the east slope stay open.
    local(-R-projection,0,-returnLength/2,-half,()=>{
      for(let i=0;i<2;i++){
        const x=(i-.5)*returnLength/2;
        put('arch',x,2.139,-.357,returnLength/2-.257,1.323,1.365,0x979796,mat.gray);
        for(let j=-2;j<=2;j++) local(x+j*.546,0,0,0,()=>pane(.552));
        box(x,3.226,-1.56,1.103,.083,.294,0xe3e1d8,mat.base,false);
      }
      for(const i of [-1,0,1]){
        const x=returnLength/2*i;
        if(i<1){
          box(x,1.727,-.179,.418,3.445,.435,slate,mat.gray);
          box(x,.28,-.16,.453,.541,.511,0x837f75,mat.granite);
          box(x,1.751,.043,.079,1.727,.019,0xe4e5d9,mat.base,false);
          wall(x,-.182,.468,.514,0,3.57);
        }
        box(x,6.957,0,.368,3.294,.254,0xb96450,mat.brick);
        box(x,4.552,0,.281,1.636,.193,slate,mat.facade);
      }
      wall(0, -projection/2,returnLength,projection,3.338,9.574);
      k.deck(0,-projection/2,returnLength,projection,9.574);
    });
    for(let j=-2;j<=2;j++)local(-projection/2+j*.517,0,R,0,()=>pane(.526));
    local(-R-projection/2,0,-returnLength,PI,()=>{
      box(0,3.213,0,projection,.368,.397,0x9a9e9e,mat.gray);
      for(let i=-1;i<=1;i++)local(i*.711,0,0,0,()=>pane(.718));
    });
    // Recessed tile roof inside the light-coloured cornice.
    box(-R-projection/2,9.354,-returnLength/2,projection-.136,.249,returnLength-.204,0x696966,mat.granite,false);
    k.layout.push(k.footprint(-R-projection/2, -returnLength/2, projection,returnLength));
    // White mullions over a muted blue-grey plinth. The centre bay is
    // divided into five lights. The transoms stay pale in direct sun.
    for (const mid of [1.62, 5.537]) {
      for (let j = -2; j <= 2; j++) local(mid + j * 0.639, 0, R, 0, () => pane(0.641));
      box(mid + 1.894, 7.009, R, 0.364, 3.145, 0.269, 0xa35341, mat.brick);
      box(mid + 1.894, 4.469, R, 0.383, 1.717, 0.173, 0x78868c, mat.facade);
    }
    for (const x of [0, 3.749, 7.471, 11.407]) {
      box(x, 4.499, R, 0.107, 1.88, 0.135, 0x7a8e95, mat.gray);
      box(x, 7.111, R, 0.175, 3.14, 0.154, 0xb8624a, mat.brick);
    }
    // Closed lower grey wall on the road side. The masonry stops at the
    // return so the bay underneath remains accessible from the low court.
    box((straight-projection)/2,1.759,R-.125,straight+projection, 3.53, 0.256, 0x879397, mat.gray);
    wall((straight-projection)/2,R-.121,straight+projection, 0.256, 0, 3.56);
    local(-projection,0,0,0,()=>{
    for (let j = 0; j <= 2; j++) {
      const angle = -half + j * half * 0.5;
      local(0, 0, 0, angle, () => {
        box(0, 1.762, R - 0.179, 0.473, 3.543, 0.481, slate, mat.gray);
        box(0, 0.285, R - 0.173, 0.523, 0.543, 0.544, 0x837f76, mat.granite);
        wall(0, R - 0.179, 0.486, 0.511, 0, 3.571);
      });
      if (j !== 2)
        local(0, 0, 0, angle + PI / 8, () => {
          put('arch', 0, 2.192, 2.992, 2.754, 1.247, 1.374, 0x979694, mat.gray);
          box(0, 3.291, 2.684, 1.146, 0.091, 0.229, 0xf3ecd9, mat.base, false);
        });
    }
    });
    for (let z of [1.233, 2.417]) box(straight / 2, 3.204, z, straight, 0.294, 0.261, 0xeee7d5);
    for (let j = 0; j < 14; j++) {
      const depth = ((j + 0.5) * R) / 14,
        edge = Math.sqrt(R * R - depth * depth);
      wall((straight-edge-projection)/2, depth, straight+edge+projection, R / 14, 3.338, 9.59);
    }
    k.deck((straight-projection)/2,R/2,straight+projection,R,9.572);
    // The small upper blue fanlight sits back from the cornice.
    local(1.262, 0, -0.312, 0, () => {
      put('yiLight', 0, 10.021, 0, 4.694, 1.029, 4.694, 0xe9e5d9, mat.facade);
      for (let z = 0.424; z < 2.432; z += 0.24)
        wall(0, z, Math.sqrt(Math.max(0.01, 2.478 ** 2 - z * z)) * 2, 0.24, 9.506, 10.809);
      for (const y of [10.456, 10.588, 10.733]) put('yiLight', 0, y, 0, 4.98, 0.127, 4.98, 0xf1ede0);
      for (let j = -5; j <= 4; j++)
        local(0, 0, 0, j * 0.227, () => {
          box(0, 9.967, 2.354, 0.551, 0.517, 0.033, j % 3 === 0 ? 0x287cbd : 0x2268a1, glassHead, false);
          box(0.262, 9.988, 2.395, 0.024, 0.596, 0.043, white, mat.base, false);
        });
    });
    box(7.572, 9.931, 0.39, 8.315, 1.258, 0.628, 0xb4624a, mat.brick);
    box(7.572, 10.592, 0.39, 8.411, 0.14, 0.661, white);
    // Narrow white door and exterior flight above the planting, visible
    // when approaching from Cheng. Landing and rail continue around the end.
    const doorX = 8.686,
      floor = 4.467;
    box(doorX, floor + 1.101, R + 0.012, 1.859, 2.373, 0.156, 0x8e8b80);
    for (const s of [-1, 1]) {
      box(doorX + s * 0.421, floor + 1.136, R + 0.137, 0.832, 2.247, 0.134, 0xe2e4dd, mat.facade);
      box(doorX + s * 0.088, floor + 1.054, R + 0.227, 0.034, 0.261, 0.049, 0x666d68);
    }
    box(doorX, 6.984, R + 0.157, 0.559, 0.295, 0.101, 0xf4efdb);
    for (let j = -1; j <= 1; j++)
      box(doorX + j * 0.119, 6.972, R + 0.218, 0.074, 0.091, 0.022, 0x305678, mat.base, false);
    box(7.429, 6.867, R + 0.209, 0.121, 0.121, 0.296, 0xe9e8da);
    put('ball2', 7.429, 6.794, R + 0.284, 0.114, 0.132, 0.134, 0xe9e8da, mat.base, 0, false);
    // The outside stair finishes at the service door. Its tread count is
    // an estimate. The existing teaching-wing entrance stays in the arcade.
    const y0 = -LOW,
      x0 = south.stairX-south.tangent,
      x1 = 7.628,
      z = south.stairZ-south.south,
      w = 1.154,
      run = x1 - x0;
    const rise = floor - y0,
      count = 19;
    local(x0, 0, z, half, () => k.ramp(0, 0, run, w, y0, floor));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count,
        x = x0 + t * run,
        y = y0 + ((i + 1) / count) * rise;
      box(x, y - 0.091, z, run / count + 0.006, 0.189, w, 0x8c7c6a, mat.granite);
      box(x, y - 0.019, z, run / count + 0.025, 0.038, w + 0.014, 0xccc6b9, mat.granite);
      box(x, y + 0.003, z + 0.445, 0.024, 0.013, 0.135, 0x54473a, mat.base, false);
      if (i % 3 === 0) {
        box(x, y + 0.481, z + w / 2, 0.044, 0.974, 0.044, 0x685b55);
        box(x, y + 0.481, z - w / 2, 0.044, 0.974, 0.044, 0x685b55);
      }
    }
    const end = 11.646;
    box((x1 + end) / 2, floor - 0.082, z, end - x1, 0.164, w, 0xac9d8d, mat.granite);
    k.deck((x1 + end) / 2, z, end - x1, w, floor);
    for (let u = x1; u < end; u += 0.181)
      box(u, (y0 + floor) / 2, z + 0.476, 0.037, rise, 0.037, 0x6f4c45, mat.base, false);
    for (const dir of [-1, 1]) {
      const dz = z + (dir * w) / 2;
      for (let h of [0.317, 0.607, 0.931]) {
        stick(
          [x0, y0 + h, dz],
          [x1, floor + h, dz],
          h === 0.931 ? 0.029 : 0.018,
          0x878680,
          false,
          mat.base,
          false,
        );
        stick(
          [x1, floor + h, dz],
          [end, floor + h, dz],
          h === 0.931 ? 0.029 : 0.018,
          0xa3a29e,
          false,
          mat.base,
          false,
        );
      }
      for (let xx = x1; xx <= end; xx += 1.288) box(xx, floor + 0.463, dz, 0.051, 0.945, 0.051, 0x99948c);
      k.railing((x0 + end) / 2, dz, end - x0, 0.069, y0 - 0.061, floor + 0.967);
    }
    k.railing(end, z, 0.059, w, y0 - 0.11, floor + 0.945, floor);
    for (let h of [0.317, 0.607, 0.934]) box(end, floor + h, z, 0.059, 0.059, w, 0x898681);
    k.layout.push(k.footprint(4.12-projection/2,1.836,14.901+projection,3.681));
  });
}
