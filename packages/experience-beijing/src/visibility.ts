import * as T from "three";

// A single batch can contain hundreds of tiles on opposite eaves.
// Cull individual fittings inside that batch before dispatching its draw.
export function streetVisibility(scene: T.Scene) {
  const projection = new T.Matrix4();
  const frustum = new T.Frustum();
  const matrix = new T.Matrix4();
  const scale = new T.Vector3();
  const extent = new T.Vector3();
  const sphere = new T.Sphere();
  const batches: ReturnType<typeof prepare>[] = [];

  function prepare(mesh: T.InstancedMesh, color: T.InstancedBufferAttribute) {
    mesh.computeBoundingSphere();
    const instances = mesh.instanceMatrix;
    const matrices = instances.array.slice();
    const inks = color.array.slice();
    const indices = new Int32Array(mesh.count).fill(-1);
    const bounds = new Float32Array(mesh.count * 5);
    const geometry = mesh.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    geometry.boundingBox?.getSize(extent);
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      scale.setFromMatrixScale(matrix).multiply(extent);
      // The second largest dimension distinguishes a thin wire from a sign.
      const width = Math.min(
        Math.max(scale.x, scale.y),
        Math.max(scale.x, scale.z),
        Math.max(scale.y, scale.z),
      );
      const j = i * 5;
      sphere.center.setFromMatrixPosition(matrix).toArray(bounds, j);
      bounds[j + 3] = 0.5 * scale.length();
      bounds[j + 4] = width;
    }
    instances.setUsage(T.DynamicDrawUsage);
    color.setUsage(T.DynamicDrawUsage);
    const emissive = mesh.material instanceof T.MeshBasicMaterial;
    return (camera: T.Camera, footprint: number) => {
      if (!mesh.visible) return;
      let count = 0;
      let changed = false;
      const limit = emissive ? footprint * 0.26 : footprint;
      if (frustum.intersectsObject(mesh)) {
        for (let j = 0; j < bounds.length; j += 5) {
          sphere.center.fromArray(bounds, j);
          sphere.radius = bounds[j + 3] ?? 0;
          if (!frustum.intersectsSphere(sphere)) continue;
          const reach = sphere.radius + (bounds[j + 4] ?? 0) / limit;
          if (sphere.center.distanceToSquared(camera.position) > reach * reach) continue;
          const i = j / 5;
          if (indices[count] !== i) {
            for (let k = 0; k < 16; k++) instances.array[16 * count + k] = matrices[16 * i + k] ?? 0;
            for (let k = 0; k < 3; k++) color.array[3 * count + k] = inks[3 * i + k] ?? 0;
            indices[count] = i;
            changed = true;
          }
          count++;
        }
      }
      mesh.count = count;
      if (changed) {
        instances.clearUpdateRanges();
        color.clearUpdateRanges();
        instances.addUpdateRange(0, count * 16);
        color.addUpdateRange(0, count * 3);
        instances.needsUpdate = color.needsUpdate = true;
      }
    };
  }

  // Keep objects beyond blind corners out of the draw list, including
  // the glazed cabinets and room fittings behind three courtyard walls.
  const sectors: { object: T.Object3D; bounds: T.Sphere }[] = [];
  scene.updateMatrixWorld();
  for (const object of scene.children) {
    if (!object.frustumCulled || !object.visible) continue;
    if (object instanceof T.Mesh && object.material.name === "snowfield") continue;
    if (!(object instanceof T.Mesh || object instanceof T.Sprite)) continue;
    const bounds = new T.Sphere();
    if (object instanceof T.InstancedMesh) {
      if (!object.userData.staticBatch || !object.boundingSphere) continue;
      bounds.copy(object.boundingSphere);
    } else {
      const geometry = object.geometry;
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      if (!geometry.boundingSphere) continue;
      bounds.copy(geometry.boundingSphere);
    }
    bounds.applyMatrix4(object.matrixWorld);
    sectors.push({ object, bounds });
  }
  scene.traverse((mesh) => {
    if (mesh instanceof T.InstancedMesh && mesh.userData.staticBatch && mesh.instanceColor)
      batches.push(prepare(mesh, mesh.instanceColor));
  });
  return (camera: T.Camera, footprint: number) => {
    camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    const { x, z } = camera.position;
    for (const { object, bounds } of sectors) {
      const { x: cx, z: cz } = bounds.center;
      const radius = bounds.radius;
      const loX = cx - radius,
        hiX = cx + radius,
        loZ = cz - radius,
        hiZ = cz + radius;
      object.visible = !(
        (z > -54 && loX > 6) ||
        (x < 5 && hiZ < -73) ||
        (x > 9 && loZ > -50) ||
        (z < -70 && hiX < 12) ||
        (z < -87 && loZ > -78) ||
        (z > -81 && hiZ < -97) ||
        Math.hypot(x - cx, z - cz) > radius + 48
      );
    }
    for (const update of batches) update(camera, footprint);
  };
}
