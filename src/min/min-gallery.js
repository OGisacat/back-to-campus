import { surface, paintMat } from '../engine/kit.js';
import { MIN_PASSAGE as path } from '../grounds/terrain.js';

// A shared set of hand-painted class exhibition boards. The sheets are
// drawn locally and contain no individual names or student records.
const paintings=[];
const titles=['中考冲刺','同窗三年','行远路','读好书'];
function artwork(id) {
  return paintings[id]??=paintMat(surface(896,296,(g,w,h)=>{
    const ink=['#23424b','#763d3a','#345265','#384b46'][id],
      tint=['#70a9a4','#c3916f','#86adc7','#90ab70'][id];
    g.fillStyle='#f5f0df';g.fillRect(0,0,w,h);
    g.strokeStyle='#c2b89d';g.lineWidth=1.5;g.strokeRect(10,10,w-20,h-20);
    // Mountain ridges and a kite at the edge of each sheet.
    for(let m=0;m<4;m++){
      g.fillStyle=m%2?ink:tint;g.globalAlpha=.16+.067*m;
      g.beginPath();g.moveTo(0,h);
      for(let i=0;i<=64;i++){
        const x=i*14, b=Math.abs(x-w*.47)/w;
        g.lineTo(x,275-(b*b*632)*(1-m*.16)+15*Math.cos(i*.586+m*2.74+id)+10*Math.sin(i*.349));
      }
      g.lineTo(w,h);g.closePath();g.fill();
    }
    g.globalAlpha=1;
    g.beginPath();g.arc(766,95,43,0,Math.PI*2);g.fillStyle='#c27153cb';g.fill();
    g.lineWidth=3;g.lineJoin='round';g.strokeStyle=ink;
    for(let i=0;i<6;i++){
      const x=96+i*29,y=102-20*Math.cos(id+.86*i)-i*5;
      g.beginPath();g.moveTo(x-13,y-6);g.quadraticCurveTo(x,y-5,x+3,y+4);
      g.quadraticCurveTo(x+7,y-5,x+22,y-6);g.stroke();
    }
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=ink;g.font='bold 104px "Kaiti SC","STKaiti","KaiTi",serif';
    g.fillText(titles[id],436,135,443);
    g.fillStyle='#ad4536';g.fillRect(674,131,36,46);
    g.fillStyle='#fff1e0';g.font='bold 17px serif';
    g.fillText('敏',692,143);g.fillText('苑',692,163);
    g.font='22px "Songti SC","Noto Serif CJK SC",serif';
    g.fillStyle=ink;g.fillText(['长风破浪会有时','纸短情长，来日方长','行远自迩，登高自卑','书声琅琅，窗外有风'][id],442,228,310);
    for(const x of [209,593])g.fillRect(x,228,77,2);
  }));
}
export function galleryBoard(k,room,edge,width) {
  const {box,board,mat,put}=k;
  const id=(room.number+room.floor)%4;
  const sheet=Math.min(width-.28,3.166);
  const bar=(x,y,z,w,h,d,col)=>box(x,y,z,w,h,d,col,mat.base,false);
  bar(0,1.779,edge+.092,width-.056,1.113,.073,0xe6e2d9);
  bar(0,1.792,edge+.14,sheet+.065,.95,.06,0x877964);
  board(0,1.792,edge+.176,sheet,.911,artwork(id));
  for(let s of [-1,1]){
    bar(0,1.792+s*.481,edge+.156,sheet+.144,.032,.087,0xc0baae);
    bar(s*(sheet/2+.028),1.792,edge+.157,.036,.978,.086,0x948c80);
  }
  bar(0,1.249,edge+.172,sheet+.236,.05,.113,0xb5aca2);
  for(let i=-5;i<=5;i++)bar(i*.233,1.193,edge+.183,.014,.089,.023,0x625d52);
  for(let j=0;j<2;j++){
    const x=(id%2?1:-1)*(1.165-.233*j);
    const color=[0x343e4a,0x455368,0x685665,0x34443b][(id+j)%4];
    bar(x,.759,edge+.171,.021,.789,.025,0x51493c);
    put('box',x,.647,edge+.194,.082,.528,.079,color,mat.base,[0,0,j?.08:-.06],false);
    bar(x,.532,edge+.226,.094,.025,.064,0x3f3938);
  }
}
let warning;
export function pierNotice(k,x,y,z) {
  warning ??= paintMat(surface(384,96,(g,w,h)=>{
    const paper=g.createLinearGradient(0,0,0,h);
    paper.addColorStop(0,'#fffcf4');paper.addColorStop(.78,'#f5f6ee');paper.addColorStop(1,'#83c7dc');
    g.fillStyle=paper;g.fillRect(0,0,w,h);
    g.lineWidth=6;g.strokeStyle='#aa382d';
    g.beginPath();g.arc(49,46,33,0,Math.PI*2);g.stroke();
    g.beginPath();g.moveTo(26,23);g.lineTo(72,69);g.stroke();
    g.fillStyle='#275761';g.font='600 46px sans-serif';g.textAlign='center';
    g.fillText('禁 止 攀 爬',228,58,239);
  }));
  k.box(x-.218,y+2.239,z-.466,.028,.145,.418,0x8a867b,k.mat.base,false);
  k.board(x-.235,y+2.239,z-.466,.402,.127,warning,-Math.PI/2);
}

export function minPassage(k,width,y,z,span,step,n,fromDoors=null) {
  const {box,mat}=k;
  const part=(x,h,v,w,b,d,col,m=mat.base)=>box(x,y+h,v,w,b,d,col,m,false);
  // Pale terrazzo at the door line and a broad red path down the middle.
  const north=fromDoors!==null;
  part(0,.006,z,width,.018,span,north?0xeadabb:0xd7cbb5,mat.granite);
  const stripe=north?z-span/2+fromDoors:z+.108;
  const band=north?path.band:Math.min(1.952,span-1.228);
  part(0,.016,stripe,width,.009,band,north?path.terrazzo:0xb07160,mat.granite);
  for(const s of [-1,1])
    part(0,.023,stripe+s*band/2,width,.007,.025,0x98765f);
  // Suspended cable tray and conduit run unbroken across the door bays.
  const v=z-span/2+.735;
  part(0,step-.492,v,width,.134,.281,0xbab9af);
  for(const s of [-1,1])part(0,step-.519,v+.153*s,width,.103,.028,0xcacac0);
  part(0,step-.569,v+.281,width,.041,.048,0xe3e2d9);
  for(let j=0;j<n*2;j++){
    const x=width*((j+.5)/(n*2)-.5);
    part(x,step-.582,v+.047,.041,.024,.534,0x7c7c75);
    for(const d of [-.19,.278])part(x,step-.323,v+d,.017,.521,.019,0x6a6a65);
    if(j%2===0)part(x,step-.468,v,.116,.198,.322,0x9c9d97);
  }
}
