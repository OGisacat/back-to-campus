import * as T from 'three';
import { textures } from '../engine/finish.js';
import { night } from '../engine/kit.js';
// Single-sided exterior panes. Inside a real room, the exterior is visible
// through the opening. At courtyard distance, the curtain, frame reflections
// and classroom lights are shaded in the space behind the glass.
export function sashMaterial() {
  const m = new T.MeshLambertMaterial({ map: textures.sky });
  m.onBeforeCompile = (s) => {
    s.uniforms.dusk = night;
    s.vertexShader =
      'varying vec2 within;varying vec3 midPt;varying vec3 worldPt;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
     within=uv; midPt=instanceMatrix[3].xyz;
     worldPt=(instanceMatrix*vec4(position,1.)).xyz;
     #include <project_vertex>
   `,
      );
    s.fragmentShader =
      'varying vec2 within;varying vec3 midPt;varying vec3 worldPt;uniform float dusk;\n' +
      s.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <opaque_fragment>',
        `
   vec3 nrm=inverseTransformDirection(normal,viewMatrix);
   vec3 eye=normalize(worldPt-cameraPosition);
   float incidence=abs(dot(nrm,eye));
   vec3 refl=reflect(eye,nrm);
   vec3 seed=floor(midPt*2.+.01);
   vec3 rng=fract(sin(vec3(dot(seed,vec3(1.473,15.79,3.9)),dot(seed,vec3(33.43,.113,11.1)),dot(seed,vec3(21.89,2.66,6.211))))*13431.45);
   vec2 u=within;
   float side=dot(eye,vec3(nrm.z,0.,-nrm.x));
   vec2 deep=u+vec2(.078*side,.097*eye.y);
   float gap=.13+.48*rng.x;
   float l=clamp(.59-gap+.28*(rng.z-.5),.017,.64),r=clamp(.41+gap+.26*(rng.y-.5),.23,.99);
   if(rng.x>.75){l=.54;r=.49;}
   if(rng.y>.87){l=.02;r=.955;}
   float ripple=sin(deep.x*53.+rng.x*6.2+deep.y*1.38)*.009+sin(deep.x*134.)*.004;
   float fabric=1.-smoothstep(-.007,.006,min(deep.x-l,r-deep.x)+ripple);
   float folds=.77+.21*cos((deep.x+ripple*.28)*82.+rng.x*21.64)+.056*sin(189.*deep.x+rng.x*17.);
   vec3 pleat=mix(vec3(.063,.133,.231),vec3(.239,.379,.511),rng.y)*folds;
   vec3 room=mix(vec3(.012,.022,.021),vec3(.072,.103,.117),rng.z)*(.611+.53*deep.y);
   float line=abs(fract(deep.x*1.24+.621)-.5);
   float lum=(1.-smoothstep(.01,.025,abs(deep.y-.723-.12*rng.z)))*(1.-smoothstep(.27,.3,line));
   room+=vec3(.32,.317,.28)*lum*step(.535,rng.x);
   vec3 under=mix(room,pleat,fabric);
   float louver=step(.62,rng.z)*step(u.y,.66);
   float opened=louver*step(.47,u.x);
   vec2 tex=vec2(atan(refl.x,refl.z)*.15915+.574, .5+asin(clamp(refl.y,-.99,.99))*.31831);
   vec3 env=texture2D(map,vec2(tex.x,.5+abs(tex.y-.5))).rgb;
   float branch=smoothstep(.498,.562,tex.y+.017*sin(tex.x*461.));
   env=mix(vec3(.063,.109,.048)*(.6+.75*rng.x),env,branch);
   float reflection=clamp(.095+pow(1.-incidence,2.)*.35+.041*rng.z,.04,.48)*(1.-.87*opened);
   vec3 finalPane=mix(under,env,reflection);
   float perimeter=min(min(1.-u.y,u.y),min(1.-u.x,u.x));
   float occlusion=mix(.42,1.,smoothstep(0.,.102,perimeter))*(.925+.075*(1.-smoothstep(.55,.72,u.y)));
   float sunlight=clamp(outgoingLight.g/(diffuseColor.g+.001),.18,1.);
   finalPane*=occlusion*(.72+.47*sunlight)*diffuseColor.rgb;
   float electric=step(.38,fract(sin(dot(floor(midPt/vec3(7.7,3.95,8.)),vec3(41.53,17.974,33.21)))*12658.));
   vec3 eve=mix(finalPane*.38, mix(vec3(.87,.52,.293),vec3(.427,.386,.358)*folds,fabric)*occlusion,electric);
   outgoingLight=mix(finalPane,eve,dusk);
   #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'school-exterior-7';
  return m;
}
export function pairedSashes(k, v, y, z, w, h, solid, finish, court = false) {
  const { box, put, mat } = k;
  const frame = 0xe1e3da;
  const sill = 0xede3cf;
  const split = w > 2.61;
  const clear = split ? 0.5 * (w - 0.17) : w;
  const offset = (w - clear) / 2;
  if (split) {
    box(v, y, z, 0.183, h, 0.305, solid, finish, false);
    box(v, y, z - 0.153, 0.177, h, 0.035, 0xeee7d7, mat.base, false);
  }
  for (const sign of split ? [-1, 1] : [1]) {
    const x = v + sign * offset;
    put('plane', x, y, z + 0.044, clear, h, 1, 0xf4f7f9, mat.sash, 0, false, true);
    // Projecting head, deep granite sill and thin aluminium frame.
    for (let s of [-1, 1])
      box(x + s * clear * 0.499, y, z + 0.088, 0.065, h + 0.067, 0.116, frame, mat.base, false);
    box(x, y + h * 0.49, z + 0.115, clear + 0.071, 0.107, 0.207, sill, mat.base, false);
    box(x, y - h * 0.491, z + 0.156, clear + 0.121, 0.113, 0.342, sill, mat.granite, false);
    box(x, y + h * 0.171, z + 0.079, clear, 0.051, 0.112, frame, mat.base, false);
    box(x, y + h * 0.335, z + 0.069, 0.041, h * 0.326, 0.091, frame, mat.base, false);
    box(x - 0.017, y - h * 0.158, z + 0.085, 0.066, h * 0.662, 0.093, frame, mat.base, false);
    if (court) {
      // The classroom windows facing the volleyball court have a
      // low white divider aligned with the stair window.
      box(x, y - h*.349, z+.088, clear, .051, .104, frame, mat.base, false);
      continue;
    }
    // Dark red inner bars like the open sash in the 01:22 film sequence.
    for (let j = 0; j < 3; j++) {
      const ht = y - h * 0.402 + j * 0.167;
      box(x, ht, z + 0.135, clear - 0.017, 0.027, 0.045, 0x73403b, mat.base, false);
    }
  }
}
