import * as T from "three";
import type { Core } from "../../game";
import { FITTINGS, type Fitting, type XYZ } from "../layout.ts";
import type { Frame } from "../types";
import { BOTH, N, TAU, type Workshop, group, mix, smooth } from "./workshop.ts";

type Socket = Exclude<Fitting, "lockBridge" | "lockTurn">;
const owners: Record<Socket, Core> = {
  parcel: "ground", bridge: "bridge", lift: "lift", turntable: "turntable", beacon: "beacon",
};

export function charge(f: Frame, owner: Core) {
  const motion = f.motion;
  if (!motion) return Number(f.game.core === owner);
  const before = motion.from.core === owner;
  const after = motion.to.core === owner;
  if (before === after) return Number(after);
  return after ? smooth(motion.progress, 0.45, 0.58) : 1 - smooth(motion.progress, 0.05, 0.18);
}

// Each ray bends into a small glass sphere. Its nearest approach to the axis
// of the ionized filament determines the glow. No second scene render is needed.
function sunlight() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { seconds: { value: 0 } },
    vertexShader: `
      varying vec3 surface;
      varying vec3 eye;
      void main() {
        surface = position;
        vec4 point = modelMatrix * vec4(position, 1.);
        eye = (cameraPosition - point.xyz) * mat3(modelMatrix);
        gl_Position = projectionMatrix * viewMatrix * point;
      }
    `,
    fragmentShader: `
      varying vec3 surface;
      varying vec3 eye;
      uniform float seconds;
      void main() {
        vec3 n = normalize(surface);
        vec3 v = normalize(eye);
        vec3 ray = refract(-v, n, 1. / 1.34);
        vec3 p = n - ray * dot(n, ray);
        float r = length(p);
        float t = seconds * .85;
        float swirl = sin(13. * p.y + 4. * sin(3. * p.x + t) + 2. * t)
                    + cos(11. * p.z + 4. * sin(3. * p.y - t) - t);
        float core = 1. - smoothstep(.125, .35, r + swirl * .047);
        float halo = 1. - smoothstep(.28, .678, r + swirl * .016);
        float shell = abs(r - .408 + .068 * swirl);
        float strand = 1. - smoothstep(.006, .045, shell);
        float sparks = pow(.5 + .5 * cos(18. * p.y + 7. * sin(p.x * 4. + t) - t), 7.);
        float edge = pow(max(0., 1. - dot(n,v)), 3.);
        float flicker = .98 + .075 * sin(t * 3.) + .025 * cos(t * 7.);
        vec3 color = vec3(.78, .172, .016) + vec3(3.69, 1.15, .009) * halo
                   + vec3(4.9, 4.23, 1.99) * core + edge * vec3(1.35, .86, .49)
                   + vec3(1.94, 1.61, .36) * (strand + .62 * sparks * halo);
        gl_FragColor = vec4(color * flicker, clamp(.21 + .84 * halo + core + edge + .4 * strand, 0., 1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

function makeCore(shop: Workshop, root: T.Group) {
  const cargo = group(root, "The last daylight", FITTINGS.parcel);
  const cage = shop.batch(cargo);
  const shell = new T.SphereGeometry(0.196, 32, 20);
  const sun = sunlight();
  const glass = shop.materials.get("glass").clone();
  glass.opacity = 0.165;
  glass.envMapIntensity = 2.6;
  const fuel = new T.Mesh(shell, sun), surface = new T.Mesh(shell, glass);
  fuel.renderOrder = 1;
  surface.renderOrder = 2;
  cargo.add(fuel, surface);
  for (const side of BOTH) {
    cage.rim("brass", [0, side * 0.159, 0], 0.13, 0.019);
    cage.drum("white", [0, side * 0.18, 0], 0.109, 0.037, "y", 20);
    cage.drum("bronze", [0, side * 0.199, 0], 0.085, 0.018);
    cage.drum("gold", [0, side * 0.211, 0], 0.06, 0.019, "y", 8);
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * N;
      const point = (radius: number, y: number): XYZ => [radius * Math.cos(a), y * side, radius * Math.sin(a)];
      cage.tube("brass", [point(0.203, 0), point(0.188, 0.08), point(0.124, 0.16)], 0.011, 6);
      cage.drum("gold", point(0.129, 0.157), 0.019, 0.041, "y", 6);
    }
  }
  const arc = group(cargo, "Armature");
  const moving = shop.batch(arc);
  moving.rim("gold", [0, 0, 0], 0.206, 0.008, "x", 32);
  for (const side of BOTH) moving.box("bronze", [0, 0, 0.205 * side], [0.047, 0.058, 0.015]);
  const flecks = group(cargo, "Motes");
  const sparks = shop.batch(flecks);
  const hot = shop.materials.glow("#fff5aa", 5);
  for (let i = 0; i < 23; i++) {
    const a = 2.4 * i, y = -0.14 + 0.28 * (i / 22);
    const r = Math.sqrt(0.177 ** 2 - y ** 2);
    sparks.add(hot, new T.OctahedronGeometry(0.008 + 0.003 * Math.sin(i * 3)), [r * Math.sin(a), y, r * Math.cos(a)]);
  }
  const light = new T.PointLight("#ffae48", 0.92, 2.85, 2);
  light.position.y = 0.025;
  cargo.add(light);
  return {
    cargo,
    update(f: Frame) {
      const t = f.reduced ? 0 : f.time;
      const clock = sun.uniforms.seconds;
      if (clock) clock.value = t;
      arc.rotation.y = t * 0.95;
      flecks.rotation.set(t * 0.13, t * -0.72, t * 0.37);
      light.intensity = 0.93 + 0.09 * Math.sin(t * 2.7) + 0.026 * Math.cos(t * 6.7);
      cargo.rotation.set(0, 0, 0);
    },
  };
}

function glassBell(shop: Workshop, seat: T.Group) {
  const bell = group(seat, "Glass bell", [0, 0.389, 0]);
  const sleeve = shop.batch(bell);
  const pane = shop.materials.get("glass").clone();
  pane.opacity = 0.21;
  sleeve.add(pane, new T.CylinderGeometry(0.277, 0.277, 0.25, 32, 1, true), [0, 0.125, 0]);
  sleeve.rim("gold", [0, 0.254, 0], 0.277, 0.012);
  sleeve.rim("brass", [0, 0.007, 0], 0.275, 0.021);
  const shutters = BOTH.map((side) => {
    sleeve.bar("brass", [side * 0.277, 0, 0], [side * 0.277, 0.25, 0], 0.012);
    sleeve.drum("gold", [0, 0.25, side * 0.276], 0.029, 0.043, "z", 8);
    const pivot = group(bell, "Glass shutter", [0, 0.25, 0]);
    const cap = shop.batch(pivot);
    cap.add(pane, new T.SphereGeometry(0.27, 16, 9, side * N, Math.PI, 0, N));
    cap.add("brass", new T.TorusGeometry(0.277, 0.011, 6, 9, N),
      [0, 0, 0], [1, 1, 1], [0, side > 0 ? 0 : Math.PI, 0]);
    if (side < 0) {
      cap.drum("gold", [0, 0.275, 0], 0.079, 0.034, "y", 12, 0.054);
      cap.rim("brass", [0, 0.328, 0], 0.048, 0.013, "z", 16);
    }
    return { side, pivot };
  });
  return (progress: number) => {
    // Fold the dome into the sleeve around the equator, then withdraw the
    // whole assembly through the annular slot before Pip takes the core.
    for (const { side, pivot } of shutters) pivot.rotation.z = -side * N * smooth(progress, 0, 0.086);
    bell.position.y = 0.389 - 0.704 * smooth(progress, 0.086, 0.169);
    bell.visible = progress < 0.169;
  };
}

function makeSocket(shop: Workshop, parent: T.Group, key: Socket) {
  const seat = group(parent, key + " cradle", FITTINGS[key]);
  const body = shop.batch(seat);
  const fine = shop.fine(seat);
  const status = shop.materials.glow("#ffac3e", 0);
  const paint = key === "parcel" || key === "beacon" ? "red" : "jade";
  const flat = key === "turntable" ? 0.213 : undefined;
  body.drum("iron", [0, 0.048, 0], 0.309, 0.108, "y", 20, 0.283);
  body.drum("brass", [0, 0.121, 0], 0.268, 0.052, "y", 24);
  body.drum(paint, [0, 0.213, 0], 0.243, 0.203, "y", 20, 0.209);
  body.drum("dark", [0, 0.324, 0], 0.212, 0.084, "y", 20, 0.25, flat);
  body.drum("gold", [0, 0.368, 0], 0.253, 0.032, "y", 24, 0.253, flat);
  body.drum("dark", [0, 0.385, 0], 0.155, 0.006, "y", 18);
  body.rim(status, [0, 0.399, 0], 0.187, 0.019, "y", 24);
  fine.rim("gold", [0, 0.056, 0], 0.294, 0.014);
  if (!flat) fine.rim("brass", [0, 0.292, 0], 0.222, 0.015);
  const claws = group(seat, "Locking jaws");
  const jaws = shop.batch(claws);
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12 + Math.PI / 4;
    const point = (radius: number, y: number): XYZ => [Math.sin(a) * radius, y, Math.cos(a) * radius];
    fine.drum("gold", point(0.27, 0.109), 0.019, 0.035, "y", 6);
    fine.bar("brass", point(0.236, 0.141), point(0.214, 0.294), 0.012);
    if (i % 3 !== 0) continue;
    jaws.box("brass", point(0.221, 0.422), [0.065, 0.144, 0.05], [0, a, 0]);
    jaws.box("gold", point(0.197, 0.488), [0.075, 0.041, 0.091], [0, a, 0]);
  }

  const bell = key === "parcel" ? glassBell(shop, seat) : null;
  const button = key === "turntable" ? group(seat, "Index button") : null;
  if (button) {
    body.drum("bronze", [-0.19, 0.32, 0], 0.089, 0.076, "x");
    body.rim("gold", [-0.221, 0.32, 0], 0.077, 0.009, "x", 16);
    shop.batch(button).drum(status, [-0.249, 0.32, 0], 0.065, 0.045, "x");
  }
  return {
    seat,
    update(f: Frame) {
      const level = charge(f, owners[key]);
      if (key === "lift") seat.position.y = f.liftY;
      claws.position.y = -0.147 * (1 - level);
      if (bell) {
        const progress = f.motion?.id === "pick" ? f.motion.progress : 1 - level;
        claws.position.y = -0.147 * smooth(progress, 0, 0.064);
        bell(progress);
      }
      if (button) {
        const p = f.motion?.id === "rotate" ? f.motion.progress : 0;
        button.position.x = 0.04 * (smooth(p, 0.14, 0.21) - smooth(p, 0.21, 0.28));
      }
      const pulse = f.reduced ? 0 : 0.08 * Math.sin(2.1 * f.time);
      status.emissiveIntensity = mix(0.41 + pulse, 2.18, level);
    },
  };
}

export function createEnergy(shop: Workshop, parent: T.Group) {
  const { cargo, update } = makeCore(shop, parent);
  const sockets = {
    parcel: makeSocket(shop, parent, "parcel"),
    bridge: makeSocket(shop, parent, "bridge"),
    lift: makeSocket(shop, parent, "lift"),
    turntable: makeSocket(shop, parent, "turntable"),
    beacon: makeSocket(shop, parent, "beacon"),
  };
  function contact(key: Socket, out: T.Vector3) {
    out.copy(sockets[key].seat.position);
    out.y += 0.61;
  }
  const keys = Object.keys(sockets) as Socket[];
  return {
    cargo,
    contact,
    update(f: Frame) {
      update(f);
      for (const key of keys) {
        sockets[key].update(f);
        // During the transfer Pip places this same object in his hands.
        if (f.game.core === owners[key]) contact(key, cargo.position);
      }
    },
  };
}
