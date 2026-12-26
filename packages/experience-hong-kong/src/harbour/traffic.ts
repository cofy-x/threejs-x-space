import * as T from "three";
import { grade, level } from "../layout";
import { Batch, light, random, type Surfaces } from "./geometry";
import type { Label } from "./labels";

type Kind = "taxi" | "private" | "minibus" | "bus" | "delivery";
const black = 0x101419,
  rubber = 0x0c1015,
  chrome = 0xb7babc,
  blue = 0x182735;
const red = 0xd71b1e,
  amber = light(0xff821a, 2),
  bulb = light(0xffedd1, 9),
  tail = light(0xff2811, 4);
const axis = Math.PI * 0.5;

// Assemble the four wheel sets once for each size of vehicle. Spokes use
// one common spin transform while steering is applied at the front axle.
function wheelSet(group: T.Group, mat: Surfaces, r: number, dx: number, dz: number) {
  const b = new Batch();
  b.rod([-0.118, 0, 0], [0.118, 0, 0], r * 2, rubber);
  b.rod([-0.136, 0, 0], [0.136, 0, 0], r * 1.41, chrome);
  b.rod([-0.142, 0, 0], [0.142, 0, 0], r * 1.22, 0x323939);
  b.rod([-0.156, 0, 0], [0.156, 0, 0], r * 0.59, chrome);
  for (let i = 0; i < 6; i++) b.box(0, 0, 0, 0.29, 0.046, r * 1.3, 0x9b9b96, (Math.PI * i) / 6);
  const template = b.mesh(group, mat.wet);
  const wheels: T.Mesh[] = [];
  for (const x of [-dx, dx])
    for (const z of [-dz, dz]) {
      const wheel = wheels.length ? template.clone() : template;
      group.add(wheel);
      wheel.position.set(x, r, z);
      wheel.rotation.order = "YXZ";
      wheels.push(wheel);
    }
  return (d: number, turn: number) => {
    for (const wheel of wheels) {
      wheel.rotation.x = -d / r;
      wheel.rotation.y = wheel.position.z < 0 ? turn : 0;
    }
  };
}

function sedan(mat: Surfaces, label: Label, isTaxi: boolean) {
  const car = new T.Group(),
    b = new Batch(),
    shells = new Batch(),
    l = new Batch();
  const paint = isTaxi ? red : 0x82837b,
    roof = isTaxi ? 0xd7dddb : paint;
  // Wheel housings are recessed into three sections of rocker panel.
  shells.rounded(0, 0.69, 0, 1.765, 0.39, 4.61, 0.11, paint);
  shells.rounded(0, 0.449, 0, 1.73, 0.31, 2.05, 0.07, paint);
  shells.rounded(0, 0.84, -1.62, 1.697, 0.126, 1.17, 0.054, paint);
  shells.rounded(0, 0.887, 1.78, 1.694, 0.096, 0.98, 0.041, paint);
  b.box(0, 0.342, 0, 1.26, 0.39, 4.1, black);
  shells.rounded(0, 1.455, 0.139, 1.467, 0.122, 1.98, 0.059, roof);
  b.box(0, 1.16, 0.12, 1.46, 0.55, 2, blue);
  b.box(0, 1.133, -1.087, 1.522, 0.752, 0.051, blue, -0.798);
  for (const side of [-1, 1]) {
    b.rod([0.41 * side, 0.904, -1.367], [0.41 * side - 0.32, 0.974, -1.302], 0.024, black);
    b.rod([0.41 * side - 0.37, 0.963, -1.311], [0.41 * side + 0.14, 0.954, -1.315], 0.013, black);
    b.rod([0.41 * side, 0.922, 1.49], [0.41 * side - 0.11, 1.12, 1.334], 0.028, black);
  }
  b.box(0, 1.157, 1.33, 1.485, 0.692, 0.058, blue, 0.749);
  for (const side of [-1, 1]) {
    shells.rounded(0, 0.423, 1.99 * side, 1.73, 0.33, 0.58, 0.06, paint);
    b.rounded(0, 0.447, 2.255 * side, 1.766, 0.211, 0.211, 0.048, black);
    b.rounded(0, 0.504, 2.273 * side, 1.775, 0.032, 0.209, 0.015, chrome);
    b.rod([side * 0.799, 0.889, -1.351], [side * 0.68, 1.447, -0.805], 0.075, roof, 0.084);
    b.rod([side * 0.772, 0.885, 1.562], [side * 0.677, 1.4, 1.045], 0.116, roof, 0.114);
    b.box(side * 0.779, 1.136, 0.13, 0.044, 0.55, 2.115, blue, 0, 0, side * 0.204);
    b.box(0.79 * side, 1.134, 0.138, 0.069, 0.56, 0.085, black, 0, 0, side * 0.204);
    b.box(0.828 * side, 0.89, 0.12, 0.021, 0.024, 2.77, chrome);
    b.box(0.886 * side, 0.585, 0, 0.018, 0.063, 4.31, black);
    b.box(0.898 * side, 0.6, 0, 0.011, 0.011, 4.29, chrome);
    for (const z of [-0.953, 0.141, 1.247]) {
      b.box(0.883 * side, 0.733, z, 0.009, 0.251, 0.013, black);
      if (z > 0) b.box(0.89 * side, 0.794, z - 0.151, 0.03, 0.044, 0.183, chrome);
    }
    b.box(0.901 * side, 0.93, -0.826, 0.169, 0.043, 0.063, black);
    b.rounded(0.977 * side, 0.978, -0.83, 0.171, 0.131, 0.104, 0.041, chrome);
    for (const z of [-1.36, 1.36]) {
      b.rod([0.59 * side, 0.309, z], [0.74 * side, 0.309, z], 0.658, black);
      for (let j = 0; j < 12; j++) {
        const theta = ((j + 0.5) * Math.PI) / 12;
        b.box(
          0.855 * side,
          0.314 + 0.344 * Math.sin(theta),
          z + 0.344 * Math.cos(theta),
          0.034,
          0.03,
          0.094,
          0x212833,
          -theta,
        );
      }
    }
    l.box(0.622 * side, 0.719, -2.303, 0.377, 0.147, 0.027, bulb);
    l.box(0.826 * side, 0.711, -2.29, 0.055, 0.135, 0.051, amber);
    l.box(0.628 * side, 0.756, 2.297, 0.384, 0.155, 0.026, tail);
    l.box(0.65 * side, 0.799, 2.311, 0.254, 0.035, 0.019, amber);
    b.box(0.628 * side, 0.754, 2.312, 0.389, 0.022, 0.025, black);
  }
  b.box(0, 0.718, -2.308, 0.836, 0.207, 0.037, black);
  for (let i = 0; i < 5; i++) b.box(0, 0.647 + 0.037 * i, -2.333, 0.812, 0.016, 0.015, chrome);
  b.box(0, 0.735, 2.305, 0.481, 0.151, 0.031, 0xe8bd41);
  label(car, "plate", 0, 0.421, -2.368, 0.423, 0.104, 0.71, Math.PI);
  if (isTaxi) {
    b.rounded(0, 1.527, -0.25, 0.515, 0.05, 0.191, 0.024, black);
    l.rounded(0, 1.616, -0.25, 0.464, 0.168, 0.172, 0.056, light(0xffeed9, 1.26));
    label(car, "taxi", 0, 1.607, -0.339, 0.398, 0.134, 1.6, Math.PI);
    for (const side of [-1, 1]) label(car, "door", side * 0.887, 0.726, -0.419, 0.356, 0.2, 0.84, side * axis);
  }
  shells.mesh(car, mat.paint);
  b.mesh(car, mat.wet);
  l.mesh(car, mat.lamp);
  return { car, wheels: wheelSet(car, mat, 0.308, 0.731, 1.36), width: 1.8, length: 4.7 };
}

function commercial(mat: Surfaces, label: Label, kind: Kind) {
  const bus = kind === "bus",
    van = kind === "delivery";
  const car = new T.Group(),
    b = new Batch(),
    l = new Batch();
  const width = bus ? 2.47 : 1.97,
    length = bus ? 9.4 : 6.12;
  const dx = width * 0.5,
    dz = length * 0.5,
    r = bus ? 0.487 : 0.356;
  const stripe = bus ? 0x863025 : van ? 0x3b6891 : 0x21855d;
  const body = bus ? 0xebdba9 : van ? 0xb9bbc0 : 0xe7d7a3;
  const floor = bus ? 1.41 : 1.08,
    height = bus ? 4.35 : 2.61;
  b.rounded(0, (floor + 0.39) * 0.5, 0, width, floor - 0.39, length, 0.127, body);
  if (van) {
    b.rounded(0, floor + 0.49, 0, width - 0.04, 1.06, length - 0.06, 0.12, blue);
    b.box(0, 1.57, 1, width + 0.01, 1.12, length - 2, body);
    b.box(0, 1.55, -dz + 0.036, 0.047, 1.11, 0.046, body);
    for (const side of [-1, 1]) {
      b.box(dx * side, 1.554, -dz + 0.2, 0.043, 0.964, 0.102, body);
      b.box(dx * side, 1.554, -dz + 1.33, 0.043, 0.964, 0.102, body);
      l.box((dx - 0.015) * side, 1.554, -dz + 0.76, 0.024, 0.77, 1.033, light(0xffcf84, 0.11));
      b.box(dx * side, 1.725, -dz + 0.76, 0.032, 0.04, 1.055, black);
    }
  }
  if (bus) b.rounded(0, 2.82, 0, width, 0.94, length, 0.084, body);
  b.rounded(0, height - 0.162, 0, width, 0.382, length, 0.127, stripe);
  b.box(0, 0.587, 0, width + 0.023, 0.192, length + 0.031, stripe);

  if (!van) {
    const glazing = new Batch(),
      rand = random(bus ? 957 : 201),
      coats = [0x494450, 0x449298, 0xad4a41, 0x8b8792, 0xb49766, 0x32446b];
    const rider = (x: number, y: number, z: number, driver: boolean) => {
      const tilt = driver ? 0.04 : rand() * 0.16,
        crown = y - tilt * 0.68 + (rand() - 0.5) * 0.115,
        hair = rand() < 0.16 ? 0x56544c : 0x16141a,
        face = rand() < 0.45 ? 0xa66a52 : 0xc58c6a,
        top = driver ? 0xa7bdc6 : (coats[Math.floor(rand() * coats.length)] ?? blue);
      b.box(x, crown - 0.37, z, 0.31, 0.36, 0.227, top, -tilt);
      b.ball(x, crown - 0.219, z - tilt * 0.54, 0.402, 0.19, 0.26, top);
      b.box(x, crown - 0.132, z - tilt * 0.73, 0.108, 0.131, 0.111, face);
      const cheek = x + Math.sign(x) * (tilt - 0.055) * 0.31;
      b.ball(cheek, crown - 0.033, z - tilt - 0.031, 0.162, 0.17, 0.176, face);
      b.box(cheek, crown - 0.039, z - tilt - 0.115, 0.03, 0.034, 0.026, face, -0.31);
      b.ball(x, crown + 0.013, z - tilt + 0.014, 0.198, 0.2, 0.219, hair);
      if (!driver && rand() < 0.38) b.box(x, crown - 0.08, z - tilt + 0.064, 0.172, 0.201, 0.109, hair, 0.19);
      else if (tilt > 0.123) b.ball(x, crown + 0.049, z - tilt + 0.124, 0.087, 0.092, 0.117, hair);
      if (driver || tilt > 0.08) {
        const arm = x + Math.sign(x) * 0.155;
        b.rod([arm, crown - 0.22, z - tilt * 0.55], [arm, crown - 0.354, z - 0.233], 0.091, top, 0.105);
        b.rod([arm, crown - 0.354, z - 0.233], [arm, crown - 0.24, z - 0.407], 0.063, face, 0.069);
      }
    };

    // The passengers and seats sit between the aisle lights and the glazing,
    // so that the pillars occlude them naturally as the vehicle passes.
    const bays = bus ? 8 : 5,
      pitch = (length - 0.4) / bays;
    for (const deck of bus ? [1.88, 3.645] : [1.554]) {
      const lower = deck < 2;
      b.box(0, deck, 0.36, width - 1.13, 0.95, length - 1.94, 0x2e3543);
      b.box(0, deck + 0.111, -dz + 1.28, width - 1.11, 0.355, 0.039, blue);
      if (lower) {
        const wheel = dx - 0.465;
        b.box(0, deck - 0.32, -dz + 0.196, width - 0.275, 0.178, 0.285, 0x33343b);
        b.box(wheel, deck - 0.258, -dz + 0.357, 0.461, 0.151, 0.206, black);
        b.rod([wheel, deck - 0.32, -dz + 0.394], [wheel, deck - 0.141, -dz + 0.498], 0.082, black);
        b.rod([wheel, deck - 0.146, -dz + 0.48], [wheel, deck - 0.113, -dz + 0.504], 0.356, black);
      }
      b.box(0, deck, dz - 0.053, width - 0.065, 0.967, 0.071, blue);
      b.box(0, deck, -dz + 0.02, 0.058, 0.962, 0.064, black);
      b.box(0, deck + 0.422, 0, width - 0.04, 0.11, length - 0.04, black);
      if (!bus) b.box(0, deck + 0.53, 0, width - 0.042, 0.154, length - 0.038, body);
      b.box(0, deck - 0.433, 0, width - 0.038, 0.092, length - 0.014, black);
      glazing.box(0, deck, -dz + 0.034, width - 0.13, 0.83, 0.022, blue);
      l.box(0, deck + 0.265, -dz + 0.536, width - 0.325, 0.165, 0.082, light(0xffce89, 0.23));
      for (const side of [-1, 1]) {
        const x = dx * side;
        glazing.box(x - side * 0.032, deck, 0, 0.016, 0.81, length - 0.23, blue);
        b.box(x, deck + 0.202, 0, 0.036, 0.037, length - 0.35, black);
        b.box(x, deck - 0.44, 0, 0.036, 0.026, length - 0.18, chrome);
        for (const end of [-1, 1]) b.box(x * 0.944, deck, end * (dz - 0.101), 0.139, 0.956, 0.202, body);
        if (lower) b.rod([x * 0.71, deck - 0.383, -dz], [x * 0.32, deck - 0.144, -dz], 0.026, black, 0.028);
        for (let i = 0; i < bays; i++) {
          const z = -dz + 0.2 + pitch * (i + 0.5);
          const aisle = x - side * (i === 0 ? 0.788 : 0.532);
          b.box(x, deck, z - pitch * 0.5, 0.057, 0.955, 0.087, black);
          b.box(x + side * 0.023, deck, z - pitch * 0.5, 0.021, 0.955, 0.052, body);
          b.box(x, deck + 0.298, z, 0.034, 0.18, 0.025, chrome);
          l.box(aisle, deck, z, 0.042, 0.785, pitch - 0.112, light(0xffd79c, 0.096 + rand() * 0.24));
          l.box(aisle - side * 0.04, deck + 0.318, z, 0.138, 0.044, pitch - 0.098, light(0xfff3cd, 1.53));
          b.box(aisle + side * 0.075, deck, z + 0.334, 0.036, 0.793, 0.036, 0xd5a64f);
          const driver = lower && i === 0 && side === 1;
          if (lower && i === 0 && !driver) continue;
          const seat = x - side * (driver ? 0.465 : 0.282);
          b.box(seat, deck - 0.284, z + 0.238, 0.43, 0.339, 0.081, 0x2e3c42, 0.11);
          if (driver || rand() < 0.61) rider(seat, deck + (driver ? 0.076 : -0.022), z + rand() * 0.084, driver);
        }
      }
    }
    glazing.mesh(
      car,
      new T.MeshStandardMaterial({
        color: 0x1c3546,
        roughness: 0.16,
        metalness: 0.48,
        transparent: true,
        opacity: 0.247,
        depthWrite: false,
      }),
    );
    // Folding entrance on the kerb side, clear of the front wheel arch.
    const doorWidth = bus ? pitch - 0.038 : 0.78,
      entrance = -dz + (bus ? 0.2 : 0.08) + doorWidth * 0.5;
    b.box(-dx - 0.023, floor * 0.5 + 0.201, entrance, 0.04, floor - 0.355, doorWidth, rubber);
    for (const edge of [-1, 1]) {
      b.box(
        -dx - 0.044,
        floor * 0.5 + 0.233,
        entrance + edge * doorWidth * 0.25,
        0.018,
        floor - 0.583,
        doorWidth * 0.432,
        blue,
      );
      b.box(-dx - 0.045, floor - 0.16, entrance + edge * 0.067, 0.032, 0.265, 0.026, chrome);
    }
    b.box(-dx - 0.026, floor + 0.454, entrance, 0.034, 0.94, 0.053, black);
    if (bus) {
      b.box(0, 3.152, 0, width + 0.014, 0.039, length + 0.003, stripe);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++)
          b.box((dx + 0.005) * side, 0.785 + i * 0.071, dz - 0.88, 0.03, 0.047, 1.244, black);
      }
    }
    b.box(0, floor - 0.081, 0, width + 0.009, 0.055, length + 0.005, stripe);
    b.box(0, 0.785, -dz, width - 1.016, 0.182, 0.044, black);
    for (let i = 0; i < 3; i++) b.box(0, 0.722 + i * 0.062, -dz - 0.027, width - 1.04, 0.014, 0.016, chrome);
    b.box(0, 0.504, -dz - 0.065, 0.419, 0.122, 0.032, 0xddd5b5);
    b.box(0, 0.504, dz + 0.065, 0.419, 0.122, 0.032, 0xe8bd41);
  }
  for (const side of [-1, 1]) {
    b.box(0, 0.419, dz * side, width + 0.04, 0.19, 0.105, black);
    b.rod([dx * side, floor + 0.61, -dz + 0.41], [(dx + 0.241) * side, floor + 0.61, -dz + 0.071], 0.042, black);
    b.rounded((dx + 0.21) * side, floor + 0.58, -dz + 0.059, 0.157, 0.285, 0.137, 0.038, black);
    l.box((dx - 0.23) * side, 0.776, -dz, 0.311, 0.163, 0.044, bulb);
    l.box((dx - 0.18) * side, 0.77, dz, 0.174, 0.209, 0.038, tail);
    for (const z of [-dz * 0.608, dz * 0.608]) {
      b.rod([(dx - 0.08) * side, r, z], [(dx + 0.018) * side, r, z], r * 2.18, black);
    }
  }
  if (!van) label(car, "route", 0, bus ? 2.81 : 2.38, -dz - 0.011, 1.26, 0.291, 1.1, Math.PI);
  b.mesh(car, mat.wet);
  l.mesh(car, mat.lamp);
  return { car, wheels: wheelSet(car, mat, r, dx - 0.102, dz * 0.608), width, length };
}

function contact(car: T.Group, width: number, length: number) {
  const shadow = new T.Mesh(
    new T.PlaneGeometry(width * 1.46, length * 1.14),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 st;
      void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;
      void main(){float a=1.-smoothstep(.59,1.,length(max(abs(st)-vec2(.05,.18),0.)));
        gl_FragColor=vec4(0.,.004,.008,.87*a);}`,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -axis;
  shadow.position.y = 0.024;
  shadow.userData.noReflection = true;
  car.add(shadow);
}

function spray(car: T.Group, width: number, length: number, clock: T.Uniform<number>) {
  const rand = random(72927),
    geo = new T.BufferGeometry(),
    count = 490;
  const seeds = Float32Array.from({ length: count * 3 }, () => rand());
  geo.setAttribute("position", new T.BufferAttribute(seeds, 3));
  const mat = new T.ShaderMaterial({
    uniforms: { time: clock, wheel: { value: new T.Vector2(0.46 * width, 0.301 * length) } },
    vertexShader: `
      uniform float time;
      uniform vec2 wheel;
      varying float age;
      void main(){
        age=fract(position.x+time*(2.6+position.y*1.3));
        float z=position.z<.5?wheel.y:-wheel.y;
        vec3 p=vec3((wheel.x+age*.51*position.y)*sign(position.y-.5),
          age*(1.-age)*1.16*position.z, z+.21+1.91*age);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((36.+age*55.)/max(.3,-view.z),1.,26.);
      }`,
    fragmentShader: `
      varying float age;
      void main(){
        float a=1.-smoothstep(.1,.48,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.69,.76,.81,a*.134*(1.-age));
      }`,
    depthWrite: false,
    transparent: true,
  });
  const points = new T.Points(geo, mat);
  points.userData.noReflection = true;
  car.add(points);
  return points;
}

// Upbound traffic joins from the waterfront side street on a quarter turn.
// The downhill lead car takes an earlier exit, clear of the signal.
function track(progress: number, downhill: boolean) {
  const r = 5,
    arc = r * axis;
  if (downhill) {
    const turn = Math.min(arc, Math.max(0, progress - 290)) / r;
    return {
      s: Math.min(progress, 290) + r * Math.sin(turn),
      x: -7 + r * Math.cos(turn) - Math.max(0, progress - 290 - arc),
      yaw: turn,
      turn: turn > 0 && turn < axis ? 0.32 : 0,
    };
  }
  const turn = Math.min(arc, Math.max(0, progress - 18)) / r;
  return {
    s: 290 + r * Math.cos(turn) - Math.max(0, progress - 18 - arc),
    x: 7 - r * Math.sin(turn) + Math.max(0, 18 - progress),
    yaw: axis + turn,
    turn: turn > 0 && turn < axis ? 0.32 : 0,
  };
}

export function createTraffic(scene: T.Scene, mat: Surfaces, label: Label) {
  const clock = new T.Uniform(0);
  const build = (kind: Kind) => {
    const vehicle =
      kind === "private" || kind === "taxi" ? sedan(mat, label, kind === "taxi") : commercial(mat, label, kind);
    const { car, width, length } = vehicle;
    contact(car, width, length);
    const sprayCloud = spray(car, width, length, clock);
    scene.add(car);
    return { ...vehicle, sprayCloud };
  };
  const fleet = (["taxi", "private", "minibus", "taxi", "delivery", "bus"] as const).map(build);
  const lead = build("private");
  const beams = [
    new T.SpotLight(0xffe1ba, 90, 18, 0.57, 0.72, 1.7),
    new T.SpotLight(0xffe4c0, 90, 18, 0.57, 0.72, 1.7),
  ];
  for (const beam of beams) scene.add(beam, beam.target);
  const ring = 360,
    first = 290 - 11 + 18 + axis * 5;
  let start = 0,
    priorCab = 0;
  return (time: number, s: number, x: number, cabS: number, signal: number) => {
    let nearest = 36;
    let audible: { x: number; s: number; speed: number } | undefined;
    clock.value = time;
    const place = (vehicle: typeof lead, p: number, down: boolean) => {
      const { car, wheels, sprayCloud, length } = vehicle;
      const a = track(p, down);
      const d = Math.hypot(a.s - s, a.x - x);
      car.visible = d < 105;
      if (!car.visible) return;
      car.position.set(a.x, level(a.s), -a.s);
      car.rotation.set(grade(a.s), a.yaw, 0);
      wheels(p, a.turn);
      sprayCloud.visible = d < 26 && (!down || cabS > 74);
      if (d < nearest) {
        nearest = d;
        audible = { x: a.x, s: a.s, speed: down ? (cabS <= 74 ? 0 : 7.1) : 6.65 };
        beams.forEach((beam, i) => {
          const dx = (i - 0.5) * 1.31;
          car.localToWorld(beam.position.set(dx, 0.707, -0.5 * length - 0.06));
          car.localToWorld(beam.target.position.set(dx, 0.02, -0.5 * length - 6.8));
        });
      }
    };
    fleet.forEach((car, i) => place(car, (time * 6.65 + first + (i * ring) / fleet.length) % ring, false));
    if (priorCab <= 74 && cabS > 74) start = time;
    if (cabS <= 74) start = time;
    const leadProgress = 116 + (time - start) * 7.1;
    if (leadProgress < 323) place(lead, leadProgress, true);
    else lead.car.visible = false;
    priorCab = cabS;
    for (const beam of beams) beam.intensity = 90 * (1 - T.MathUtils.smoothstep(nearest, 18, 36));
    // Reuse the same two light slots under the signal and passing tram.
    if (s > 338 && s < 395)
      beams.forEach((beam, i) => {
        const tram = i === 1 && signal >= 0 && signal < 12;
        const lx = tram ? (signal - 5.2) * 4.4 : i === 0 ? -4.78 : 4.83;
        const lz = tram ? -370 : i === 0 ? -363.85 : -375.75;
        beam.position.set(lx, level(370) + 2.32, lz);
        beam.target.position.set(lx, level(370), lz + 1.65);
        beam.color.set(tram ? 0xffb461 : signal >= -3 && signal < 13 ? 0xff2117 : 0x28ea89);
        beam.intensity = tram ? 27 : 16;
        beam.angle = 1.14;
      });
    else
      for (const beam of beams) {
        beam.color.set(0xffe1ba);
        beam.angle = 0.57;
      }
    return audible;
  };
}
