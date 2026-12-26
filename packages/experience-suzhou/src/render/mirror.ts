import * as T from "three";

export type Mirror = ReturnType<typeof createMirror>;

export function createMirror(scene: T.Scene, water = false) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const projected = new T.Matrix4();
  const view = new T.PerspectiveCamera();
  const direction = new T.Vector3();
  const plane = new T.Plane();
  const clip = new T.Vector4();
  const corner = new T.Vector4();
  const bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const excluded: T.Object3D[] = [];
  const occluders: { mesh: T.Mesh; box: T.Box3 }[] = [];
  const restore: T.Object3D[] = [];
  const frustum = new T.Frustum();
  const vp = new T.Matrix4();
  function collect() {
    scene.traverse((mesh) => {
      if (mesh.userData.noReflection || (mesh instanceof T.Mesh && mesh.material.name === "slate"))
        excluded.push(mesh);
      else if (mesh instanceof T.Mesh && mesh.frustumCulled && mesh.parent === scene) {
        occluders.push({ mesh, box: new T.Box3().setFromObject(mesh).expandByScalar(0.16) });
      }
    });
  }
  const uniforms = {
    reflection: { value: target.texture },
    reflectedView: { value: projected },
    seconds: { value: 0 },
    mirrorHeight: { value: 1 },
  };
  return {
    uniforms,
    collect,
    resize(width: number, height: number, ratio: number) {
      target.setSize(Math.ceil(width * ratio), Math.ceil(height * ratio));
      uniforms.mirrorHeight.value = target.height;
    },
    reflect(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
      camera.getWorldDirection(direction);
      const height = water ? 0 : Math.max(1, camera.position.y - 1.62);
      view.position.copy(camera.position);
      view.position.y = height * 2 - camera.position.y;
      direction.y *= -1;
      view.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      view.up.y *= -1;
      view.lookAt(direction.add(view.position));
      view.projectionMatrix.copy(camera.projectionMatrix);
      view.projectionMatrix.elements[0] *= 0.86;
      view.projectionMatrix.elements[5] *= 0.86;
      view.updateMatrixWorld();
      projected.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse).premultiply(bias);
      // Use the wet surface as an oblique near plane. Otherwise the
      // foundations of the next landing can hide the sky in the mirror.
      plane.setComponents(0, 1, 0, -height + 0.018).applyMatrix4(view.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const e = view.projectionMatrix.elements;
      corner.set(Math.sign(clip.x) / e[0], Math.sign(clip.y) / e[5], -1, (1 + e[10]) / e[14]);
      const extent = clip.dot(corner);
      if (extent > 0.01) {
        clip.multiplyScalar(2 / extent);
        e[2] = clip.x;
        e[6] = clip.y;
        e[10] = clip.z + 1;
        e[14] = clip.w;
      }
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse));
      for (const { mesh, box } of occluders) {
        if (
          mesh.visible &&
          (!frustum.intersectsBox(box) || (!water && box.distanceToPoint(camera.position) > 24))
        ) {
          restore.push(mesh);
          mesh.visible = false;
        }
      }
      for (const mesh of excluded)
        if (mesh.visible) {
          restore.push(mesh);
          mesh.visible = false;
        }
      renderer.setRenderTarget(target);
      renderer.render(scene, view);
      for (const mesh of restore) mesh.visible = true;
      restore.length = 0;
    },
    dispose: () => target.dispose(),
  };
}
