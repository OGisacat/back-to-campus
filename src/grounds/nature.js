import { constrained, recovering } from '../engine/viewport.mjs';
import { textures, entranceLights } from '../engine/finish.js';
import * as T from 'three';
import { surface, rand, pick, PI, half, TAU, paintMat, night } from '../engine/kit.js';
// A slow, spatially coherent movement limited to the tips of leafy branches.
export const breeze = { value: 0 };
function leaves() {
  const tex = surface(512, 512, (c) => {
    c.scale(2, 2);
    for (let i = 0; i < 155; i++) {
      let a = rand(0, TAU),
        r = Math.sqrt(rand()) * 110;
      let x = 128 + Math.cos(a) * r,
        y = 123 + Math.sin(a) * r * 0.92;
      const v = rand(0.6, 1.2);
      for (let n = 0; n < 16; n++) {
        let l = rand(2.64, 7.31);
        let shade = Math.floor(Math.min(255, (239 - y * 0.35) * v * rand(0.75, 1.49)));
        c.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')';
        c.beginPath();
        c.ellipse(x + rand(-12, 12), y + rand(-11, 11), l, rand(1.45, 3.51), a + rand(-1.4, 1.4), 0, TAU);
        c.fill();
      }
    }
  });
  const m = paintMat(tex, { alphaTest: 0.395, side: T.DoubleSide });
  m.shadowSide = T.DoubleSide;
  m.onBeforeCompile = (s) => {
    s.uniforms.windClock = breeze;
    s.vertexShader =
      'uniform float windClock;varying float canopyLight;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       vec3 center=instanceMatrix[3].xyz;
       float leafHeight=clamp((center.y-1.55)*.27,0.,1.);
       float phase=windClock*1.297+center.z*.248+center.x*.627;
       float bend=(.017*sin(phase)+.012*sin(phase*1.76+center.y*.34)) * leafHeight;
       transformed+=vec3(bend*1.12,bend*.16,bend*.61)*(.55+uv.y*.79);
       canopyLight=.85+.153*uv.y+.077*sin(center.x*2.4+center.z*4.92);
    `,
      );
    s.fragmentShader =
      'varying float canopyLight;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
       #include <color_fragment>
       diffuseColor.rgb*=canopyLight;
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
   #include <normal_fragment_maps>
   normal = normalize(normal*.29 + mat3(viewMatrix)*vec3(0.,.83,.0));
  `,
        );
  };
  return m;
}
export function plantKit(k) {
  const { box, ground, put, local, stick, mat, trees, pole, contact, wall } = k;
  const leaf = leaves();
  const foliageMass = surface(
    256,
    256,
    (c, w, h) => {
      c.fillStyle = '#bdc2bd';
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 3100; j++) {
        const x = Math.sin(j * 321.18) * 146 + 128,
          y = Math.cos(j * 11.741) * 150 + 129;
        // Retain midtones in the undergrowth. Nearly black specks
        // would twinkle through the leaves as the camera moved.
        const shade = 165 + Math.cos(j * 2.327) * 74;
        c.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')';
        c.beginPath();
        c.ellipse(x, y, 4.689, 2.368, j * 5.382, 0, TAU);
        c.fill();
      }
    },
    true,
  );
  const hedge = paintMat(foliageMass);
  k.shapes.hedgeRound = new T.IcosahedronGeometry(1, 2);
  mat.foliage = leaf;
  mat.hedge = hedge;
  const greens = [0x79a13c, 0x729937, 0x7e9c38, 0x588a37, 0x80a636, 0x679638];
  const petals = [0xb4a3ff, 0xaa8af6, 0xc4aeff, 0x9174d4, 0xcab5ff, 0xb49afa];
  const bark = [0x644533, 0x624431, 0x574137];
  function bush(x, y, z, r = 0.65, color = 0x4d7c32, blossom = false) {
    put('hedgeRound', x, y + r * 0.43, z, r * 0.761, r * 0.526, r * 0.745, color, hedge, rand(0, 4));
    for (let i = 0; i < 5; i++) {
      let a = (TAU * i) / 5;
      put(
        'plane',
        x + Math.cos(a) * r * 0.65,
        y + r * 0.81,
        z + Math.sin(a) * r * 0.65,
        1.72 * r,
        1.52 * r,
        1,
        blossom ? pick([0xff647a, 0xff8a70, 0xffdad1]) : pick(greens),
        leaf,
        [-rand(0.3, 1.46), half - a, 0, 'YXZ'],
        false,
      );
    }
  }
  // Irregular fork heights let the crowns overlap without a repeating Y silhouette.
  function tree(x, z, size = 1, kind = 'green', base = 0, detail = 1) {
    const road = z > 98 && z < 104;
    const wash = !road && base >= 0;
    if (detail) {
      trees.push({ x, z, r: 3.3 * size, purple: false });
      wall(x, z, size * 0.49, size * 0.49, base, base + size * 4);
    }
    const wood = pick([0xa08d79, 0x938473, 0xb19d84, 0x907e69]);
    const crown = pick([0x739549, 0x74954c, 0x678844, 0x769445, 0x618448, 0x809949]);
    const th = size * rand(0.205, 0.277);
    const twirl = rand(0, TAU),
      swayX = rand(-0.45, 0.42),
      swayZ = rand(-0.37, 0.36);
    const height0 = rand(2.05, 3.27) * size;
    const root = [x, base - 0.045, z],
      low = [x + swayX * 0.2, base + 1.08, z + swayZ * 0.19];
    const trunk = [x + swayX, base + height0, z + swayZ];
    const main = [x + rand(-0.78, 0.73), base + height0 + rand(1.52, 2.11) * size, z + rand(-0.76, 0.76)];
    const byStage = Math.abs(x - 4.157) < 0.43 && Math.abs(z - 13) < 14.4;
    // Keep the lower forks behind the flag platform's fabric. Branches
    // reaching over the track turn above the top hem, like the canopy.
    const trim = (p) => p[0] < 3.32 && p[1] < 5.62
      ? [3.32 + (3.32 - p[0]) * 0.17, p[1], p[2]] : p;
    function limb(a, b, r, color = wood, casts = true) {
      if (byStage) {
        a = trim(a);
        b = trim(b);
        if (Math.min(a[0], b[0]) < 3.32 && Math.min(a[1], b[1]) < 5.62) {
          const fork = [3.32, 5.62, (a[2] + b[2]) / 2];
          stick(a, fork, r, color, true, mat.bark, casts);
          a = fork;
          r *= 0.8;
        }
      }
      stick(a, b, r, color, true, mat.bark, casts);
    }
    limb(root, low, th * 1.12, wash ? 0xfff9f0 : wood);
    limb(low, trunk, th * 0.99);
    limb(trunk, main, th * 0.76);
    if (wash) {
      for (let i = 0; i < 2; i++) {
        let a = i * PI;
        limb(
          [x + Math.cos(a) * th * 0.7, base + 0.25, z],
          [low[0] + Math.cos(a) * th * 0.6, base + rand(0.81, 1.35), low[2]],
          0.041,
          0xf4efdf,
          false,
        );
      }
    }
    if (detail) {
      contact(x, z, size * 4.72, size * 4.11, base + 0.032);
      for (let j = 0; j < 5; j++) {
        let a = twirl + j * 1.26;
        limb(
          [x, base + 0.35 * size, z],
          [x + size * Math.sin(a) * 0.48, base - 0.02, z + size * Math.cos(a) * 0.48],
          size * 0.081,
          wash ? 0xe9e7d9 : wood,
        );
      }
    }
    const arms = detail ? 9 : 5;
    for (let i = 0; i < arms; i++) {
      let t = twirl + i * 2.41 + rand(-0.42, 0.42);
      let r = size * (i < 3 ? rand(0.39, 1.78) : rand(1.98, 3.35));
      let top =
        i < 3
          ? main
          : i % 2 === 0
            ? trunk
            : [(trunk[0] + main[0]) * 0.5, (trunk[1] + main[1]) * 0.5, (trunk[2] + main[2]) * 0.5];
      let u = x + Math.cos(t) * r,
        v = z + Math.sin(t) * r;
      let h = base + size * rand(7.26, 9.18) - r * 0.55;
      let mid = [
        top[0] * 0.51 + u * 0.49 + rand(-0.45, 0.47),
        top[1] * 0.63 + h * 0.37 + rand(-0.24, 0.27),
        top[2] * 0.51 + v * 0.49 + rand(-0.45, 0.42),
      ];
      let end = [u, h, v];
      limb(top, mid, th * rand(0.33, 0.58));
      limb(mid, end, th * 0.263);
      if (detail) {
        for (let j = 0; j < (detail === 2 ? 5 : 3); j++) {
          let s = [u + rand(-1.56, 1.56) * size, h + rand(-0.8, 0.78) * size, v + rand(-1.71, 1.72) * size];
          let m = [
            s[0] * 0.56 + mid[0] * 0.44,
            mid[1] * 0.49 + s[1] * 0.51 + rand(-0.5, 0.47),
            mid[2] * 0.5 + s[2] * 0.5,
          ];
          limb(mid, m, 0.044 * size, wood, false);
          limb(m, s, 0.027 * size, wood, false);
          if (detail === 2)
            limb(m, [s[0] + rand(-0.94, 0.86), s[1] - 0.49, s[2] + rand(-0.95, 0.91)], 0.022, wood, false);
        }
      }
      const a = size * rand(1.41, 2.159),
        col = pick([crown, crown, 0x68883b, 0x638842]);
      const layers = detail === 2 ? 21 : detail ? 14 : 8;
      for (let j = 0; j < layers; j++) {
        const angle = j * 2.39 + t,
          rad = a * rand(0.08, 1.035),
          length = a * rand(1.13, 1.92);
        const level = rand(-0.75, 0.76);
        let shade =
          level < -0.38
            ? pick([0x385827, 0x456327, 0x3a5b2a, 0x456c32])
            : level > 0.37
              ? pick([0x9eaf48, 0x86a94f, 0x9dba54])
              : col;
        const height = byStage ? Math.max(5.61 + length * 0.532, h + level * a) : h + level * a;
        put(
          'plane',
          u + Math.sin(angle) * rad,
          height,
          v + Math.cos(angle) * rad,
          length,
          length * rand(0.68, 1.12),
          1,
          shade,
          leaf,
          [-rand(0.21, 1.55), angle, rand(-0.76, 0.83), 'YXZ'],
          j < 6,
          true,
        );
      }
    }
  }
  function planter(x, z, w, d, base = 0, flower = false) {
    ground(x, z, w, d, 0xdfcfb9, base + 0.19);
    ground(x, z, w - 0.24, d - 0.24, 0x6f7633, base + 0.211);
    for (let s of [-1, 1]) {
      box(x, base + 0.127, z + s * (d / 2 - 0.067), w, 0.27, 0.135, 0xe0d9ca);
      box(x + s * (w / 2 - 0.067), base + 0.127, z, 0.135, 0.27, d, 0xdbd2c2);
    }
    if (flower) {
      for (let i = 0; i < Math.floor(w / 0.77); i++)
        bush(
          x - w * 0.5 + 0.45 + i * 0.78,
          base + 0.21,
          z + d * 0.5 - 0.46,
          rand(0.38, 0.56),
          0x597d38,
          i % 4 === 2,
        );
    }
  }
  return { tree, bush, planter };
}

export function skyKit(scene, renderer) {
  const fog = new T.FogExp2(0xd8e8ec, 0.00455);
  scene.fog = fog;
  const hemi = new T.HemisphereLight(0xddecff, 0xffebdc, 1.87);
  const sun = new T.DirectionalLight(0xffebc4, 2.27);
  sun.castShadow = true;
  const mobile = matchMedia('(pointer:coarse)').matches;
  const res = Math.min(renderer.capabilities.maxTextureSize, recovering ? 896 : constrained ? 1280 : mobile ? 2048 : 4096);
  sun.shadow.mapSize.set(res, res);
  Object.assign(sun.shadow.camera, { left: -224, right: 224, bottom: -184, top: 184, near: 10, far: 540 });
  // On low-resolution maps a single texel covers much more of the floor.
  sun.shadow.bias = recovering ? -.00036 : constrained ? -.00028 : mobile ? -.00018 : -.00012;
  sun.shadow.normalBias = constrained ? .079 : .061;
  sun.shadow.radius = 2;
  scene.add(hemi, sun, sun.target);
  const s = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      uNight: night,
      uMoon: { value: 0 },
      env: { value: textures.sky },
      uSun: { value: new T.Vector3() },
      uTime: { value: 0 },
    },
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 dir;uniform float uTime,uNight,uMoon;uniform sampler2D env;uniform vec3 uSun;
    void main(){
      vec3 d=normalize(dir);
      float h=max(d.y,.001);
      vec2 p=vec2(atan(d.x,d.z)*.15915494+.696+uTime*.00008,asin(h)*.31831+.505);
      vec3 photo=textureLod(env,p,.48).rgb;
      float highlight=smoothstep(.32,.77,photo.g);
      vec3 blue=mix(vec3(.85,.899,.91),vec3(.076,.288,.53),1.-exp(-4.25*h));
      vec3 sky=mix(blue,photo,.515+highlight*.43);sky=mix(sky,vec3(.841,.887,.91),.105+(.211*exp(-3.21*h)));
      vec3 sunset=mix(vec3(1.,.51,.25),vec3(.092,.108,.223),1.-exp(-4.45*h));
      float glare=max(dot(uSun,d),.001);
      sunset+=highlight*vec3(.59,.235,.108)*(.84-h*.51);
      sky=mix(sky,sunset,uNight)+pow(glare,38.)*mix(vec3(.22,.21,.18),vec3(1.,.44,.128),uNight);
      sky+=smoothstep(.9995,.99988,glare)*vec3(1.,.89,.58);
      if (uMoon > .0001) {
        // Stable world-space stars and moon, softly dimmed by the clouds.
        vec3 twilight=mix(vec3(.152,.224,.318),vec3(.009,.024,.086),1.-exp(-5.0*h));
        float clouds=clamp((photo.g-.36)*1.5,0.,1.);
        twilight+=vec3(.057,.080,.112)*clouds*(1.-.43*h);
        vec2 stars=vec2(atan(d.x,d.z),asin(h))*86.;
        vec2 cell=floor(stars);
        vec3 hash=fract(vec3(cell.xyx)*vec3(.1031,.1137,.0973));
        hash+=dot(hash,hash.yzx+33.33);
        vec3 random=fract((hash.xxy+hash.yzz)*hash.zyx);
        float star=length(fract(stars)-(.16+.68*random.xy));
        float sparkle=1.-smoothstep(.014,.16,star);
        twilight+=vec3(.53,.62,.73)*sparkle*step(.974,random.z)*smoothstep(.11,.49,h)*(1.-.9*clouds);
        vec3 moon=normalize(vec3(.22,.636,-1.));
        float radius=length(d-moon);
        float disk=1.-smoothstep(.022,.024,radius);
        float crescent=smoothstep(.020,.026,length(d-normalize(moon+vec3(.013,.011,.01))));
        twilight+=vec3(.12,.155,.21)*exp(-radius*12.);
        twilight+=vec3(.91,.88,.71)*disk*(.056+.94*crescent)*(1.-.44*clouds);
        sky=mix(sky,twilight,uMoon);
      }
      gl_FragColor=vec4(sky,1.);
    }`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(730, 32, 18), s);
  sky.frustumCulled = false;
  sky.renderOrder = 9;
  scene.add(sky);
  const day = new T.Color(0xe1edf5),
    eve = new T.Color(0xffaf87),
    light = new T.Color(0xfff4df),
    warm = new T.Color(0xff9760);
  const blue = new T.Color(0xd6e4ff),
    violet = new T.Color(0xabaff5);
  const groundA = new T.Color(0xf4d7b5),
    groundB = new T.Color(0xe59dab);
  let last = -1;
  let districtFocus=0;
  const midnight = new T.Color(0x344965), moonlight = new T.Color(0x98b8ff),
    eveningSky = new T.Color(0xafcaff), reflected = new T.Color(0xffcfaa);
  function lightTime(time,p) {
    const dusk = Math.min(1, time), dark = Math.max(0, time - 1);
    night.value = dusk;
    s.uniforms.uMoon.value = dark;
    entranceLights.value = dark;
    fog.color.copy(day).lerp(eve, dusk).lerp(midnight, dark);
    fog.density = 0.00285 + dusk * 0.00059 + dark * .00076;
    sun.intensity = 3.283 - dusk * 0.711 - dark * 1.843;
    sun.color.copy(light).lerp(warm, dusk).lerp(moonlight, dark);
    hemi.intensity = 1.502 - dusk * 0.39 - dark * .361;
    hemi.color.copy(blue).lerp(violet, dusk).lerp(eveningSky, dark);
    hemi.groundColor.copy(groundA).lerp(groundB, dusk).lerp(reflected, dark);
    let index = Math.round(dusk * 4);
    // Reuse one shadow map. Shift its centre toward Wenhua Alley, not on
    // every frame or slight camera movement. Hysteresis avoids redraws.
    const z=p?.z??0;
    let focus=districtFocus;
    if (z<132)focus=0;
    else if(z>151)focus=1;
    if (last !== index || districtFocus !== focus) {
      districtFocus=focus;
      let a = index / 4;
      sun.position
        .set(0.517 - 1.577 * a, 1.096 - 0.837 * a, 0.614 - 0.434 * a)
        .normalize()
        .multiplyScalar(267);
      s.uniforms.uSun.value.copy(sun.position).normalize();
      sun.target.position.set(focus?-126:0,0,focus?166:0);
      sun.position.add(sun.target.position);
      renderer.shadowMap.needsUpdate = true;
      last = index;
    }
  }
  lightTime(0);
  return {
    lightTime,
    sunVector: s.uniforms.uSun.value,
    update(camera, sec) {
      breeze.value = sec;
      sky.position.copy(camera.position);
      s.uniforms.uTime.value = sec;
    },
  };
}
