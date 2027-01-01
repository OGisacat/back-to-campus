import { Raycaster, Box3, Vector3, MeshBasicMaterial } from 'three';
import { wallMessage } from '../shared/centennial.cjs';
import { liveSurface, paintMat } from '../engine/kit.js';

// Only the existing browser-deduplicated arrival count belongs on the wall.
// A cached aggregate alone does not prove the current visitor was counted.
export function rollSummary(info) {
  const total = info?.total;
  if (!Number.isSafeInteger(total) || total < 1) return null;
  return {
    count: total.toLocaleString('en-US'),
    included: Number.isSafeInteger(info.number) && info.number > 0 && info.number <= total,
  };
}

const W = 1200,
  H = 420;
function paint(c, data) {
  c.save();
  const cream = '#fff4d6',
    brass = '#f5cc7f',
    green = '#17423b';
  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#21584a');
  bg.addColorStop(0.57, '#103f38');
  bg.addColorStop(1, '#0c3532');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  function line(x, y, a, b, w, color) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  function label(
    t,
    x,
    y,
    size,
    color,
    max,
    align = 'center',
    weight = 600,
    font = '"PingFang SC","Microsoft YaHei",sans-serif',
  ) {
    c.fillStyle = color;
    c.font = weight + ' ' + size + 'px ' + font;
    c.textBaseline = 'middle';
    c.textAlign = align;
    c.fillText(t, x, y, max);
  }
  c.strokeStyle = brass;
  c.lineWidth = 4;
  c.strokeRect(13, 13, W - 26, H - 26);
  c.lineWidth = 1.2;
  c.strokeRect(21, 21, W - 42, H - 42);
  c.fillStyle = '#e7c488';
  for (const x of [32, W - 32])
    for (const y of [32, H - 32]) {
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      c.fillRect(-6, -6, 12, 12);
      c.restore();
    }
  const titleFont = 'Brush,"Songti SC",serif';
  const foil = c.createLinearGradient(0, 90, 0, 256);
  foil.addColorStop(0, '#fff2c0');
  foil.addColorStop(1, '#dda454');
  line(413, 56, 413, 364, 2, '#dfbf7c99');
  label('云大附中', 216, 83, 57, cream, 315, 'center', 500, titleFont);
  label('100', 213, 180, 162, foil, 318, 'center', 600, 'Georgia,serif');
  label('百年校庆', 216, 276, 51, cream, 314, 'center', 500, titleFont);
  label('1927 — 2027', 216, 345, 34, brass, 282, 'center', 500, 'Georgia,serif');
  for (const x of [72, 360]) line(x - 19, 345, x + 19, 345, 2, brass);
  if (data) {
    label(data.included ? '包括你在内，已有' : '已有', 802, 76, 43, cream, 615);
    c.font = 'bold 105px Georgia,serif';
    const width = Math.min(486, c.measureText(data.count).width);
    const left = 802 - (width + 173) / 2;
    label(data.count, left, 166, 105, foil, width, 'left', 700, 'Georgia,serif');
    label('位同学', left + width + 18, 182, 51, cream, 155, 'left');
    label(wallMessage(true), 806, 252, 47, cream, 676);
  } else {
    label('老同学，欢迎回来', 802, 123, 68, cream, 640, 'center', 500, titleFont);
    label(wallMessage(false), 802, 224, 48, brass, 566);
  }
  c.fillStyle = brass;
  c.beginPath();
  c.arc(942, 338, 39, -Math.PI / 2, Math.PI / 2);
  c.arc(662, 338, 39, Math.PI / 2, 1.5 * Math.PI);
  c.fill();
  label('查看返校榜', 769, 339, 43, green, 232);
  c.lineCap = 'round';
  line(904, 338, 943, 338, 5, green);
  line(927, 323, 943, 338, 5, green);
  line(927, 353, 943, 338, 5, green);
  c.restore();
}

// A small translucent border lights the wall around the sign. Keep the
// interior transparent and the original hit area unchanged. This needs no
// screen-sized bloom buffer or additional lights on the phone.
const border=.39;
function lightFrame(width,height) {
  const W=512, H=Math.round(W*(height+border*2)/(width+border*2));
  const scale=W/(width+border*2), margin=border*scale;
  const map=liveSurface(W,H,c=>{
    const x=margin,y=(H-height*scale)/2,w=W-2*x,h=H-2*y;
    // Feather outwards continuously so the dark wall at night does
    // not show a stack of nested rectangles.
    const pixels=c.createImageData(W,H), rgb=pixels.data;
    for(let v=0;v<H;v++)for(let u=0;u<W;u++){
      const dx=Math.abs(u+.5-W/2)-w/2, dy=Math.abs(v+.5-H/2)-h/2;
      if(Math.max(dx,dy)<-1)continue;
      const d=Math.sqrt(Math.max(dx,0)**2+Math.max(dy,0)**2);
      const core=Math.exp(-d*.215), a=4*(v*W+u);
      rgb[a]=255;
      rgb[a+1]=151+102*core;
      rgb[a+2]=24+173*core;
      rgb[a+3]=Math.min(255,(223*core+94*Math.exp(-d*.074)) * Math.min(1,(margin-d)/7));
    }
    c.putImageData(pixels,0,0);
    // Paired starbursts at opposite ends of the brass trim.
    for(const [u,v] of [[x,y],[x+w,y+h]]){
      c.save();c.translate(u,v);
      const halo=c.createRadialGradient(0,0,0,0,0,33);
      halo.addColorStop(0,'#fffce0');halo.addColorStop(.35,'#ffd3599c');halo.addColorStop(1,'#ff951000');
      c.fillStyle=halo;c.fillRect(-34,-34,68,68);
      c.fillStyle='#fffde6';c.beginPath();c.moveTo(0,-19);
      for(let j=0;j<4;j++){c.quadraticCurveTo(1,-1,19,0);c.rotate(Math.PI/2)}
      c.fill();c.restore();
    }
  });
  const material=new MeshBasicMaterial({map,transparent:true,depthWrite:false});
  return {material,width:width+border*2,height:height+border*2};
}

// The display is instanced with the rest of the scenery. A bounded ray
// against its actual face avoids raycasting every mesh on a phone.
export function fieldRoll(k, center, width, height, hostWall) {
  const texture = liveSurface(W, H, (c) => paint(c, null));
  const material = paintMat(texture, { emissiveMap: texture, emissive: 0xfff2dd, emissiveIntensity: 0.34 });
  // A single sweep across the actual board, with a softer, longer
  // highlight at the arrow. Leave the count texture cached between edits.
  const glow=lightFrame(width,height);
  const sweep = { value: -1 }, pulse = { value: .72 };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  material.onBeforeCompile = shader => {
    shader.uniforms.rollSweep = sweep;
    shader.uniforms.rollPulse = pulse;
    shader.fragmentShader = 'uniform float rollSweep, rollPulse;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec2 uv = vMapUv;
        float rim = min(min(uv.x, 1.-uv.x) * 2.857, min(uv.y, 1.-uv.y));
        vec2 p = (uv - vec2(.669, .195)) * vec2(2.857, 1.);
        p.x = max(abs(p.x) - .333, 0.);
        float edge = 1. - smoothstep(.008, .052, rim);
        float action = 1. - smoothstep(.0, .034, abs(length(p)-.105));
        outgoingLight += vec3(1.,.62,.14)*rollPulse*(edge*.59 + .26*action);
        if (rollSweep >= 0.) {
          float x = uv.x + .13 * (uv.y - .5);
          float distanceToBand = abs(x - (rollSweep * 1.35 - .16));
          float band = (1. - smoothstep(0., .118, distanceToBand)) * .24;
          float glint = 1. - smoothstep(.025, .375, abs(rollSweep - .82));
          float ring = 1. - smoothstep(0., .025, abs(length(p) - .108 - .038 * glint));
          outgoingLight += vec3(1.,.73,.32) * (band * (1.+edge) + glint * (.55*ring+.19*edge));
        }
        #include <opaque_fragment>
      `);
  };
  const caster = new Raycaster(),
    point = new Vector3();
  const maxRange = 16;
  let last = 'null', current = null, message = wallMessage(false), blockers;
  function paintWall() {
    paint(texture.image.getContext('2d'), current);
    texture.needsUpdate = true;
  }
  function update(info) {
    const data = rollSummary(info), signature = JSON.stringify(data);
    if (signature === last) return false;
    last = signature;
    current = data;
    message = wallMessage(!!current);
    paintWall();
    return true;
  }
  // Let an already open walk cross midnight in Kunming without reloading
  // the count or keeping any visitor information besides the summary.
  let day = Math.floor((Date.now()+28800000)/86400000);
  function refreshDay(eye, seconds = 0, dusk = 0) {
    if (eye) {
      const dx=eye.x-center.x, dy=eye.y-center.y, dz=eye.z-center.z;
      const dist2=dx*dx+dy*dy+dz*dz;
      const near=dz>0 && dist2<maxRange*maxRange;
      const breathing=reduced.matches ? .5 : .5+.5*Math.sin(seconds*2.02);
      // A steady golden outline carries across the running track. Animate
      // only at tapping distance and soften the light after sunset.
      glow.material.visible=dz>0 && dist2<55*55;
      glow.material.opacity=(near ? .7+.3*breathing : .83)*(1-.16*dusk);
      pulse.value=near ? .5+.5*breathing : .64;
      sweep.value=near && !reduced.matches ? (seconds%4.45)/1.62 : -1;
      if(sweep.value>1.2)sweep.value=-1;
    }
    const today = Math.floor((Date.now()+28800000)/86400000);
    if (today===day) return;
    day = today;
    const next = wallMessage(!!current);
    if (next === message) return;
    message = next;
    paintWall();
  }
  function hit(camera, x, y) {
    const eye = camera.position,
      dz = eye.z - center.z;
    if (
      dz <= 0 ||
      dz > maxRange ||
      Math.abs(eye.x - center.x) > maxRange + width / 2 ||
      Math.abs(eye.y - center.y) > maxRange
    )
      return false;
    caster.setFromCamera({ x, y }, camera);
    const ray = caster.ray;
    if (ray.direction.z >= -1e-4) return false;
    const d = -dz / ray.direction.z;
    if (d > maxRange) return false;
    ray.at(d, point);
    if (Math.abs(point.x - center.x) > width / 2 + 0.018 || Math.abs(point.y - center.y) > height / 2 + 0.018)
      return false;
    blockers ??= k.walls
      .filter(
        (b) =>
          b !== hostWall &&
          Math.abs(b.x - center.x) <= b.w / 2 + maxRange + width / 2 &&
          b.z + b.d / 2 >= center.z &&
          b.z - b.d / 2 < center.z + maxRange,
      )
      .map((b) => ({
        b,
        box: new Box3(
          new Vector3(b.x - b.w / 2, b.bottom, b.z - b.d / 2),
          new Vector3(b.x + b.w / 2, b.top, b.z + b.d / 2),
        ),
      }));
    for (const { b, box } of blockers) {
      if (!b.disabled && ray.intersectBox(box, point) && point.distanceTo(eye) < d - 0.01) return false;
    }
    return true;
  }
  return { material, glow, update, hit, refreshDay };
}
