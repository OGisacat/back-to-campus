import { DoubleSide, MeshBasicMaterial } from 'three';
import { night, paintMat, surface } from '../engine/kit.js';

// The court side of Cheng's middle wing faces east. In this local frame
// the positive horizontal direction points north, towards stair 2.
const ivory = 0xefe9d9, frame = 0xf0efe8, stone = 0xa0a6a9;
const rail = 0x57544c;

// One continuous screen across the four lights. A repeating, mipmapped
// pattern avoids a field of subpixel metal rods over the window.
function wireScreen(width, height) {
  const texture = surface(96, 96, (g, w, h) => {
    g.lineCap = 'square';
    g.beginPath();
    for (const dx of [-1,0,1]) {
      g.moveTo(w*dx, 0); g.lineTo(w*(dx+1), h);
      g.moveTo(w*dx, h); g.lineTo(w*(dx+1), 0);
    }
    g.lineWidth = 4.78;
    g.strokeStyle = '#373c36cb';
    g.stroke();
    g.lineWidth = 1.75;
    g.strokeStyle = '#c9c6b777';
    g.stroke();
  }, true);
  texture.repeat.set(Math.round(width/.087), Math.round(height/.102));
  const material = paintMat(texture, { transparent:true, depthWrite:false, side:DoubleSide });
  material.forceSinglePass = true;
  return material;
}

// Reflect the existing sky only on the outer face. Looking out from
// the landing still shows the real court, including its people and trees.
function landingGlass(sky) {
  const m = new MeshBasicMaterial({ map:sky, transparent:true, depthWrite:false });
  m.onBeforeCompile = shader => {
    shader.uniforms.dusk = night;
    shader.vertexShader = 'varying vec3 glassPosition;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      'glassPosition=(instanceMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>',
    );
    shader.fragmentShader = 'varying vec3 glassPosition;uniform float dusk;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `
        vec3 sight=normalize(glassPosition-cameraPosition);
        vec3 reflection=reflect(sight,vec3(1.,0.,0.));
        vec2 skyUV=vec2(atan(reflection.x,reflection.z)*.15915+.574,
          .5+abs(asin(clamp(reflection.y,-.99,.99)))*.31831);
        vec3 skyColour=texture2D(map,skyUV).rgb;
        float skyAmount=smoothstep(-.15,.115,reflection.y);
        vec3 reflected=mix(vec3(.065,.09,.077),skyColour,skyAmount);
        float fresnel=pow(1.-abs(sight.x),2.);
        diffuseColor.rgb=mix(vec3(.198,.257,.253),reflected,.81)*mix(1.,.19,dusk);
        diffuseColor.a=(.285+.41*fresnel)*mix(1.,.61,dusk);
      `);
  };
  m.customProgramCacheKey = () => 'cheng-landing-glass';
  return m;
}

// The halfway landing meets the window instead of terminating against a
// solid wall. Keep the guard behind the glass and the full turning width.
export function courtLanding(k, width, length, rise) {
  const { box, mat } = k;
  const z = -length+.108;
  box(0,rise-.112,z-.205,width-.015,.217,.231,0xc9c3b5,mat.granite,false);
  for (const y of [.093,.95])
    box(0,rise+y,z,width,.052,.055,rail,mat.base,false);
  const rods = Math.round(width/.149);
  for (let i=1;i<rods;i++)
    box((i/rods-.5)*width,rise+.52,z,.021,.854,.025,rail,mat.base,false);
}

export function chengCourt(k, { cores, width, bays, step, arcades, elevation }) {
  const { box, mat, put, wall, local, pole } = k;
  const stairs=cores.map(({ x,width })=>({ u:-x, half:width/2 })).sort((a,b)=>a.u-b.u);
  const left=stairs[0].u+stairs[0].half+.34;
  const right=stairs[1].u-stairs[1].half-.34;
  const end=25.41, passage=3.18;
  const count=8, span=right-left, pitch=span/count;
  const sill=.89, head=step-.483;
  const glass=landingGlass(mat.glass.map);
  const screen=wireScreen(2*stairs[0].half-.084,head-sill);
  const slim=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,mat.base,false);

  function stairWindow({u,half}, y, tint, finish) {
    const side=Math.sign(u), w=2*half, low=y+sill, high=y+(y ? step-.73 : head);
    const centre=(high+low)/2, height=high-low;
    // The bottom of the sash, the central transom and the narrow
    // fanlights line up with the return flight seen through the screen.
    box(u,y+sill/2,0,w,sill,.342,tint,finish);
    box(u,(y+step+high)/2,0,w,y+step-high,.336,tint,finish);
    if (!y) {
      const ledge=w+.575;
      box(u+side*.2035,low-.034,.046,ledge,.104,.502,ivory,mat.granite,false);
    }
    box(u,low+.014,-.148,w-.116,.044,.212,0xd3cdc2,mat.granite,false);
    for (const s of [-1,1]) {
      box(u+s*(half+.164),y+step/2,-.009,.332,step,.438,tint,finish);
      slim(u+s*(half-.065),centre,.023,.134,height,.162,frame);
    }
    slim(u,low+.045,.014,w,.072,.136,frame);
    slim(u,high-.045,.014,w,.072,.136,frame);
    for (let j=-1;j<=1;j++)
      slim(u+j*w/4,centre,.033,j===0?.098:.074,height,.119,frame);
    slim(u,y+2.389,.046,w,.079,.142,frame);
    if (y) slim(u,low+.363,.042,w,.056,.132,frame);
    put('plane',u,centre,-.052,w-.11,height-.068,1,0xffffff,glass,0,false,false);
    if (!y) {
      put('plane',u,centre,-.099,w-.108,height-.048,1,0xffffff,screen,0,false);
      for (const s of [-1,1]) slim(u+s*(half-.024),centre,.121,.033,height,.033,rail);
    }
    // Include the two projecting jambs, even at the recessed corners.
    wall(u,-.009,w+.664,.438,y,y+step).pad=.174;

    // Narrow end return, recessed relative to the stair. The north
    // corner has a smaller window; the south corner has a downpipe.
    const limit=Math.abs(u)+half+.33, depth=end-limit, mid=side*(end-depth/2);
    const z=side<0 ? -.62 : -.279;
    box(mid,y+step/2,z,depth,step,.30,tint,finish);
    wall(mid,z,depth,.30,y,y+step).pad=.158;
    box(side*limit,y+step/2,z/2,.187,step,-z+.21,tint,finish);
    if (y) {
      for(const h of [y+.026,y+sill-.067])
        box(side*(limit+.035),h,z*.5,.194,.128,-z+.559,ivory,mat.facade,false);
    } else {
      // At ground level the sill turns the corner, without a loose
      // section of the upper belt course projecting at ankle height.
      box(side*(limit-.009),low-.034,z*.5,.194,.104,-z+.534,ivory,mat.granite,false);
    }
    if (side<0) {
      pole(mid-.585,y+step/2,z+.233,.053,step,0x928f85);
      slim(mid-.585,y+1.15,z+.213,.155,.06,.175,rail);
    } else {
      slim(mid,y+1.977,z+.182,1.448,1.979,.099,frame);
      put('plane',mid,y+1.977,z+.252,1.326,1.856,1,0xd5e0e8,mat.sash,0,false);
      slim(mid,y+1.977,z+.28,.044,1.898,.063,frame);
      slim(mid,y+2.386,z+.281,1.396,.055,.065,frame);
      if (!y) {
        for(let j=-3;j<=3;j++) slim(mid+.197*j,1.967,z+.342,.026,1.874,.038,frame);
        for(let j=0;j<5;j++) slim(mid,1.116+.432*j,z+.369,1.374,.027,.045,frame);
      }
    }
  }

  function ground() {
    // Retain the passages under the north and south wings. Only the
    // eight bays between the two screened stairs open into the court.
    arcades(width,bays,null,[-end,end]);
    const piers=[];
    for (let j=0;j<=count;j++) {
      const x=left+j*pitch;
      box(x,1.81,0,.603,3.62,.618,stone,mat.gray);
      piers.push(wall(x,0,.609,.618,0,step));
      if(j<count) put('arch',x+pitch/2,2.434,-.24,pitch-.539,1.235,1.552,stone,mat.gray);
    }
    for(const stair of stairs)stairWindow(stair,0,stone,mat.gray);
    return piers;
  }
  function floor(y,tint,finish) {
    local((left+right)/2,0,0,0,()=>elevation(span,0,y,step,count,tint,finish,{court:true}));
    for (const stair of stairs) stairWindow(stair,y,tint,finish);
    // Continue the pale horizontal bands past the landings.
    const extent=right-left+2*(stairs[0].half+stairs[1].half)+1.38;
    box(0,y+.027,.197,extent,.147,.293,ivory,mat.facade,false);
    box(0,y+sill-.066,.206,extent,.117,.381,ivory,mat.facade,false);
    for (let i=0; i<=count; i++) {
      const x=left+pitch*i;
      box(x,y+step/2,.144,.587,step-.09,.183,tint,finish);
    }
    for (const side of [-1,1]) {
      const start=end+passage, outer=width/2-start;
      local(side*(start+outer/2),0,0,0,()=>elevation(outer,0,y,step,2,tint,finish,{plain:true}));
    }
  }
  return {ground,floor};
}
