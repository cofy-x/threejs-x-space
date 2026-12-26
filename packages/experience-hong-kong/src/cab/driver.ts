import * as T from "three";
import { Parts, type V } from "./parts";
import { portrait, weave, cut as profile } from "../human";

const skin = 0xb27252;
const shirt = 0x758d99;
const collar = 0xa4b6b4;
export function driver(root: T.Group, base: T.Material) {
  const shoulders = new T.Group();
  shoulders.position.set(0.392, 0.686, -0.155);
  root.add(shoulders);
  const cotton = weave();
  const torso = new Parts(cotton);
  torso.add(
    profile(
      [
        [-0.177, 0.144, 0.093, 0.0],
        [-0.102, 0.17, 0.107, -0.013],
        [-0.02, 0.169, 0.128, -0.009],
        [0.121, 0.176, 0.109, 0.005],
        [0.258, 0.199, 0.116, 0.018],
        [0.341, 0.223, 0.102, 0.009],
        [0.395, 0.173, 0.091, 0.001],
        [0.416, 0.115, 0.086, -0.015],
        [0.427, 0.075, 0.061, -0.017],
      ],
      0.0029,
    ),
    shirt,
  );
  torso.rod([0, 0.358, 0.014], [0, 0.511, -0.055], 0.079, skin, 0.056, 18);
  torso.add(
    profile([
      [0.389, 0.119, 0.088, -0.011],
      [0.418, 0.1, 0.091, -0.016],
      [0.45, 0.089, 0.076, -0.024],
    ]),
    collar,
  );
  torso.line(
    [
      [0.161, 0.37, -0.05],
      [0.026, 0.403, 0.073],
      [-0.182, 0.355, 0.057],
    ],
    0.0023,
    0x60787d,
  );
  torso.line(
    [
      [0.211, 0.38, 0.002],
      [0.115, 0.327, -0.099],
      [-0.147, -0.08, -0.125],
    ],
    0.022,
    0x343943,
  );
  // A double-stitched yoke and folds catch the moving light above the seat.
  for (const y of [0.327, 0.331])
    torso.line(
      [
        [-0.208, y - 0.018, 0.054],
        [-0.147, y, 0.099],
        [0, y + 0.011, 0.117],
        [0.149, y, 0.099],
        [0.206, y - 0.017, 0.056],
      ],
      0.0014,
      0x667d89,
      16,
    );
  for (const side of [-1, 1]) {
    torso.line(
      [
        [side * 0.204, 0.38, -0.023],
        [side * 0.173, 0.357, 0.082],
        [side * 0.17, 0.298, 0.081],
        [side * 0.175, 0.237, 0.072],
      ],
      0.0019,
      0x647883,
      12,
    );
    torso.line(
      [
        [side * 0.048, 0.328, 0.115],
        [side * 0.039, 0.285, 0.134],
        [side * 0.051, 0.214, 0.13],
        [side * 0.063, 0.172, 0.117],
      ],
      0.0027,
      0x697d86,
      10,
    );
    torso.line(
      [
        [side * 0.092, 0.429, 0.015],
        [side * 0.063, 0.434, 0.046],
        [0, 0.437, 0.06],
      ],
      0.0023,
      0xc7c5af,
      8,
    );
  }
  torso.finish(shoulders);
  const head = portrait(cotton, 3, true);
  head.rotation.order = "YXZ";
  head.scale.set(1.054, 1.03, 1.05);
  head.position.set(0, 0.528, -0.046);
  shoulders.add(head);
  const mount = new T.Group();
  mount.position.set(0.393, 0.79, -0.525);
  mount.rotation.x = -0.383;
  root.add(mount);
  const wheel = new T.Group();
  mount.add(wheel);
  const column = new Parts(base);
  column.add(new T.TorusGeometry(0.181, 0.015, 9, 48), 0x28252b);
  column.box([0, 0, 0.002], [0.153, 0.092, 0.062], 0x302d30, 0.019);
  column.box([0, 0, 0.034], [0.043, 0.023, 0.004], 0x98938c);
  column.rod([0, 0, -0.26], [0, 0, -0.028], 0.052, 0x201e23, 0.041);
  for (const side of [-1, 1]) {
    column.box([side * 0.115, 0, 0], [0.124, 0.049, 0.024], 0x2c292a, 0.011);
    column.rod([0, -0.024, 0], [0.081 * side, -0.159, 0], 0.018, 0x2c292a);
  }
  column.finish(wheel);
  const arms = [-1, 1].map((side) => {
    const elbow: V = [0.392 + side * 0.239, 0.787, -0.194];
    const sleeve = new Parts(cotton);
    sleeve.oval([0.392 + side * 0.204, 0.961, -0.163], [0.074, 0.113, 0.089], shirt);
    sleeve.rod([0.392 + side * 0.204, 0.969, -0.162], elbow, 0.085, shirt, 0.064, 18);
    sleeve.rod([elbow[0], 0.819, -0.19], elbow, 0.072, collar, 0.068, 16);
    for (const y of [0.842, 0.853, 0.901])
      sleeve.rod(
        [0.392 + side * 0.235, y, -0.19],
        [0.392 + side * 0.233, y + 0.005, -0.188],
        0.072,
        0x5c737e,
        0.071,
        14,
      );
    sleeve.finish(root);
    const forearm = new T.Group();
    forearm.position.set(...elbow);
    root.add(forearm);
    const arm = new Parts(base);
    arm.rod([0, 0, 0], [0, 1, 0], 0.051, skin, 0.032, 14);
    arm.oval([0, 0.04, 0], [0.053, 0.14, 0.052], skin);
    if (side < 0) {
      arm.rod([0, 0.76, 0], [0, 0.83, 0], 0.041, 0x41373a);
      arm.oval([-0.028, 0.79, 0.016], [0.025, 0.068, 0.027], 0xc1ac86);
    }
    arm.finish(forearm);
    const grip = new T.Vector3(0.157 * side, 0.089, 0.016);
    const fingers = new Parts(base);
    fingers.oval([grip.x, grip.y, grip.z], [0.042, 0.052, 0.031], skin);
    for (let i = 0; i < 4; i++)
      fingers.oval(
        [grip.x + side * (0.013 - i * 0.009), grip.y - 0.033 + i * 0.019, -0.008],
        [0.025, 0.011, 0.022],
        skin,
      );
    fingers.oval([grip.x - side * 0.03, grip.y - 0.008, 0.014], [0.017, 0.027, 0.021], skin);
    fingers.finish(wheel);
    return { forearm, grip };
  });
  const up = new T.Vector3(0, 1, 0);
  const reach = new T.Vector3();
  return (time: number, steer: number, open: number) => {
    shoulders.rotation.x = 0.012 * Math.sin(time * 1.92);
    shoulders.rotation.z = -steer * 0.15;
    const glance = T.MathUtils.smoothstep(Math.cos(time * 0.728), 0.87, 0.996);
    head.rotation.y = Math.PI + 0.032 * Math.sin(time * 0.69) + 0.192 * glance + steer * 0.85 + open * 0.81;
    head.rotation.x =
      0.071 - 0.074 * glance + 0.015 * Math.cos(time * 0.87) + 0.083 * open * Math.sin(time * 5.2);
    head.rotation.z = 0.019 * Math.sin(time * 0.69) + 0.021 * steer;
    wheel.rotation.z = Math.max(-0.56, Math.min(0.56, steer * 5.8));
    for (const { forearm, grip } of arms) {
      reach
        .copy(grip)
        .applyQuaternion(wheel.quaternion)
        .applyQuaternion(mount.quaternion)
        .add(mount.position)
        .sub(forearm.position);
      forearm.scale.y = reach.length();
      forearm.quaternion.setFromUnitVectors(up, reach.normalize());
    }
  };
}
