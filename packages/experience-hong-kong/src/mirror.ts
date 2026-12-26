import * as T from "three";

export type Mirror = ReturnType<typeof createMirror>;

export function createMirror(scene: T.Scene) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const projected = new T.Matrix4();
  const view = new T.PerspectiveCamera();
  const direction = new T.Vector3();
  const plane = new T.Plane();
  const normal = new T.Vector3();
  const clip = new T.Vector4();
  const corner = new T.Vector4();
  const bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const excluded: T.Object3D[] = [];

  const restore: T.Object3D[] = [];

  function collect() {
    scene.traverse((mesh) => {
      if (mesh.userData.noReflection) excluded.push(mesh);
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
    reflect(
      renderer: T.WebGLRenderer,
      camera: T.PerspectiveCamera,
      select: (eye: T.Camera, footprint: number) => void,
    ) {
      camera.getWorldDirection(direction);
      // Match the active catchment to the grade. In the transition zone
      // the pavement shader fades rays that hit the other catchment.
      const flat = camera.position.z <= -350;
      normal.set(0, 1, flat ? 0 : -0.065).normalize();
      const height = flat ? -22.75 : 0;
      const d = normal.dot(camera.position) - height;
      view.position.copy(camera.position).addScaledVector(normal, -2 * d);
      direction.reflect(normal);
      view.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      view.up.reflect(normal);
      view.lookAt(direction.add(view.position));
      view.projectionMatrix.copy(camera.projectionMatrix);
      view.projectionMatrix.elements[0] *= 0.86;
      view.projectionMatrix.elements[5] *= 0.86;
      view.updateMatrixWorld();
      projected.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse).premultiply(bias);
      // Use the wet surface as an oblique near plane. Otherwise the
      // foundations of the next landing can hide the sky in the mirror.
      plane.set(normal, -height + 0.018).applyMatrix4(view.matrixWorldInverse);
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
      for (const mesh of excluded)
        if (mesh.visible) {
          restore.push(mesh);
          mesh.visible = false;
        }
      select(view, 0.004);
      renderer.setRenderTarget(target);
      renderer.render(scene, view);
      for (const mesh of restore) mesh.visible = true;
      restore.length = 0;
    },
    dispose: () => target.dispose(),
  };
}
