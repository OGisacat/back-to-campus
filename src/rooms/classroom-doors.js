import * as T from 'three';
import { uploadInstances } from '../engine/static-visibility.js';
import { half, clamp } from '../engine/kit.js';
// Front doors rest shut, clearing the blackboard sightline as in the
// classroom photos. Open automatically on approach from either side.
// Leave the other doorway open permanently, including when this room is
// too far away to have its furniture instantiated.
export function classroomDoors(scene, k) {
  const list = k.doors || [];
  const parts = [
    [-0.614, 1.171, 0, 1.223, 2.343, 0.064, 0xedebda],
    [-0.612, 0.21, 0, 1.093, 0.232, 0.069, 0xcacbb6],
    [-0.611, 1.646, 0, 0.582, 0.446, 0.078, 0xf0efdf],
    [-0.611, 1.647, 0, 0.473, 0.331, 0.084, 0x75827f],
    [-0.613, 2.034, 0, 0.746, 0.048, 0.083, 0xfbf8e6],
    [-0.613, 2.086, 0, 0.496, 0.066, 0.084, 0xf8f7e9],
    [-0.613, 2.137, 0, 0.266, 0.058, 0.087, 0xf2f1de],
    [-0.613, 1.112, 0, 0.762, 0.048, 0.085, 0xfffae9],
    [-0.613, 0.947, 0, 0.762, 0.047, 0.085, 0xfffae9],
    [-0.613, 0.251, 0, 0.762, 0.047, 0.085, 0xfffae9],
    ...[-.371,.371].flatMap(d=>[
      [-.613+d,1.57,0,.046,.966,.083,0xfffae9],
      [-.613+d,.591,0,.046,.723,.083,0xfffae9],
    ]),
    [-0.618, 0.818, 0, 0.897, 0.774, 0.071, 0xdadcc6],
    [-1.103, 1.022, 0, 0.071, 0.156, 0.092, 0xa28b6e],
    [-1.019, 1.038, 0.079, 0.189, 0.033, 0.045, 0x996931],
    [-1.019, 1.038, -0.079, 0.189, 0.033, 0.045, 0x996931],
    [-0.021, 0.454, 0, 0.038, 0.142, 0.103, 0x8c7558],
    [-0.021, 1.926, 0, 0.038, 0.142, 0.103, 0x8c7558],
  ];
  const frame = new T.Object3D(),
    matrix = new T.Matrix4();
  const pieces = parts.map(([x,y,z,w,h,d]) => new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
  // A sphere about the hinge encloses the entire swing and both handles.
  const bounds = list.map(d => new T.Sphere(
    new T.Vector3(d.origin.x, d.origin.y + 1.171, d.origin.z),
    Math.hypot(1.24 * (d.leafScale || 1), 1.19, .112),
  ));
  const owner = new Int32Array(list.length);
  const poses = new Float64Array(list.length);
  const mesh = new T.InstancedMesh(
    k.shapes.box,
    new T.MeshLambertMaterial({ emissive: 0x0f0f0e }),
    parts.length * list.length,
  );
  mesh.name = 'classroomDoors';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function sync(d, index, source, init = false) {
    owner[index] = source;
    poses[index] = d.position;
    frame.position.copy(d.origin);
    frame.scale.set(d.leafScale || 1,1,1);
    const angle = d.openAngle ?? -(half-.106);
    frame.rotation.y = d.yaw + angle*d.position*d.position*(3-2*d.position);
    frame.updateMatrix();
    for (let i = 0; i < parts.length; i++) {
      const id = index * parts.length + i;
      mesh.setMatrixAt(id, matrix.multiplyMatrices(frame.matrix, pieces[i]));
      if (init) mesh.setColorAt(id, new T.Color(parts[i][6]));
    }
  }
  list.forEach((d, i) => {
    // The west lobby leaves are fixed in their open pose from frame one.
    d.position = d.alwaysOpen ? 1 : 0;
    sync(d, i, i, true);
  });
  scene.add(mesh);
  let lastX, lastY, lastZ, opening = false;
  return function update(p, dt, frustum, viewChanged = false) {
    if (!viewChanged && !opening && p.x===lastX && p.y===lastY && p.z===lastZ) return;
    lastX=p.x; lastY=p.y; lastZ=p.z;
    opening=false;
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      if (d.alwaysOpen) continue;
      const v = d.center;
      // The paired stair leaves face a shallow gallery. A visitor can
      // stop by the railing to see the closed doorway. Keep both leaves
      // fully open for a walker on either side of its wide threshold.
      const approach=d.approach??2.55;
      const dx=Math.abs(v.x-p.x), dz=Math.abs(v.z-p.z);
      const distance2=d.approach ? (d.axis==='x' ? Math.max(dx,dz-.245) : Math.max(dx-.245,dz))**2
        : dx*dx + dz*dz;
      const near = Math.abs(v.y + 1.54 - p.y) < 1.56 && distance2 < approach**2;
      const goal = near ? 1 : 0;
      if (d.position === goal) continue;
      const inc = dt > 0 && !reduced ? dt * (near ? 3.95 : 2.64) : 1;
      // A runner or a low-frame-rate arrival should catch the door clear,
      // never pass through the moving leaf on the final stride.
      const clear = near ? clamp((approach - Math.sqrt(distance2)) / (d.approach ? approach-1 : 1.256), 0, 1) : 0;
      d.position = Math.max(clear, clamp(d.position + inc * (near ? 1 : -1), 0, 1));
      if (d.position !== goal) opening=true;
    }
    // All leaves share the same part colours. Keep their original order
    // in the visible prefix and animate offscreen state independently.
    let count = 0, first = list.length, end = 0;
    for (let i = 0; i < list.length; i++) {
      if (frustum && !frustum.intersectsSphere(bounds[i])) continue;
      const d = list[i];
      if (owner[count] !== i || poses[count] !== d.position) {
        sync(d, count, i);
        first = Math.min(first, count);
        end = count + 1;
      }
      count++;
    }
    mesh.count = count * parts.length;
    uploadInstances(mesh.instanceMatrix, first * parts.length, end * parts.length);
  };
}
