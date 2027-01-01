import { DoubleSide } from 'three';
import { PI, half, rand, pick, seededLayout, surface, paintMat, labelTexture } from '../engine/kit.js';

import { HALL } from './staff-hall.js';

// The closed side gate runs from the east corner of the low building
// to the campus rail. Both leaves face the same approach as the door.
const left=HALL.x+HALL.w/2, right=66;
export const EAST = Object.freeze({
  left, right, x:(left+right)/2, z:HALL.z+HALL.d/2, halfSpan:(right-left)/2,
  landmark:[56.33,-46.85,.639,.04,.009],
  portrait:[59.08,-46.84,.446,.042,.009],
});
export const GROVE = [
  [39.4,-84.54],[44.3,-86.23],[52.41,-84.75],[60.8,-86.2],
  [39.2,-92.4],[48.5,-93.64],[56.6,-91.29],[61.8,-79.67],
];
export function eastGate(k,plants) {
  const {box,local,ground,put,wall,board,mat,stick,contact}=k;
  const steel=0x425958, light=0x6f817d, trim=0xe7e4d9;
  const block=(x,y,z,w,h,d,c,m=mat.base,cast=false)=>box(x,y,z,w,h,d,c,m,cast);
  const tube=(a,b,r,c)=>stick(a,b,r,c,false,mat.base,false);
  seededLayout(517213,()=>{
    local(EAST.x,0,EAST.z,0,()=>{
      const span=EAST.halfSpan, leaf=span-.65;
      ground(0,.48,span*2,1.56,0xbcb8aa,.034,mat.granite);
      wall(0,0,span*2,.26,-1,2.63).pad=.259;
      for (const side of [-1,1]) {
        const pier=side*(span-.322), center=side*leaf/2;
        box(pier,1.415,0,.667,2.839,.689,0xd6cbb6,mat.facade);
        box(pier,.245,0,.719,.49,.737,0x8d8b81,mat.granite);
        box(pier,2.808,0,.766,.134,.791,0xb7ae9c,mat.granite);
        box(pier,2.92,0,.85,.136,.882,trim);
        wall(pier,0,.697,.717,-.1,2.98);
        // Opaque folded steel with a centre stop and a pair of pull handles.
        box(center,1.325,0,leaf-.018,2.584,.086,0x526765,mat.base);
        for (const s of [-1,1]) {
          block(center+s*(leaf/2-.047),1.325,0,.092,2.612,.16,steel);
          for(let n=0;n<16;n++) {
            const x=side*(.118+(leaf-.236)*n/15);
            block(x,1.312,s*.051,.034,2.448,.029,n%2?0x627773:0x455d5c);
          }
          for (const h of [.079,.278,1.203,2.401,2.59])
            block(center,h,s*.067,leaf,.077,.078,steel);
          block(side*.159,1.193,s*.109,.22,.404,.036,steel);
          for(const h of [1.093,1.304])block(side*.159,h,s*.151,.036,.052,.101,light);
          block(side*.159,1.2,s*.191,.042,.242,.043,0xc7bc99);
          for(const y of [.329,1.177,2.352])block(side*(leaf-.039),y,s*.076,.167,.129,.113,light);
        }
      }
      block(0,1.123,.17,.373,.049,.047,0x948566);
      block(0,.039,.312,2*leaf,.026,.061,0x777a76);
      const plaque=span-.322;
      block(plaque,2.054,.353,.505,.313,.042,0x465c73);
      board(plaque,2.054,.377,.46,.267,labelTexture('东门',{
        ink:'#fffefa',bg:'#316391',margin:.12,brush:false,size:62,w:176,h:96,
      }));
      contact(0,.076,6.31,1.45,.059);
    });
    // The lane continues into the planted space behind the low roof.
    const x0=35.4,x1=65.32,z0=-82.42,z1=-66.57;
    const paving=paintMat(surface(648,352,(g,w,h)=>{
      g.fillStyle='#a6a49c';g.fillRect(0,0,w,h);
      for (let i=0;i<8;i++) for (let j=-1;j<6;j++){
        const x=(j+(i%2)*.5)*108,y=i*44;
        g.fillStyle=pick(['#cec9bf','#d8d5cc','#d4d0c7','#d0cdc3']);
        g.fillRect(x+.69,y+.75,106.8,42.58);
        g.fillStyle='#f7f4eb99';g.fillRect(x+1,y+1,106,1.03);
      }
      for(let i=0;i<7182;i++){
        g.fillStyle=i%2?'#69634c1c':'#fffff544';
        g.fillRect(rand(0,w),rand(0,h),rand(.5,1.52),rand(.5,1.53));
      }
    },true));
    paving.map.repeat.set(5,5);
    board((x0+x1)/2,.008,(z0+z1)/2,x1-x0,z1-z0,paving,[-half,0,0]);
    // Keep a continuous walking loop around the trees. Nothing
    // projects into the path from the western end of the slope.
    for(const [x,z] of GROVE){
      plants.planter(x,z,3.04,3.04,0,false);
      plants.tree(x,z,.91,'green',.22,1);
    }
    function shrub(x,z,r,bloom=false){
      const h=.451*r;
      put('branch',x,h/2,z,.578*r,h,.57*r,0xac7251,mat.base,[0,0,PI],false);
      put('cyl',x,h,z,.666*r,.086*r,.666*r,0xb78363,mat.base,0,false);
      put('cyl',x,h+.048,z,.568*r,.022,.568*r,0x5a4935,mat.base,0,false);
      block(x,h+.213,z,.063,.452,.065,0x654d37);
      plants.bush(x,h+.18,z,.617*r,0x4c6934,bloom);
      contact(x,z,r*1.574,r*1.499,.019);
      wall(x,z,.779*r,.773*r,0,h+.827*r).pad=.19;
    }
    // Cream courtyard wall, tiled cap and bamboo along the back.
    const garden= -67.545;
    block(49.035,1.026,garden,21.357,2.044,.228,0xe5dfd1,mat.facade,true);
    wall(49.035,garden,21.357,.283,-.02,2.173).pad=.15;
    block(49.035,2.082,garden,21.481,.143,.433,0x707366,mat.granite,true);
    for(let j=0;j<104;j++)
      put('pole',38.38+.207*j,2.154,garden,.153,.421,.153,0x5c6051,mat.base,[half,0,0],false);
    for(let i=0;i<10;i++)shrub(41.36+i*1.87,-68.014,rand(.77,.97),i<4);
    // Back the bamboo with a raised planting trough. No narrow walkable
    // seam should remain between the boundary wall and the rear of the building.
    block(49.04,.191,-67.004,21.32,.374,.892,0x868773,mat.granite);
    block(49.04,.39,-67.004,21.28,.049,.847,0x5f6148);
    wall(49.04,-67.004,21.32,.892,-.032,2.076).pad=.102;
    const reed=paintMat(surface(192,256,(g,w,h)=>{
      for(let j=0;j<58;j++){
        const x=rand(4,w-4),y=rand(15,h-44),dx=rand(-38,38),dy=rand(18,56);
        g.fillStyle=pick(['#799c48','#54803d','#7c993e','#426632']);
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+dx*.31-9,y+dy*.61,x+dx,y+dy);
        g.quadraticCurveTo(x+dx*.31+3,y+dy*.61,x,y);g.fill();
      }
    }),{side:DoubleSide,alphaTest:.39});
    for(let i=0;i<8;i++){
      const x=44.16+2.064*i;
      for(let j=0;j<8;j++){
        const base=x+rand(-.277,.279),h=rand(4.12,6.66);
        const tip=base+rand(-1.37,1.37),z=-67.037+rand(-.217,.153);
        tube([base,.033,z],[tip,h,z-.793],rand(.019,.042),pick([0x697435,0x69653e,0x92944d]));
        for(let n=0;n<5;n++){
          const t=.53+n*.11,px=base+t*(tip-base);
          put('plane',px+rand(-.458,.427),h*t,z-.87-rand(0,.533),2.031,1.819,1,
            pick([0xb9cb7a,0xc7d98c,0xd6e490]),reed,[rand(-.6,.3),PI+rand(-.88,.78),rand(-.28,.28),'YXZ'],false);
        }
      }
    }
  });
}
