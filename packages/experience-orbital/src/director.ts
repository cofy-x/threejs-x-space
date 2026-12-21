import { type Group, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { Mission, type CameraMode, type Observation, type Sample, type Subject } from "./mission";
import { BODIES, GUIDED_PULL, LAUNCH_POINT, LAUNCH_POWER } from "./space-config";
import { clamp, createSky, ease, portrait, rust, sun, up } from "./sky";
import type { Plot } from "./trajectories";

export const subjects: Subject[] = ["pelagos", "nyx", "helios", "astra"];
export const names = { pelagos: "Pelagos", nyx: "Nyx", helios: "Helios", astra: "ASTRA-02" };
const right = new Vector3(1, 0, 0);
const back = new Vector3(0, 0, 1);
const manual = () => ({ yaw: 0, pitch: 0, zoom: 1, pan: new Vector3() });
const photoDefaults = () => ({
  fov: 40,
  roll: 0,
  ev: 0,
  bloom: 0.22,
  flare: true,
  stars: 1,
  grid: false,
  track: false,
  labels: false,
  pan: false,
});
export class Director {
  mission = new Mission();
  guidedPath = this.mission.forecast();
  sky = createSky();
  camera = new PerspectiveCamera(40, 1, 0.003, 170);
  focus = new Vector3();
  mode: CameraMode = "Cinematic";
  previous: CameraMode = "Cinematic";
  subject: Subject = "pelagos";
  orbit = manual();
  savedOrbit = manual();
  photoOrbit = manual();
  photo = photoDefaults();
  photoBase = new PerspectiveCamera();
  photoFocus = new Vector3();
  sunrise = false;
  dawn = 0.65;
  sunrisePlaying = false;
  rotation = 0;
  rotate = false;
  deployed = true;
  lighting = 0;
  clouds = true;
  activity = true;
  part = "";
  lens = false;
  hidden = false;
  reduced = false;
  loaded = false;
  pixelRatio = Math.min(window.devicePixelRatio, 1.5);
  error = "";
  download = false;
  notice = "";
  lastEvent: Observation | undefined;
  transition = 1;
  from = new PerspectiveCamera();
  pull = new Vector3();
  plot: Plot = {
    position: new Vector3(),
    velocity: new Vector3(),
    prediction: null,
    trails: [],
    visible: false,
    aiming: false,
    lens: false,
  };
  rig = { time: 0, sunlight: 1, thrust: 0, science: 0, deployment: 1, transmission: 0, target: new Vector3() };
  redraw: () => void = () => undefined;
  cue: (name: string) => void = () => undefined;
  cancelGesture: () => void = () => undefined;
  get view() {
    return this.mission.photographing ? this.photoOrbit : this.orbit;
  }
  get cover() {
    return this.mode === "Cinematic" && this.mission.flight.phase === "ready" && !this.mission.replay;
  }
  get ending() {
    return !this.mission.replay && this.mission.complete && !this.mission.archive;
  }
  get live() {
    return !!this.mission.replay || ["paused", "flying"].includes(this.mission.flight.phase);
  }
  get screen() {
    return (this.mission.replay && this.mission.frame) || this.mission.flight;
  }
  get time() {
    return this.mission.replay && this.mission.frame ? this.mission.frame.time : this.mission.flight.flightTime;
  }

  change(mode: CameraMode, subject: Subject = this.subject, dawn = false) {
    const obs = mode === "Observatory";
    if (obs && !this.mission.inspecting) {
      this.previous = this.mode;
      this.savedOrbit = this.orbit;
    }
    this.from.copy(this.camera);
    this.transition = obs && !this.reduced ? 0 : 1;
    this.mission.inspecting = obs;
    this.orbit = manual();
    this.mode = mode;
    this.subject = subject;
    this.rotation = 0;
    this.rotate = false;
    this.part = "";
    this.deployed = true;
    this.sunrise = dawn;
    this.sunrisePlaying = dawn && !this.reduced;
    this.dawn = dawn && !this.reduced ? 0 : 0.65;
    this.redraw();
  }
  leave() {
    if (this.mission.photographing) this.mission.photographing = false;
    else if (this.mission.inspecting) {
      this.change(this.previous);
      this.orbit = this.savedOrbit;
    } else if (this.mission.replay) this.mission.leaveReplay();
    this.hidden = false;
    this.redraw();
  }
  enterPhoto() {
    this.photoBase.copy(this.camera);
    this.photoFocus.copy(this.focus);
    this.photo = { ...photoDefaults(), fov: this.camera.fov };
    this.photoOrbit = manual();
    this.mission.photographing = true;
    this.notice = "";
    this.redraw();
  }
  launch(guided = true) {
    const m = this.mission;
    m.launch(guided ? undefined : this.pull);
    this.lastEvent = undefined;
    if (guided) this.change(this.reduced ? "System map" : "Cinematic");
    else this.redraw();
    this.cue("launch");
  }
  reset(retry = false) {
    this.cancelGesture();
    if (retry) this.mission.retry();
    else {
      this.mission.reset();
      this.sky.time = 0;
    }
    this.pull.setScalar(0);
    this.guidedPath = this.mission.forecast();
    this.lens = this.hidden = false;
    this.lastEvent = undefined;
    this.change(retry ? "System map" : "Cinematic");
  }
  replay(attempt = 0, index = 0, playing = true) {
    this.mission.replayAttempt(attempt, index, playing);
    this.change(this.reduced ? "System map" : "Cinematic");
  }
  aim(pull: Vector3) {
    this.mission.flight.phase = "aiming";
    this.pull.copy(pull);
    this.plot.prediction = this.mission.forecast(pull);
    this.redraw();
  }
  update(delta: number) {
    const m = this.mission;
    const event = m.tick(delta);
    if (event) {
      this.lastEvent = event;
      this.cue(m.complete ? "complete" : "flyby");
      if (m.complete) this.hidden = false;
    }
    if (!m.photographing) {
      this.transition = clamp(this.transition + delta * 1.8);
      if (m.inspecting && this.rotate) this.rotation += delta * 0.13;
      if (this.sunrisePlaying) {
        this.dawn = clamp(this.dawn + delta / 12);
        if (this.dawn >= 1) this.sunrisePlaying = false;
      }
      if (!this.reduced && (m.inspecting || !(m.replay ? !m.replay.playing : m.flight.phase === "paused")))
        this.sky.time += delta;
    }
    return event;
  }
}

function pose(c: PerspectiveCamera, target: Vector3, offset: Vector3, fov: number, vertical = up) {
  c.fov = fov;
  c.position.copy(target).add(offset);
  c.up.copy(vertical);
  c.lookAt(target);
}

// Position the pupil on a line from the recorded probe through a chosen
// point on the apparent disk. This works for arbitrary launch directions.
export function encounter(c: PerspectiveCamera, sample: Sample, id: string, progress = 0, record = false) {
  const body = BODIES.find((b) => b.id === id) ?? sun;
  const to = body.position.clone().sub(sample.position);
  const angular = Math.asin(clamp(body.radius / to.length()));
  to.normalize();
  const mobile = c.aspect < 0.9;
  const star = body === sun;
  const red = body === rust;
  const tangent = sample.velocity.clone().projectOnPlane(to);
  if (tangent.lengthSq() < 1e-8) tangent.copy(up).projectOnPlane(to);
  tangent
    .normalize()
    .applyAxisAngle(to, star ? 1.2 + progress * 0.32 : red ? -0.8 + progress * 0.4 : 0.5 - progress * 0.2);
  const limb = star ? 0.89 + progress * 0.27 : red ? 0.86 : 0.66;
  const direction = to
    .clone()
    .multiplyScalar(Math.cos(angular * limb))
    .addScaledVector(tangent, Math.sin(angular * limb));
  const range =
    (record ? 0.94 : star ? 0.77 + progress * 0.19 : 0.81 - Math.cos(progress * 2) * 0.17) * (mobile ? 1.34 : 1);
  const vertical = tangent.clone().applyAxisAngle(direction, red ? 0.35 + progress * 0.73 : star ? 1.04 : -0.85);
  pose(c, sample.position, direction.multiplyScalar(-range), mobile ? 53 : star ? 38 : 31, vertical);
  c.rotateY((mobile ? 0.025 : 0.095) * (red ? -1 : 1));
  c.rotateX(0.034);
}

function map(c: PerspectiveCamera) {
  const mobile = c.aspect < 0.95;
  const target = new Vector3(-0.32, -0.28, -0.88);
  const distance = mobile ? Math.max(22, 12.2 / c.aspect) : Math.max(15.5, 17 / c.aspect);
  pose(c, target, new Vector3(-0.45, 0.28, 1).normalize().multiplyScalar(distance), 49);
  if (mobile) {
    c.rotateZ(-1.1);
    c.rotateX(-0.067);
  }
  return target;
}
function chase(c: PerspectiveCamera, frame: Sample) {
  const mobile = c.aspect < 0.95;
  const offset = new Vector3(mobile ? 0.16 : 0.23, 0.31, -0.83).applyQuaternion(frame.attitude);
  if (mobile) offset.multiplyScalar(1.22);
  pose(c, frame.position, offset, mobile ? 56 : 43, up.clone().applyQuaternion(frame.attitude));
  c.rotateX(0.105);
}
function protect(c: PerspectiveCamera, pos: Vector3) {
  // If a planet cuts across the sight line, move the camera to the near
  // side. The spacecraft's actual hull fits inside the physics clearance.
  const offset = c.position.clone().sub(pos);
  const length = offset.length();
  offset.normalize();
  for (const body of BODIES) {
    const radial = body.position.clone().sub(pos);
    const t = clamp(radial.dot(offset), 0, length);
    if (radial.addScaledVector(offset, -t).length() < body.radius + 0.035) {
      const normal = pos.clone().sub(body.position).normalize();
      offset.addScaledVector(normal, Math.max(0, 0.08 - normal.dot(offset))).normalize();
      const q = new Quaternion().setFromUnitVectors(c.position.clone().sub(pos).normalize(), offset);
      c.position.copy(pos).addScaledVector(offset, length);
      c.quaternion.premultiply(q);
    }
  }
}

function observation(d: Director, c: PerspectiveCamera, probe: Group) {
  const mobile = c.aspect < 0.95;
  if (d.sunrise) {
    portrait(c, probe.position, probe.quaternion, d.sky, d.dawn);
    return probe.position;
  }
  if (d.subject === "astra") {
    probe.quaternion.identity();
    probe.position.copy(LAUNCH_POINT);
    pose(c, probe.position, new Vector3(0.21, 0.19, -0.33).multiplyScalar(mobile ? 1.75 : 1.22), mobile ? 56 : 36);
    return probe.position;
  }
  probe.visible = false;
  const b = BODIES.find((body) => body.id === d.subject) ?? sun;
  const toSun = sun.position.clone().sub(b.position).normalize();
  const direction = b === sun ? new Vector3(0.3, 0.17, 1) : toSun.applyAxisAngle(up, b === rust ? 1.14 : -1.17);
  pose(c, b.position, direction.normalize().multiplyScalar(b.radius * (mobile ? 5.3 : 3.8)), mobile ? 55 : 41);
  return b.position;
}
function orbit(c: PerspectiveCamera, focus: Vector3, view: ReturnType<typeof manual>, min: number) {
  const q = new Quaternion()
    .setFromAxisAngle(up.clone().applyQuaternion(c.quaternion), view.yaw)
    .multiply(new Quaternion().setFromAxisAngle(right.clone().applyQuaternion(c.quaternion), view.pitch));
  const offset = c.position.sub(focus).applyQuaternion(q);
  offset.setLength(Math.max(min, offset.length() * view.zoom));
  c.position.add(focus).add(view.pan);
  c.quaternion.premultiply(q);
}
export function direct(d: Director, probe: Group, aspect: number, dt: number) {
  const { camera: c, sky, mission: m, plot, rig } = d;
  c.aspect = aspect;
  const f = m.flight;
  const sample = m.frame;
  const flying = d.live || d.ending;
  const aiming = f.phase === "aiming";
  const ready = f.phase === "ready";
  const position = d.screen.position;
  const obs = m.inspecting;
  const photo = m.photographing;
  sky.sunScale = 1;
  sky.rotation = obs ? d.rotation : 0;
  sky.clouds = !obs || d.clouds;
  sky.activity = !obs || d.activity;
  sky.stars = photo ? d.photo.stars : 1;
  sky.bloom = photo ? d.photo.bloom : 0.22;
  sky.flare = !photo || d.photo.flare;
  probe.visible = true;
  probe.scale.setScalar(0.057);
  probe.position.copy(position);
  if (aiming) probe.position.add(d.pull);
  if (obs && d.sunrise) probe.scale.setScalar(aspect < 0.9 ? 0.03 : 0.041);
  const att = probe.quaternion;
  if (sample && !ready && !aiming) att.copy(sample.attitude);
  else att.setFromAxisAngle(up, -2.32).multiply(new Quaternion().setFromAxisAngle(back, 0.3));
  const focus = d.focus.copy(probe.position);
  let subjectRadius = 0.085;
  if (obs) {
    focus.copy(observation(d, c, probe));
    if (!probe.visible) subjectRadius = (BODIES.find((b) => b.id === d.subject) ?? sun).radius * 1.045;
  } else if (d.cover) {
    portrait(c, probe.position, att, sky);
    focus.copy(probe.position);
  } else if ((d.mode === "System map" && !d.ending) || !flying || !sample) {
    focus.copy(map(c));
    subjectRadius = 1;
  } else if (d.mode === "Chase" && !d.ending) {
    chase(c, sample);
  } else {
    const t = d.time;
    const guided = m.attempt?.guided;
    const closest = BODIES.reduce((a, b) =>
      position.distanceTo(a.position) / a.radius < position.distanceTo(b.position) / b.radius ? a : b,
    );
    const id = d.ending
      ? (m.observations.at(-1)?.id ?? closest.id)
      : guided
        ? t < 2.75
          ? "pelagos"
          : t < 6.7
            ? "nyx"
            : "helios"
        : closest.id;
    const at = id === "nyx" ? 5.29 : id === "pelagos" ? 1.35 : 9.53;
    if (!d.ending && guided && (t < 0.57 || (t > 2.22 && t < 3.61) || (t > 6 && t < 7.48))) chase(c, sample);
    else encounter(c, sample, id, clamp((t - at) * 1.64, -1, 1));
    if (d.ending) {
      att.multiply(new Quaternion().setFromAxisAngle(up, 0.47 * ease(m.ending / 4)));
      const pullout = d.reduced ? 1 : ease((m.ending - 1) / 6);
      const wide = new PerspectiveCamera();
      wide.aspect = aspect;
      // Interpolate camera-local framing, so the optical axis stays on
      // the probe during the roll back to the map.
      const center = map(wide);
      const startOffset = c.position.clone().sub(position).applyQuaternion(c.quaternion.clone().invert());
      const endOffset = wide.position.sub(center).applyQuaternion(wide.quaternion.clone().invert());
      const distance = startOffset.length() * Math.pow(endOffset.length() / startOffset.length(), pullout);
      c.quaternion.slerp(wide.quaternion, pullout);
      const offset = startOffset.normalize().lerp(endOffset.normalize(), pullout).setLength(distance);
      c.position.copy(position).lerp(center, pullout).add(offset.applyQuaternion(c.quaternion));
      c.fov += (wide.fov - c.fov) * pullout;
    }
  }
  if (!d.ending) orbit(c, focus, d.orbit, subjectRadius);
  if (flying && !obs && d.mode !== "System map" && !d.ending) protect(c, position);
  if (d.transition < 1) {
    const w = 1 - ease(d.transition);
    c.position.lerp(d.from.position, w);
    c.quaternion.slerp(d.from.quaternion, w);
    c.fov += (d.from.fov - c.fov) * w;
  }
  if (photo) {
    c.copy(d.photoBase);
    c.aspect = aspect;
    c.fov = d.photo.fov;
    orbit(c, d.photoFocus, d.photoOrbit, subjectRadius);
    c.rotateZ((d.photo.roll * Math.PI) / 180);
  }
  for (const b of BODIES) {
    const n = c.position.clone().sub(b.position);
    if (n.length() < b.radius * 1.032) c.position.copy(b.position).add(n.setLength(b.radius * 1.032));
  }
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
  rig.time = sky.time;
  rig.thrust = flying && !obs ? clamp(1 - d.time / 0.17) : 0;
  rig.science = flying
    ? Math.max(...BODIES.map((b) => ease((b.assistRange + 0.25 - position.distanceTo(b.position)) / 0.28)))
    : 0;
  rig.transmission = d.ending ? ease(m.ending / 4) : 0;
  if (!obs || d.subject !== "astra") rig.deployment = 1;
  else if (!photo) rig.deployment += clamp((d.deployed ? 1 : 0) - rig.deployment, -dt * 0.64, dt * 0.64);
  const target = BODIES.reduce((a, b) => (position.distanceTo(a.position) < position.distanceTo(b.position) ? a : b));
  rig.target.copy(target.position).sub(position).normalize().applyQuaternion(att.clone().invert());
  plot.visible = photo ? d.photo.track : !obs && (d.mode === "System map" || d.lens || (d.ending && m.ending > 3));
  plot.lens = d.lens;
  plot.aiming = aiming;
  plot.position.copy(position);
  plot.velocity.copy(d.screen.velocity);
  if (aiming) {
    plot.position.add(d.pull);
    plot.velocity.copy(d.pull).multiplyScalar(-LAUNCH_POWER);
  } else if (ready) {
    plot.prediction = d.guidedPath;
    plot.position.add(GUIDED_PULL);
    plot.velocity.copy(GUIDED_PULL).multiplyScalar(-LAUNCH_POWER);
  } else plot.prediction = null;
  plot.trails = m.replay && m.attempt ? [m.attempt.path.slice(0, m.index + 1)] : m.attempts.map((a) => a.path);
}
