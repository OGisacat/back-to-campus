// North wing of Cheng, ground floor. The service hatch faces west, toward
// the centre wing. In this local frame +x runs towards the inner court.
// The counter is a memory supplied by an alumnus. Stock and finishes are illustrative.
import * as T from 'three';
import { half, surface, seededLayout } from '../engine/kit.js';

export const counterView = [45.55, -21.61, 1.545, -0.045, 0];
export const counterPortrait = [43.58, -21.87, 1.569, -0.027, 0];

function packageFace(text, color, accent) {
  const map = surface(192, 224, (g,w,h) => {
    const foil = g.createLinearGradient(0,0,w,0);
    for (const [x,c] of [[0,'#21170036'],[.27,'#ffffff31'],[.45,'#ffffff00'],[.89,'#1e0f001c'],[1,'#26170651']])
      foil.addColorStop(x,c);
    g.fillStyle=color; g.fillRect(0,0,w,h);
    g.fillStyle=accent;
    g.beginPath();g.moveTo(0,142);g.bezierCurveTo(77,140,86,194,w,96);g.lineTo(w,h);g.lineTo(0,h);g.fill();
    for(let x=0;x<w;x+=5){
      g.fillStyle='#36211050';g.fillRect(x,0,2,12);g.fillRect(x,h-12,2,12);
    }
    g.fillStyle='#fff2c5';
    g.beginPath();g.ellipse(96,148,46,29,-.23,0,Math.PI*2);g.fill();
    g.fillStyle='#b88948';
    for(let j=0;j<3;j++)for(let i=0;i<4;i++)g.fillRect(68+i*17,137+12*j-i*3,4,4);
    g.save();g.translate(96,74);g.rotate(-.08);
    g.fillStyle='#fff8df';g.font='900 53px "PingFang SC", sans-serif';
    g.textAlign='center';g.fillText(text,0,10,171);g.restore();
    g.fillStyle=foil;g.fillRect(0,0,w,h);
  });
  return new T.MeshLambertMaterial({map});
}

export function buildCounter(k,b,lip) {
  const {box,board,wall,local,mat,put,at,footprint}=k;
  const front=3.93, depth=7.29, span=9.16, middle=lip-span/2;
  const windowX=-1.52, windowW=4.55;
  const left=windowX-windowW/2, right=windowX+windowW/2;
  const ledge=0.976, header=2.76, cap=b.step-0.213;
  const ivory=0xe3dece,metal=0xc1c6bc,edge=0x536160,wood=0x925d3c;
  const lamp=new T.MeshBasicMaterial({color:0xfff7da});
  const glass=new T.MeshBasicMaterial({color:0xa2cbce, transparent:true, opacity:0.23, depthWrite:false});
  const packs = [
    ['饼干','#b52e27','#f0ad43'],['薯片','#c56418','#eec43a'],
    ['牛奶','#2b5994','#eff6ed'],['面包','#ba5333','#f1c175'],
    ['青豆','#397047','#a4bb4b'],
  ].map(([word,base,a])=>[packageFace(word,base,a),parseInt(base.slice(1),16)]);
  seededLayout(1578,()=>local(front,0,middle,-half,()=>{
    const center=at(windowX,0,0);
    b.counter={...footprint(0,-depth/2,span,depth),center,pose:counterView};
    // One occupied bay. The small service room has a continuous shell and
    // its own floor-limited collision volume, independent of the WCs above.
    wall(0,-depth/2,span,depth+0.15,0,cap);
    const leftEdge=-span/2,rightEdge=span/2;
    const facing=(lo,hi,bottom,top,col=ivory,m=mat.base,z=0,d=.17)=>{
      if(hi>lo&&top>bottom)box((lo+hi)/2,(top+bottom)/2,z,hi-lo,top-bottom,d,col,m,false);
    };
    for(const side of [-1,1]){
      box(side*(span/2-.08),cap/2,-depth/2,.16,cap,depth,ivory,mat.base,false);
      box(side*(span/2+.012),.52,-depth/2,.035,1.04,depth,0xbcc7b9,mat.tile,false);
      box(side*(span/2+.02),.081,-depth/2,.05,.162,depth,0x6e736d,mat.granite,false);
    }
    box(0,cap/2,-depth+.09,span,cap,.18,ivory,mat.base,false);
    box(0,.56,-depth-.017,span,1.12,.036,0xb9c7bc,mat.tile,false);
    facing(leftEdge,left,ledge,header);
    facing(right,rightEdge,ledge,header);
    facing(leftEdge,rightEdge,header,cap);
    facing(leftEdge,rightEdge,0,ledge,0xb2c4b7,mat.tile);
    facing(leftEdge,rightEdge,.84,.90,0x57726b,mat.base,.102,.045);
    facing(leftEdge,rightEdge,.035,.15,0x686d63,mat.granite,.111,.046);
    facing(left-.105,right+.105,.90,.957,wood,mat.base,.237,.15);
    box(windowX,ledge,.101,windowW+.25,.093,.665,0xc3b8a4,mat.granite,false);
    box(windowX,ledge+.007,.439,windowW+.27,.051,.035,0xe4dfc9,mat.base,false);
    wall(windowX,.246,windowW+.265,.409,0,ledge+.051);
    // Deep reveal, silver extrusions, fixed fanlights and two open sliding lights.
    for(const x of [left,right]){
      box(x,1.89,0,.095,1.86,.203,edge,mat.base,false);
      box(x,1.893,.107,.08,1.837,.036,metal,mat.base,false);
    }
    for (const h of [1.052,2.365,2.737]){
      box(windowX,h,0,windowW,.072,.153,edge,mat.base,false);
      box(windowX,h+.016,.09,windowW,.054,.037,metal,mat.base,false);
    }
    box(windowX,2.555,-.018,windowW-.1,.31,.032,0x7e9492,mat.glass,false);
    for(let i=1;i<6;i++)box(left+i*windowW/6,2.554,.065,.036,.348,.086,metal,mat.base,false);
    for(const side of [-1,1]){
      for(let j=0;j<2;j++){
        const x=windowX+side*(1.73-j*.094),z=-.083+.102*j,w=1.015;
        box(x,1.704,z,w,1.252,.013,0xffffff,glass,false);
        for(const a of [-1,1]){
          box(x+a*w/2,1.704,z+.009,.046,1.263,.046,metal,mat.base,false);
          box(x,1.704+a*.61,z+.009,w,.042,.046,metal,mat.base,false);
        }
        if (j) box(x-side*(w/2-.032),1.686,z+.068,.035,.205,.052,edge,mat.base,false);
      }
    }
    // Room behind the counter. Items are three-dimensional, so looking
    // through the open centre from either side exposes different rows.
    box(windowX,1.87,-2.18,windowW+1.38,3.74,.14,0x958470,mat.base,false);
    box(windowX,2.82,-1.09,windowW+.45,.085,2.2,0xbab1a0,mat.base,false);
    for(const x of [windowX-1.2,windowX+1.2]){
      box(x,2.735,-.79,1.63,.062,.246,edge,mat.base,false);
      box(x,2.692,-.79,1.5,.036,.195,0xffffff,lamp,false);
    }
    function snack(x,y,z,index,h=.24,slant=0) {
      const [face,base]=packs[index%packs.length],w=h*.785;
      local(x,y+h/2,z,slant,()=>{
        box(0,0,0,w,h,.102,base,mat.base,false);
        board(0,0,.053,w,h,face);
        for(const n of [-1,1]) box(0,n*(h/2-.007),0,w+.015,.014,.119,base,mat.base,false);
      });
    }
    function drink(x,y,z,i,s=1){
      const colors=[0x8abead,0x873b25,0xeaa42c,0x59987c,0xaad0d6];
      const body=colors[i%colors.length],label=[0x2b8467,0xb52c25,0x347247,0xffcb4b,0x3677bd][i%5];
      const cyl=(up,width,height,color)=>put('pole',x,y+up*s,z,width*s,height*s,width*s,color,mat.base,0,false);
      cyl(.091,.091,.181,body);cyl(.112,.094,.086,label);
      cyl(.104,.095,.015,0xf7eacf);
      put('branch',x,y+.199*s,z,.045*s,.048*s,.045*s,body,mat.base,0,false);
      cyl(.236,.041,.052,body);cyl(.265,.051,.022,label);
    }
    for(const x of [-2.27,-1.13,0,1.13,2.27])
      box(windowX+x,1.459,-1.632,.037,2.31,.046,0x705342,mat.base,false);
    for(let row=0;row<5;row++){
      const y=.657+row*.403;
      box(windowX,y-.025,-1.847,4.61,.046,.467,0xb0885d,mat.base,false);
      box(windowX,y-.01,-1.601,4.62,.031,.027,0xd8c6a9,mat.base,false);
      for(let i=0;i<22;i++) {
        if((i+row*23)%19===0)continue;
        const u=windowX-2.108+.201*i;
        if(row===2||row===4)drink(u,y,-1.746,Math.floor(i/4)+row,1.037);
        else snack(u,y,-1.736,(row+Math.floor(i/3))%5,.219+(i%3)*.013,(i%5-2)*.052);
      }
    }
    // Two shallow trays occupy the ends, leaving the actual transaction spot clear.
    box(windowX,.979,-.53,4.61,.092,.77,0xa97749,mat.base,false);
    for(const sign of [-1,1]){
      const x=windowX+sign*1.52, base=1.041;
      box(x,base,-.401,1.193,.056,.399,0x8c4930,mat.base,false);
      box(x,base+.044,-.211,1.2,.076,.037,0xc98962,mat.base,false);
      for(let i=0;i<7;i++){
        if(sign<0) drink(x-.476+i*.154,base+.033,-.353,i%4,1.08);
        else snack(x-.49+i*.159,base+.032,-.365,i,.191,(i%3-1)*.19);
      }
    }
    // Small change dish, a steel cup of pencils and two enamel-lidded jars.
    put('cyl',windowX+.423,1.044,.205,.249,.027,.211,0x628479,mat.base,0,false);
    put('cyl',windowX+.423,1.061,.205,.216,.012,.18,0xd3e5dc,mat.base,0,false);
    put('cyl',windowX-.981,1.12,-.019,.142,.19,.142,0x949c96,mat.base,0,false);
    for(let j=0;j<6;j++)put('pole',windowX-1.03+j*.02,1.238,-.014,.013,.167,.013,j%2?0xc88532:0x27606b,mat.base,[0,0,(2.5-j)*.106],false);
    for(const side of [0,1]){
      const x=windowX+.808+.216*side;
      put('cyl',x,1.163,-.27,.187,.269,.187,side?0xb87335:0xceae56,mat.base,0,false);
      put('cyl',x,1.315,-.27,.2,.04,.2,side?0xae4530:0x42685e,mat.base,0,false);
    }
  }));
}
