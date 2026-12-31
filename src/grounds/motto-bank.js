import * as T from 'three';
import { paintMat, surface, seededLayout, rand } from '../engine/kit.js';

// Along the outside of the south bend. The gate, its steps and the
// track keep their own grades in both periods.
export const bend = {x:-30, z:41, r:25.7, a:.344, b:1.179};
export function faceOfBend(t,r=bend.r) {
  const angle=bend.a+(bend.b-bend.a)*t;
  return [bend.x+r*Math.sin(angle),bend.z+r*Math.cos(angle),angle];
}

function inscription(){
  return seededLayout(1927,()=>paintMat(surface(3040,196,(g,w,h)=>{
    g.fillStyle='#978e7e';g.fillRect(0,0,w,h);
    g.fillStyle='#dcd6c8';g.fillRect(0,2,w,h-4);
    g.fillStyle='#655d53';g.fillRect(0,12,w,h-24);
    const panels=['事大做','路遠行','友好交','書好讀'];
    const interval=(w-144)/4;
    g.textAlign='center';g.textBaseline='middle';
    g.font='600 121px "Kaiti SC",STKaiti,"Songti SC","PingFang SC",serif';
    for(let p=0;p<4;p++){
      const start=72+p*interval,span=interval-29,x=start+14;
      const v=g.createLinearGradient(0,0,0,h);
      v.addColorStop(0,'#bcb4a6');v.addColorStop(.17,'#e1d8c6');v.addColorStop(1,'#cfc5af');
      g.fillStyle=v;g.fillRect(x,15,span,h-30);
      g.strokeStyle='#f5ecd7';g.lineWidth=2;g.strokeRect(x+3,18,span-6,h-36);
      const chars=panels[p];
      for(let j=0;j<3;j++){
        const cx=x+span*(j+.5)/3;
        for(const [dx,dy,ink] of [[4,7,'#73695b'],[1,3,'#514b42'],[-2,-3,'#fff7df'],[0,0,'#9d9281']]){
          g.fillStyle=ink;g.fillText(chars[j],cx+dx,h*.521+dy,149);
        }
      }
    }
    for(let i=0;i<12000;i++){
      g.fillStyle=i%2?'#42393329':'#fffff64a';
      g.fillRect(rand(0,w),rand(0,h),rand(.5,2.1),rand(.45,1.9));
    }
  })));
}
export function slopingMotto(k) {
  const {box, mat, put, wall}=k;
  k.detailLayer('mottoBank',()=>{
    // Paving follows the curve on the approach. Only the outside corner
    // is paved; the original full running lanes stay uncovered.
    const apron = new T.Shape();
    apron.moveTo(25,0);
    apron.lineTo(25,-25);
    apron.lineTo(0,-25);
    for(let i=0;i<=64;i++){
      const t=Math.PI*i/128;
      apron.lineTo(25*Math.sin(t),-25*Math.cos(t));
    }
    apron.closePath();
    k.shapes.mottoApron=new T.ShapeGeometry(apron).rotateX(-Math.PI/2);
    put('mottoApron',bend.x,.051,bend.z,1,1,1,0xd2c4ab,mat.paving,0,false);
    const band=(id,profile,col,material)=>{
      k.shapes[id]=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48,bend.a,bend.b-bend.a);
      put(id,bend.x,0,bend.z,1,1,1,col,material,0,false);
    };
    band('mottoStone',[[26.18,-.04],[26.18,.235],[25.24,1.27],[24.936,1.27],[24.936,-.04]],0xaea899,mat.granite);
    band('mottoFooting',[[26.23,.12],[26.23,.258],[26.18,.302],[26.09,.302]],0x8b897f,mat.granite);
    band('mottoCap',[[25.292,1.23],[25.292,1.317],[24.889,1.317],[24.889,1.222]],0xd6d1c4,mat.granite);
    // Text runs from the viewer's right to left as on the carved stone.
    band('mottoInscription',[[26.174,.295],[25.298,1.256]],0xffffff,inscription());
    const count=34;
    for(let j=0;j<count;j++){
      const [x,z,yaw]=faceOfBend((j+.5)/count);
      k.local(x,0,z,yaw,()=>wall(0,.018,.652,1.545,-.08,1.329).pad=.227);
    }
    for(const t of [0,1]){
      const [x,z,yaw]=faceOfBend(t);
      k.local(x,0,z,yaw,()=>{
        for(let i=0;i<10;i++){
          const y=(i+.5)*.13;
          const d=1.348-.094*i;
          box(0,y,-.798+d/2,.099,.141,d,0xa59e93,mat.granite,false);
        }
        put('box',0,.774,.043,.148,1.407,.093,0xd8d0bd,mat.granite,[-.74,0,0],false);
      });
    }
    for(let j=0;j<68;j++){
      const [x,z,yaw]=faceOfBend((j+.5)/68,26.379);
      k.local(x,0,z,yaw,()=>{
        put('pole',0,.113,0,.251,.229,.25,0x95462e,mat.base,0,false);
        put('pole',0,.215,0,.273,.051,.271,0x9e553a,mat.base,0,false);
        put('ball2',0,.263,0,.158,.106,.153,0x445827,mat.base,0,false);
        for(let i=0;i<3;i++){
          const a=i*2.094+j*.51;
          put('ball2',.079*Math.sin(a),.337+.021*Math.cos(a*3),.078*Math.cos(a),.082,.081,.081,
            [0xc62623,0x992524,0xd74333,0x92231c][(j+2*i)%4],mat.base,0,false);
        }
      });
    }
  });
}
