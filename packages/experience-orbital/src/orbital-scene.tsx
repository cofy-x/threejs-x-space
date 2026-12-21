import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { type Director, direct } from "./director";
import { gestures } from "./gestures";
import { SpaceEnvironment } from "./space-environment";
import { Spacecraft } from "./spacecraft";
import { Pelagos } from "./pelagos";
import { Nyx } from "./nyx";
import { Helios } from "./helios";
import { Trajectories } from "./trajectories";
import { Film } from "./film";
import { clamp, ease, ocean, rust, sun, visibility } from "./sky";

// Unmount GPU resources while the lost context is inert. Recreate the
// shadow maps, reflection map and film targets against the restored context.
// The director, observations and current fixed-step sample live above this.
export function OrbitalScene({ director: d }: { director: Director }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const el = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      d.error = "Signal interrupted · Recovering graphics";
      d.redraw();
    };
    const restored = () => {
      d.error = "";
      d.redraw();
    };
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", restored);
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", restored);
    };
  }, [gl, d]);
  return d.error ? null : <Universe director={d} />;
}

function Universe({ director: d }: { director: Director }) {
  const { gl } = useThree();
  const { sky, rig, mission: m } = d;
  const probe = useRef<THREE.Group>(null);
  const nyx = useRef<THREE.Group>(null);
  const pelagos = useRef<THREE.Group>(null);
  const lines = useRef<THREE.Group>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const bounce = useRef<THREE.DirectionalLight>(null);
  const frames = useRef({ elapsed: 0, count: 0, hud: 0, initial: true });
  useEffect(() => {
    const el = gl.domElement;
    if (!probe.current) return;
    const detach = gestures(el, d, probe.current);
    d.loaded = true;
    d.redraw();
    return detach;
  }, [gl, d]);

  useFrame(({ size, viewport }, delta) => {
    if (d.error || m.archive || document.hidden) return;
    const stats = frames.current;
    const dt = stats.initial ? 0 : Math.min(0.65, delta);
    const phase = m.flight.phase;
    const event = d.update(dt);
    const ship = probe.current;
    if (!ship || !key.current || !bounce.current) return;
    direct(d, ship, size.width / size.height, dt);
    const camera = d.camera;
    const moonPhase = sky.time * 0.014 + 0.75;
    sky.moon
      .set(Math.cos(moonPhase), 0.42 * Math.sin(moonPhase), 0.91 * Math.sin(moonPhase))
      .multiplyScalar(1.52)
      .add(ocean.position);
    // The observatory isolates one subject against the sky.
    if (nyx.current) nyx.current.visible = !m.inspecting || d.subject === "nyx";
    if (pelagos.current) pelagos.current.visible = !m.inspecting || d.subject === "pelagos";
    const inspect = m.inspecting && d.subject === "astra";
    const backlit = ease((3.8 - ship.position.distanceTo(sun.position)) / 1.25);
    const solar = sky.solar.clone().sub(ship.position).normalize();
    if (inspect)
      solar
        .set(-1, 1.6, -1.1)
        .normalize()
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), d.lighting);
    const light = key.current;
    const reflection = bounce.current;
    rig.sunlight = inspect ? 1 : visibility(ship.position, sky);
    light.target = ship;
    light.position.copy(ship.position).addScaledVector(solar, 1.1);
    light.intensity = rig.sunlight * (inspect ? 4.8 : 6.3) * (1 - 0.68 * backlit);
    rig.sunlight *= 1 - 0.98 * backlit;
    const body = ship.position.distanceTo(ocean.position) < ship.position.distanceTo(rust.position) ? ocean : rust;
    reflection.position.copy(body.position);
    reflection.target = ship;
    reflection.color.set(body === ocean ? "#87bcff" : "#ffc098");
    reflection.intensity = inspect
      ? 1.1
      : clamp(3 / ship.position.distanceToSquared(body.position), 0.06, 1.55) * (1 - backlit);
    const nearStar = camera.position.distanceTo(sun.position);
    const directLight = visibility(camera.position, sky);
    const brightness = directLight * (1 - ease((nearStar - 2) / 3));
    const ev = 1.1 + 0.45 * (1 - directLight) - brightness * 0.72;
    const adaptation = stats.initial || d.reduced ? 1 : 1 - Math.exp(-dt * 2.6);
    sky.exposure += ((m.photographing ? Math.pow(2, d.photo.ev) : 1) * ev - sky.exposure) * adaptation;
    sky.stars *= 1.15 * (1 - brightness * 0.87) * (1.7 - directLight * 0.8);
    stats.initial = false;
    stats.count++;
    stats.elapsed += dt;
    stats.hud += dt;
    if (stats.elapsed > 1.7) {
      const fps = stats.count / stats.elapsed;
      const limit = Math.min(devicePixelRatio, size.width < 700 ? 1.45 : 1.65);
      const floor = m.photographing || m.inspecting || d.cover ? 1 : size.width < 700 ? 0.9 : 0.82;
      if (viewport.dpr < floor) d.pixelRatio = floor;
      else if (fps < 26 && viewport.dpr > floor) d.pixelRatio = Math.max(floor, viewport.dpr - 0.18);
      else if (fps > 53 && viewport.dpr < limit) d.pixelRatio = Math.min(limit, viewport.dpr + 0.1);
      sky.detail = viewport.dpr > 0.91 || m.photographing || m.inspecting || d.cover;
      stats.count = stats.elapsed = 0;
    }
    if (stats.hud > 0.115 || event || phase !== m.flight.phase || m.archive) {
      d.redraw();
      stats.hud = 0;
    }
  }, -1);

  return (
    <>
      <directionalLight
        ref={key}
        color="#fff0d9"
        castShadow
        shadow-mapSize={[768, 768]}
        shadow-camera-left={-0.17}
        shadow-camera-right={0.17}
        shadow-camera-top={0.17}
        shadow-camera-bottom={-0.17}
        shadow-camera-near={0.7}
        shadow-camera-far={1.55}
        shadow-normalBias={0.00045}
        shadow-bias={-0.00015}
      />
      <directionalLight ref={bounce} />
      <SpaceEnvironment sky={sky} />
      <group ref={pelagos}>
        <Pelagos sky={sky} />
      </group>
      <group ref={nyx}>
        <Nyx sky={sky} />
      </group>
      <Helios sky={sky} />
      <group ref={probe}>
        <Spacecraft rig={rig} />
      </group>
      <group ref={lines}>
        <Trajectories plot={d.plot} />
      </group>
      <Film director={d} lines={lines} />
    </>
  );
}
