import { constrained, recovering } from './viewport.mjs';
import * as T from 'three';
import { liveSurface } from './kit.js';

// Combine similarly sized, opaque signs into pages of quads. The page
// tracks its own dirty state so swapping two room labels doesn't touch
// the other wings, and repeated door numbers share the same tile.
export function signSheets(k, name, width, height, columns, rows, mobileScale, lit = false) {
  const scale = constrained ? mobileScale * (recovering ? .57 : .73)
    : matchMedia('(pointer:coarse)').matches ? mobileScale : 1;
  const w = Math.ceil(width * scale),
    h = Math.ceil(height * scale),
    pad = 4;
  const strideX = w + pad * 2,
    strideY = h + pad * 2;
  const entries = [],
    cache = new Map();
  function add(x, y, z, dx, dy, bg, paint, key) {
    let slot = cache.get(key);
    if (!slot) {
      slot = { bg, paint, corners: [] };
      entries.push(slot);
      if (key !== undefined) cache.set(key, slot);
    }
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const p = k.at(x + (sx * dx) / 2, y + (sy * dy) / 2, z);
      slot.corners.push(p.x, p.y, p.z);
    }
    return () => slot.refresh?.();
  }
  function bake() {
    const count = columns * rows;
    for (let start = 0; start < entries.length; start += count) {
      const page = entries.slice(start, start + count);
      const W = strideX * Math.min(page.length, columns);
      const H = strideY * Math.ceil(page.length / columns);
      const map = liveSurface(W, H);
      map.name = name;
      const c = map.image.getContext('2d');
      const positions = [],
        uv = [],
        index = [];
      for (const [i, slot] of page.entries()) {
        const x = (i % columns) * strideX + pad,
          y = Math.floor(i / columns) * strideY + pad;
        slot.refresh = () => {
          c.save();
          c.fillStyle = slot.bg;
          c.fillRect(x - pad, y - pad, strideX, strideY);
          c.translate(x, y);
          c.scale(w / width, h / height);
          slot.paint(c);
          c.restore();
          map.needsUpdate = true;
        };
        slot.refresh();
        for (let j = 0; j < slot.corners.length; j += 12) {
          const q = positions.length / 3 + j / 3;
          index.push(q, q + 1, q + 2, q, q + 2, q + 3);
          uv.push(
            x / W,
            1 - (y + h) / H,
            (x + w) / W,
            1 - (y + h) / H,
            (x + w) / W,
            1 - y / H,
            x / W,
            1 - y / H,
          );
        }
        positions.push(...slot.corners);
        slot.corners = null;
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      const material = lit ? new T.MeshLambertMaterial({ map }) : new T.MeshBasicMaterial({ map });
      const mesh = new T.Mesh(geometry, material);
      mesh.name = name;
      mesh.receiveShadow = lit;
      mesh.matrixAutoUpdate = false;
      k.scene.add(mesh);
    }
    entries.length = 0;
    cache.clear();
  }
  return { add, bake };
}
