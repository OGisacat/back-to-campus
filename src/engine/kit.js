import { constrained, textureScale } from './viewport.mjs';
import { textures, glazing, masonry } from './finish.js';
import * as T from 'three';
import { staticVisibility } from './static-visibility.js';
export const PI = Math.PI,
  TAU = PI * 2,
  half = PI / 2,
  clamp = T.MathUtils.clamp;
let seed = 32892;
export function rand(a = 0, b = 1) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return a + ((b - a) * seed) / 4294967296;
}
// Freeze the scenery sequence at district boundaries. Adding a parked
// bicycle must not change every tree, shop or classmate farther along.
export function layoutSeed(value) {
  seed = value >>> 0;
}
// Keep a new stand of trees independent of the sequence that places the
// original campus trees, pupils and shopfronts.
export function seededLayout(value, build) {
  const previous = seed;
  try {
    layoutSeed(value);
    return build();
  } finally {
    seed = previous;
  }
}
export const pick = (arr) => arr[Math.floor(rand(0, arr.length))];
function canvasMap(c, repeat) {
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = constrained && !repeat ? 2 : 4;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
export function liveSurface(w,h,paint) {
  const c=document.createElement('canvas');
  c.width=w;
  c.height=h;
  if (paint) paint(c.getContext('2d'), w, h);
  return canvasMap(c,false);
}
export function surface(w, h, paint, repeat = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ratio = textureScale(w,h,repeat);
  if (ratio===1) {
    paint(c.getContext('2d'), w, h);
    return canvasMap(c,repeat);
  }
  // Several painters read individual pixels or reset their transforms.
  // Preserve that exact layout and discard the scratch buffer immediately.
  try {
    paint(c.getContext('2d',{willReadFrequently:true}),w,h);
    const small=document.createElement('canvas');
    small.width=Math.max(1,Math.round(w*ratio));
    small.height=Math.max(1,Math.round(h*ratio));
    const ctx=small.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(c,0,0,small.width,small.height);
    return canvasMap(small,repeat);
  } finally {
    c.width=c.height=1;
  }
}
// Paint the markings in real court coordinates even on smaller devices.
// Keep the texture resolution independent from the collision surface.
export function courtSurface(w, h, paint) {
  const ratio = matchMedia('(pointer:coarse)').matches ? 2 / 3 : 1;
  return surface(Math.round(w * ratio), Math.round(h * ratio), (c, actualW, actualH) => {
    c.scale(actualW / w, actualH / h);
    paint(c, w, h);
  });
}

// Changing the size of the noise texture must never move a tree, prop,
// or actor. Advance the same 32-bit layout generator by the unused samples.
function skipNoise(count) {
  let a = 1664525, b = 1013904223;
  for (; count > 0; count = Math.floor(count / 2)) {
    if (count % 2) seed = (Math.imul(a, seed) + b) >>> 0;
    b = Math.imul(a + 1, b);
    a = Math.imul(a, a);
  }
}
export function noisify(c, w, h, sz = 10) {
  const expected = w*h;
  w = Math.min(c.canvas.width, w);
  h = Math.min(c.canvas.height,h);
  const frame = c.getImageData(0, 0, w, h),
    d = frame.data;
  for (let i = 0; i < d.length; i += 4) {
    let k = rand(-sz, sz);
    d[i] += k;
    d[i + 1] += k;
    d[i + 2] += k;
  }
  c.putImageData(frame, 0, 0);
  skipNoise(expected-w*h);
}
export function paintMat(map, opts = {}) {
  return new T.MeshLambertMaterial({ map, ...opts });
}
export function tiling(type, scale) {
  const brick = type === 'brick';
  const map = surface(
    512,
    512,
    (c, w, h) => {
      c.fillStyle = brick ? '#e2d1c8' : '#b4afa4';
      c.fillRect(0, 0, w, h);
      const a = brick ? 23 : 8,
        b = brick ? 46 : 13;
      for (let j = 0; j < b; j++)
        for (let i = -1; i < a; i++) {
          let x = ((i + (j % 2) * 0.5) * w) / a,
            y = (j * h) / b;
          const v = Math.floor(rand(brick ? 231 : 229, 256));
          c.fillStyle = 'rgb(' + v + ',' + (v - rand(0, 4)) + ',' + (v - rand(0, 7)) + ')';
          c.fillRect(x + 1, y + 1, w / a - 1, h / b - 1);
        }
      noisify(c, w, h, brick ? 14 : 12);
    },
    true,
  );
  let m = paintMat(map);
  m.onBeforeCompile = (shader) => {
    shader.uniforms.stains = { value: textures.plaster };
    shader.fragmentShader =
      'uniform sampler2D stains;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
     #include <map_fragment>
     float v=texture2D(stains,vMapUv*.56).r;
     diffuseColor.rgb*=min(1.22,(.12+v*1.19));`,
      );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    vec3 p = (instanceMatrix * vec4(transformed,1.)).xyz;
    vec3 n = abs(normalize(mat3(instanceMatrix)*objectNormal));
    vMapUv=vec2( n.x>.6 ? p.z : p.x, n.y>.6 ? p.z : p.y )/${scale.toFixed(3)};
    #include <project_vertex>
   `,
    );
  };
  m.customProgramCacheKey = () => type + scale;
  return m;
}
export const night = { value: 0 };
// Repeated campus and stair signs share immutable artwork. Editable class
// labels have their own sign sheets and never enter this cache.
const labels = new Map();
export function labelTexture(txt, opts = {}) {
  const key = JSON.stringify([txt, opts]);
  let map = labels.get(key);
  if (!map) {
    const { w = 1024, h = 256 } = opts;
    map = surface(w, h, (c) => paintLabel(c, txt, opts));
    labels.set(key, map);
  }
  return map;
}

export function paintLabel(c, txt, opts = {}) {
  const {
    w = 1024,
    h = 256,
    ink = '#382e30',
    bg,
    brush = true,
    size = 172,
    margin = 0.08,
    vertical = false,
    font,
    relief = false,
  } = opts;
  if (bg) {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
  }
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.font =
    font ||
    (brush ? '' : '600 ') + size + 'px ' + (brush ? '"Brush","STKaiti",serif' : '"PingFang SC",sans-serif');
  const chars = Array.from(txt);
  const span = (vertical ? h : w) * (1 - 2 * margin);
  const cell = span / chars.length;
  const gap = Math.max(3, size * 0.07) + (relief ? 4 : 0);
  // Preserve the spacing of the large façade lettering. On a crowded sign,
  // allocate ink widths first, then share the remaining space between glyphs.
  const glyphs = chars.map((v) => {
    if (!v.trim()) return { v, width: size * (v === '　' ? 0.44 : 0.27), blank: true };
    const m = c.measureText(v);
    const leading = vertical ? m.actualBoundingBoxAscent : m.actualBoundingBoxLeft;
    const trailing = vertical ? m.actualBoundingBoxDescent : m.actualBoundingBoxRight;
    const width = leading + trailing;
    return Number.isFinite(width) && width > 0 ? { v, leading, trailing, width } :
      { v, leading: size / 2, trailing: size / 2, width: size };
  });
  const crowded = glyphs.some((g, i) => {
    const prev = glyphs[i - 1];
    return prev && !g.blank && !prev.blank && prev.trailing + g.leading + gap > cell;
  });
  const inkWidth = glyphs.reduce((total, g) => total + g.width, 0);
  const intervals = Math.max(1, chars.length - 1);
  const scale = crowded ? Math.min(1, span / (inkWidth + intervals * gap)) : 1;
  const spacing = (span - inkWidth * scale) / intervals;
  let cursor = margin * (vertical ? h : w);
  glyphs.forEach(({ v, leading, width, blank }, i) => {
    const middle = (vertical ? h : w) * margin + cell * (i + 0.5);
    const along = crowded ? cursor + (leading || 0) * scale : middle;
    cursor += width * scale + spacing;
    if (blank) return;
    const x = vertical ? w / 2 : along;
    const y = vertical ? along + (crowded ? 0 : size * 0.05) : h / 2 + size * 0.05;
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    if (relief) {
      c.shadowColor = '#40211392';
      c.shadowBlur = 6;
      c.shadowOffsetX = 5;
      c.shadowOffsetY = 7;
      c.fillStyle = '#68564e';
      c.fillText(v, 2, 3);
      c.shadowColor = 'transparent';
      c.fillStyle = '#fffbee';
      c.fillText(v, -2, -1);
    }
    c.fillStyle = ink;
    c.fillText(v, 0, 0);
    c.restore();
  });
}
export function makeKit(scene, shared) {
  const shapes = shared?.shapes ?? {
    box: new T.BoxGeometry(),
    plane: new T.PlaneGeometry(),
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 24),
    pole: new T.CylinderGeometry(0.5, 0.5, 1, 7),
    branch: new T.CylinderGeometry(0.58, 1, 1, 6),
    ball: new T.IcosahedronGeometry(1, 0),
    ball2: new T.IcosahedronGeometry(1, 1),
    ring: new T.TorusGeometry(1, 0.053, 5, 24),
  };
  const base = shared?.mat.base ?? masonry('plaster', 4, 0.48);
  const batches = new Map(),
    obj = new T.Object3D(),
    tmp = new T.Matrix4(),
    up = new T.Vector3(0, 1, 0);
  // Build the instance lists in pages, without retaining a Matrix4 and
  // a separate pair object for every brick, window and tree until bake().
  // Preserve the two cell coordinates at their original precision: even
  // a small rounding error there could move an instance to another draw.
  const transforms = [], tint = [];
  const pageSize=512;
  const walls = [],
    decks = [],
    rooms = [],
    blocks = [],
    flights = [],
    layout = [],
    trees = [];
  const mat = shared?.mat ?? {
    base,
    brick: tiling('brick', 3.2),
    gray: tiling('slate', 2.4),
    paving: masonry('pave', 3.7, 1.09),
    facade: masonry('gray', 5.6, 0.48),
    granite: masonry('grit', 2, 1.01),
    tile: masonry('tile', 3.04, 0.72),
    road: masonry('street', 5.4, 1.11),
    bark: paintMat(textures.bark),
    glass: glazing(night),
  };
  walls.decks = decks;
  walls.blocks = blocks;
  let origin = new T.Matrix4(),
    angle = 0,
    layer = '';
  const layers = new Map();
  function detailLayer(name, build, fixedWalls = false) {
    const prev = layer;
    layer = name;
    layers.set(name, { meshes: [], walls: [], visible: false, fixedWalls });
    build();
    layer = prev;
  }
  function setLayer(name, visible) {
    const item = layers.get(name);
    if (!item || item.visible === visible) return;
    item.visible = visible;
    for (const mesh of item.meshes) mesh.visible = visible;
    for (const wall of item.walls) wall.disabled = !visible;
  }
  function local(x, y, z, a, callback) {
    let restore = origin,
      old = angle;
    origin = origin.clone().multiply(new T.Matrix4().makeRotationY(a).setPosition(x, y, z));
    angle += a;
    callback();
    origin = restore;
    angle = old;
  }
  function put(key, x, y, z, w, h, d, col, m = base, rot = 0, cast = true, receive = true) {
    const id = [key, m.id, +cast, +receive, layer].join(':');
    let b = batches.get(id);
    if (!b) {
      b = { key, m, cast, receive, layer, items: [] };
      batches.set(id, b);
    }
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    if (rot?.isQuaternion) obj.quaternion.copy(rot);
    else if (Array.isArray(rot)) obj.rotation.set(...rot);
    else obj.rotation.set(0, rot, 0);
    obj.updateMatrix();
    tmp.multiplyMatrices(origin, obj.matrix);
    const i=tint.length;
    const slot=i%pageSize;
    if (!slot) transforms.push({
      matrix:new Float32Array(16*pageSize),
      coords:new Float64Array(2*pageSize),
    });
    const page=transforms[transforms.length-1];
    tmp.toArray(page.matrix,slot*16);
    page.coords[slot*2]=tmp.elements[12];
    page.coords[slot*2+1]=tmp.elements[14];
    tint.push(col);
    b.items.push(i);
  }
  function at(x, y, z) {
    return new T.Vector3(x, y, z).applyMatrix4(origin);
  }
  function footprint(x, z, w, d) {
    const p = at(x, 0, z);
    const ca = Math.abs(Math.cos(angle)),
      sa = Math.abs(Math.sin(angle));
    [w, d] = [ca * w + sa * d, sa * w + ca * d];
    return { x: p.x, z: p.z, w, d, y: p.y };
  }
  // A floor is a two-sided collision plane. Its edge must remain flush with
  // the first or last riser, so it does not include the player's body radius.
  function deck(x, z, w, d, y = 0) {
    const a = footprint(x, z, w, d);
    a.y += y;
    decks.push(a);
  }
  function ramp(x, from, to, w, y0, y1) {
    const a = footprint(x, (from + to) / 2, w, Math.abs(to - from));
    const s = at(x, y0, from),
      t = at(x, y1, to),
      gradient = (y1 - y0) / (to - from) ** 2;
    a.y += (y0 + y1) / 2;
    a.dx = (t.x - s.x) * gradient;
    a.dz = (t.z - s.z) * gradient;
    decks.push(a);
  }
  function wall(x, z, w, d, bottom = -4, top = 27, map = false) {
    const shape = footprint(x, z, w, d);
    shape.bottom = bottom + shape.y;
    shape.top = top + shape.y;
    if (layer && !layers.get(layer).fixedWalls) {
      shape.disabled = true;
      layers.get(layer).walls.push(shape);
    }
    walls.push(shape);
    if (map) layout.push(shape);
    return shape;
  }
  // Keep a separate flight height only on explicitly modelled railings.
  // If the same collider includes a retaining wall, keep its solid base.
  function railing(x, z, w, d, bottom, top, footing) {
    const barrier = wall(x, z, w, d, bottom, top);
    barrier.railing = true;
    if (footing !== undefined) barrier.footing = barrier.y + footing;
    return barrier;
  }
  function box(x, y, z, w, h, d, col, m, cast, receive) {
    put('box', x, y, z, w, h, d, col, m, 0, cast, receive);
  }
  function ground(x, z, w, d, col, y = 0, m) {
    box(x, y - 0.08, z, w, 0.16, d, col, m, false, true);
  }
  function pole(x, y, z, r, h, col, n = 7, m) {
    put(n > 7 ? 'cyl' : 'pole', x, y, z, r * 2, h, r * 2, col, m);
  }
  function stick(a, b, r, col, taper = true, m, cast = true) {
    let start = new T.Vector3(...a),
      delta = new T.Vector3(...b).sub(start),
      mid = start.addScaledVector(delta, 0.5);
    const len = delta.length();
    if (len < 0.001) return;
    put(
      taper ? 'branch' : 'pole',
      mid.x,
      mid.y,
      mid.z,
      taper ? r : 2 * r,
      len,
      taper ? r : 2 * r,
      col,
      m,
      new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
      cast,
    );
  }
  // A repeated sign texture can share a material and a draw within a
  // kit. Keep authored materials and individual options independent.
  const boards = new WeakMap();
  function board(x, y, z, w, h, map, ang = 0, extra) {
    let m = map.isMaterial ? map : extra ? null : boards.get(map);
    if (!m) {
      m = paintMat(map, { alphaTest: 0.36, ...extra });
      if (!extra) boards.set(map, m);
    }
    put('plane', x, y, z, w, h, 1, 0xffffff, m, ang, false);
  }
  const visibility=scene.isScene ? staticVisibility() : null;
  function bake() {
    const color = new T.Color();
    for (let { key, m, cast, receive, items, layer } of batches.values()) {
      // Split large repeated meshes into spatial batches. Street railings and
      // vehicle bays behind the camera should not cost a full draw of the block.
      const cells = new Map();
      // Split expensive geometry more finely, without adding a separate
      // draw for every low-poly sign, lamp or street marking.
      const shape = shapes[key];
      const vertices = shape.index?.count ?? shape.attributes.position.count;
      const cellWidth = visibility && !m.transparent ? 96 : vertices * items.length > 240000 ? 35 : 68;
      for (const it of items) {
        const {coords}=transforms[Math.floor(it/pageSize)];
        const j=it%pageSize*2;
        const id = items.length > 680
          ? Math.floor((coords[j]+30)/cellWidth)+'/'+Math.floor((coords[j+1]+6)/cellWidth)
          : 0;
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id).push(it);
      }
      for (const group of cells.values()) {
        const mesh = new T.InstancedMesh(shapes[key], m, group.length);
        const dst=mesh.instanceMatrix.array;
        for(let i=0; i<group.length; i++){
          const item=group[i], from=item%pageSize*16;
          const {matrix}=transforms[Math.floor(item/pageSize)];
          for(let j=0;j<16;j++) dst[i*16+j]=matrix[from+j];
          mesh.setColorAt(i,color.set(tint[item]));
        }
        mesh.castShadow = cast;
        mesh.receiveShadow = receive;
        if (layer) {
          const detail = layers.get(layer);
          detail.meshes.push(mesh);
          mesh.visible = detail.visible;
        }
        mesh.computeBoundingSphere();
        // Baked transforms live in the instance buffer. The identity
        // transform of their parent mesh never changes between frames.
        mesh.matrixAutoUpdate = false;
        if (!layer) visibility?.register(mesh);
        scene.add(mesh);
      }
    }
    batches.clear();
    transforms.length=tint.length=0;
  }
  const ao = shared?.ao ?? paintMat(
    surface(64, 64, (c, w) => {
      let g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, '#221533ac');
      g.addColorStop(0.5, '#2b1a3c55');
      g.addColorStop(1, '#331a3200');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
    }),
    { transparent: true, depthWrite: false, opacity: 0.45 },
  );
  function contact(x, z, w, d, y = 0.058) {
    board(x, y, z, w, d, ao, [-half, 0, 0]);
  }
  return {
    mat,
    shapes,
    put,
    box,
    ground,
    pole,
    stick,
    board,
    wall,
    railing,
    local,
    bake,
    visibility,
    detailLayer,
    layers,
    setLayer,
    contact,
    ao,
    trees,
    layout,
    walls,
    deck,
    ramp,
    decks,
    rooms,
    blocks,
    flights,
    at,
    footprint,
    bearing: () => angle,
    scene,
  };
}
