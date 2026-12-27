import * as T from "three";
import { painted } from "./craft";
import type { World } from "../world";

// The broad occlusion below solid cabinets spans more than the camera pass
// samples. Bake it once at construction time with smaller contact footprints.
export function contactPlane(
  w: World,
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
) {
  const cx = x - width * 0.5,
    cz = z - depth * 0.5;
  const map = painted(width > 5 ? 1024 : 512, width > 5 ? 576 : 320, (c) => {
    c.scale(c.canvas.width / width, c.canvas.height / depth);
    c.translate(-cx, -cz);
  });
  const c = map.image.getContext("2d") as CanvasRenderingContext2D;
  const patch = new T.Mesh(
    new T.PlaneGeometry(width, depth),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  patch.rotation.x = -Math.PI / 2;
  patch.position.set(x, y, z);
  patch.renderOrder = 1;
  w.scene.add(patch);
  return (u: number, v: number, a: number, b: number, opacity = 0.68) => {
    c.save();
    c.translate(u, v);
    c.scale(a, b);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(17,8,3," + opacity + ")");
    g.addColorStop(0.4, "rgba(17,8,3," + opacity * 0.66 + ")");
    g.addColorStop(1, "rgba(17,8,3,0)");
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
}

export function indoorContacts(w: World) {
  const shadow = contactPlane(w, 20, 0.253, -100.914, 10.014, 5.738);
  for (const x of [14.996, 25.004]) shadow(x, -101, 0.42, 6, 0.68);
  shadow(20, -103.68, 12, 0.432, 0.711);
  shadow(20, -98.19, 14, 0.344, 0.36);
  shadow(20.146, -103.34, 0.996, 0.582, 0.82);
  shadow(22, -103.35, 1.694, 0.622, 0.79);
  shadow(23.822, -103.023, 0.782, 0.421);
  shadow(24.541, -100.827, 0.979, 2.04, 0.92);
  shadow(15.339, -100.184, 0.768, 2.284, 0.95);
  shadow(18.1, -101.35, 1.302, 0.886, 0.6);
  for (const [x, z] of [
    [21.6, -101.5],
    [17.854, -102.158],
    [18.327, -102.179],
    [18.1, -101.35],
  ] as const) {
    const table = x === 18.1;
    if (!table) shadow(x, z, 0.536, 0.585, 0.37);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        shadow(
          x + a * (table ? 0.607 : 0.195),
          z + b * (table ? 0.357 : 0.182),
          0.131,
          0.115,
          0.91,
        );
  }
}
