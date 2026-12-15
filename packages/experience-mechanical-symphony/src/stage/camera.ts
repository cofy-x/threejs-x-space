import * as T from "three";
import type { Point, Shot } from "../contract";

const { clamp, lerp } = T.MathUtils;
const toRadians = Math.PI / 180;
const distance = (a: Point, b: Point) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
const focusOffset = (shot: Shot) => shot.focus === undefined ? 0 : shot.focus - distance(shot.eye,shot.target);

// Hermite interpolation with a harmonic mean of adjacent velocities. The
// dolly glides past intermediate marks without exceeding the travel between
// them, which matters when threading the camera through narrow clearances.
export function opening(stops: readonly (Shot & { at: number })[], t: number, portrait: boolean): Shot {
  const shot = (s: Shot) => portrait && s.portrait ? s.portrait : s;
  const tangent = (a: number, b: number) => a*b > 0 ? 2*a*b/(a+b) : 0;
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i-1], b = stops[i];
    if (!a || !b || t > b.at) continue;
    const previous = stops[i-2], next = stops[i+1];
    const span = b.at - a.at;
    if (span <= 0) return shot(b);
    const u = clamp((t-a.at)/span,0,1);
    const smooth = u*u*(3-2*u);
    const sample = (read: (s: Shot) => number) => {
      const lo = read(shot(a)), hi = read(shot(b));
      const velocity = (hi-lo)/span;
      const start = previous ? tangent((lo - read(shot(previous)))/(a.at-previous.at), velocity) : 0;
      const end = next ? tangent(velocity,(read(shot(next)) - hi)/(next.at-b.at)) : 0;
      return lerp(lo,hi,smooth) + span*u*(1-u)*((1-u)*start-u*end);
    };
    const vector = (key: "eye" | "target"): Point => [
      sample(s=>s[key][0]), sample(s=>s[key][1]), sample(s=>s[key][2]),
    ];
    const eye = vector("eye"), target = vector("target");
    return {
      eye, target, lens: sample(s=>s.lens), roll: sample(s=>s.roll ?? 0), aperture: sample(s=>s.aperture ?? 0),
      focus: distance(eye,target) + sample(focusOffset),
    };
  }
  return shot(stops.at(-1) as Shot);
}

export function cameraRig(camera: T.PerspectiveCamera) {
  const origin = new T.Vector3();
  const target = new T.Vector3();
  const position = new T.Vector3();
  const tangent = new T.Vector3();
  const right = new T.Vector3();
  const destination = new T.Spherical();
  const pose = new T.Spherical();
  const offset = new T.Vector3();
  let manual = false, initialized = false;
  let lens = 58, aperture = 0, focus = 1, roll = 0;
  let lastWidth = 0, lastHeight = 0, focusError = 0, focusBias = 0;

  function take() {
    if (!manual) {
      manual = true;
      origin.copy(target);
      pose.setFromVector3(offset.subVectors(camera.position, target));
      destination.copy(pose);
      focusBias = focus - pose.radius;
    }
  }
  function orbit(x: number, y: number) {
    take();
    destination.theta -= x * .006;
    destination.phi = clamp(destination.phi - y*.006, .006, Math.PI-.006);
  }
  function pan(x: number, y: number) {
    take();
    const scale = destination.radius * 2 * Math.tan(camera.fov * toRadians/2) / Math.max(1, lastHeight);
    tangent.setFromMatrixColumn(camera.matrixWorld, 1);
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    origin.addScaledVector(right, -x*scale).addScaledVector(tangent, y*scale);
  }
  function zoom(amount: number) {
    take();
    destination.radius = clamp(destination.radius*Math.exp(amount), .045, 85);
  }
  function frame(
    source: Shot, width: number, height: number, dt: number, instant: boolean, tracking: boolean,
    lensOverride: number, focusOverride: number, irisOverride: number, fit = 1, shift = 0, format = width/height,
  ) {
    const aspect = width / Math.max(1,height);
    const shot = format < .88 && source.portrait ? source.portrait : source;
    const changed = width !== lastWidth || height !== lastHeight;
    lastWidth = width;
    lastHeight = height;
    const alpha = !initialized || instant || (tracking && !manual) || changed
      ? 1 : 1 - Math.exp(-Math.min(.12,dt) * (manual ? 16 : 6.5));
    const angle = shot.roll ?? 0;
    if (manual) {
      pose.phi = lerp(pose.phi, destination.phi, alpha);
      pose.theta = lerp(pose.theta, destination.theta, alpha);
      pose.radius = lerp(pose.radius, destination.radius, alpha);
      target.lerp(origin,alpha);
      camera.position.setFromSpherical(pose).add(target);
      focus = Math.max(.01,pose.radius + focusBias);
    } else {
      origin.set(...shot.target);
      position.set(...shot.eye).sub(origin);
      const framing = shot === source ? Math.max(1, fit / format) : 1;
      position.multiplyScalar(framing);
      target.lerp(origin,alpha);
      if (alpha === 1) {
        camera.position.copy(position).add(origin);
      } else {
        // Move around the subject when changing sides. A straight chord would
        // take the camera through the escapement on the way to the case back.
        pose.setFromVector3(offset.subVectors(camera.position, target));
        destination.setFromVector3(position);
        pose.phi = lerp(pose.phi,destination.phi,alpha);
        const delta = destination.theta - pose.theta;
        pose.theta += Math.atan2(Math.sin(delta),Math.cos(delta))*alpha;
        pose.radius = lerp(pose.radius, destination.radius, alpha);
        camera.position.setFromSpherical(pose).add(target);
      }
      focus = lerp(focus, shot.focus === undefined ? position.length()
        : shot.focus + position.length()*(1 - 1/framing), alpha);
      lens = lerp(lens, shot.lens, alpha);
      roll = lerp(roll, angle, alpha);
      aperture = lerp(aperture, shot.aperture ?? 0, alpha);
      focusError = Math.abs(lens-shot.lens) + Math.abs(roll-angle) + Math.abs(aperture-(shot.aperture ?? 0));
    }
    const focal = lensOverride || lens;
    camera.aspect = aspect;
    camera.fov = 2*Math.atan(12/focal)/toRadians;
    camera.near = clamp(camera.position.distanceTo(target)*.004, .001, .068);
    camera.far = Math.max(100, camera.position.length()+80);
    camera.lookAt(target);
    if (roll) camera.rotateZ(roll);
    camera.updateProjectionMatrix();
    if (shift !== 0) {
      camera.projectionMatrix.elements[8] = -shift;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    camera.updateMatrixWorld();
    initialized = true;
    return { lens: focal, focus: focusOverride || focus, aperture: irisOverride < 0 ? aperture : irisOverride };
  }
  return {
    frame, pan, orbit, zoom, target, take,
    reset(instant = false) { manual = false; if (instant) initialized = false; },
    get manual() { return manual; },
    get settled() {
      if (manual) return Math.abs(pose.theta-destination.theta)+Math.abs(pose.phi-destination.phi)
        +Math.abs(pose.radius-destination.radius)+target.distanceTo(origin) < .0001;
      return focusError < .001 && target.distanceToSquared(origin)<1.e-7 && offset.subVectors(camera.position,origin).distanceToSquared(position)<1.e-7;
    },
  };
}
