import * as T from "three";
import { createWorld } from "./world";
import { createSky } from "./render/sky";
import { pave } from "./ground";
import { buildHomes } from "./homes";
import { buildWind } from "./wind";
import { buildLife } from "./life";

const sunVector = new T.Vector3(0.112, 0.36, -1);
export async function buildWorld(bake = false) {
  const w = createWorld();
  const [sky, homes] = await Promise.all([createSky(), buildHomes(w), pave(w)]);
  w.scene.add(sky);
  const wind = buildWind(w);
  const life = buildLife(w);
  life(0, -1, 1, true);
  w.finish();
  w.lights.push(
    { position: [-10.54, 2.46, -35], color: 0xffb875, intensity: 9, radius: 5 },
    { position: [4.58, 2.46, -85], color: 0xffb06d, intensity: 8, radius: 4 },
    { position: [7.9, 2.43, -55.35], color: 0xffc589, intensity: 8, radius: 5 },
    { position: [0, 2.63, -2], color: 0xffce93, intensity: 0.49, radius: 3 },
  );
  const sun = new T.DirectionalLight(new T.Color().setRGB(1, 6.25 / 8.4, 4.14 / 8.4), 8.4);
  sun.castShadow = true;
  sun.position.copy(sunVector).multiplyScalar(42);
  w.scene.add(sun, sun.target);
  const shadow = sun.shadow;
  shadow.camera.left = -12;
  shadow.camera.right = 12;
  shadow.camera.top = 13;
  shadow.camera.bottom = -12;
  shadow.camera.near = 0.2;
  shadow.camera.far = 85;
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -0.000061;
  shadow.normalBias = 0.012;
  shadow.radius = 1.35;
  if (bake) {
    // Exclude flexible and moving geometry from the stationary irradiance.
    w.scene.traverse((m) => {
      if (m instanceof T.Mesh && (m.geometry.attributes.flex || m.userData.dynamic)) m.visible = false;
    });
  }
  // Translate in quantized light-space increments to prevent shadow swimming.
  const sunDir = sunVector.clone().normalize();
  const lateral = new T.Vector3().crossVectors(sunDir, new T.Vector3(0, 1, 0)).normalize();
  const vertical = new T.Vector3().crossVectors(lateral, sunDir);
  const focus = new T.Vector3();
  function follow(x: number, z: number, yaw: number) {
    focus.set(x, 2.85, z - 5 * Math.cos(yaw));
    const pitch = shadow.mapSize.x;
    const u = (Math.round((focus.dot(lateral) * pitch) / 24) * 24) / pitch;
    const v = (Math.round((focus.dot(vertical) * pitch) / 25) * 25) / pitch;
    const d = focus.dot(sunDir);
    sun.target.position
      .copy(lateral)
      .multiplyScalar(u)
      .addScaledVector(vertical, v)
      .addScaledVector(sunDir, d);
    sun.position.copy(sun.target.position).addScaledVector(sunVector, 42);
  }
  return { ...w, sky, wind, homes, life, sun, follow };
}
