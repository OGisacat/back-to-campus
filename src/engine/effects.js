import { constrained } from './viewport.mjs';
import * as T from 'three';
import { footing, sheltered } from '../audio/foot-surface.js';
import { shoeRate, shoePrint, defaultFootLevel } from '../audio/footfalls.js';
// Reconstruct the local surface from the scene's existing depth buffer.
// A foreground edge only shades nearby geometry, never its screen-space silhouette.
export function paperLook(renderer) {
  let target, quad;
  const projected = new T.Vector3();
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const coarse = matchMedia('(pointer: coarse)').matches;
  // During the short waking gesture, refocus the existing render target.
  // It already contains the gate in the correct projection. Nothing is
  // copied to a second canvas or synchronously read back to the CPU.
  function focus(amount) {
    if (!quad || quad.material.uniforms.defocus.value === amount) return;
    quad.material.uniforms.defocus.value = amount;
    renderer.render(quad, screen);
  }
  function draw(scene, camera, print, sun, dusk = 0, blur = 0) {
    const { width: w, height: h } = renderer.domElement;
    if (!target) {
      const depth = new T.DepthTexture(w, h, T.UnsignedIntType);
      target = new T.WebGLRenderTarget(w, h, {
        depthTexture: depth,
        samples: coarse || constrained ? 0 : Math.min(4, renderer.capabilities.maxSamples),
        depthBuffer: true,
      });
      quad = new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          defines: coarse || constrained ? { MOBILE_VIEW: 1 } : {},
          depthTest: false,
          depthWrite: false,
          uniforms: {
            frame: { value: target.texture },
            dist: { value: depth },
            poster: { value: 0 },
            defocus: { value: 0 },
            sunSpot: { value: new T.Vector3(-1, -1, 0) },
            daylight: { value: 1 },
            size: { value: new T.Vector2(w, h) },
            lens: { value: new T.Vector4() },
            clip: { value: new T.Vector4() },
          },
          vertexShader: `varying vec2 uvF;void main(){uvF=uv;gl_Position=vec4(position.xy,0.,1.);}`,
          fragmentShader: `
    varying vec2 uvF;uniform sampler2D frame,dist;uniform vec2 size;uniform float poster,defocus;uniform vec3 sunSpot;uniform float daylight;
    uniform vec4 lens,clip;
    float depth(vec2 uv){
      float d=texture2D(dist,uv).r;
      return 1./(clip.y+(1.-d)*clip.x);
    }
    float occlude(vec2 offset,vec3 ray,float z,vec3 normal,float invRange2,float bias) {
      vec2 tap=uvF+offset;
      if(any(lessThan(tap,vec2(0.)))||any(greaterThan(tap,vec2(1.))))return 0.;
      float neighbour=depth(tap);
      vec3 d=(neighbour-z)*ray+vec3(2.*offset*lens.xy*neighbour,0.);
      float d2=dot(d,d);
      float falloff=max(0.,1.-d2*invRange2);
      float elevation=max(0.,dot(d,normal)-bias)*inversesqrt(max(d2,.000001));
      return elevation*falloff*falloff;
    }
    float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    vec3 sampleAt(vec2 p){return texture2D(frame,p).rgb;}
    void main(){
     vec2 uv=uvF;
     float z=depth(uv);
     vec2 dx=vec2(1.,0.)/size,dy=vec2(0.,1.)/size;
     float g=grain(gl_FragCoord.xy);
     vec3 color=sampleAt(uv);
     vec3 ray=vec3((2.*uv-1.+lens.zw)*lens.xy,-1.);
     vec3 viewPos=ray*z;
     vec3 u=dFdx(viewPos),v=dFdy(viewPos);
     float shade=1.;
     float metrePixels=.5*size.y/(z*lens.y);
     // Do not infer a surface normal across a discontinuity. The short
     // radius and smooth falloff keep contact where a column meets a floor.
     if(z<82. && defocus<.35 && max(abs(u.z),abs(v.z))*metrePixels<14.){
       vec3 normal=normalize(cross(u,v));
       float range=clamp(137./metrePixels,.39,.84);
       float radius=min(.65*range*metrePixels,min(size.x,size.y)*.058);
       float bias=.004+.63/metrePixels;
       float invRange2=1./(range*range);
       float theta=(g-.5)*1.18;
       vec2 axis=vec2(cos(theta),sin(theta));
       float ao=0.;
       for(int i=0;i<8;i++) {
         float s=(float(i)+.12+.74*g)/8.;
         vec2 d=round(axis*max(1.6,radius*s))/size;
         ao+=occlude(d,ray,z,normal,invRange2,bias)+occlude(-d,ray,z,normal,invRange2,bias);
         axis=mat2(.3623,.9321,-.9321,.3623)*axis;
       }
       shade=1.-min(.54,ao*.157)*(1.-smoothstep(46.,82.,z))*(1.-smoothstep(.04,.35,defocus));
     }
     vec3 east=sampleAt(uv+dx),west=sampleAt(uv-dx),north=sampleAt(uv+dy),south=sampleAt(uv-dy);
     vec3 avg=(east+west+north+south)*.25;
     #ifdef MOBILE_VIEW
     // Reuse the four neighbours in this pass. Smooth only along
     // high-contrast diagonals. Keep rails, tiles and lettering crisp.
     const vec3 luma=vec3(.299,.587,.114);
     vec2 grad=vec2(dot(east-west,luma),dot(north-south,luma));
     vec2 magnitude=abs(grad);
     float high=max(magnitude.x,magnitude.y);
     float mask=smoothstep(.04,.18,high)*smoothstep(.05,.58,min(magnitude.x,magnitude.y)/max(high,.001));
     vec3 detail=clamp((color-avg)*.14,vec3(-.013),vec3(.013));
     if(mask>.02){
       vec2 tangent=vec2(-grad.y,grad.x)*.75/(high*size);
       vec3 pair=(sampleAt(uv+tangent)+sampleAt(uv-tangent))*.5;
       color=mix(color,pair,mask*.51);
     }
     color=(color+detail*(1.-mask))*shade;
     #else
     color*=shade;
     color+=clamp((color-avg)*.18,vec3(-.024),vec3(.024));
     #endif
     // Depth occlusion softens glare as the viewer passes under branches.
     // Skip the radial samples completely when the sun is out of view.
     if(sunSpot.z>.5){
       vec2 ray=sunSpot.xy-uv;
       float d2=dot(ray*vec2(size.x/size.y,1.),ray*vec2(size.x/size.y,1.));
       if(d2<.352){
         float sum=0.;
         for(int j=0;j<11;j++){
           vec2 at=uv+ray*(.068+.90*(float(j)+g)/11.);
           sum+=smoothstep(clip.z,clip.w,texture2D(dist,at).r);
         }
         color+=mix(vec3(1.,.475,.22),vec3(1.,.89,.71),daylight)*sum*.011*exp(-12.*d2);
       }
     }
     if(defocus>0.){
       // A small, radially weighted aperture in drawing-buffer pixels.
       // Rotate the samples per pixel to keep bright edges from ghosting.
       vec2 dir=vec2(cos(g*6.2831853),sin(g*6.2831853));
       vec2 radius=min(size.x,size.y)*.020*defocus/size;
       vec3 sum=vec3(0.);
       float weights=0.;
       for(int i=0;i<20;i++){
         float f=(float(i)+.5)/20.;
         float w=1.-.68*f;
         sum+=sampleAt(uv+dir*sqrt(f)*radius)*w;
         weights+=w;
         dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
       }
       vec3 soft=sum/weights;
       soft+=daylight*defocus*(.18*soft+vec3(.022,.016,.01));
       color=mix(color,soft,smoothstep(0.,.22,defocus));
     }
     vec3 col=pow(clamp(color,vec3(0.),vec3(1.)),vec3(.454545));
     if(poster>.5){
       float edge=clamp(length(sampleAt(uv+dx)-sampleAt(uv-dx))+length(sampleAt(uv+dy)-sampleAt(uv-dy))-.07,0.,1.);
       col=mix(vec3(dot(col,vec3(.28,.62,.1))),col,1.29);
       col=mix(col,floor(col*9.+.5)/9.,.38);
       col=col*vec3(.91,.885,.74)+vec3(.136,.16,.19);
       col=mix(col,vec3(.096,.223,.24),edge*.61);
       col+=(g-.5)*.038;
     }else{
       float l=dot(col,vec3(.29,.57,.14));
       col=mix(vec3(l),col,.952);
       col+=vec3(.019,.017,.012)*smoothstep(.22,.85,l);
       col=(col-.375)*1.049+.372;
       col=mix(col,vec3(.89,.893,.88),.025*smoothstep(42.,160.,z));
       col+=(1.-smoothstep(.06,.39,l))*vec3(.015,.021,.029);
       col=col*vec3(1.02,1.009,.997);
       vec2 p=uv-.5;
       col*=1.027-.19*dot(p,p);
       #ifdef MOBILE_VIEW
       col+=(g-.5)*.004;
       #else
       col+=(g-.5)*.013;
       #endif
     }
     if(defocus>.59){
       // Brightest on the first glimpse. Let the white veil subside
       // during the blink, with a gentler response after sunset.
       vec2 offset=(uv-vec2(.56,.58))*vec2(size.x/size.y,1.);
       float light=smoothstep(.59,.92,defocus)*(.20+.80*daylight);
       float halo=.19+.32*exp(-6.8*dot(offset,offset));
       col=mix(col,vec3(1.,.972,.89),halo*light);
     }
     gl_FragColor=vec4(col,1.);
    }`,
        }),
      );
      quad.frustumCulled = false;
    }
    if (target.width !== w || target.height !== h) {
      target.setSize(w, h);
      quad.material.uniforms.size.value.set(w, h);
    }
    // Include the off-centre projection used for the original court photograph.
    const p = camera.projectionMatrix.elements;
    quad.material.uniforms.lens.value.set(1/p[0],1/p[5],p[8],p[9]);
    // Linear distance for contact shadows, and the same 138–447 metre
    // glare transition for every camera height.
    const invFar = 1/camera.far, span = 1/camera.near - invFar;
    quad.material.uniforms.clip.value.set(span, invFar, 1-(1/138-invFar)/span, 1-(1/447-invFar)/span);
    quad.material.uniforms.defocus.value = blur;
    quad.material.uniforms.poster.value = print ? 1 : 0;
    quad.material.uniforms.daylight.value = 1 - dusk;
    const beacon = quad.material.uniforms.sunSpot.value;
    beacon.z = 0;
    if (sun) {
      camera.updateMatrixWorld();
      projected.copy(sun).add(camera.position).project(camera);
      if (projected.z < 1 && Math.abs(projected.x) < 1.13 && Math.abs(projected.y) < 1.13)
        beacon.set(0.5 + 0.5 * projected.x, 0.5 + 0.5 * projected.y, 1);
    }
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(quad, screen);
  }
  return { draw, focus };
}
// Locally synthesized environmental sounds. Only a trusted user gesture
// starts Web Audio, even on a direct room link with no introductory screen.
const soundPreference = 'yuss121.campus.sound.1';
export function soundWanted() {
  try {
    return localStorage.getItem(soundPreference) !== 'off';
  } catch {
    return true;
  }
}
export function saveSoundPreference(on) {
  try {
    localStorage.setItem(soundPreference, on ? 'on' : 'off');
  } catch {}
}
export function makeFoley(enabled = soundWanted(), kit) {
  let ac,
    bus,
    environment,
    room,
    footsteps,
    noise,
    air,
    leaves,
    road,
    enabledNow = enabled;
  let foot = 0,
    inside = false,
    lastMix = -1,
    lastFoot = -1;
  const ambientVolumePreference = 'yuss121.environment.1';
  const footstepVolumePreference = 'yuss121.footsteps.1';
  let footLevel = defaultFootLevel,
    sampleTimer;
  let ambientLevel = 0.35;
  try {
    const foot = localStorage.getItem(footstepVolumePreference);
    if (foot && Number.isFinite(+foot) && +foot >= 0 && +foot <= 1) footLevel = +foot;
    const stored = localStorage.getItem(ambientVolumePreference);
    if (stored && Number.isFinite(+stored) && +stored >= 0 && +stored <= 1) ambientLevel = +stored;
  } catch {}
  const prints = new Map();
  let pausedByPage = false;
  const supported = window.AudioContext || window.webkitAudioContext;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ready = () => enabledNow && ac?.state === 'running' && !document.hidden;
  const fade = (param, v, t = 0.13) => param.setTargetAtTime(v, ac.currentTime, t);
  function panOutput(source, pan) {
    if (!ac.createStereoPanner) return source;
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    source.connect(p);
    return p;
  }
  function breeze(hz, q, rate, pan) {
    const src = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    src.buffer = noise;
    src.loop = true;
    src.playbackRate.value = rate;
    f.type = 'bandpass';
    f.frequency.value = hz;
    f.Q.value = q;
    g.gain.value = 0;
    src.connect(f);
    f.connect(g);
    const outlet = panOutput(g, pan);
    outlet.connect(environment);
    src.start(0, Math.random() * 2);
    return { gain: g.gain, hz: f.frequency, pan: outlet.pan };
  }
  function build() {
    const current = new supported();
    ac = current;
    // An iOS interruption (for instance a call) can happen while this page
    // remains visible. Request recovery once, never loop on a denied resume.
    let retry = true;
    current.addEventListener('statechange', () => {
      if (current !== ac) return;
      if (current.state === 'running') retry = true;
      if (current.state === 'interrupted' && retry && enabledNow && !pausedByPage && !document.hidden) {
        retry = false;
        current.resume().catch(() => {});
      }
    });
    bus = ac.createGain();
    bus.gain.value = 0;
    environment = ac.createGain();
    environment.connect(bus);
    const limiter = ac.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.knee.value = 12;
    limiter.ratio.value = 5;
    bus.connect(limiter);
    limiter.connect(ac.destination);
    const delay = ac.createDelay(0.25),
      low = ac.createBiquadFilter();
    room = ac.createGain();
    room.gain.value = 0;
    delay.delayTime.value = 0.058;
    low.frequency.value = 1350;
    room.connect(delay);
    delay.connect(low);
    low.connect(bus);
    // One fader controls the entire shoe including takeoff, landing and its
    // short reflection. It does not change bells, gates, traffic or the camera.
    footsteps = ac.createGain();
    footsteps.gain.value = footLevel;
    footsteps.connect(bus);
    const reflection = ac.createGain();
    reflection.gain.value = 0.46;
    footsteps.connect(reflection);
    reflection.connect(room);
    // Keep the shared audio context unlocked in the trusted gesture,
    // but build the environment only after the entrance has cleared.
    noise = air = leaves = road = null;
    if (!constrained) prepareEnvironment();
    fade(bus.gain, 0.89, 0.067);
  }
  function prepareEnvironment() {
    if (noise || !ac) return;
    noise = ac.createBuffer(1, ac.sampleRate * (constrained ? 2 : 4), ac.sampleRate);
    const v = noise.getChannelData(0);
    for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
    air = breeze(331, 0.72, 0.681, -0.29);
    leaves = breeze(1593, 0.85, 0.974, 0.36);
    road = breeze(298, 0.72, 0.862, 0);
  }
  const unlock = () => {
    if (!enabledNow || document.hidden || !supported) return;
    try {
      if (!ac || ac.state === 'closed') {
        lastMix = lastFoot = -1;
        prints.clear();
        build();
      }
      // iOS may report either suspended or interrupted after a call,
      // a native share sheet, locking the phone or switching apps.
      // A quick app switch can queue suspend and resume in the same tick.
      if (pausedByPage || ac.state !== 'running') ac.resume().catch(() => {});
      pausedByPage = false;
      return ac;
    } catch {
      // A device without audio output must still be able to walk.
    }
  };
  const prime = (e) => {
    // The iOS entry handler arms its recovery mark before unlocking
    // audio on click. Leave the bell preview's own gesture alone.
    if (constrained && document.body.dataset.intro==='waiting' && !e.target?.closest?.('#bellPanel')) return;
    if (e.isTrusted && e.code !== 'KeyV' && !e.target?.closest?.('#introMute,#audio')) unlock();
  };
  window.addEventListener('pointerdown', prime, true);
  window.addEventListener('keydown', prime, true);
  window.addEventListener('pointerup', prime, true);
  window.addEventListener('touchend', prime, { capture: true, passive: true });
  window.addEventListener('click', prime, true);
  const pause = () => {
    clearTimeout(sampleTimer);
    if (ac && ac.state !== 'closed' && !pausedByPage) {
      pausedByPage = true;
      ac.suspend().catch(() => {});
    }
  };
  function restore() {
    if (!document.hidden && ac && enabledNow) {
      lastMix = -1;
      unlock();
    }
  }
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : restore());
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', restore);
  window.addEventListener('focus', restore);
  function tap(when, center, q, gain, duration, pan = 0, shoe = false) {
    if (!ready() || (shoe && !footLevel)) return;
    if (!noise) prepareEnvironment();
    const src = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    src.buffer = noise;
    f.type = 'bandpass';
    f.frequency.value = center;
    f.Q.value = q;
    src.connect(f);
    f.connect(g);
    const out = panOutput(g, pan);
    out.connect(shoe ? footsteps : bus);
    if (!shoe) out.connect(room);
    const t = ac.currentTime + when;
    g.gain.setValueAtTime(0.00001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    src.start(t, Math.random() * Math.min(2.8,noise.duration-duration), duration);
  }
  function set(on) {
    enabledNow = !!on;
    if (!on) clearTimeout(sampleTimer);
    saveSoundPreference(on);
    if (on) unlock();
    if (ac && bus) {
      bus.gain.cancelScheduledValues(ac.currentTime);
      fade(bus.gain, on ? 0.89 : 0, 0.018);
    }
    if (on) {
      tap(0, 1580, 1, 0.076, 0.082);
      tap(0.03, 755, 1.1, 0.077, 0.129);
    }
    return enabledNow;
  }
  function step(running = false, intensity = 1, landing = false, position, grade = 0, preview = false) {
    if (
      !ready() ||
      !footLevel ||
      (!preview && !landing && ac.currentTime - lastFoot < (running ? 0.185 : 0.27))
    )
      return;
    if (!preview) lastFoot = ac.currentTime;
    const track = position && kit ? footing(position, kit) : 'concrete';
    const slope = ['metal', 'steps', 'granite', 'bridge', 'carpet'].includes(track) ? grade : 0;
    const variant = 2 * Math.floor(Math.random() * 3) + (foot++ % 2),
      id = track + Number(running) + ':' + variant + ':' + slope;
    if (!prints.has(id)) {
      const samples = shoePrint(track, running, variant, slope);
      const buffer = ac.createBuffer(1, samples.length, shoeRate);
      buffer.getChannelData(0).set(samples);
      // Bound the working set on phones, even after a long walk through every building.
      if (prints.size >= 52) prints.delete(prints.keys().next().value);
      prints.set(id, buffer);
    }
    const source = ac.createBufferSource(),
      gain = ac.createGain();
    source.buffer = prints.get(id);
    source.playbackRate.value = (landing ? 0.964 : 1) * (0.981 + 0.038 * Math.random());
    gain.gain.value = (0.85 + 0.15 * Math.random()) * intensity;
    source.connect(gain);
    const signal = panOutput(gain, landing ? 0 : ((foot % 2) * 2 - 1) * 0.075);
    signal.connect(footsteps);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (signal !== gain) signal.disconnect();
    };
    source.start();
  }
  function update(p, k, cars, night, paused = false) {
    if (!ready()) return;
    const now = ac.currentTime;
    if (!noise) {
      if (paused || now < 1.32 || !ambientLevel) return;
      prepareEnvironment();
    }
    if (now - lastMix < 0.097 && !paused) return;
    lastMix = now;
    inside = sheltered(p, k);
    const ambience = paused ? 0 : ambientLevel * (inside ? 0.18 : 1) * (1 - 0.36 * night);
    const drift = 0.77 + 0.16 * Math.sin(now * 0.413) + 0.065 * Math.cos(now * 1.571);
    fade(air.gain, ambience * 0.039 * drift, 0.38);
    fade(leaves.gain, ambience * 0.0095 * (0.9 + Math.sin(now * 0.771) * 0.24), 0.47);
    fade(leaves.hz, 1420 + 310 * Math.cos(now * 0.34), 0.82);
    fade(room.gain, paused ? 0 : inside ? 0.132 : 0.022, 0.14);
    let loud = 0,
      pan = 0,
      pitch = 198;
    if (!paused && p.z > 76 && p.z < 161) {
      for (const car of cars) {
        const dx = car.obj.position.x - p.x,
          dz = car.z - p.z;
        const range = Math.hypot(dx, dz, p.y + 0.28);
        const v = (car.kind === 'bus' ? 1.15 : 0.79) / (1 + (range / 7.2) ** 2);
        if (v <= loud || range > 37) continue;
        loud = v;
        pan = (dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw)) / Math.max(range, 1);
        pitch = (car.kind === 'bus' ? 178 : 403) * (1 - 0.17 * Math.tanh((dx * Math.sign(car.speed)) / 7));
      }
    }
    fade(road.gain, ambientLevel * (inside ? 0.027 : 0.081) * loud, 0.25);
    fade(road.hz, pitch, 0.184);
    if (road.pan) fade(road.pan, pan * 0.81, 0.191);
  }
  return {
    get footLevel() {
      return footLevel;
    },
    set footLevel(value) {
      if (!Number.isFinite(value)) return;
      footLevel = clamp(value);
      if (footsteps) fade(footsteps.gain, footLevel, 0.014);
      if (!footLevel) clearTimeout(sampleTimer);
      try {
        localStorage.setItem(footstepVolumePreference, String(footLevel));
      } catch {}
    },
    previewSteps(position) {
      if (!enabledNow || !footLevel || !supported || document.hidden) return;
      unlock();
      clearTimeout(sampleTimer);
      const play = () => step(false, 0.95, false, position, 0, true);
      play();
      sampleTimer = setTimeout(play, 438);
    },
    cancelPreview() {
      clearTimeout(sampleTimer);
    },
    get ambience() {
      return ambientLevel;
    },
    set ambience(value) {
      if (!Number.isFinite(value)) return;
      ambientLevel = clamp(value);
      try {
        localStorage.setItem(ambientVolumePreference, String(ambientLevel));
      } catch {}
    },
    get context() {
      return ac;
    },
    unlock,
    set,
    update,
    step,
    toggle: () => set(!enabledNow),
    get enabled() {
      return enabledNow;
    },
    shutter() {
      tap(0, 1200, 1, 0.192, 0.151);
      tap(0.032, 3240, 0.72, 0.126, 0.103);
      tap(0.103, 550, 0.78, 0.163, 0.126);
    },
    horn() {
      if (!ready() || !ambientLevel) return;
      const t = ac.currentTime;
      // Dip the street, breeze and foliage together. Their own spatial
      // gains and the user's saved volume continue to update underneath.
      const fader = environment.gain;
      fader.cancelScheduledValues(t);
      fader.setTargetAtTime(.22, t, .056);
      fader.setTargetAtTime(1, t + .36, .27);
      // A single short, soft two-tone car horn through the master mute.
      const g = ac.createGain();
      g.gain.setValueAtTime(.00001, t);
      g.gain.linearRampToValueAtTime(.085 * ambientLevel, t + .018);
      g.gain.setTargetAtTime(.00001, t + .119, .022);
      g.connect(bus);
      let left = 2;
      for (const hz of [414, 505]) {
        const tone = ac.createOscillator();
        tone.type = 'triangle';
        tone.frequency.setValueAtTime(hz, t);
        tone.frequency.linearRampToValueAtTime(hz * .984, t + .16);
        tone.connect(g);
        tone.onended = () => { tone.disconnect(); if (!--left) g.disconnect(); };
        tone.start(t);
        tone.stop(t + .23);
      }
    },
    land(speed, position) {
      if (!footLevel) return;
      const force = Math.min(1.15, 0.86 + speed * 0.033);
      step(true, force, true, position);
      tap(0.017, 346, 0.87, 0.027 * force, 0.089, -0.035, true);
      tap(0.052, 1260, 1.03, 0.012 * force, 0.077, 0.039, true);
    },
    jump() {
      tap(0, 836, 0.89, 0.035, 0.15, 0, true);
      tap(0.034, 1520, 0.76, 0.014, 0.099, 0, true);
    },
  };
}
