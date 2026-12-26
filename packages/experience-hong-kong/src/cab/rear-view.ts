import * as T from "three";

// A narrow second frustum looks through the cabin and rear glass. The mirror
// crop is biased towards the driver's side. On the main pass its projected
// image reads left-to-right from the back seat, hence the horizontal UV flip.
export function rearView(root: T.Group) {
  const target = new T.WebGLRenderTarget(192, 52, { type: T.HalfFloatType });
  const lens = new T.PerspectiveCamera(16, 192 / 52, 0.042, 180);
  const glass = new T.PlaneGeometry(0.255, 0.065);
  const uv = glass.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const face = new T.Mesh(glass, new T.MeshBasicMaterial({ map: target.texture, color: 0xa0a29f }));
  face.position.set(0, 1.382, -0.345);
  face.rotation.set(0.08, 0.11, 0);
  const mirrors = new T.Group();
  mirrors.add(face);
  // At this distance the wing mirrors need only the outer edges of the
  // rearward view. Reuse that texture instead of two further scene passes.
  for (const side of [-1, 1]) {
    const surf = new T.PlaneGeometry(0.162, 0.083);
    const st = surf.getAttribute("uv");
    for (let i = 0; i < st.count; i++) st.setX(i, 0.5 + side * 0.23 + (0.5 - st.getX(i)) * 0.38);
    const wing = new T.Mesh(surf, face.material);
    wing.rotation.y = -side * 0.175;
    wing.position.set(side * 0.941, 1.006, -0.787);
    mirrors.add(wing);
  }
  root.add(mirrors);
  const aim = new T.Vector3();
  return {
    reflect(renderer: T.WebGLRenderer, scene: T.Scene, select: (eye: T.Camera, footprint: number) => void) {
      root.localToWorld(lens.position.copy(face.position));
      lens.up.set(0, 1, 0).applyQuaternion(root.quaternion);
      lens.lookAt(root.localToWorld(aim.set(0.168, 1.265, 0.655)));
      const before = renderer.getRenderTarget();
      select(lens, 0.009);
      // The headrests and trim are outside the tiny mirror's usable road view.
      const wasVisible = root.visible;
      root.visible = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, lens);
      renderer.setRenderTarget(before);
      root.visible = wasVisible;
    },
    dispose: () => target.dispose(),
  };
}
