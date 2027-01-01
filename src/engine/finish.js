import { constrained, recovering } from './viewport.mjs';
// Diffuse surfaces: public-domain, measured photographs. Convert each map back to
// a neutral luminance texture so the scene palette can be set in daylight.
import * as T from 'three';
import { GATE } from '../grounds/south-grade.mjs';
export const textures = {};
export const entranceLights = {value:0};
// The online build fetches a content-addressed pack concurrently with the
// engine. Standalone exports and scene tools retain the original embedded maps.
const embedded = typeof __PACKED_CAMPUS__ === 'undefined' || !__PACKED_CAMPUS__;
const sources = typeof __PACKED_CAMPUS__ !== 'undefined' && __PACKED_CAMPUS__ ? null : require('../../assets/textures/surfaces.json');
async function loadMaps() {
  if (embedded) return { entries: Object.entries(sources), prepared: false };
  const packet = await window.campusBoot.maps;
  window.campusBoot.maps = null;
  if (!packet) throw new Error('Missing surface pack');
  const { file, entries, prepared } = packet;
  let offset = 0;
  return {
    prepared,
    entries: entries.map(([key, length]) => {
      const image = file.slice(offset, offset + length, 'image/webp');
      offset += length;
      return [key, URL.createObjectURL(image)];
    }),
  };
}
export async function loadFinishes() {
  const { entries, prepared } = await loadMaps();
  const skyLimit = recovering ? 896 : constrained ? 1280 : 2048;
  async function decode([name, url]) {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } finally {
      if (!embedded) URL.revokeObjectURL(url);
    }
    let data = image;
    if (name === 'sky' && image.width > skyLimit && (constrained || matchMedia('(pointer:coarse)').matches)) {
      data = document.createElement('canvas');
      data.width = skyLimit;
      data.height = Math.round(image.height * data.width / image.width);
      const sky = data.getContext('2d');
      sky.imageSmoothingQuality = 'high';
      sky.drawImage(image, 0, 0, data.width, data.height);
    } else if (!prepared && name !== 'sky') {
      data = document.createElement('canvas');
      data.width = image.width;
      data.height = image.height;
      const c = data.getContext('2d',{willReadFrequently:true});
      c.drawImage(image, 0, 0);
      const out = c.getImageData(0, 0, data.width, data.height),
        px = out.data;
      let sum = 0;
      for (let i = 0; i < px.length; i += 4) sum += px[i] * 0.31 + px[i + 1] * 0.57 + px[i + 2] * 0.12;
      const mean = (sum * 4) / px.length;
      const amp =
        { gray: 0.9, plaster: 1.04, pave: 1.42, bark: 1.55, sport: 2.25, street: 1.25, tile: 1.48, grit: 1.33 }[
          name
        ] || 1;
      for (let j = 0; j < px.length; j += 4) {
        const v = (px[j] * 0.31 + px[j + 1] * 0.57 + px[j + 2] * 0.12 - mean) * amp;
        px[j] = px[j + 1] = px[j + 2] = (name === 'bark' ? 174 : 217) + v;
      }
      c.putImageData(out, 0, 0);
    }
    const tex = new T.Texture(data);
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = name === 'sky' ? T.ClampToEdgeWrapping : T.RepeatWrapping;
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = name === 'sky' ? 1 : recovering ? 2 : constrained ? 4 : 6;
    tex.needsUpdate = true;
    textures[name] = tex;
  }
  if (!constrained) return Promise.all(entries.map(decode));
  // Submit only two decoded bitmaps at a time. Revoke even the URLs in
  // batches that have not started if one of the decodes fails.
  try {
    for (let i=0; i<entries.length; i+=2) await Promise.all(entries.slice(i,i+2).map(decode));
  } catch (error) {
    if (!embedded) for (const [,url] of entries) URL.revokeObjectURL(url);
    throw error;
  }
}
export function masonry(name, scale, weight = 0.75) {
  const m = new T.MeshLambertMaterial({ map: textures[name] });
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 wallP;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
    wallP=(instanceMatrix*vec4(transformed,1.)).xyz;
    vec3 n=abs(normalize(mat3(instanceMatrix)*objectNormal));
    vMapUv=vec2(n.x>.64?wallP.z:wallP.x,n.y>.64?wallP.z:wallP.y)/${scale.toFixed(4)};
    #include <project_vertex>`,
      );
    s.fragmentShader =
      'varying vec3 wallP;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    float albedo=texture2D(map,vMapUv).r;
    float layer=texture2D(map,vMapUv*.274+vec2(.175,.224)).r;
    float tone=clamp((albedo*.86+layer*.14)*1.438,.25,1.46);
    float stain=1.-.137*exp(-abs(wallP.y)*3.8);
    diffuseColor.rgb*=mix(1.0,tone,${weight.toFixed(3)})*stain;
   `,
      );
    // Reuse the existing facade and paving shaders for warm spill from
    // the portico fixtures. No additional lights, shadow maps or passes.
    if (name === 'gray' || name === 'pave') {
      s.uniforms.entranceLights = entranceLights;
      s.fragmentShader = 'uniform float entranceLights;\n' + s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        if (entranceLights > 0. && abs(wallP.x)<9.12 && wallP.z>74.9 && wallP.z<${(95.42 + GATE.signExtension).toFixed(2)}) {
          float x=abs(wallP.x);
          float between=abs(mod(wallP.z-77.29+2.3175,4.635)-2.3175);
          float edge=1.-smoothstep(7.2,9.1,x);
          float wash=0.;
          if(wallP.y>9.9 && wallP.y<15.85 && wallP.z>${(94.57 + GATE.signExtension).toFixed(2)}){
            float ledge=abs(wallP.y-11.6);
            wash=(.48+.08*cos(1.54*wallP.x))*exp(-.082*ledge*ledge);
          }else if(wallP.y>0.7 && wallP.y<=9.9){
            vec3 delta=vec3(x-3.89,wallP.y-8.7,between);
            wash=.68/(1.+dot(delta,delta)*.104);
            vec2 pool=vec2(x-3.89,between);
            wash+=.19*exp(-.126*dot(pool,pool))*(1.-smoothstep(1.8,3.5,wallP.y));
          }
          outgoingLight+=vec3(1.,.711,.432)*diffuseColor.rgb*wash*edge*entranceLights;
        }
        #include <opaque_fragment>`
      );
    }
  };
  m.customProgramCacheKey = () => name + scale + '-' + weight;
  return m;
}
export function glazing(night) {
  const m = new T.MeshLambertMaterial({ map: textures.sky });
  m.onBeforeCompile = (s) => {
    s.uniforms.twilight = night;
    s.vertexShader =
      'varying vec3 pane;varying vec3 center;varying vec2 part;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
    center=instanceMatrix[3].xyz;
    pane=(instanceMatrix*vec4(transformed,1.)).xyz;
    part=uv;
    #include <project_vertex>
  `,
      );
    s.fragmentShader =
      'varying vec3 pane;varying vec3 center;varying vec2 part;uniform float twilight;\n' +
      s.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <opaque_fragment>',
        `
    vec3 ref=reflect(normalize(pane-cameraPosition),inverseTransformDirection(normal,viewMatrix));
    float incident=abs(dot(normal,normalize(vViewPosition)));
    float a=fract(sin(dot(floor(center.xyz*20.),vec3(3.142,3.446,17.17)))*18972.2);
    float b=fract(sin(dot(floor(center.xyz*4.),vec3(8.46,33.27,41.43)))*12963.);
    float r=asin(clamp(ref.y,-.99,.99))*.3183;
    vec2 tex=vec2(atan(ref.x,ref.z)*.15915+.574+(a-.5)*.003, .5+abs(r));
    vec3 env=texture2D(map,tex).rgb;
    float tree=1.-smoothstep(-.27,.07,r);
    env=mix(env,vec3(.065,.095,.047),tree);
    float curtain=smoothstep(.48,.49,b)*(.46+.54*smoothstep(.18,.43,a));
    float fold=sin(part.x*36.49+1.2*sin(part.x*19.+a*8.)+a*13.)*.034;
    vec3 room=mix(vec3(.022,.029,.032),vec3(.217,.31,.438)+fold,curtain);
    room=mix(room,vec3(.048,.054,.054),smoothstep(.67,.683,part.y)*(.6-curtain*.52));
    if(a>.88)room*=.16;
    float glaze=.105+.35*pow(1.-incident,2.)+.14*step(.45,a);
    vec3 glazed=mix(room,env,glaze)*diffuseColor.rgb;
    float shadow=clamp(outgoingLight.g/(diffuseColor.g+.001),.04,1.);
    glazed*=.47+.55*shadow;
    glazed=mix(glazed*.51,glazed,smoothstep(.0,.048,min(min(part.y,1.-part.y),min(part.x,1.-part.x))));
    float on=step(.58,fract(sin(dot(floor(center/vec3(4.,2.,4.)),vec3(9.7,28.2,49.21)))*12658.));
    outgoingLight=mix(glazed,mix(glazed*.42,vec3(1.,.516,.196)*(.595+curtain*.48+fold),on),twilight);
    #include <opaque_fragment>`,
      );
  };
  return m;
}
