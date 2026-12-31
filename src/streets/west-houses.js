// The alternating horizontal bands of the North Yard flats are clear in
// school photographs from 2014 and 2015. These are scenery, with no interiors.
import { pick, rand, half, PI } from '../engine/kit.js';
export function westHouses(k) {
  const { local, box, put, mat, stick, pole } = k;
  const clay = [0x915240, 0x835444, 0x946454, 0x9d5e43, 0x855748];
  const lime = [0xe2dccd, 0xd7d3c1, 0xe4dfce, 0xc8c5bd];
  const frame = [0xeee7df, 0xd7e1e1, 0xc9c2b3, 0xcad5d8];
  const azure = [0x7596a4, 0x9daebb, 0x496872, 0x7697a3, 0x394a4f];
  const planes = [
    [-93.2, -71.5, 31, 12.5, 5, 0.024],
    [-100.7, -42.79, 36, 11.32, 5, -0.007],
    [-92.28, -18.27, 37.45, 13.9, 5, 0.058],
    [-94.93, 5.78, 32.74, 12.862, 5, 0.029],
    [-97.17, 31.27, 36.24, 13.28, 6, -0.038],
    [-93.71, 55.61, 31.68, 12.83, 5, 0.018],
  ];
  for (let [i, [x, z, w, d, f, ang]] of planes.entries())
    local(x, -1.29, z, ang, () => {
      const h = f * 3.09;
      // The scenery is outside the footpath. Bound each actual building,
      // preserving the gaps between gables instead of an extra row of blocks.
      k.wall(0, 0, w, d, 0, h + 0.228);
      const stripe = clay[i % clay.length],
        wall = pick(lime);
      box(0, h / 2, 0, w, h, d, wall, mat.facade);
      box(0, 0.53, 0, w + 0.13, 1.28, d + 0.13, 0x797770, mat.granite);
      for (let l = 0; l < f; l++) {
        const y = l * 3.09;
        box(0, y + 2.907, 0, w + 0.082, 1.356, d + 0.081, stripe, mat.base, false);
        box(0, y + 3.532, 0, w + 0.12, 0.051, d + 0.15, 0x7a5040, mat.base, false);
        // One narrow window stack on the end gable visible from the track.
        if (i === 2 || i === 4) {
          box(w / 2 + 0.06, y + 1.33, 0, 0.076, 1.74, 0.785, 0xbab3a3, mat.base, false);
          box(w / 2 + 0.115, y + 1.33, 0, 0.06, 1.58, 0.6, 0x3f4d55, mat.base, false);
          box(w / 2 + 0.158, y + 1.72, 0, 0.056, 0.047, 0.605, 0xc9c2b1, mat.base, false);
        }
        for (let s of [-1, 1]) {
          local(0, y, (s * d) / 2, s > 0 ? 0 : PI, () => {
            for (let j = 0; j < 9; j++) {
              const x = w * ((j + 0.5) / 9 - 0.5),
                wide = j % 3 === 2;
              const a = pick(frame),
                ww = wide ? 2.58 : 1.74;
              box(x, 1.566, 0.14, ww + 0.145, 1.567, 0.102, a, mat.base, false);
              for (let n = 0; n < 3; n++) {
                box(
                  x + ((n - 1) * ww) / 3,
                  1.572,
                  0.21,
                  ww / 3 - 0.049,
                  1.411,
                  0.058,
                  pick(azure),
                  mat.base,
                  false,
                );
              }
              box(x, 1.879, 0.256, ww, 0.051, 0.063, a, mat.base, false);
              if (wide) {
                box(x, 0.476, 0.559, 3.019, 0.87, 1.065, 0xb8b4a1, mat.facade);
                box(x, 1.417, 1.008, 2.966, 1.022, 0.057, pick(azure), mat.base, false);
                for (let n = 0; n < 5; n++)
                  box(x + (n - 2) * 0.737, 1.565, 1.084, 0.044, 1.431, 0.061, a, mat.base, false);
                box(x, 2.325, 0.563, 3.098, 0.11, 1.267, pick(frame));
                box(x, 1.958, 1.07, 2.97, 0.091, 0.101, a, mat.base, false);
                if (rand() < 0.55)
                  box(
                    x - 0.633,
                    1.281,
                    1.128,
                    0.628,
                    0.665,
                    0.027,
                    pick([0xb08c78, 0x8a9c93, 0xc1b890, 0x72869a]),
                    mat.base,
                    false,
                  );
              } else if (rand() < 0.209) {
                box(x + 1.283, 1.279, 0.231, 0.728, 0.479, 0.437, 0xd7d5cc);
                put(
                  'cyl',
                  x + 1.341,
                  1.316,
                  0.461,
                  0.367,
                  0.029,
                  0.367,
                  0x646466,
                  mat.base,
                  [half, 0, 0],
                  false,
                );
              }
            }
          });
        }
      }
      for (let s of [-1, 1]) {
        box(w / 2 + 0.058, h / 2, d * s * 0.45, 0.104, h, 0.111, 0xa69f8e);
        box(0, h + 0.089, (s * d) / 2, w + 0.37, 0.393, 0.193, 0x746c61);
      }
      box(0, h + 0.164, 0, w + 0.342, 0.127, d + 0.34, 0xa7a294);
      for (let j = -1; j <= 1; j++) {
        const u = j * w * 0.301;
        box(u, h + 0.778, -0.22, 3.929, 1.274, 3.691, pick(lime), mat.facade);
        box(u, h + 1.461, -0.27, 4.038, 0.172, 3.92, 0xa5a095);
        // Rooftop tanks, solar collectors and aerials.
        for (let v = 0; v < 3; v++) {
          if (rand() < 0.25) continue;
          const tx = u + (v - 1) * 2.689,
            zz = d * 0.316;
          put('cyl', tx, h + 1.276, zz, 0.51, 1.76, 0.51, [0x6387a9,0xc0c6cb,0x935343,0x668ab5,0xc9b48c][(i+v+j+1)%5], mat.base, [0, 0, half]);
          put('box', tx, h + 0.741, zz + 0.591, 1.567, 0.071, 1.515, 0x465f68, mat.base, [0.748, 0, 0]);
          for (let s of [-1, 1]) {
            stick([tx + s * 0.662, h + 0.284, zz], [tx + s * 0.662, h + 1.336, zz], 0.034, 0x777d77, false);
            stick(
              [tx + s * 0.662, h + 1.276, zz],
              [tx + s * 0.662, h + 0.246, zz + 1.21],
              0.035,
              0xa7a797,
              false,
            );
          }
        }
      }
      if (i % 2 === 0) {
        pole(1, h + 1.738, 1.97, 0.023, 3.143, 0x484441);
        for (let j = 0; j < 5; j++)
          box(1, h + 3.079, j * 0.19 + 1.6, 0.631, 0.023, 0.017, 0x464643, mat.base, false);
      }
    });
}
