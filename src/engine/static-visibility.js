import { Box3, Frustum, Matrix4, Vector3, DynamicDrawUsage } from 'three';

// InstancedMesh tests its combined sphere. A single visible coping could
// submit every window, handrail and tread in a wing. Keep one draw call
// per existing material batch, but track smaller world-space cells inside
// it. Transparent surfaces retain their original order.
function groupInstances(mesh, shape) {
  const thin = shape.type === 'BoxGeometry' || shape.type === 'CylinderGeometry';
  if (!shape.boundingBox) shape.computeBoundingBox();
  const half = shape.boundingBox.getSize(new Vector3()).multiplyScalar(0.5);
  const center = shape.boundingBox.getCenter(new Vector3());
  const matrix = new Matrix4(),
    position = new Vector3(),
    bounds = new Box3();
  const cells = new Map();
  const bands = [0, 0.1, 0.15, 0.22, 0.33];
  const slot = new Uint32Array(mesh.count),
    at = new Uint32Array(mesh.count);
  for (let i = 0; i < mesh.count; i++) {
    at[i] = slot[i] = i;
    mesh.getMatrixAt(i, matrix);
    position.copy(center).applyMatrix4(matrix);
    const m = matrix.elements;
    let band = 0;
    if (thin) {
      const a = half.x * half.x * (m[0] * m[0] + m[1] * m[1] + m[2] * m[2]);
      const b = half.y * half.y * (m[4] * m[4] + m[5] * m[5] + m[6] * m[6]);
      const c = half.z * half.z * (m[8] * m[8] + m[9] * m[9] + m[10] * m[10]);
      const longest = Math.max(a, b, c);
      const second = Math.max(0, a + b + c - longest - Math.min(a, b, c));
      // Only very thin, short trim may vanish at long range. A broad
      // facade, a sign or a long rail remains visible at any distance.
      const size = 4 * Math.max(second / (0.78 * 0.78), longest / 49);
      band = size <= 0.01 ? 1 : size <= 0.0225 ? 2 : size <= 0.0484 ? 3 : size <= 0.1089 ? 4 : 0;
    }
    const key =
      (Math.floor(position.x / 9) * 65536 + Math.floor(position.z / 9) * 128 + Math.floor(position.y / 6)) * 8 +
      band;
    let cell = cells.get(key);
    if (!cell) {
      cell = { box: new Box3(), items: [], visible: true, detail: bands[band] };
      cells.set(key, cell);
    }
    for (let a = 0; a < 3; a++) {
      const d = Math.abs(m[a]) * half.x + Math.abs(m[a + 4]) * half.y + Math.abs(m[a + 8]) * half.z;
      const p = position.getComponent(a);
      bounds.min.setComponent(a, p - d);
      bounds.max.setComponent(a, p + d);
    }
    cell.items.push(i);
    cell.box.union(bounds);
  }
  if (cells.size < 2) return null;
  // Conservatively include animated foliage, flags and rounding at cell edges.
  for (const c of cells.values()) c.box.expandByScalar(0.55);
  const matrices = mesh.instanceMatrix,
    colours = mesh.instanceColor;
  matrices.setUsage(DynamicDrawUsage);
  colours.setUsage(DynamicDrawUsage);
  return { mesh, slot, at, cells: [...cells.values()], matrices, colours };
}

// Partition instances in place. Only crossing a cell boundary moves data.
// Keep IDs distinct from mutable draw slots, including after a full shadow
// refresh. Neither the canonical collision list nor doors move with the camera.
function swap(array, a, b, n) {
  a *= n;
  b *= n;
  for (let j = 0; j < n; j++) {
    const v = array[a + j];
    array[a + j] = array[b + j];
    array[b + j] = v;
  }
}
// A batch outside the camera may wait several frames for upload.
// Merge pending edits instead of overwriting an earlier dirty range.
export function uploadInstances(attribute, first, end) {
  if (end <= first) return;
  const pending = attribute.updateRanges[0];
  const start = first * attribute.itemSize, stop = end * attribute.itemSize;
  if (pending) {
    const upper = Math.max(stop, pending.start + pending.count);
    pending.start = Math.min(pending.start, start);
    pending.count = upper - pending.start;
  } else attribute.addUpdateRange(start, stop - start);
  attribute.needsUpdate = true;
}

function select(batch, frustum, shadow, position, focalLength) {
  const { mesh, cells, slot, at, matrices, colours } = batch;
  if (!mesh.visible) return;
  const restore = shadow && mesh.castShadow;
  const before = mesh.count;
  let first = before, end = 0;
  for (const cell of cells) {
    let visible = restore || frustum.intersectsBox(cell.box);
    if (visible && cell.detail && !restore) {
      const limit = Math.max(38, focalLength * cell.detail) * (cell.visible ? 1.12 : 1);
      visible = cell.box.distanceToPoint(position) <= limit;
    }
    if (visible === cell.visible) continue;
    cell.visible = visible;
    for (const id of cell.items) {
      const a = slot[id],
        b = visible ? mesh.count++ : --mesh.count;
      if (a === b) continue;
      const other = at[b];
      swap(matrices.array, a, b, 16);
      swap(colours.array, a, b, 3);
      slot[id] = b;
      slot[other] = a;
      at[b] = id;
      at[a] = other;
      first = Math.min(first, a, b);
      end = Math.max(end, a + 1, b + 1);
    }
  }
  // Skip the discarded tail. On growth always send the newly exposed
  // interval, including instances that stayed in their own slots.
  end = mesh.count > before ? mesh.count : Math.min(mesh.count, end);
  uploadInstances(matrices, first, end);
  uploadInstances(colours, first, end);
}

export function staticVisibility() {
  const batches = [],
    last = new Matrix4(),
    view = new Matrix4(),
    frustum = new Frustum();
  let refreshed = true,
    previousHeight = 0;
  return {
    frustum,
    register(mesh) {
      if (mesh.material.transparent || mesh.count < 24) return;
      const batch = groupInstances(mesh, mesh.geometry);
      if (batch) batches.push(batch);
    },
    update(camera, shadow, height) {
      camera.updateMatrixWorld();
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (!shadow && !refreshed && height === previousHeight && last.equals(view)) return false;
      previousHeight = height;
      const focalLength = height * camera.projectionMatrix.elements[5] * 0.5;
      refreshed = shadow;
      last.copy(view);
      frustum.setFromProjectionMatrix(view);
      for (const batch of batches) select(batch, frustum, shadow, camera.position, focalLength);
      return true;
    },
  };
}
