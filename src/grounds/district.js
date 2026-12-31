import { westHouses } from '../streets/west-houses.js';
import { wenchangX, YARD } from './terrain.js';
// A loose impression of the tree-lined blocks outside the school, not GIS data.
import * as T from 'three';
import { rand, pick, PI, TAU, half, paintMat, surface } from '../engine/kit.js';
export function district(k) {
  const { mat, box, put, ground, local, scene, stick, pole, shapes, wall } = k;
  westHouses(k);
  const hill = new T.BufferGeometry(),
    vertices = [],
    indices = [],
    colors = [];
  for (let layer = 0; layer < 3; layer++) {
    const tint = new T.Color([0x80969d, 0x8fa9b0, 0xa6bbbe][layer]);
    for (let i = 0; i <= 320; i++) {
      let a = (i / 320) * TAU,
        angle = a + 0.78 * layer;
      let d = 338 + layer * 82 + 14 * Math.cos(11 * a) + 7 * Math.sin(16 * angle);
      // Leave the far side of the hotel clear of the foothills.
      d+=92*Math.min(1,Math.max(0,(Math.cos(a+.548)-.9)/.074));
      let h =
        21 +
        16 * layer +
        14 * Math.sin(angle * 7) +
        11 * Math.sin(17 * angle + 0.2) +
        3 * Math.cos(39 * angle) +
        rand(-2, 2);
      let first = vertices.length / 3;
      for (let row = 0; row < 3; row++) {
        let r = d - (2 - row) * 27;
        vertices.push(
          r * Math.sin(a),
          row === 0 ? -14 : row === 1 ? 0.48 * h + 3 * Math.sin(a * 19) : h,
          r * Math.cos(a),
        );
        colors.push(
          ...tint
            .clone()
            .multiplyScalar(0.65 + 0.26 * row + rand(-0.05, 0.05))
            .toArray(),
        );
      }
      if (i > 0)
        for (let j = 0; j < 2; j++) {
          let f = first + j;
          indices.push(f - 3, f, f - 2, f - 2, f, f + 1);
        }
    }
  }
  hill.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  hill.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  hill.setIndex(indices);
  scene.add(
    new T.Mesh(
      hill,
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        fog: false,
        transparent: true,
        opacity: 0.58,
      }),
    ),
  );
  // Small streets and sidewalk strips, chalky lane markings and courtyards.
  for (let x of [-207, -150, -68, 76, 144, 208]) {
    ground(x, -84, 12, 365, 0xbbb8a6, -1.452);
    ground(x, -84, 8, 365, 0x73777a, -1.385);
    for (let z = -200; z < 99; z += 8) ground(x, z, 0.12, 3.3, 0xf4de9a, -1.35);
  }
  for (let z of [-174, -111, -53, 19, 91, 163]) {
    const inner = Math.abs(z) < 100;
    for (let s of [-1, 1]) {
      const width = inner ? 204 : 275;
      ground((275 - width / 2) * s, z, width, 10, 0xb0aa97, -1.42);
      ground((275 - width / 2) * s, z, width, 6.6, 0x757678, -1.33);
    }
  }
  // Tree-lined streets and red clay-tiled roofs visible beyond the wall.
  function grove(x, z, sz) {
    if (z >= -100 && z <= 91 && Math.abs(x - wenchangX(z)) < 7.81)
      x = wenchangX(z) + (x < wenchangX(z) ? -8.2 : 8.2);
    if (x > YARD.alleyX && x < -69 && Math.abs(z - YARD.turnZ) < 5.2)
      z = YARD.turnZ + (z < YARD.turnZ ? -5.63 : 5.63);
    pole(x, sz * 1.64 - 1.5, z, 0.24 * sz, sz * 3.65, 0x665440, 6, mat.base);
    for (let b = 0; b < 3; b++) {
      const a = b * 2.2;
      const X = x + Math.sin(a) * sz * 1.22,
        Z = z + Math.cos(a) * sz * 1.22,
        Y = sz * (4.16 + rand(-0.54, 0.81));
      const tint = pick([0x5b8538, 0x7e9236, 0x799a4a, 0x497333]);
      const laneTree =
        z < 92 &&
        z > -123 &&
        ((x > 75 && x < 95 && z < -61 && z > -97) || Math.abs(x - wenchangX(z)) < 22 || (x > -147 && x < -49 && Math.abs(z - YARD.turnZ) < 18.25));
      if (laneTree) {
        for (let j = 0; j < 8; j++)
          put(
            'plane',
            X + sz * 0.69 * Math.sin(j * 2.18),
            Y + sz * 0.66 * Math.cos(j * 3.62),
            Z + sz * 0.57 * Math.cos(j * 2.18),
            sz * 2.733,
            sz * 2.63,
            1,
            tint,
            mat.foliage,
            [-j * 0.47, a + j * 0.9, 0.16, 'YXZ'],
            false,
          );
      } else put('ball', X, Y, Z, sz * 1.98, sz * 1.38, sz * 1.79, tint, mat.base, a, true);
      if (Math.abs(x) < 115 && Math.abs(z) < 150) {
        for (let j = 0; j < 4; j++)
          put(
            'plane',
            X + sz * Math.sin(j * 1.83),
            Y + sz * (j === 3 ? 1.5 : 0.3),
            Z + sz * Math.cos(j * 1.83),
            sz * 5.09,
            sz * 4.8,
            1,
            j === 3 ? 0x92ac56 : tint,
            mat.foliage,
            [-0.47 - j * 0.28, j * 1.68, 0, 'YXZ'],
            false,
          );
      }
    }
  }
  for (let s of [-1, 1]) {
    for (let x = -71; x <= 74; x += 8.71) grove(x, -103 + rand(-0.7, 0.7) + s * 2.1, rand(0.83, 1.22));
    for (let z = -92; z < 70; z += 9) grove(s * (s === -1 ? 78 : 82), z + rand(-1, 1), rand(0.83, 1.29));
    for (let i = 0; i < 64; i++) grove(rand(90, 218) * s, rand(-182, 66), rand(1.1, 1.94));
  }
}
