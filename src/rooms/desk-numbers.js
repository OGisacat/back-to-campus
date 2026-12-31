import * as T from 'three';
import { surface } from '../engine/kit.js';
// Red ink on the plywood sides, a detail visible in the 2016 class photos.
// A single texture and one mesh cover every desk in a room. No student data.
const atlases = new Map();
export function deskNumbers(group, plan) {
  const { seats: line, rows: seatRows, desk: deskX, span } = plan;
  if (!atlases.has(plan)) {
    const map = surface(128 * line.length, 40 * seatRows, (c, w, h) => {
      c.fillStyle = '#ddc292';
      c.fillRect(0, 0, w, h);
      c.font = 'bold 29px "Courier New",monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 0; i < seatRows; i++)
        for (let j = 0; j < line.length; j++) {
          c.fillStyle = (i + j) % 3 ? '#a0452d' : '#ad4f34';
          c.fillText(
            '云附·' + String(i * line.length + j + 1).padStart(2, '0'),
            j * 128 + 64,
            i * 40 + 22,
            112
          );
        }
    });
    map.anisotropy = 4;
    const pos = [],
      uv = [],
      idx = [];
    for (let i = 0; i < seatRows; i++)
      for (let j = 0; j < line.length; j++) {
        // Only the outward ends are visible on a shared two-seat box.
        const side = j % 2 === 0 ? 1 : -1;
        const x = deskX(i),
          z = (line[j] + line[j ^ 1]) / 2 + side * (span / 2 + 0.0005);
        const off = pos.length / 3;
        for (const [sx, sy] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          pos.push(x + sx * side * 0.114, 0.63 + 0.034 * sy, z);
          uv.push((j + 0.5 + sx * 0.48) / line.length, 1 - (i + 0.5 - sy * 0.46) / seatRows);
        }
        idx.push(off, off + 1, off + 2, off, off + 2, off + 3);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    atlases.set(plan, new T.Mesh(geo, new T.MeshLambertMaterial({ map })));
  }
  group.add(atlases.get(plan).clone());
}
