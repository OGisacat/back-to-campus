import * as T from 'three';
import { uploadInstances } from '../engine/static-visibility.js';
import { clamp, half } from '../engine/kit.js';
// The campus shadow map is static. Project the articulated figures onto their
// respective floors at a lower frequency in one atlas. Drawing the same opaque
// colour into a mask avoids dark overlap where arm, jacket and leg meet.
export function castShadows(group, count) {
  // WebGL uploads a CanvasTexture in full. Use small, reusable atlases
  // for indoor views while keeping 80 pixels per silhouette at every size.
  const cols = 8, tile = 80, maxRows = Math.ceil(count / cols);
  const atlases = new Map();
  function atlas(rows) {
    if (atlases.has(rows)) return atlases.get(rows);
    const canvas = document.createElement('canvas');
    canvas.width = cols * tile;
    canvas.height = rows * tile;
    const tex = new T.CanvasTexture(canvas);
    tex.minFilter = tex.magFilter = T.LinearFilter;
    tex.generateMipmaps = false;
    const page = { rows, tex, g: canvas.getContext('2d') };
    atlases.set(rows, page);
    return page;
  }
  let { rows, tex, g } = atlas(1);
  const mat = new T.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.336,
    polygonOffset: true,
    polygonOffsetFactor: -0.5,
  });
  // Separate the atlas slot (one per figure) from the receiving planes.
  // On stairs the same projected silhouette is clipped to each real tread
  // instead of hanging diagonally over the nosings.
  const capacity = count + 220;
  const plane = new T.PlaneGeometry(1, 1);
  const rect = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  rect.setUsage(T.DynamicDrawUsage);
  plane.setAttribute('shadowRect', rect);
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec4 shadowRect;\n' +
      s.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
       vMapUv = shadowRect.xy + (uv - .5) * shadowRect.zw;`,
      );
  };
  const mesh = new T.InstancedMesh(plane, mat, capacity);
  mesh.name = 'Cast shadows';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  group.add(mesh);
  let stamp = -1,
    oldLight = -1,
    cameraKey = null,
    slot = 0,
    pieces = 0,
    sunX = 0,
    sunZ = 0,
    dirty = false,
    cx,
    cz,
    y,
    gx,
    gz,
    u,
    v,
    px,
    pz,
    b,
    span;
  const p = new T.Vector3(),
    rot = new T.Matrix4();
  function begin(sec, dusk, eye, changed, visibleCount) {
    if (!visibleCount) {
      mesh.count = 0;
      mesh.visible = dirty = false;
      return;
    }
    const at = Math.floor(eye.x / 5) * 1048576 + Math.floor(eye.z / 5) * 1024 + Math.floor(eye.y / 5);
    const index = Math.floor(sec * 24 + 0.0001);
    dirty = changed || index !== stamp || oldLight !== dusk || cameraKey !== at;
    cameraKey = at;
    if (!dirty) return;
    stamp = index;
    oldLight = dusk;
    const a = Math.round(dusk * 4) / 4,
      light = 1.096 - 0.837 * a;
    u = clamp((0.517 - 1.577 * a) / light, -1.49, 0.9);
    v = clamp((0.614 - 0.434 * a) / light, -1.1, 1.06);
    span = 2.394 + Math.max(0.52, Math.hypot(u, v)) * 0.941;
    mat.opacity = 0.33 - 0.168 * dusk;
    slot = pieces = 0;
    sunX = u;
    sunZ = v;
    const needed = visibleCount <= cols ? 1 : visibleCount <= cols * 3 ? Math.min(3, maxRows) : maxRows;
    if (needed !== rows) {
      ({ rows, tex, g } = atlas(needed));
      mat.map = tex;
    }
    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = g.fillStyle = '#241d27';
  }
  function start(x, z, floor, dx, dz, shade, patches) {
    if (!dirty) return;
    const col = slot % cols,
      row = Math.floor(slot / cols);
    g.save();
    g.beginPath();
    g.rect(col * tile + 1, row * tile + 1, tile - 2, tile - 2);
    g.clip();
    g.globalAlpha = patches && shade ? 0.38 : shade ? 0.175 : 0.93;
    u = patches && shade ? sunX * 0.26 : sunX;
    v = patches && shade ? sunZ * 0.26 : sunZ;
    if (patches) dx = dz = 0;
    px = (col + 0.5) * tile;
    pz = (row + 0.5) * tile;
    gx = dx;
    gz = dz;
    b = 1 / Math.max(0.63, 1 - gx * u - gz * v);
    cx = x - 0.787 * u;
    cz = z - 0.787 * v;
    y = floor + (cx - x) * gx + (cz - z) * gz;
    rot.set(span, 0, 0, cx, gx * span, -gz * span, 1, y + 0.009, 0, -span, 0, cz, 0, 0, 0, 1);
    const tx = (col + 0.5) / cols,
      tz = 1 - (row + 0.5) / rows;
    if (!patches) {
      rect.setXYZW(pieces, tx, tz, 1 / cols, 1 / rows);
      mesh.setMatrixAt(pieces++, rot);
    } else {
      // The crop must move as the receiver drops below the reference
      // height. Clip to the atlas cell as well as to the tread polygon.
      for (const h of patches) {
        const ox = cx + (h.y - y) * u,
          oz = cz + (h.y - y) * v;
        const x0 = Math.max(h.x - h.w / 2, ox - span * 0.493),
          x1 = Math.min(h.x + h.w / 2, ox + span * 0.493);
        const z0 = Math.max(h.z - h.d / 2, oz - span * 0.493),
          z1 = Math.min(h.z + h.d / 2, oz + span * 0.493);
        if (x1 <= x0 || z1 <= z0 || pieces >= capacity - count + slot) continue;
        const mx = (x0 + x1) / 2,
          mz = (z0 + z1) / 2;
        rot.set(x1 - x0, 0, 0, mx, 0, 0, 1, h.y + 0.008, 0, z0 - z1, 0, mz, 0, 0, 0, 1);
        rect.setXYZW(
          pieces,
          tx + (mx - ox) / (span * cols),
          tz - (mz - oz) / (span * rows),
          (x1 - x0) / (span * cols),
          (z1 - z0) / (span * rows),
        );
        mesh.setMatrixAt(pieces++, rot);
      }
    }
    slot++;
  }
  function capsule(m, h1, h2, width) {
    p.set(0, h1, 0).applyMatrix4(m);
    let h = (p.y - y - gx * (p.x - cx) - gz * (p.z - cz)) * b;
    const x = px + ((p.x - h * u - cx) * tile) / span,
      z = pz + ((p.z - h * v - cz) * tile) / span;
    p.set(0, h2, 0).applyMatrix4(m);
    h = (p.y - y - gx * (p.x - cx) - gz * (p.z - cz)) * b;
    g.lineWidth = (width * tile) / span;
    g.beginPath();
    g.moveTo(x, z);
    g.lineTo(px + ((p.x - h * u - cx) * tile) / span + 0.012, pz + ((p.z - h * v - cz) * tile) / span);
    g.stroke();
  }
  function part(name, model) {
    if (!dirty) return;
    if (name.startsWith('jacket')) capsule(model, 0.041, 0.415, 0.362);
    else if (name === 'head' || name === 'tie') capsule(model, 0.066, 0.205, 0.175);
    else if (name === 'ball') capsule(model, -0.011, 0.009, 0.228);
    else if (name === 'wave' || name === 'peace') capsule(model, -0.175, 0.087, 0.075);
    else if (name.startsWith('leg') || name.startsWith('calf')) capsule(model, -0.397, -0.014, 0.143);
    else if (name.startsWith('sleeve') || name.startsWith('hand'))
      capsule(model, name.startsWith('hand') ? -0.33 : -0.276, 0.001, 0.109);
    else if (name.startsWith('trainer')) capsule(model, -0.046, 0.02, 0.142);
    else if (name.startsWith('bag')) capsule(model, 0.109, 0.316, 0.318);
  }
  return {
    begin,
    start,
    part,
    stop() {
      if (dirty) g.restore();
    },
    finish() {
      if (dirty) {
        mesh.count = pieces;
        mesh.visible = pieces > 0;
        if (!mesh.visible) return;
        uploadInstances(rect, 0, pieces);
        tex.needsUpdate = true;
        uploadInstances(mesh.instanceMatrix, 0, pieces);
      }
    },
  };
}
