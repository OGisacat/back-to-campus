// Verify the actual instanced geometry, without rendering, screenshots or
// matching pixels. These checks only enter the browser through paths-test.
import { Box3, Matrix4, Vector3, Ray } from 'three';
import { GARAGE } from '../../src/grounds/terrain.js';

export function checkFestival(k) {
  const failures = [];
  const festival = new Set(k.layers.get('festival').meshes);
  const { box, pole, cyl, plane, lampion, bunting, branch } = k.shapes;
  const panels = [], pennants = [], lanterns = [];
  const matrix = new Matrix4();
  function bounds(mesh, i, target) {
    mesh.getMatrixAt(i, matrix);
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    return target.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
  }
  for (const mesh of festival) {
    const shape = mesh.geometry;
    if (shape !== plane && shape !== lampion && shape !== bunting) continue;
    for (let i = 0; i < mesh.count; i++) {
      const frame = bounds(mesh, i, new Box3());
      if (shape === lampion) lanterns.push(frame);
      else if (shape === bunting) pennants.push(frame.expandByScalar(0.15));
      else if (frame.max.y - frame.min.y > 5) panels.push(frame);
    }
  }
  if (panels.length !== 16) failures.push('vertical panel count ' + panels.length);
  const pier = k.minScrollPier;
  const corner = panels.find(b => Math.abs(b.getCenter(new Vector3()).x - pier.x) < 0.02 &&
    b.min.z > pier.z + 0.08 && b.max.z < pier.z + 0.25);
  if (!corner) failures.push('missing scroll on the white Min Yuan pier');
  for (const panel of panels) {
    if (pennants.some(p => panel.intersectsBox(p))) failures.push('pennant crosses scroll');
    // Account for the fabric backing and trim, including oblique views.
    panel.expandByScalar(0.05);
  }
  const block = new Box3();
  const banner = new Box3(new Vector3(2.86, 3.57, 3.31), new Vector3(3.04, 5.45, 22.69));
  const a = new Vector3(), b = new Vector3(), hit = new Vector3(), ray = new Ray();
  for (const mesh of k.scene.children) {
    if (!mesh.isInstancedMesh || festival.has(mesh)) continue;
    if (mesh.geometry === branch) {
      for (let i = 0; i < mesh.count; i++) {
        bounds(mesh, i, block);
        if (!block.intersectsBox(banner)) continue;
        a.set(0, -0.5, 0).applyMatrix4(matrix);
        b.set(0, 0.5, 0).applyMatrix4(matrix);
        ray.origin.copy(a);
        ray.direction.subVectors(b, a).normalize();
        if (ray.intersectBox(banner, hit) && hit.distanceTo(a) <= b.distanceTo(a))
          failures.push('branch through flag platform banner');
      }
    }
    if (![box, pole, cyl].includes(mesh.geometry)) continue;
    for (let i = 0; i < mesh.count; i++) {
      bounds(mesh, i, block);
      if (block.max.y < 2 || block.min.y > 22) continue;
      for (const panel of panels) {
        if (block.intersectsBox(panel)) {
          failures.push('scroll ' + panel.getCenter(new Vector3()).toArray().join(',') +
            ' touches ' + block.getCenter(new Vector3()).toArray().join(','));
        }
      }
    }
  }
  const bed = k.layers.get('bank').walls[0];
  if (bed.x - bed.w / 2 < GARAGE.motorX + GARAGE.lane / 2 + 0.25) failures.push('bed blocks ramp');
  const north = lanterns.filter(b => Math.abs(b.min.z - GARAGE.door) < 1);
  if (!north.length) failures.push('missing arcade lanterns');
  for (const x of [GARAGE.cycleX, GARAGE.motorX]) {
    if (north.some(b => b.min.x < x + 1.25 && b.max.x > x - 1.25))
      failures.push('lantern in front of ramp sign at ' + x);
  }
  return failures;
}

export function checkSeating(k) {
  const blocks = k.layers.get('jubileeSeats').walls;
  const meshes = k.scene.children.filter(o => o.name.startsWith('Jubilee seats'));
  const issues = [];
  const sun = new Vector3(0.52, 1.1, 0.61);
  if (meshes.length !== 2 || blocks.length !== 144) return ['Missing seats'];
  const tiles = new Map();
  for (const mesh of meshes) {
    const shape = mesh.geometry, near = mesh.name.endsWith('near');
    shape.computeBoundingBox();
    const {min,max} = shape.boundingBox;
    if (Math.abs(min.y) > 0.002 || Math.abs(max.y - 0.455) > 0.008)
      issues.push('Seat height or ground contact changed');
    if (shape.index.count/3 > (near ? 1600 : 420)) issues.push('Seating triangle budget exceeded');
    if (!shape.attributes.seatTile?.isInstancedBufferAttribute) issues.push('Missing cushion colours');
  }
  const runner = k.jubileeRunner;
  if (!runner || blocks.some(b => Math.abs(b.z - runner.z) < runner.d/2 + b.d/2 + 0.2))
    issues.push('A seat encroaches on the runner');
  for (const [x,y,z] of [[-45,1.7,12],[-13,1.7,13],[-8,1.7,18],[-9,20,13],[-10,1.7,9]]) {
    k.updateJubileeSeats({x,y,z}, 0, sun);
    const seen = new Set();
    const position = new Vector3();
    for (const mesh of meshes) {
      const mat = new Matrix4();
      if (!mesh.visible) issues.push('Invisible seating batch');
      for (let i=0; i<mesh.count; i++) {
        mesh.getMatrixAt(i, mat);
        position.setFromMatrixPosition(mat);
        const id = blocks.findIndex(b =>
          Math.abs(position.x - b.x) < 0.001 && Math.abs(position.z - b.z) < 0.001);
        if (id < 0 || seen.has(id) || blocks[id].disabled) issues.push('Duplicate or mismatched seat');
        seen.add(id);
        const tile = mesh.geometry.attributes.seatTile;
        if (tile) {
          const uv = [tile.getX(i), tile.getY(i)].join('/');
          if (tiles.has(id) && tiles.get(id)!==uv) issues.push('Upholstery changed on camera movement');
          tiles.set(id, uv);
        }
        if (Math.abs(position.y - 0.045) > 0.001) issues.push('Floating foot');
        if (Math.abs(position.z - 13) < 1.3) issues.push('Aisle too narrow');
      }
    }
    if (seen.size !== blocks.length) issues.push('Seat disappeared during detail change');
    const near = meshes.find(m => m.name.endsWith('near'));
    if ((x < -40 || y > 8) && near.count) issues.push('Detailed seats visible at distance');
    if (y < 2 && x > -14 && !near.count) issues.push('Missing close detail');
  }
  if (new Set(tiles.values()).size!==9) issues.push('Expected nine shades of blue');
  return issues;
}
