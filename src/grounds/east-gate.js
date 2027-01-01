import { DoubleSide } from 'three';
import { PI, half, rand, pick, seededLayout, surface, paintMat, labelTexture } from '../engine/kit.js';

// The school plans locate the two buildings. The end of the lane, small
// white room and blue shed are interpreted from both directions of view.
// This gate closes the model at the campus edge. It is not a street route.
export const EAST = Object.freeze({
  x:65.68, z:-78.3, halfSpan:2.1,
  landmark:[49.95,-75.01,1.486,.042,.01],
  portrait:[51.28,-76.52,1.574,.034,.009],
});
export function eastGate(k,plants) {
  const {box,local,ground,put,wall,board,mat,stick,contact}=k;
  const steel=0x777e80, light=0xadb4b2, trim=0xe7e4d9, blue=0x385c85;
  const block=(x,y,z,w,h,d,c,m=mat.base,cast=false)=>box(x,y,z,w,h,d,c,m,cast);
  const tube=(a,b,r,c)=>stick(a,b,r,c,false,mat.base,false);
  seededLayout(517213,()=>{
    // Facing out, the metal leaves are left of the porter's window.
    local(EAST.x,0,EAST.z,-half,()=>{
      const gap=EAST.halfSpan;
      ground(0,0,4.2,2.43,0xbab5a8,.034,mat.granite);
      wall(0,0,4.24,.154,-1,3.278).pad=.285;
      for(const side of [-1,1]){
        const u=side*(gap-.049);
        block(u,1.587,0,.13,3.171,.159,steel,mat.base,true);
        block(u,3.16,0,.147,.072,.19,light);
        block(u,.144,0,.228,.275,.244,0x686d68,mat.granite);
        for (const h of [.314,1.26,2.475])block(u-side*.064,h,.091,.109,.145,.057,0x646768);
        const c=side*1.016;
        for(const h of [.112,.364,1.073,2.413,2.621])block(c,h,0,1.98,.053,.064,steel);
        block(side*.039,1.369,0,.061,2.559,.067,light);
        for(let j=1;j<=17;j++){
          const x=(.031+j*.111)*side;
          block(x,1.357,0,.021,2.475,.028,j%3===0?steel:light);
          if(j%2)block(x,2.656,0,.033,.109,.042,steel);
        }
        block(side*.12,1.086,.059,.185,.099,.052,0x57605f);
        tube([side*.154,1.119,.109],[side*.154,1.334,.109],.018,0x59544b);
      }
      // A shallow header, with the fine lines visible over the leaves.
      for(const h of [2.889,3.095])block(0,h,0,4.248,.04,.046,steel);
      for(let i=-4;i<=4;i++)block(.41*i,2.993,0,.019,.196,.025,light);
      block(0,1.092,.109,.294,.043,.025,0x7a6950);
      block(0,.039,.279,4.17,.024,.048,0x76797a);
      const house=3.996, face=2.252, size=3.735;
      block(house,1.596,.953,size,3.184,2.59,0xe7e5dc,mat.facade,true);
      wall(house,.953,size,2.59,0,3.338);
      block(house,.181,face,size,.329,.051,0x98978e,mat.granite);
      block(house,3.188,1.017,size+.24,.18,2.971,0x656964,mat.granite,true);
      block(house,3.286,1.006,size+.299,.084,2.994,0x96978e,mat.base,true);
      const windowX=3.13, doorX=4.854;
      block(windowX,1.577,face+.027,.994,.865,.066,0x737b73);
      block(windowX,1.579,face+.077,.893,.762,.043,0x31444a,mat.glass);
      for(const x of [windowX-.438,windowX,windowX+.438])block(x,1.577,face+.12,.031,.796,.036,light);
      block(windowX,1.143,face+.106,1.093,.061,.228,0xdbd2b9,mat.granite);
      block(doorX,1.105,face+.04,1.017,2.19,.088,0x562d23);
      block(doorX,1.078,face+.093,.92,2.105,.036,0x974531);
      block(doorX-.334,1.116,face+.127,.056,.231,.057,0xd0b584);
      block(doorX,.052,face+.217,1.106,.076,.432,0xbcb4a8,mat.granite);
      block(2.795,2.358,face+.053,.73,.404,.043,0x295580);
      board(2.795,2.36,face+.079,.683,.364,labelTexture('东门',{
        ink:'#fffefa',bg:'#316391',margin:.12,brush:false,size:62,w:176,h:96,
      }));
      const shed=7.341, depth=2.696;
      block(shed,1.437,1.152,2.935,2.85,2.98,0x315586,mat.base,true);
      wall(shed,1.152,2.935,2.98,-.03,2.988);
      block(shed,2.905,1.122,3.143,.123,3.452,blue,mat.base,true);
      for(let i=0;i<=22;i++){
        block(shed-1.45+i*.132,1.416,depth-.034,.038,2.798,.052,0x416b98);
        block(shed-1.482,1.416,depth-.088-i*.13,.036,2.798,.039,0x295283);
      }
      block(shed,.081,depth-.013,2.936,.093,.069,0x254058);
      // An exterior backdrop, beyond the playable gate.
      block(0,-.286,-7.04,15,.518,14.186,0xada9a0,mat.paving);
      local(5.492,0,-16.462,0,()=>{
        block(0,7.786,-2.986,18.883,18.731,5.924,0xd3c6a9,mat.facade,true);
        for(let n=0;n<5;n++){
          const y=1.518+n*3.234;
          block(0,y+.033,.041,18.778,1.878,.221,0x817f75);
          for(let j=-10;j<=10;j++){
            block(j*.865,y,.176,.828,1.71,.068,j%3===0?0x7e9199:0x81929d,mat.glass);
            block(j*.865+.429,y,.236,.047,1.872,.096,0xe1dccc);
          }
          block(0,y+.34,.249,18.216,.052,.092,0xe5dbbe);
          block(0,y+1.571,.082,18.896,1.376,.305,0xcbb98e,mat.facade);
          block(0,y+1.101,.173,18.974,.109,.377,0xada78f);
        }
        for(const x of [-9.36,-3.168,3.167,9.36])
          block(x,7.36,.124,.267,18.941,.37,0xd5c7ab,mat.facade);
      });
    });

    // Short sections of grey paving and a stone drain in the alley.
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
    // Barred lower windows and the row of pots along the beige wall.
    for(const sign of [-1,1]){
      const x=49+sign*8.235;
      for(let j=-22;j<=22;j++)block(x+.146*j,1.672,-82.116,.019,1.859,.022,0x6e6d65);
      block(x,1.931,-82.116,6.55,.036,.028,0x595953);
      block(x,.728,-82.114,6.75,.082,.303,0xc3bca9,mat.granite);
      block(x,.353,-82.317,6.725,.639,.148,0xaf8266,mat.granite);
      for(const offset of [-3.64,3.64]){
        block(x+offset,4.904,-82.279,.063,9.793,.077,0x9c9288);
        for (const y of [1.018,2.791,4.186,7.25])block(x+offset,y,-82.25,.121,.054,.102,0x766e61);
      }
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
    for(const x of [35.88,38.25,40.58,43.19,45.24,52.84,55.01,57.64,59.97,62.26])
      shrub(x,-81.363+rand(-.116,.092),rand(.76,1.073));
    // Cream courtyard wall, tiled cap and bamboo opposite the windows.
    const garden= -67.545;
    block(49.035,1.026,garden,21.357,2.044,.228,0xe5dfd1,mat.facade,true);
    wall(49.035,garden,21.357,.283,-.02,2.173).pad=.15;
    block(49.035,2.082,garden,21.481,.143,.433,0x707366,mat.granite,true);
    for(let j=0;j<104;j++)
      put('pole',38.38+.207*j,2.154,garden,.153,.421,.153,0x5c6051,mat.base,[half,0,0],false);
    for(let i=0;i<10;i++)shrub(41.36+i*1.87,-68.014,rand(.77,.97),i<4);
    // Back the bamboo with a raised planting trough. No narrow walkable
    // seam should remain between the boundary wall and the canteen.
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
