import { outside } from "./life/outside.ts";
import type { Object3D } from "three";
import type { World } from "./world";
import { homecoming } from "./life/return.ts";
import { roadster } from "./life/bike.ts";
import { furnishings } from "./life/courtyard.ts";
import { fan } from "./life/fan.ts";
import { surfaces } from "./life/model.ts";

export function buildLife(w: World) {
  const s = surfaces();
  const push = homecoming(w, s);
  const first = w.scene.children.length;
  outside(w, s);
  const swing = fan(w, s),
    receiver = furnishings(w, s);
  let striker: Object3D | undefined;
  const black = roadster(s, true),
    green = roadster(s, false, 0x305045);
  for (const [x, z, yaw, useBasket] of [
    [1.96, -8.5, 1.53, true],
    [-1.44, -0.45, -1.54, false],
    [4.95, -51, -1.21, true],
    [2.45, -38, 1.46, false],
  ] as const) {
    const copy = (useBasket ? black : green).group.clone();
    copy.position.set(x, 0, z);
    copy.rotation.set(-0.1, yaw, 0, "YXZ");
    for (const part of copy.children) if (part.name === "Tire") part.rotation.x = 0.1;
    if (z === -8.5) striker = copy.getObjectByName("Bell striker");
    w.scene.add(copy);
    for (let i = -1; i <= 1; i++) w.block(x + 0.54 * i * Math.cos(yaw), z - 0.54 * i * Math.sin(yaw), 0.197);
  }
  const fixtures = w.scene.children.slice(first);
  return (time: number, event: number, level: number, radio: boolean, bellAge = -1, eyeZ?: number) => {
    // Keep the whole set for the offline bake. The ambient haze obscures
    // small fittings beyond four houses in the interactive view.
    for (const object of fixtures) object.visible = eyeZ === undefined || Math.abs(eyeZ - object.position.z) < 34;
    if (striker) striker.rotation.y = bellAge < 0 ? 0 : Math.sin(bellAge * 39) * Math.exp(-9 * bellAge) * 1.32;
    swing(time, level);
    receiver(radio);
    return push(event);
  };
}
