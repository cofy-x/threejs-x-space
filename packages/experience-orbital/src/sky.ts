import { type PerspectiveCamera, Quaternion, Vector3 } from "three";
import { BODIES } from "./space-config";

export function createSky() {
  return {
    time: 0,
    detail: true,
    rotation: 0,
    clouds: true,
    activity: true,
    moon: new Vector3(),
    solar: BODIES[0].position.clone(),
    sunScale: 1,
    stars: 1,
    exposure: 1,
    bloom: 0.22,
    flare: true,
  };
}
export type Sky = ReturnType<typeof createSky>;

export const [sun, rust, ocean] = BODIES;
export const up = new Vector3(0, 1, 0);
export const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
export function ease(n: number) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}

// Framing in the observatory is independent of the launch coordinates.
// Rotate a local camera rig into the Pelagos–Helios plane so the sunrise
// follows the actual tangent to the planet, even when the viewport changes.
export function portrait(camera: PerspectiveCamera, position: Vector3, attitude: Quaternion, sky: Sky, dawn?: number) {
  const portrait = camera.aspect < 0.9;
  const sunrise = dawn !== undefined;
  camera.fov = portrait ? 54 : 38;
  const tan = Math.tan((camera.fov * Math.PI) / 360);
  const center = sunrise
    ? new Vector3(0.28, -0.57, -1)
    : portrait
      ? new Vector3(0.22, -0.58, -1)
      : new Vector3(0.68, -0.24, -1);
  center.normalize();
  const distance = sunrise ? 1.63 : portrait ? 1.68 : 2.12;
  const toStar = sun.position.clone().sub(ocean.position);
  const edge = new Vector3(-0.53, 0.85, 0).projectOnPlane(center).normalize();
  const alpha = sunrise ? Math.asin(ocean.radius / distance) + ((dawn ?? 0) - 0.5) * 0.24 : 1.21;
  const beta = alpha + Math.asin((distance * Math.sin(alpha)) / toStar.length());
  const direction = center.clone().multiplyScalar(Math.cos(beta)).addScaledVector(edge, Math.sin(beta));
  const basis = new Quaternion().setFromUnitVectors(direction, toStar.normalize());
  camera.quaternion.copy(basis);
  camera.position.copy(ocean.position).addScaledVector(center.applyQuaternion(basis), -distance);
  sky.sunScale = sunrise ? 0.093 : 1;
  const z = sunrise ? 0.62 : portrait ? 0.72 : 0.51;
  position
    .set(
      (sunrise ? (portrait ? 0.21 : 0.34) : portrait ? -0.02 : 0.21) * tan * camera.aspect,
      (sunrise ? (portrait ? 0.19 : 0.35) : portrait ? -0.02 : -0.04) * tan,
      -1,
    )
    .applyQuaternion(basis)
    .multiplyScalar(z)
    .add(camera.position);
  attitude.copy(basis);
  attitude
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.35))
    .multiply(new Quaternion().setFromAxisAngle(up, -2.5))
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), sunrise ? -0.62 : -0.89));
}

// Fraction of the solar disc visible from the camera or instrument.
// A soft penumbra replaces binary centre-ray shadows near the limb.
export function visibility(point: Vector3, sky: Sky) {
  const ray = sky.solar.clone().sub(point);
  const length = ray.length();
  ray.normalize();
  let visible = 1;
  for (const body of [ocean, rust, { position: sky.moon, radius: 0.092 }]) {
    const normal = body.position.clone().sub(point);
    const along = normal.dot(ray);
    if (along <= 0 || along >= length) continue;
    const width = (sun.radius * sky.sunScale * along) / length;
    const gap = normal.addScaledVector(ray, -along).length() - body.radius;
    visible *= 1 - (1 - ease(0.5 + gap / (2 * width))) * Math.min(1, (body.radius / width) ** 2);
  }
  return visible;
}
