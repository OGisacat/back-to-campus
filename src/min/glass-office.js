import * as T from 'three';
import { half } from '../engine/kit.js';
import { MIN_RISE as rise, minBase, MIN_ATRIUM as atrium, MIN_HALL as hall } from '../grounds/terrain.js';

// Source views: the school's /images/banner/3.jpg and the courtyard
// photographs of 2017 and 2021. The upper window bank, pale piers and
// narrower brick bays sit on ONE projecting floor above the entrance.
// Each window bank fronts the open landing in front of the lift.
export function hallWindows(k) {
  const { box, local, put, mat, wall, deck, contact } = k;
  const { left, right, back, front } = atrium;
  const mid = (left + right) / 2,
    w = right - left,
    dz = front - back;
  const white = 0xf1ecdc,
    stone = 0xd4c9ae,
    brick = 0xb66852;
  const glass = new T.MeshPhongMaterial({
    color: 0x8eabb8,
    opacity: 0.165,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    shininess: 54,
  });
  const stoneLight = new T.MeshLambertMaterial({ emissive: 0xbca88a, emissiveIntensity: 0.18 });
  const seat = (x, y, z, l, h, d, c, m = mat.base) => box(x, y, z, l, h, d, c, m, false);
  const panes = (width, count) => {
    const step = width / count;
    put('plane', 0, 1.981, 0.012, width, 2.977, 1, 0xc6d1d2, glass, 0, false, false);
    for (let i = 0; i <= count; i++) seat(step * i - width / 2, 1.976, 0.051, 0.062, 3.033, 0.115, white);
    for (const y of [0.487, 1.319, 2.697, 3.465]) seat(0, y, 0.067, width + 0.026, 0.067, 0.128, white);
    // The red rails are inside the windows, visible from the courtyard.
    for (const y of [.623,.84,1.056,1.272]) seat(0, y, -.166, width, y>1.2?.057:.031,.045,0x78372e);
    for (let i = 0; i < count; i++)
      seat(step * (i + 0.5) - width / 2, 0.876, -0.166, 0.038, .816, 0.041, 0x82463a);
    if (count === 2) seat(0, 1.997, 0.061, 0.049, 1.398, 0.136, 0xece4d3);
  };
  local(0, minBase, 0, 0, () => {
    // Continuous shell, white ribbons and the high window heads. Keep the
    // mullions on the same axes on all five floors.
    const cut = left + 5.11;
    for (let i = 1; i <= 5; i++) {
      const y = i * 4;
      local(0, y, 0, 0, () => {
        deck(mid, (front + back) / 2, w, dz);
        box(mid, -0.111, (front + back) / 2, w, 0.222, dz, 0xe2daca);
        seat(mid, -0.227, (front + back) / 2, w, 0.028, dz, 0xf6efde);
        // The folded fabric and inside railing project past the glass.
        // Keep the eye clear even at the uncovered end of the window shelf.
        wall(mid, front, w, 0.142, 0, 4).pad = 0.353;
        for (const [x0, x1, color, material] of [
          [left, cut, white, mat.facade],
          [cut, right, brick, mat.brick],
        ]) {
          const x = (x0 + x1) / 2,
            l = x1 - x0;
          box(x, 0.224, front, l, 0.47, 0.175, color, material);
          box(x, 3.752, front, l, 0.55, 0.175, i === 5 && x0 === left ? white : color, material);
          seat(x, 0.038, front + 0.093, l + 0.07, 0.203, 0.203, white);
        }
        const stripes = [
          [left, left + 0.31, white],
          [left + 4.826, cut + 0.13, white],
          [left + 6.371, left + 7.412, brick],
          [right - 0.994, right, brick],
        ];
        for (const [a, b, color] of stripes)
          box(
            (a + b) / 2,
            2,
            front + 0.039,
            b - a,
            3.962,
            0.247,
            color,
            color === brick ? mat.brick : mat.facade
          );
        // White reveals and a low tiled sill face the landing. The red
        // facing brick only belongs on the courtyard side.
        for(const [a,b] of stripes)seat((a+b)/2,1.987,front-.107,b-a+.011,3.88,.049,white,mat.facade);
        seat(mid,.249,front-.128,w-.16,.467,.074,0xe6e5dc,mat.tile);
        seat(mid,.466,front-.116,w-.12,.052,.189,stone,mat.granite);
        seat(mid,3.644,front-.12,w-.16,.38,.073,white);
        for (const [a, b, n] of [
          [left + 0.31, left + 4.826, 4],
          [cut + 0.13, left + 6.371, 1],
          [left + 7.412, right - 0.994, 2],
        ])
          local((a + b) / 2, 0, front + 0.024, 0, () => panes(b - a, n));
        // Extend the tiled landing right up to the guard inside the
        // windows. Leave the centre and the route from the lift empty.
        seat(mid,.006,(back + front)/2,w-.19,.014,dz-.15,0xe1ccaa,mat.granite);
        // A single row at the windows, leaving the landing clear at the stairs.
        const centreZ = (back + front) / 2;
        for(const centre of [left+2.813,right-2.592]) {
          for(const t of [-1,0,1])
            seat(centre+t*1.853,.018,centreZ,.265,.007,2.085,0xb97762,mat.granite);
          for(const side of [-1,1])for(const cell of [-1,1])
            seat(centre+cell*.9265,.018,centreZ+side*.91,1.593,.007,.265,0xb97762,mat.granite);
          seat(centre,3.682,centreZ,1.156,.068,.268,0xc3bfb6);
          seat(centre,3.64,centreZ,1.049,.022,.206,0xfffcf1,stoneLight);
        }
        // At the end of the restored lift bank the landing looks east
        // over the court. The glass and red guard run beside the outer car.
        const span = back - hall.back;
        local(right, 0, (back+hall.back)/2, half, () => {
          wall(0,0,span,.2,0,4).pad=.134;
          box(0,.228,0,span,.47,.17,brick,mat.brick);
          box(0,3.751,0,span,.551,.17,white,mat.facade);
          seat(0,.425,-.103,span,.074,.206,stone,mat.granite);
          for(const side of [-1,1]){
            box(side*(span/2-.12),2,.014,.241,3.99,.192,brick,mat.brick);
            seat(side*(span/2-.12),2,-.119,.242,3.91,.083,white);
          }
          panes(span-.48,3);
        });
        // The side face is visible from both the ramp and the north gallery.
        wall(left,(back+front)/2,.177,dz,0,4).pad=.129;
        wall(right,(back+front)/2,.177,dz,0,4).pad=.129;
        // One side window between corner piers. Its reveals follow the
        // shorter floor plate instead of extending past its back wall.
        local(right,0,centreZ,half,()=>{
          box(0,.231,0,dz,.462,.171,brick,mat.brick);
          box(0,3.748,0,dz,.503,.171,white,mat.facade);
          for (const side of [-1,1]) {
            const end=side*(dz/2-.145);
            box(end,2,0,.29,3.842,.169,brick,mat.brick);
            seat(end,1.962,-.105,.296,3.831,.052,white);
          }
          seat(0,.221,-.107,dz,.441,.07,0xe6e5dc,mat.tile);
          seat(0,3.664,-.107,dz,.399,.07,white);
          panes(dz-.58,3);
        });
        const innerWest=left+.089;
        seat(innerWest,1.979,centreZ,.05,3.82,dz,0xf4f2e9,mat.facade);
        seat(innerWest+.03,.58,centreZ,.052,1.16,dz,0xe2e1d8,mat.tile);
        seat(innerWest+.049,1.174,centreZ,.051,.033,dz,0x9e9d8c);
        seat(innerWest+.043,.096,centreZ,.064,.155,dz,0x827b70);
        // Interior face of the west gallery. The brick pier returns at
        // the opening, while the wall beside the classrooms is tiled.
        box(left - 0.029, 2, (back + front) / 2, 0.142, 4, dz, 0xece9db, mat.facade);
        seat(left - 0.114, 0.581, (back + front) / 2, 0.039, 1.152, dz, 0xe0dfd2, mat.tile);
        seat(left - 0.126, 0.089, (back + front) / 2, 0.074, 0.164, dz, 0x8b837a);
        box(
          left - 0.053,
          2,
          front - 0.318,
          0.257,
          4,
          0.639,
          i === 1 ? 0x999b99 : i === 5 ? white : brick,
          i === 1 ? mat.gray : mat.brick
        );
        for (const x of [left, right]) seat(x, 0.033, (back + front) / 2, 0.346, 0.205, dz + 0.26, white);
        seat(right + 0.112, 2, back, 0.338, 4, 0.35, white, mat.facade);
        seat(left + 0.122, 2, front + 0.151, 0.301, 4.009, 0.27, white, mat.facade);
        for (const x of [cut + 0.139, right - 0.246])
          seat(x, 2.54, front + 0.184, 0.178, 0.282, 0.103, 0xe2ded0);
      });
    }
    deck(mid, (front + back) / 2, w, dz, 24.24);
    box(mid, 24.022, (front + back) / 2, w + 0.172, 0.347, dz + 0.349, white);
    box(mid, 24.284, (front + back) / 2, w + 0.53, 0.206, dz + 0.538, stone);
    box(mid, 24.451, (front + back) / 2, w + 0.784, 0.154, dz + 0.824, white);
    box((cut + right) / 2, 24.7, (front + back) / 2, right - cut, 0.674, dz + 0.182, 0xe6e0ce, mat.facade);
    box((cut + right) / 2, 25.076, (front + back) / 2, right - cut + 0.303, 0.119, dz + 0.367, white);
    // Two free-standing columns. The entrance photo shows a coffered
    // soffit below the first hall sill, not a roof through the windows.
    // Keep the eaves above the two entrance columns. Their west return
    // ends at the gallery edge so it can't cover the class 3 doorway.
    const canopyX = -39.98, canopyW = 10.18;
    for (const [y, h, extension, colour] of [
      [3.582, 0.186, 0.04, stone],
      [3.773, 0.258, 0.147, white],
      [3.959, 0.117, 0.222, 0xd4c8ad],
      [4.072, 0.12, 0.341, white],
      [4.176, 0.097, 0.424, 0xe6dcc5],
      [4.271, 0.114, 0.532, white],
    ]) {
      const end = -69.035 + extension * 0.77;
      box(canopyX, y, (end + front) / 2, canopyW + extension * 2, h, end - front + 0.023, colour, stoneLight);
    }
    wall(canopyX, (-68.63 + front) / 2, canopyW + 0.982, -68.63 - front, 3.482, 4.345);
    deck(canopyX, (-68.63 + front) / 2, canopyW + 0.982, -68.63 - front, 4.326);
    const post = [-44.181, -35.779];
    for (const x of post) {
      const z = -69.979;
      box(x, 1.743-rise/2, z, 0.622, 3.487+rise, 0.622, 0xeee9d9, stoneLight);
      for (const [y, span, h] of [
        [0.132, 0.904, 0.242],
        [0.416, 0.776, 0.326],
        [0.643, 0.834, 0.109],
        [3.092, 0.713, 0.084],
        [3.209, 0.817, 0.143],
        [3.381, 0.963, 0.203],
      ])
        box(x, y<1?y-rise:y, z, span, h, span, white, stoneLight);
      for (const side of [-1, 1])
        for (let j = -3; j <= 3; j++)
          seat(x + j * 0.08, 1.875-rise/2, z + side * 0.314, 0.012, 2.322+rise, 0.012, 0xc9c3ae);
      wall(x, z, 0.781, 0.781, -rise, 3.615);
      contact(x, z, 2.41, 2.41, 0.053-rise);
    }
    for (const x of [...post, -41.393, -38.561])
      box(x, 3.436, -71.839, 0.237, 0.173, 3.456, 0xeee6d6, stoneLight);
    for (const z of [-69.991, -71.802, -73.454]) box(canopyX, 3.457, z, canopyW, 0.159, 0.217, white, stoneLight);
    for (const x of [-42.816, -39.99, -37.168])
      for (const z of [-70.918, -72.654]) {
        const y = z < front ? 3.797 : 3.505;
        put('pole', x, y - 0.047, z, 0.196, 0.033, 0.196, 0xa3a097, mat.base, 0, false);
        put('pole', x, y - 0.068, z, 0.167, 0.027, 0.167, 0xfff5d6, mat.base, 0, false);
      }
    // Wall cheeks at the glazed lobby only reach the bottom of the slab.
    for (const side of [-1, 1]) {
      const x = side < 0 ? hall.left : hall.right;
      const end=side<0?hall.entrance:atrium.back;
      box(
        x + side * 0.106,
        1.881-rise/2,
        (hall.back + end) / 2,
        0.072,
        3.763+rise,
        end - hall.back,
        0x989994,
        mat.gray
      );
    }
    k.minScrollPier = k.at(right - 0.507, 0, front + 0.194);
  });
}
