import { half, surface, labelTexture } from '../engine/kit.js';

// East end of the inner volleyball court. Photo references show three
// pairs of tall windows. The plan, staircase and interior are estimates.
export const MEDIA = Object.freeze({
  west: 51.64, east: 63.08, back: -10.754, front: 1.346, step: 4,
  stair: 5.316, width: 1.77, foot: 52.43, head: 59.647,
});

// Three glazed notice boards, with the rhythm of illustrated school pages.
function displays() {
  return surface(1536, 192, (g) => {
    for (let n=0; n<3; n++) {
      g.save(); g.translate(512*n, 0);
      const accent=['#963029','#20667d','#b24b24'][n];
      g.fillStyle='#5f4a38'; g.fillRect(0,0,512,192);
      g.fillStyle='#fff7e5'; g.fillRect(6,6,500,180);
      g.fillStyle=accent; g.fillRect(6,6,500,31);
      g.fillStyle='#fff7dc'; g.font='bold 20px sans-serif';
      g.fillText(['校 园 生 活','科 学 之 窗','书 香 校 园'][n],24,29);
      for (let i=0;i<4;i++){
        const x=17+i*123;
        g.fillStyle=['#a6cfdf','#a3bcbd','#e9c986','#78939e'][(i+n)%4];
        g.fillRect(x,47,110,66);
        g.fillStyle='#f5ead6'; g.fillRect(x+10,69,91,44);
        g.fillStyle=accent; g.fillRect(x+8,66,95,5);
        for(let j=0;j<7;j++)for(let t=0;t<2;t++){
          g.fillStyle='#4a676f'; g.fillRect(x+16+12*j,75+15*t,8,11);
        }
        g.fillStyle='#658052';
        for(const d of [15,81,93]){
          g.beginPath(); g.arc(x+d,105,7+i%3,0,Math.PI*2); g.fill();
        }
        g.fillStyle=accent;g.fillRect(x,121,72,5);
        g.fillStyle='#a49881';
        for(let j=0;j<4;j++)g.fillRect(x,134+10*j,j===3?61:98+j*4,3);
      }
      g.fillStyle=accent; g.fillRect(6,178,500,8);
      g.restore();
    }
  });
}

// Origin at the centre of the court-facing wall. Positive local x runs south.
function windows(k, span, height) {
  const {box, wall, board, mat}=k;
  const brick=0xb66d5c, limestone=0xeaddc7;
  box(0,height/2,0,span,height,.228,brick,mat.brick);
  wall(0,0,span,.24,0,height).pad=.143;
  box(0,.69,.11,span,1.38,.103,0xa0928b,mat.gray);
  box(0,1.414,.121,span,.116,.292,0xd2bdaa,mat.granite);
  box(0,6.517,.1,span,.111,.188,limestone);
  for(let i=0;i<4;i++){
    const x=(span-.438)*(i/3-.5);
    box(x,4.071,.163,.436,5.27,.258,brick,mat.brick);
    box(x,7.166,.169,.462,1.032,.268,limestone);
    for(const h of [6.687,7.552])box(x,h,.196,.638,.143,.367,limestone);
  }
  for(let i=0;i<3;i++){
    const bay=(span-.438)/3, mid=(i-1)*bay;
    for(const side of [-1,1]){
      const x=mid+side*.964, width=.93, lower=2.383, upper=6.466;
      box(x,(lower+upper)/2,.142,width+.085,upper-lower,.082,0x504c46,mat.base,false);
      for(let j=0;j<6;j++){
        const a=lower+(upper-lower)*(j+.5)/6;
        box(x,a,.197,width,(upper-lower)/6-.027,.028,
          [0x687680,0x6e818a,0x817f76,0x626a70,0x99968c,0x888c87][j],mat.glass,false);
        box(x,a+(upper-lower)/12,.223,width+.035,.035,.045,limestone,mat.base,false);
      }
      for(const dx of [-width/2,0,width/2])
        box(x+dx,(lower+upper)/2,.224,.034,upper-lower,.044,limestone,mat.base,false);
      box(x,lower,.226,width+.066,.059,.079,limestone,mat.base,false);
    }
  }
  board(0,1.96,.324,span-.547,1.03,displays());
  box(0,7.376,.065,span,.496,.266,limestone);
}

// A straight flight on the south side. Its gallery has front and rear
// doors so the clear aisles on either side of the seats lead back outside.
function stairs(k,b,porch) {
  const {box,put,pole,mat,local,stick,wall,at}=k;
  const {west,east,front,foot,head,width,step,stair:z}=MEDIA;
  const len=head-foot, mid=(foot+head)/2, span=east-west;
  const angle=Math.atan2(step,len), count=24, run=len/count, rise=step/count;
  const stone=0xc7beaa, rail=0x734033, trim=0xf4ead5;
  local(mid,0,z,half,()=>k.ramp(0,-len/2,len/2,width,.024,step+.013));
  for(let j=0;j<count;j++){
    const x=foot+(j+.5)*run, y=(j+1)*rise;
    box(x,y-.134,z,run+.002,.269,width,0xb8ac98,mat.granite,false);
    box(x-.011,y-.014,z,run+.024,.039,width+.022,stone,mat.granite,false);
    box(x-run*.384,y+.009,z,.029,.01,width-.138,0x706a61,mat.base,false);
    for(const sign of [-1,1]){
      const edge=z+sign*(width/2-.024);
      const h=y-rise/2;
      pole(x,h+.561,edge,.018,1.04,rail,7);
      k.railing(x,edge,run+.002,.061,h-.23,h+1.127).pad=.123;
    }
  }
  for(const sign of [-1,1]){
    const edge=z+sign*(width/2-.024);
    put('box',mid,step/2-.208,edge,len/Math.cos(angle),.251,.148,trim,mat.facade,[0,0,angle]);
    for(const h of [.26,.738,1.077])stick([foot,h,edge],[head,step+h,edge],h>1?.035:.021,rail,false);
  }
  // Keep the underside continuous when viewed from the arcade.
  put('box',mid,step/2-.259,z,len/Math.cos(angle),.119,width,0xe4d7c8,mat.facade,[0,0,angle]);
  const upper=at(head+.942,step,z), lower=at(foot-.898,.024,z);
  const path=[lower,at(foot,.024,z),at(head,step+.013,z),upper];
  const stair={
    ...k.footprint(mid,z,len,width), number:1,title:'南侧外梯',outside:true,run:len,
    paths:[path],risers:count,levelPoses:[[lower.x,lower.z,half,.246,.047],[upper.x,upper.z,-half,-.334,step+.028]],
  };
  b.stairs.push(stair);
  k.flights.push(stair);
  const landing=east-head;
  k.deck(head+landing/2,z,landing,width,step+.013);
  box(head+landing/2,step-.11,z,landing,.238,width,stone,mat.granite);
  const edge=z+width/2;
  function bars(x,z0,length,rotation){
    local(x,step,z0,rotation,()=>{
      const n=Math.ceil(length/.19);
      box(0,-.079,0,length,.178,.187,trim);
      for(let i=0;i<=n;i++)box(length*(i/n-.5),.538,0,.029,1.081,.029,rail,mat.base,false);
      for(const h of [.21,.79,1.061])box(0,h,0,length+.03,.053,.061,rail,mat.base,false);
      k.railing(0,0,length,.122,-.118,1.127).pad=.156;
    });
  }
  bars((west+head)/2,front+porch,head-west,0);
  bars(west,front+porch/2,porch,half);
  bars(head+landing/2,edge,landing,0);
  bars(east,(front+edge)/2,edge-front,half);
  for(const x of [west+.142,east-.17]){
    box(x,step/2,front+porch-.127,.287,step,.282,0x9b9995,mat.gray);
    wall(x,front+porch-.127,.286,.28,0,step).pad=.146;
  }
  // A narrow trim and a free-standing light below the landing.
  box(west+span/2,step-.236,front+porch-.078,span,.157,.176,trim);
  box(head+landing/2,step-.314,z,1.17,.056,.184,0xfffbe8,mat.base,false);
}

export function mediaHall(k,{classroom,floorPad,light}){
  const {box,wall,local,mat,board}=k;
  const {west,east,front,back,step,stair,width}=MEDIA;
  const w=east-west, d=front-back, x=(west+east)/2, z=(front+back)/2;
  const porch=stair-width/2-front;
  const footprint=k.footprint(x,z,w,d);
  const b={...footprint,name:'多媒体教室楼',wing:'诚苑内院',key:'cm',floors:2,
    height:step*2,step,rooms:[],stairs:[],rise:0,groundName:'门廊',openGround:false,
    returns:[k.footprint(x,front+(porch+width)/2,w,porch+width)]};
  k.blocks.push(b);
  k.layout.push(footprint);
  for(let i=0;i<2;i++){
    const y=i*step;
    floorPad(x,z,w,d,y+(i?0:.023),!i);
    floorPad(x,front+porch/2,w,porch,y+(i ? .013 : .023),!i);
    classroom(b,1,i+1,x,z,w,d,0,0,'lecture','多媒体阶梯教室');
    // A hanging projector in the centre aisle, facing the screen.
    box(x+1.16,y+3.494,z,.078,.598,.066,0xb6b2ac,mat.base,false);
    box(x+1.16,y+3.162,z,.397,.149,.528,0xe7e5dc,mat.base,false);
    box(x+.94,y+3.173,z+.093,.063,.095,.114,0x364650,mat.base,false);
    for(const side of [-1,1])light(x+side*3.25,y+3.548,front+porch/2);
  }
  local(west,0,z,-half,()=>windows(k,d,2*step));
  box(x,step,back,w,step*2,.22,0xb56855,mat.brick);
  wall(x,back,w,.222,0,2*step);
  box(x,step,back+.122,w,2*step,.04,0xefeade,mat.facade,false);
  box(east,step,z,.212,2*step,d,0xb56e58,mat.brick);
  for(const side of [-1,1])box(east+.093,step,z+side*(d/2-.244),.226,step*2,.312,0xad6152,mat.brick);
  for(const [y,pad,h,colour] of [[7.702,.321,.167,0xb0987b],[7.863,.432,.169,0xe8d9ba],[8.018,.57,.178,0xf4edd9],[8.161,.379,.148,0xa69e91]]){
    box(x,y,z,w+pad*2,h,d+pad*2,colour,mat.facade);
  }
  box(x,8.237,z,w+.35,.073,d+.35,0x84817e,mat.granite);
  k.deck(x,z,w+1.14,d+1.14,8.273);
  for(const sign of [-1,1]){
    box(x+sign*(w/2+.221),8.359,z,.132,.223,d+.657,0xc5b9a3,mat.granite);
    box(x,8.359,z+sign*(d/2+.252),w+.575,.223,.142,0xc5b9a3,mat.granite);
  }
  box(x,7.853,front+porch/2,w+.18,.233,porch+.072,0xe4dacc,mat.facade);
  k.deck(x,front+porch/2,w+.18,porch+.072,7.971);
  for(const a of [west+.118,east-.118]){
    box(a,step*1.48,front+porch-.138,.224,step,.238,0xb4654f,mat.brick);
    wall(a,front+porch-.138,.223,.251,step,2*step).pad=.135;
  }
  stairs(k,b,porch);
  box(x,3.552,front+porch-.09,w,.454,.241,0xece4cd,mat.facade);
  board(x,3.551,front+porch+.044,2.666,.373,
    labelTexture('多媒体教室楼',{w:640,h:104,size:68,bg:'#285856',ink:'#fbf1d7',brush:false}));
}
