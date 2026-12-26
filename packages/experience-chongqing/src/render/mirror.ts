import * as T from "three";
import { floorAt } from "../route";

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
  const clip = new T.Vector4();
  const corner = new T.Vector4();
  const paving = scene.children.filter((mesh) => mesh.name === "Paving");
  const uniforms = {
    reflection: { value: target.texture },
    reflectedView: { value: projected },
    seconds: { value: 0 },
    mirrorHeight: { value: 1 },
  };
  return {
    uniforms,
    resize(width: number, height: number) {
      target.setSize(Math.ceil(width * 0.49), Math.ceil(height * 0.49));
      uniforms.mirrorHeight.value = target.height;
    },
    reflect(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
      camera.getWorldDirection(direction);
      // Track the mean level of the steps just ahead, with one reflected
      // frustum shared across the polished treads of the visible flight.
      const height = floorAt(camera.position.x, camera.position.z + direction.z * 1.58, true);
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
      projected.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse);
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
      const river = scene.getObjectByName("River");
      const visible = river?.visible;
      if (river) river.visible = false;
      for (const slab of paving) slab.visible = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, view);
      for (const slab of paving) slab.visible = true;
      if (river) river.visible = Boolean(visible);
    },
    dispose: () => target.dispose(),
  };
}
