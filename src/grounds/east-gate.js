import { CylinderGeometry } from 'three';
import { eastGarden } from './east-garden.js';
import { PI, half, rand, pick, seededLayout, surface, paintMat, labelTexture } from '../engine/kit.js';

// The school plans locate the two buildings. The end of the lane, small
// white room and blue shed are interpreted from both directions of view.
// This gate closes the model at the campus edge. It is not a street route.
export const EAST = Object.freeze({
  x:65.68, z:-78.3, halfSpan:2.1,
  landmark:[49.95,-75.01,1.486,.042,.01],
  portrait:[47.67,-76.52,1.656,.02,.012],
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
      // End the approach at the outside kerb. The former flat backdrop
      // extended over both lanes of the street when viewed from above.
      const run=5.06, drop=1.409;
      block(0,-.704,-.548,13.48,1.414,1.094,0xaaa494,mat.granite);
      put('box',0,-.753,-1.095-run/2,13.48,.089,Math.hypot(run,drop),
        0xbcb5a6,mat.paving,[-Math.atan2(drop,run),0,0],false);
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
    const x0=34.48,x1=65.65,z0=-82.49,z1=-68.73;
    const paving=paintMat(surface(648,352,(g,w,h)=>{
      g.fillStyle='#938f84';g.fillRect(0,0,w,h);
      for (let i=0;i<8;i++) for (let j=-1;j<6;j++){
        const x=(j+(i%2)*.5)*108,y=i*44;
        g.fillStyle=pick(['#c3bfb3','#d2cec4','#c7c3b9','#c9c4bb','#d0cdc1']);
        g.fillRect(x+.69,y+.75,106.46,42.42);
        g.fillStyle='#f7f4eb99';g.fillRect(x+1,y+1,106,1.03);
      }
      for(let i=0;i<7182;i++){
        g.fillStyle=i%2?'#69634c1c':'#fffff544';
        g.fillRect(rand(0,w),rand(0,h),rand(.5,1.52),rand(.5,1.53));
      }
    },true));
    paving.map.repeat.set(6,4.5);
    board((x0+x1)/2,.012,(z0+z1)/2,x1-x0,z1-z0,paving,[-half,0,0]);
    k.shapes.eastPot=new CylinderGeometry(.319,.218,1,14);
    function shrub(x,z,r){
      const h=.461*r;
      put('eastPot',x,.012+h/2,z,r,h,r,0xa96949,mat.base,0,true);
      put('cyl',x,h+.003,z,.69*r,.073*r,.69*r,0xc58461,mat.base,0,false);
      put('cyl',x,h+.042,z,.592*r,.027,.592*r,0x5a4935,mat.base,0,false);
      block(x,h+.217,z,.067,.393,.064,0x654d37);
      plants.bush(x,h+.097,z,.565*r,0x54783d);
      for(let i=0;i<3;i++){
        const a=2*PI*i/3+rand(-.12,.15);
        put('plane',x+.382*r*Math.cos(a),h+.305*r,z+.382*r*Math.sin(a),.803*r,.689*r,1,
          pick([0x7ca246,0x659943,0x80ab52]),mat.foliage,[rand(-.194,.291),half-a,rand(-.292,.234),'YXZ'],false);
      }
      contact(x,z,r*1.417,r*1.44,.026);
      wall(x,z,.779*r,.773*r,0,h+.827*r).pad=.19;
    }
    for(const x of [36.23,38.87,40.65,43.46,45.08,52.99,55.12,57.638,59.414,61.423])
      shrub(x,-81.633+rand(-.106,.132),rand(.735,.993));
    eastGarden(k,plants,shrub);
  });
}
