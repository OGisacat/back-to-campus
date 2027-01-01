import { BufferGeometry, Float32BufferAttribute } from 'three';
import { wallScreen } from '../rooms/class-sign.js';
import { sideRoom } from './side-room.js';
import { half, PI, labelTexture, surface, paintMat } from '../engine/kit.js';
import {
  MIN_HALL as hall, MIN_FIRST as stair, MIN_ATRIUM as bay,
  MIN_STAFF as staff, MIN_PASSAGE as path, MIN_NORTH as north, MIN_LINK,
} from '../grounds/terrain.js';

// 2023 walk, 03:29–03:50. The white doors open towards the landing.
// The books and taps are beyond them, in the passage by the offices.
function floorPlate(floor) {
  return paintMat(surface(320,150,(g,w,h)=>{
    const grad = g.createLinearGradient(0,92,18,h);
    grad.addColorStop(0,'#fafbf8');
    grad.addColorStop(1,'#52b2da');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.fillStyle='#1765a0';g.font='bold 110px Arial,sans-serif';
    g.textAlign='center';g.fillText(floor+'F',w/2,113);
  }));
}
function panels(k,i,base,cap) {
  const { at, wall, board, box, mat } = k;
  const x=hall.left, z=hall.sideDoor, w=hall.openingWest, jamb=w/2;
  const h=cap-base-.19;
  const divide=(x,z,w,d)=>{
    box(x,base+h/2,z,w,h,d,0xf3f1e8,mat.facade);
    wall(x,z,w,d,base,base+h).pad=.135;
    box(x,base+.074,z,w+.027,.147,d+.025,0x88867c,mat.granite,false);
  };
  // The east return is glazed, right up to the outside lift.
  for(const [a,b] of [[hall.back,z-jamb],[z+jamb,bay.back]]) {
    if(b-a>.001) divide(x,(a+b)/2,.194,b-a);
  }
  const entrance = at(x,base,z);
  for (const side of [-1,1]) {
    const p=z-side*(jamb-.043), leafWidth=jamb-.045;
    box(x+.026,base+1.202,p,.263,2.408,.076,0xd5d1bf,mat.base,false);
    (k.doors??=[]).push({
      id:'mn-hall-'+i+(side<0?'-L':'-R'), axis:'x',center:entrance,
      origin:at(x+.19,base+.023,p), yaw:half+(side<0?PI:0),
      openAngle:side*(PI-.088), leafScale:leafWidth/1.225, alwaysOpen:true,
    });
    // This fixed return also keeps a camera against the wall out of the panel.
    wall(x+.227,p-side*leafWidth/2,.159,leafWidth,base,base+2.371).pad=.136;
    box(x+.221,base+2.318,p-side*.279,.063,.059,.296,0x85877e,mat.base,false);
  }
  box(x+.026,base+2.411,z,.263,.089,w,0xd5d1bf,mat.base,false);
  box(x,base+(2.435+4)/2,z,.194,4-2.435,w,0xf3efe5,mat.facade);
  wall(x,z,.194,w,base+2.399,cap).pad=.11;
  box(x,base+.018,z,.57,.012,w,0x969b92,mat.granite,false);
  const plate=floorPlate(i+1);
  for (const side of [-1,1]) {
    box(x+.112*side,base+2.841,z,.038,.418,.836,0xb2b5ae,mat.base,false);
    board(x+.135*side,base+2.841,z,.819,.396,plate,side*half);
  }
}

// The tall plant at the near end of the bookshelf has long, drooping
// leaves. A shared, folded strip gives both faces a curved silhouette.
function leafShape() {
  const v=[], ix=[];
  for (let side=0;side<2;side++) {
    for(let j=0;j<=6;j++){
      const t=j/6, width=.006+.5*Math.sin(Math.PI*t)**.76;
      const y=.26*Math.sin(Math.PI*t)-.225*t*t;
      for(const s of [-1,0,1])v.push(s*width,y-Math.abs(s)*.10*width,t);
      if(!j)continue;
      for(let i=0;i<2;i++) {
        const p=side*21+(j-1)*3+i;
        if(side)ix.push(p,p+1,p+3,p+1,p+4,p+3);
        else ix.push(p,p+3,p+1,p+1,p+3,p+4);
      }
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(v,3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
function shelfPlant(k,base){
  const {local,stick,put,mat,wall}=k;
  k.shapes.shelfLeaf??=leafShape();
  local(staff.east+.746,base+.023,staff.firstZ+1.17,0,()=>{
    // Glazed pot, cobalt bands and a saucer. Keep the office threshold free.
    for(const [y,d,h,tint] of [[.024,.389,.045,0xdbdace],[.053,.319,.035,0x325f7d],
      [.092,.337,.069,0xe9e9dd],[.158,.36,.079,0xebece3],[.246,.382,.102,0xecefe6],
      [.303,.394,.024,0x527b94],[.328,.41,.037,0xf5f3e8],[.348,.377,.009,0x534235]])
      put('cyl',0,y,0,d,h,d,tint,mat.base,0,false);
    for(let i=0;i<5;i++){
      const a=i*PI*.4;
      local(0,0,0,a,()=>{
        for(let j=0;j<6;j++)
          put('ball',Math.sin(j*PI/3)*.042,.231+Math.cos(j*PI/3)*.041,.191,.018,.029,.005,
            j%2 ? 0x315f8a : 0x467399,mat.base,[0,0,-j*PI/3],false);
      });
      const x=Math.cos(i*2.24)*.135,z=Math.sin(i*2.24)*.153,h=1.91-i*.224;
      stick([x*.28,.326,z*.28],[x,h,z],.017,0x606c3e,true,mat.base,false);
      for(let j=0;j<13;j++){
        const spin=i*2.732+j*2.4, u=1-j/18, len=.397+.074*Math.sin(spin*1.371);
        const y=.332+u*(h-.332), tilt=j===0 ? -.991 : -.31+Math.sin(spin)*.455;
        put('shelfLeaf',x*(.28+.72*u),y,z*(.28+.72*u),.177,len,len,
          [0x406536,0x567a3f,0x375a30,0x64834a][(i+j)%4],mat.base,
          [tilt,spin,.42*Math.cos(spin),'YXZ'],false);
      }
    }
    wall(0,0,.398,.398,0,1.91).pad=.216;
  });
}

let spines,work;
function cornerDetails(k,base) {
  const {local,board,box,wall,mat,put} = k;
  const part=(x,y,z,w,h,d,col,finish=mat.base)=>box(x,y,z,w,h,d,col,finish,false);
  const sinkZ=(stair.back+stair.front)/2;
  // Shallow tiled wash trough, with a red anthurium and a fern at the end.
  local(stair.left-.161,base,sinkZ,-half,()=>{
    part(0,1.17,.018,3.974,2.265,.069,0xf2efe7,mat.tile);
    part(0,.809,.281,3.952,.117,.493,0xe2d9bf,mat.granite);
    part(0,.829,.513,3.982,.176,.049,0xf5f1df,mat.tile);
    part(0,.873,.285,2.801,.015,.321,0xb4b2a0);
    for(const x of [-1.909,-.724,.721,1.909])part(x,.402,.251,.139,.816,.512,0xeeeade,mat.tile);
    for(const x of [-1.042,-.382,.278,.938]){
      part(x,1.162,.135,.044,.048,.168,0x8a9593);
      part(x,1.119,.203,.045,.092,.037,0x838783);
      part(x,1.202,.116,.086,.041,.038,0xb9b7af);
      part(x,.883,.278,.068,.01,.065,0x484a44);
    }
    part(.146,1.6,.121,.203,.286,.129,0xfefbee);
    part(.146,1.529,.188,.038,.084,.007,0x4e5d61);
    board(.146,1.933,.059,.537,.224,labelTexture('节约用水',{w:256,h:96,size:50,bg:'#1e4473',ink:'#f6fbff',brush:false}));
    for(const x of [-1.691,-1.345]) {
      const red = x < -1.5;
      put('branch',x,.983,.237,.107,.234,.107,red?0xad4235:0xefede5,mat.base,[0,0,PI],false);
      put('pole',x,1.088,.237,.268,.047,.268,red?0xb84936:0xfbf9ed,mat.base,0,false);
      for(let j=0;j<9;j++) {
        const a=j*2.4,u=x+Math.cos(a)*.09,v=.23+Math.sin(a)*.082;
        put('ball',u,1.153+.095*Math.cos(a*2),v,.075,.168,.048,j%2?0x456534:0x527646,mat.base,[.51,a,.62],false);
        if (red && j<4) {
          part(u,1.268,v,.012,.327,.013,0x49632b);
          put('ball',u,1.407+.085*Math.sin(a),v,.084,.077,.033,0xc3312e,mat.base,[.418,a,.25],false);
        }
      }
    }
    wall(0,.279,3.992,.553,0,1.132).pad=.217;
  });

  // Recessed book corner faces the taps. Bake the spines into one shared
  // sheet so the shelf doesn't add hundreds of small meshes to each floor.
  spines??=paintMat(surface(768,540,(g,w,h)=>{
    g.fillStyle='#b6ae98';g.fillRect(0,0,w,h);
    const tones=['#92a3a1','#ddd2bd','#8b595a','#ddd9c9','#8db6c6','#c39179','#efe4bc','#46828a','#b8ad94','#e1d3cb'];
    for(let row=0;row<5;row++)for(let c=0;c<3;c++){
      const y=108*(row+1)-4;
      for(let j=0;j<14;j++){
        const n=17*j+53*c+47*row;
        if(j>8+(c+row*2)%6 || (row===1 && c===1 && j<8))continue;
        g.save();g.translate(256*c+21+j*16,y);g.rotate(-.02-(n%5===0?.13:0));
        const height=62+n%33;
        g.fillStyle=tones[n%tones.length];g.fillRect(-7,-height,14,height);
        g.fillStyle=n%3?'#fffcdec4':'#3f3b30ab';g.fillRect(-5,-height+8,10,4);g.fillRect(-5,-11,10,3);
        for(let m=0;m<4;m++)g.fillRect(-2,-height+19+7*m,4,4);
        g.restore();
      }
    }
  }));
  shelfPlant(k,base);
  local(staff.east+.113,base,staff.firstZ,half,()=>{
    part(0,1.054,.045,2.618,2.084,.094,0xeeeae0);
    part(0,2.028,.19,2.71,.084,.405,0xe9e7d9);
    part(0,.083,.19,2.705,.106,.399,0xbab2a2);
    board(0,1.024,.285,2.49,1.829,spines);
    for(let j=0;j<=3;j++)part((j-1.5)*.84,1.02,.196,.052,1.91,.334,0xf3f1e2);
    for(let j=0;j<=5;j++)part(0,.085+j*.374,.192,2.592,.046,.349,0xece9d8);
    wall(0,.191,2.608,.36,0,2.097).pad=.194;
  });

}

function galleryBoard(k,base) {
  const {box,board,mat} = k;
  work??=paintMat(surface(672,252,(g,w,h)=>{
    g.fillStyle='#d8ebe1';g.fillRect(0,0,w,h);
    g.fillStyle='#2d4c5a';g.textAlign='center';g.font='bold 31px sans-serif';g.fillText('走 廊 画 展',w/2,36);
    for(let j=0;j<9;j++){
      g.save();g.translate(45+72*j,136+11*Math.sin(j*3));g.rotate(Math.cos(j*5)*.068);
      g.fillStyle='#fff9ec';g.fillRect(-35,-88,70,176);
      g.fillStyle=['#b35b4c','#77a3b5','#719578','#c99467'][j%4];g.fillRect(-29,-78,58,73);
      g.fillStyle='#fff1c2';g.beginPath();g.arc(-12+j%3*11,-59,9,0,PI*2);g.fill();
      g.fillStyle='#699580';g.beginPath();g.moveTo(-28,-8);g.lineTo(7,-48);g.lineTo(29,-8);g.fill();
      for(let n=0;n<7;n++)g.fillRect(-26,n*8+8,37+(n*j)%14,1.6);
      g.restore();
    }
  }));
  // Use the return at the straight link for the gallery display. Keep
  // the artwork off classroom windows, the stairs and both washroom doors.
  const at = north.lip, width=MIN_LINK.left-north.wc1-.28;
  const displayX=(north.wc1+MIN_LINK.left)/2;
  box(displayX,base+1.69,at+.112,width,width*.375+.058,.053,0x806a58,mat.base,false);
  board(displayX,base+1.69,at+.145,width-.06,(width-.06)*.375,work);
}

function passageFinish(k,base) {
  const { box, mat, local } = k;
  const tile = (x,z,angle,w) => local(x,base,z,angle,()=>{
    box(0,1.132,0,w,2.264,.032,0xf3eee3,mat.tile,false);
    box(0,.063,.018,w,.127,.058,0x7a7b76,mat.granite,false);
    box(0,2.284,.003,w,.041,.045,0xc5c2b7,mat.base,false);
  });
  const end=hall.back-hall.liftDepth;
  tile((stair.right+hall.right)/2,end-.17,PI,hall.right-stair.right);
  tile(stair.right+.161,(end+stair.back)/2,half,end-stair.back);
  tile(stair.splitX,stair.back-.15,PI,stair.right-stair.left);
  // A short tray follows the passage. Stop at the north wing's tray.
  for(const [x,z,len,a] of [[-47.78,(bay.back+north.lip+.735)/2,bay.back-north.lip-.735,half],[(hall.right-47.78)/2,north.lip+.735,47.78+hall.right,0]]) {
    local(x,base,z,a,()=>{
      box(0,3.473,0,len,.128,.252,0xd8d6ca,mat.base,false);
      for(const d of [-.114,.114])box(0,3.469,d,len,.167,.04,0xbdbdb1,mat.base,false);
      for(let u=-len/2+.488;u<len/2;u+=2.047){
        box(u,3.371,0,.039,.027,.435,0x656c68,mat.base,false);
        for(const d of [-.176,.176])box(u,3.596,d,.016,.467,.016,0x71766c,mat.base,false);
      }
    });
  }
  // Seen past the bookshelves, the entrance to office 2 is immediately
  // left of the black panel. The first classroom opens on its right.
  const seam=(staff.east-staff.secondInset+north.firstDoor)/2;
  box(seam,base+1.69,north.lip+.12,.822,3.38,.092,0xf3eee5,mat.tile,false);
  wallScreen(k,seam,base+1.586,north.lip+.203);
  tile((staff.west+staff.east)/2,staff.split-.025,PI,staff.east-staff.west);

}
function landingBins(k,base) {
  const {box,board,wall,mat,local}=k;
  // Paired yellow bins between the window bays and blue bins by the exit.
  function bin(x,z,w,h,col,angle=0){
    local(x,base,z,angle,()=>{
      box(0,h/2,0,w,h,w*.824,col,mat.base,false);
      box(0,h+.007,0,w+.04,.048,w*.824+.038,col,mat.base,false);
      box(0,h+.034,.017,w*.796,.014,w*.57,0x474840,mat.base,false);
      box(0,.462*h,w*.423,.131,.135,.013,0xf8eee0,mat.base,false);
      wall(0,0,w,w*.824,0,h+.032).pad=.162;
    });
  }
  board(bay.left+5.164,base+2.128,bay.front-.181,.368,.695,
    labelTexture('↕',{w:160,h:288,size:110,bg:'#274877',ink:'#f0efe3',brush:false}),PI);
  bin(bay.left+4.972,bay.front-.416,.272,.435,0xe8b332,PI);
  bin(bay.left+5.318,bay.front-.416,.354,.554,0xf4bd2b,PI);
  bin(bay.left-.283,-74.826,.336,.545,0x2c5480,-half);
  bin(bay.left-.283,-74.349,.336,.545,0x305982,-half);
}

export function upperLanding(k,i,base,cap) {
  const {box,wall,mat} = k;
  panels(k,i,base,cap);
  sideRoom(k,base,cap);
  const pad=(x,z,w,d,col,h=.009)=>box(x,base+h,z,w,.01,d,col,mat.granite,false);
  const stone=0xe1ccaa, stripe=0xb97762;
  const left=hall.left;
  const field=(x0,x1,z0,z1)=>pad((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,stone);
  field(left,stair.right,stair.upperFront,bay.back);
  field(stair.right,hall.right,hall.back,bay.back);
  field(staff.west,staff.east,north.lip,staff.split);
  field(staff.east,left,north.lip,bay.back);
  field(left,stair.right,north.lip,stair.back-.113);
  field(stair.right,hall.right,north.lip,hall.back-hall.liftDepth-.115);
  const frame=(x,z,w,d)=>{
    for(const side of [-1,1]){
      pad(x+side*w/2,z,.196,d+.184,stripe,.02);
      pad(x,z+side*d/2,w-.205,.196,stripe,.02);
    }
  };
  const crossZ=(north.lip+staff.split)/2;
  const count=4, unit=(path.westX-1.081-staff.west-.33)/count;
  for(let j=0;j<count;j++)frame(staff.west+.33+unit*(j+.5),crossZ,unit-.18,1.446);
  for(const z of [-78.9,-81.53,path.alongZ])frame(path.westX,z,1.962,2.092);
  // Continue the terrazzo runner in the same line from the first
  // right turn by the bookcase all the way to stair 2.
  const start=path.westX+1.081;
  pad((start+hall.right)/2,path.alongZ,hall.right-start,path.band,path.terrazzo,.016);
  for (const d of [-path.band/2,path.band/2])pad((start+hall.right)/2,path.alongZ+d,hall.right-start,.025,0x98765f,.023);
  for (const [x,z] of [[staff.west+2.46,crossZ],[staff.east-2.59,crossZ],[path.westX,-81.565],[path.westX,path.alongZ],[-43.095,path.alongZ],
    [-38.714,path.alongZ],[-42.453,-78.246],[-37.54,-78.51]]) {
    box(x,cap-.333,z,1.166,.072,.29,0xc4beb6,mat.base,false);
    box(x,cap-.38,z,1.051,.022,.186,0xfffdf2,mat.base,false);
  }
  landingBins(k,base);
  galleryBoard(k,base);
  // Shelves, taps and small wall signs are hidden from the court by the
  // solid stair enclosure. Keep their collision shapes at all distances.
  const layer='minPassage'+i;
  k.detailLayer(layer,()=>{
    cornerDetails(k,base);
    passageFinish(k,base);
  },true);
}
