import * as T from 'three';
import { half, PI, surface, seededLayout, rand } from '../engine/kit.js';

let floorFinish, tile, opening, lamp, exit;

// Restrict these finishes to the double-loaded inner passage in Cheng.
// Nothing in the open galleries or the ground-floor arcade is resurfaced.
function terrazzo() {
  if (floorFinish) return floorFinish;
  const map=seededLayout(11084,()=>surface(768,352,(g,w,h)=>{
    g.fillStyle='#d7ccb2';g.fillRect(0,0,w,h);
    for(const z of [0,h-12]){
      g.fillStyle='#7a827c';g.fillRect(0,z,w,12);
    }
    g.fillStyle='#b6745e';g.fillRect(0,75,w,h-150);
    for(let i=0;i<15263;i++){
      g.fillStyle=['#f1e2c747','#fffbed3d','#473f3626','#7c685039'][i%4];
      g.fillRect(rand(0,w),rand(0,h),rand(.4,2.3),rand(.5,2.1));
    }
    // The light bands go across the polished floor at the open doors.
    for(const c of [117,650]){
      const gloss=g.createLinearGradient(c-103,0,c+103,0);
      gloss.addColorStop(0,'#fffff100');gloss.addColorStop(.52,'#fffcec32');gloss.addColorStop(1,'#fffff100');
      g.fillStyle=gloss;g.fillRect(c-103,0,206,h);
    }
  }));
  map.anisotropy=4;
  floorFinish=new T.MeshPhongMaterial({map,shininess:24,specular:0x544e44,emissiveMap:map,emissive:0x686868});
  return floorFinish;
}
export function wallTile() {
  if(tile)return tile;
  const map=surface(256,256,(g,w,h)=>{
    g.fillStyle='#f6f6f1';g.fillRect(0,0,w,h);
    for(let i=0;i<=4;i++) {
      const a=i*w/4;
      g.fillStyle='#bbc0b8';g.fillRect(a-.5,0,1,w);g.fillRect(0,a-.5,w,1);
      g.fillStyle='#fdfefa';g.fillRect(a+.5,0,1,w);g.fillRect(0,a+.5,w,1);
    }
  },true);
  tile=new T.MeshLambertMaterial({map,emissive:0x515359});
  tile.onBeforeCompile=(shader)=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      vec3 panelPoint=(instanceMatrix*vec4(transformed,1.)).xyz;
      vec3 panelNormal=abs(mat3(instanceMatrix)*objectNormal);
      vMapUv=vec2(panelNormal.x>panelNormal.z ? panelPoint.z:panelPoint.x, panelPoint.y)/1.536;
      #include <project_vertex>
    `);
  };
  return tile;
}

export function doorTransom(k, door, edge, h, width) {
  const {box,mat}=k;
  const sage=0xb6bba8;
  const sill=2.447,top=Math.min(3.33,h-.26),rise=top-sill;
  const put=(x,y,z,w,b,d,c,m=mat.base)=>box(x,y,edge+z,w,b,d,c,m,false);
  // Pale casement with the small rectangular top lights seen over each door.
  opening ??= new T.MeshLambertMaterial({color:0xb8cace,emissive:0x233642,transparent:true,
    opacity:.39,depthWrite:false,side:T.DoubleSide});
  put(door,(h+top)*.5,0,width,h-top,.184,0xf4f1ea,wallTile());
  k.put('plane',door,(sill+top)/2,edge,width,rise,1,0xd7ecdd,opening,0,false,false);
  for(let i=0;i<=5;i++)
    put(door+(i/5-.5)*width,(sill+top)/2,0,i===0||i===5?.071:.032,rise,.152,sage);
  for(let i=1;i<=3;i++)
    put(door,sill+rise*i/3,0,width,.029,.158,sage);
  for(const s of [-1,1]){
    put(door+s*(width/2+.083),1.907,.123,.086,3.734,.116,0xf5f4ed,wallTile());
    put(door+s*(width/2+.086),.072,.117,.093,.142,.151,0x757d72);
  }
}
export function schoolDisplay(k,mid,edge) {
  const {box,mat}=k;
  const tile=wallTile();
  const x=-.677, span=mid-1.476;
  const piece=(x,y,z,w,h,d,c,m=mat.base)=>box(x,y,edge+z,w,h,d,c,m,false);
  // The shallow glass-fronted notice case leaves a clear pier for the class sign.
  piece(0,1.161,.054,mid,2.322,.11,0xfbfaf7,tile);
  piece(0,3.312,.068,mid,1.028,.114,0xf7f6ee,tile);
  piece(0,.071,.133,mid,.142,.056,0x797c76);
  piece(x,1.537,.138,span-.201,1.137,.063,0x979f9c);
  piece(x,1.537,.173,span-.301,1.04,.024,0xe2e5dc);
  piece(x,.977,.177,span-.163,.039,.074,0x858c8b);
  for(const sign of [-1,1]) {
    piece(x+sign*(span/2-.136),1.541,.171,.025,1.035,.032,0xb9c3ba);
    piece(x+sign*(span/2-.381),2.019,.192,.039,.042,.018,sign>0?0x537492:0xa45d43);
  }
}
export function innerPassage(k,width,y,z,span,h){
  const {box,put,board,mat,local}=k;
  lamp??=new T.MeshBasicMaterial({color:0xfffce9});
  exit??=new T.MeshBasicMaterial({map:surface(180,58,(g,w,h)=>{
    g.fillStyle='#147561';g.fillRect(0,0,w,h);
    g.strokeStyle='#effcdd';g.strokeRect(2,2,w-4,h-4);g.fillStyle='#eeffdc';
    g.font='bold 31px "PingFang SC",sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText('安全出口',90,31,143);
  })});
  local(0,y,z,0,()=>{
    const piece=(x,y,z,w,h,d,c,m=mat.base)=>box(x,y,z,w,h,d,c,m,false);
    const n=Math.round(width/8.4);
    const unit=width/n;
    for(let i=0;i<n;i++){
      const x=unit*(i+.5)-width/2;
      board(x,.023,0,unit+.001,span+.008,terrazzo(),[-half,0,0]);
    }
    piece(0,h-.254,0,width,.056,span+.024,0xf8f7ef);
    const edge=span/2;
    for(const side of [-1,1]){
      const z=side*(edge-.415);
      piece(0,h-.587,z,width,.125,.256,0xbcbeb7);
      piece(0,h-.653,z,width,.026,.278,0xebede7);
      for(let j=0;j<2;j++)
        piece(0,h-.541,z-side*(.199+.058*j),width,.034,.038,j?0xd9d9c9:0xf2efd9);
      for(let j=-15;j<=15;j++){
        const x=j*2.41;
        piece(x,h-.694,z+side*.103,.043,.037,.608,0x82877e);
        piece(x,h-.472,z-side*.151,.017,.446,.017,0x71756b);
        if(j%3===0)piece(x,h-.601,z,.071,.157,.298,0x90958d);
      }
    }
    for(let j=-8;j<=8;j++){
      const x=j*4.2;
      piece(x,h-.384,0,.257,.248,span-.012,0xeeece5);
      put('cyl',x+1.98,h-.333,0,.323,.058,.323,0xb6b5aa,mat.base,0,false);
      put('cyl',x+1.98,h-.371,0,.281,.041,.281,0xfffaed,lamp,0,false);
    }
    // The exit headers just span the corridor. They do not narrow either
    // stair landing or alter the walkable threshold.
    for(const s of [-1,1])local(s*17.766,0,0,-s*half,()=>{
      piece(0,h-.655,0,span,1.31,.217,0xfbfaf3,wallTile());
      piece(0,h-1.281,.055,span,.089,.273,0xc4c5ae);
      piece(0,h-1.506,0,span-.02,.344,.076,0xb5b79d);
      piece(0,h-1.695,0,span,.048,.147,0x828a76);
      piece(0,h-1.46,0,.052,.428,.157,0x8a907c);
      piece(0,h-.827,.123,.54,.221,.07,0x666d60);
      board(0,h-.828,.161,.498,.171,exit);
      board(0,h-.828,-.119,.498,.171,exit,PI);
      k.wall(0,0,span,.099,h-1.714,h).pad=.072;
    });
  });
}
