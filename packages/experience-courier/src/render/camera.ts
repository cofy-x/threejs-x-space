import * as T from "three";
import { FITTINGS, type XYZ } from "../art/layout.ts";
import { destination, fitting, type Journey } from "../journey.ts";

const { clamp, lerp, smoothstep } = T.MathUtils;
export type Quality = "auto" | "fine" | "light";

export class View {
  map = false;
  photo = false;
  quality: Quality = "auto";
  yaw = 0;
  tilt = 0;
  zoom = 1;
  reset() {
    this.tilt = this.yaw = 0;
    this.zoom = 1;
  }
  get free() { return this.map || this.photo; }
  orbit(dx: number, dy: number) {
    if (!this.free) return;
    this.yaw = clamp(this.yaw - dx * .006, this.photo ? -Math.PI : -1.44, this.photo ? Math.PI : 1.44);
    this.tilt = clamp(this.tilt + dy * .004, -.45, .62);
  }
  dolly(factor: number) {
    if (!this.free) return;
    this.zoom = clamp(this.zoom * factor, this.photo ? .27 : .38, this.photo ? 2.8 : 1.28);
  }
}

const limits: XYZ[] = [
  [-5, 3, -6], [-3, 6, -4], [-4, -1, 3], [0,-6,0], [-2,.5,5.6],
  [3.6,.5,3.6], [10,-5,4], [16,1,3.7], [17,8,0], [11,10.8,-14],
  [6,5,-13], [11,-3,-8], [25,6,-12], [25,5,-5], [22.6,14.6,-11], [22,-2,-10],
];

class Shot {
  eye = new T.Vector3();
  aim = new T.Vector3();
  fov = 40;
  x = 0;
  y = 0;
  aperture = 0;
  mix(other: Shot, t: number) {
    this.eye.lerp(other.eye,t);
    this.aim.lerp(other.aim,t);
    this.fov = lerp(this.fov,other.fov,t);
    this.x = lerp(this.x,other.x,t);
    this.y = lerp(this.y,other.y,t);
    this.aperture = lerp(this.aperture,other.aperture,t);
  }
}

export function director() {
  const shot = new Shot(), next = new Shot();
  const forward = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
  const delta = new T.Vector3(), lead = new T.Vector3();
  const target = new T.Vector3();
  const orbit = new T.Spherical();
  let initialized = false, lastPhase = "", closeUp = false;

  function wide(aspect: number, v: View) {
    const narrow = aspect < .9;
    const angle = (narrow ? -1.02 : -.13) + v.yaw;
    const pitch = clamp((narrow ? .91 : .56) + v.tilt, .25, 1.35);
    next.aim.set(10.1, 3.05, -4.62);
    next.fov = narrow ? 48 : 38;
    forward.setFromSphericalCoords(1, Math.PI / 2 - pitch, angle);
    right.set(forward.z, 0, -forward.x).normalize();
    up.crossVectors(forward, right);
    const height = Math.tan(next.fov * Math.PI / 360);
    let radius = 0;
    for (const corner of limits) {
      delta.fromArray(corner).sub(next.aim);
      const offset = delta.dot(forward);
      radius = Math.max(radius, offset + Math.abs(delta.dot(right)) / (height * aspect * .918),
        offset + Math.abs(delta.dot(up)) / (height * .849));
    }
    next.eye.copy(next.aim).addScaledVector(forward, radius * v.zoom);
    next.y = .024;
    next.aperture = 3.8;
  }

  function arrival(aspect: number, seconds: number) {
    const glide = 1 - smoothstep(seconds, 0, 5.8);
    const drift = Math.sin(seconds * .149);
    const portrait = aspect < .93;
    const scale = clamp((1.78 / aspect) ** .90, .96, 1.74);
    next.aim.set(0, .89, 1.25);
    if (portrait) {
      const r = clamp(.462 / aspect, .91, 1.43);
      next.eye.set(-8.85 - glide * 2.3, 3.51 + glide * 1.43, 9.11 + glide * 1.5 + drift * .14);
      next.eye.sub(next.aim).multiplyScalar(r).add(next.aim);
      next.fov = 67.6;
      next.x = .057;
      next.y = .146;
    } else {
      next.eye.set(-9.55 - glide * 3.17 + .139 * drift, 4.78 + glide * 1.39, 8.91 + glide * 1.33);
      next.eye.sub(next.aim).multiplyScalar(scale).add(next.aim);
      next.fov = 54.5 - glide * 2.3;
      next.x = .187;
      next.y = .202;
    }
    next.aperture = 3.4;
  }

  function follow(j: Journey, v: View, aspect: number) {
    const [x,y,z] = j.position;
    const narrow = aspect < .9;
    const focus = destination(j.game);
    lead.fromArray(FITTINGS[focus]);
    lead.sub(target.set(x,y,z));
    lead.y = 0;
    // Keep a nearby objective and Pip in the same narrow shot. The parcel
    // lies on the far corner of its cell, outside a symmetric phone frustum.
    const parcel = focus === "parcel" && !v.photo && narrow ? smoothstep(lead.length(), 1.52, 2.6) : 0;
    lead.clampLength(0, narrow ? 1.37 + 1.24 * parcel : 1.21);
    if (focus === "lift" && !j.game.liftHigh && j.position[2] > -4.4) lead.z -= narrow ? .12 : .28;
    const anticipation = j.speed * .32;
    next.aim.set(x + anticipation * Math.sin(j.heading), y + .66, z + anticipation * Math.cos(j.heading));
    if (!v.photo) next.aim.addScaledVector(lead, j.busy ? .1 : .48);
    const angle = -.575 + v.yaw;
    // Look over the near sheave when stepping off the lift. Keep the
    // horizontal view axis fixed, even while straddling the two landings.
    const clear = smoothstep(y, 2.75, 4.21) * (1 - smoothstep(Math.abs(z + 6.5), .26, 1.96))
      * (1 - smoothstep(Math.abs(x - 12.25), 1.25, 3.24));
    // Photo mode centers Pip instead of leading the next stop. At the
    // garden's south fence this puts the rails across the satchel.
    const fence = v.photo ? 1 - smoothstep(Math.hypot(x - 9.75, z - 2.5), .2, 1.2) : 0;
    const clearance = (.137 * clear + .16 * fence) * (1 - smoothstep(Math.abs(v.yaw), .1, .8));
    const pitch = clamp((narrow ? .637 : .56) + v.tilt + clearance, .108, 1.28);
    const range = narrow ? 8.94 + 1.13 * parcel : 8.59;
    next.eye.setFromSphericalCoords(range * v.zoom, Math.PI / 2 - pitch, angle).add(next.aim);
    next.fov = narrow ? 50 : 39;
    next.y = v.photo ? 0 : narrow ? .018 : .049;
    next.aperture = v.photo ? 4.24 : 0;
  }

  // A cut on contact lets us show both gloves and the mechanism without
  // steering the movement camera through the tower or the lift rails.
  function insert(j: Journey, aspect: number) {
    const action = j.motion;
    if (!action) return;
    const { id, progress: p } = action;
    const [x,y,z] = j.position;
    const [cx,,cz] = FITTINGS[fitting[id]];
    const portrait = clamp((1.05 - aspect) / .6, 0, 1);
    const u = smoothstep(p,0,1);
    next.aim.set(lerp(x,cx,.43), y+.739, lerp(z,cz,.43));
    next.fov = 39 + 16 * portrait;
    next.aperture = 5.2;
    if (id === "pick") {
      const dx = Math.sin(j.heading), dz = Math.cos(j.heading);
      const side = dx < 0 ? 1 : -1;
      const arm = 2.79 - .23 * u + 1.82 * portrait;
      next.eye.set(
        arm * (side * dz + dx * .13), .87 + .15 * u, arm * (-side * dx + dz * .13),
      ).add(next.aim);
    } else if (id === "ride") {
      next.eye.set(12.98 + .84*smoothstep(y,.8,3.9), y + 2.48 - .23*u, -1.026);
      next.aim.set(11.13, y+.52, -4.5);
      next.fov = 52 + 10 * portrait;
      next.aperture = 3.4;
    } else if (id.endsWith("lift")) {
      next.eye.set(12.51 + .34*u, y + 1.81, -1.82);
      next.aim.x -= .063;
    } else if (id.startsWith("lock")) {
      next.eye.set(cx - 1.79 + u * .33, y + 1.64, cz + 2.27 + portrait * .53);
    } else if (id === "deliver") {
      next.eye.set(19.32 + u * .32, 6.42 + .36*u, -7.56);
    } else if (id === "rotate") {
      next.eye.set(13.96 - portrait * 3.54 - .87*u, 8.975 + 2.19*portrait, -2.37);
      next.aim.set(16.16, 4.73, -9.12);
      next.fov = 43 + portrait * 17;
      next.aperture = 2.04;
    } else if (id.endsWith("turn")) {
      next.eye.set(16.08 + .17*u, 6.25, -5.97);
      next.aim.z -= .38 - .24 * portrait;
      next.aim.x -= .21 * portrait;
    } else {
      const opening = id === "insert-bridge";
      const crossing = opening || !action.from.bridgeLocked;
      if (!crossing || p < (opening ? .487 : .49)) {
        next.eye.set(4.44 + u*.148, 1.76 - .1*u, -3.46);
        next.aim.x -= .123 * portrait;
      } else {
        const reveal = smoothstep(p, opening ? .593 : .49, .894);
        next.eye.set(3.52, 1.646, 2.68)
          .lerp(target.set(2.45 - portrait*2.94, 3.72 + portrait * 1.17, 6.26), reveal);
        next.aim.set(3.39,.787,.908).lerp(target.set(5.35, 1.22, -.11),reveal);
        next.fov += 2 + reveal * (6 + portrait*6);
        next.aperture -= reveal * 3;
      }
    }
    if (aspect < .568 && id !== "pick") {
      next.eye.sub(next.aim).multiplyScalar(Math.min(1.7, .568 / aspect)).add(next.aim);
    }
  }

  function finale(t: number, aspect: number, reduced: boolean) {
    const narrow = aspect < .92;
    const pull = smoothstep(t,.42,6.9), pan = smoothstep(t,4.6,10.7);
    if (!reduced && t > 4.17 && t < 6.18) {
      const ignition = smoothstep(t,4.17,6.18);
      next.eye.set(19.25 + .49*ignition, 12.96 - .36*ignition, -7.27 - .39*ignition);
      next.aim.set(22.65,12.63,-10.95);
      next.fov = narrow ? Math.max(56, Math.atan(.296 / aspect) * 360 / Math.PI) : 42;
      next.aperture = 4.7;
      return;
    }
    if (!reduced && t >= 10.23 && t < 11.86) {
      const answer = smoothstep(t,10.23,11.86);
      next.eye.set(17.8-1.48*answer,10.69,-14.78);
      next.aim.set(13.78 + 2.38*answer,11.38 + 1.48*answer,-28.93);
      next.fov = Math.max(38.5, Math.atan(.488 / aspect)*360/Math.PI);
      next.aperture = 4.2;
      return;
    }
    const near = t >= 11.86 && t < 14.57 && !reduced;
    if (near) {
      const look = smoothstep(t,11.86,14.57);
      next.aim.set(22.085,5.58,-9.065);
      next.eye.set(19.8 + .44 * look, 6.53 - .18 * look, -11.33 + .32 * look);
      next.x = narrow ? -.065 : 0;
      next.fov = narrow ? Math.max(49, Math.atan(.29 / aspect) * 360 / Math.PI) : 37;
      next.aperture = 5.2;
      return;
    }
    const settle = smoothstep(t,14.57,18);
    next.eye.set(17.23,6.96,-6.43).lerp(target.set(16.1,11.3,.52),pull);
    next.aim.set(22.12,5.59,-9.37).lerp(target.set(22.37,9.16,-10.81),pull);
    next.fov = lerp(38,47,pull);
    if (narrow) {
      // Cross to the other side of the tower during the insert shot of
      // Pip waving. This keeps the gondola clear of the lantern in portrait.
      const cross = t < 14 ? 23.4 - 1.45 * smoothstep(t,10,11.85) : 18.9 - 3.1 * settle;
      next.eye.lerp(target.set(cross, 13.92 + settle * 2.205, 10.3 + settle * 2.7),pan);
      next.aim.lerp(target.set(19.65 + settle * .21,10.48,-14.76),pan);
      next.fov += 13;
    } else {
      next.eye.lerp(target.set(7.92 - settle,14.79 + settle * 1.6,4.27 + settle * 1.39),pan);
      next.aim.lerp(target.set(17.56 + settle,9.82,-15.2),pan);
      next.fov += pan * 1.44;
    }
    next.aperture = lerp(4.3,1.5,pull);
  }

  return (camera: T.PerspectiveCamera, j: Journey, view: View, dt: number) => {
    const phase = j.game.phase;
    const aspect = camera.aspect;
    next.x = next.y = 0;
    const featuring = !!j.motion && !view.map && !j.reduced;
    const cut = !initialized || j.reduced || phase === "ready" || lastPhase === "won" ||
      phase === "won" || featuring || closeUp;
    closeUp = featuring;
    if (phase === "ready") arrival(aspect, j.reduced ? 6 : j.time);
    else if (phase === "won") {
      const t = j.reduced ? (j.finale < 5 ? 0 : 18) : j.finale;
      finale(t,aspect,j.reduced);
    } else if (featuring) insert(j,aspect);
    else if (view.map) wide(aspect, view);
    else follow(j,view,aspect);
    // A photograph taken mid-action keeps the exact cinematic composition.
    // Orbit around its subject, including the ship when Pip is off-screen.
    if (view.photo && (featuring || phase === "won")) {
      orbit.setFromVector3(delta.subVectors(next.eye, next.aim));
      orbit.radius *= view.zoom;
      orbit.theta += view.yaw;
      orbit.phi = clamp(orbit.phi - view.tilt, .08, Math.PI - .08);
      next.eye.setFromSpherical(orbit).add(next.aim);
    }
    const pace = view.free ? 5.64 : j.walking ? 12 : 7.8;
    shot.mix(next, cut ? 1 : 1 - Math.exp(-dt * pace));
    camera.position.copy(shot.eye);
    camera.lookAt(shot.aim);
    camera.fov = shot.fov;
    // Offset the optical center to leave room for type, without rotating the
    // projection axes underneath the controls.
    camera.setViewOffset(aspect, 1, -shot.x * aspect, -shot.y, aspect, 1);
    camera.updateMatrixWorld();
    lastPhase = phase;
    initialized = true;
    return { focus: shot.eye.distanceTo(shot.aim), aperture: shot.aperture };
  };
}
