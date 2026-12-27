import * as T from "three";
import { pier } from "../world.ts";

// A reduced HDR reflection adapted from the Chongqing wet paving pass.
// The oblique clip plane keeps the lake bed out of the reflected image.
export function reflection(mobile: boolean) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const reflectedView = new T.Matrix4();
  const eye = new T.PerspectiveCamera();
  eye.layers.enable(2); // Simplified shoreline profile, hidden in the main view.
  const direction = new T.Vector3();
  const plane = new T.Plane();
  const clip = new T.Vector4(),
    corner = new T.Vector4();
  const uniforms = {
    reflectedView: { value: reflectedView },
    mirror: { value: target.texture },
    mirrorStrength: { value: 0 },
  };
  let last = -Infinity;
  let aspect = 0;
  const prior = new T.Quaternion();
  return {
    uniforms,
    update(
      renderer: T.WebGLRenderer,
      scene: T.Scene,
      camera: T.PerspectiveCamera,
      time: number,
    ) {
      const z = camera.position.z;
      uniforms.mirrorStrength.value = T.MathUtils.smoothstep(-z, 190, 226);
      if (!uniforms.mirrorStrength.value) return;
      // The stored projector reuses the previous image in world space.
      // Parallax matters most around the moving skiff and timber piles.
      const nearPier = Math.abs(camera.position.x - pier) < 24;
      if (
        aspect === camera.aspect &&
        time >= last &&
        time - last < (nearPier ? (mobile ? 0.12 : 0.085) : (mobile ? 0.21 : 0.16)) &&
        prior.angleTo(camera.quaternion) < (nearPier ? 0.05 : 0.093) &&
        Math.hypot(camera.position.x - eye.position.x, z - eye.position.z,
          camera.position.y + eye.position.y) < (nearPier ? 0.29 : 1.68)
      )
        return;
      last = time;
      aspect = camera.aspect;
      prior.copy(camera.quaternion);
      const w = mobile ? 272 : 440;
      target.setSize(
        Math.max(1, Math.round(w * Math.min(camera.aspect, 1))),
        Math.max(1, Math.round(w * Math.min(1 / camera.aspect, 1))),
      );
      camera.getWorldDirection(direction);
      eye.position.copy(camera.position);
      eye.position.y *= -1;
      direction.y *= -1;
      eye.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      eye.up.y *= -1;
      eye.lookAt(direction.add(eye.position));
      eye.projectionMatrix.copy(camera.projectionMatrix);
      const e = eye.projectionMatrix.elements;
      e[0] *= 0.82;
      e[5] *= 0.82;
      eye.updateMatrixWorld();
      reflectedView.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
      plane.setComponents(0, 1, 0, 0.027).applyMatrix4(eye.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      corner.set(Math.sign(clip.x) / e[0], Math.sign(clip.y) / e[5], -1, (1 + e[10]) / e[14]);
      const extent = clip.dot(corner);
      if (extent > 0.01) {
        clip.multiplyScalar(2 / extent);
        e[2] = clip.x;
        e[6] = clip.y;
        e[10] = clip.z + 1;
        e[14] = clip.w;
      }
      const previous = renderer.getRenderTarget();
      const shadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      try {
        if (!renderer.autoClear) renderer.clear();
        renderer.render(scene, eye);
      } finally {
        renderer.setRenderTarget(previous);
        renderer.shadowMap.autoUpdate = shadows;
      }
    },
    dispose: () => target.dispose(),
  };
}
