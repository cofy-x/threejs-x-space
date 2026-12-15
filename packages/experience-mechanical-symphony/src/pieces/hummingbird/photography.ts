import type { Point, Shot } from "../../contract";
import type { Pose } from "./kinematics";
import { MathUtils, Vector3 } from "three";
import { controls } from "./kinematics";
import layout from "./layout.json";

const shot = (eye: Point, target: Point, lens: number, aperture = .45, roll = 0): Shot =>
  ({ eye, target, lens, aperture, roll });

const mark = (seconds: number, pose: Shot, portraitLens = .53) => ({
  ...pose, at: seconds / 16, portrait: pose.portrait ? { ...pose.portrait } : { ...pose, lens: pose.lens * portraitLens },
});

function marks() {
  const hero = shot([5.04, 2.91, 12.21], [.04, -.473, 0], 58, .16, -.022);
  const wing = shot([-1.223, 1.068, 3.818], [-1.329, .415, .546], 96, .55, .161);
  const gear = shot([-4.05, -.027, 2.273], [-1.453, -1.034, .411], 75, .39, -.077);
  const spring = shot([5.13, .272, 2.712], [1.74, -1.038, .315], 87, .41, -.052);
  const drum = shot([-1.323, 1.273, 4.051], [0, -.937, .323], 93, .34, .088);
  const flower = shot([1.421, 2.672, 4.48], [1.321, .927, .018], 72, .45, .14);
  const flight = shot([.575, 2.543, 8.096], [.07, 1.038, .061], 68, .21, .047);
  const contact = shot([1.191, 2.018, 5.561], [.683, 1.132, .084], 86, .32, .1);
  const bird = shot([2.93, 2.03, 7.8], [-.987, .484, .037], 86, .29, -.033);
  const macro = shot([.83, 1.249, 4.8], [-.889, .646, .222], 82, .48, .007);
  const section = shot([2.53, 1.784, 11.59], [0, -.221, .063], 55, .09);
  const explode = shot([6.113, 4.77, 14.73], [0, -.31, -.12], 44, .06);
  const cover = shot([3.47, 3.177, 11.52], [.461, -.174, .071], 59, .14, -.039);
  hero.portrait = shot([5.37, 3.05, 12.16], [.014, -.313, .002], 25.43, .124, -.022);
  flight.portrait = shot([1.893, 2.594, 8.113], [.125, .625, .037], 19.65, .186, .062);
  contact.portrait = shot([1.837, 2.001, 5.647], [.679, 1.078, .152], 33.64, .258, .119);
  wing.portrait = shot([-1.831, 1.288, 3.43], [-1.319, .405, .489], 48.31, .396, .39);
  bird.portrait = shot([2.73, 2.014, 7.61], [-1.011, .411, .113], 34.31, .251, -.088);
  macro.portrait = shot([.864, 1.274, 4.81], [-.858, .686, .223], 41.13, .42, .062);
  drum.portrait = shot([-2.074, 1.391, 4.01], [-.091, -.969, .416], 41.38, .294, .124);
  flower.portrait = shot([1.35, 2.517, 4.514], [1.486, .944, .063], 36.43, .296, .064);
  cover.portrait = hero.portrait;
  const shots = {
    hero, macro, section, explode, cover, gear, wing, spring, drum, bird, flight, contact, flower,
    key: shot([5.63, -.172, 3.475], [2.198, -1.052, .18], 92, .26, -.053),
    comb: shot([.569, .718, 3.063], [0, -.996, .673], 71, .32, -.067),
    cam: shot([-1.37, 1.31, -4.218], [-.294, -.909, -.451], 80, .36, -.117),
    lift: shot([-.981, .314, -3.825], [-.417, -.326, -.387], 69, .29, -.018),
    heart: shot([-.403, .652, 2.806], [-.852, .344, .326], 91, .53, .092),
    face: shot([.264, 1.244, 3.33], [-.631, .831, .2], 96, .53, -.024),
    tail: shot([-3.186, 1.314, 4.321], [-1.619, -.022, .117], 86, .46, .052),
    back: shot([-4.013, 2.48, -11.931], [.035, -.216, 0], 55, .12, .02),
  };
  return shots;
}

/** Let close lenses ride the lift without inheriting the two-hertz wing beat. */
export function photography() {
  const shots = marks();
  const { wing, spring, contact, flight, hero } = shots;
  const opening = [
    mark(0, shot([-2.827, .017, 1.771], [-1.471, -.891, .428], 104, .76, -.267), .72),
    mark(.65, shot([-2.472, .224, 2.475], [-1.333, -.958, .456], 96, .5, -.168)),
    mark(1.85, spring),
    mark(2.86, shot([1.103, 1.251, 3.561], [.157, -.927, .411], 83, .42, -.112)),
    mark(3.65, shot([-.721, .371, 2.652], [-.224, -.99, .558], 93, .69, .033)),
    mark(4.64, shot([-1.133, .723, 1.384], [-.432, -.803, -.456], 71, .41, .188)),
    mark(5.031, shot([-1.526, 1.081, 2.21], [-.88, -.473, -.438], 75, .84, .063)),
    mark(5.765, shot([-1.272, 1.172, 2.973], [-1.173, .865, .474], 83, .56, -.173), .638),
    mark(6.417, shot([-.667, 1.522, 4.141], [-.811, .829, .094], 69, .28), .69),
    mark(7.463, hero, .46),
    mark(8.745, shot([3.041, 3.199, 10.587], [.007, .298, .023], 52, .13), .458),
    mark(9.54, flight, .38),
    mark(10.36, shot([2.121, 2.274, 5.991], [.552, 1.172, .166], 76, .37, .071)),
    mark(11.326, contact, .62),
    mark(11.808, shot([.423, 1.691, 4.598], [.758, 1.113, .184], 94, .58, .094), .344),
    mark(12.694, shot([-1.088, 2.441, 8.693], [-.14, 1.001, .055], 67, .19, -.078), .44),
    mark(13.583, shot([-1.431, 1.841, 4.082], [-.693, 1.036, .443], 68, .37, -.166)),
    mark(14.321, shot([-1.683, 1.149, 2.593], [-1.34, .853, .654], 72, .52, -.231), .77),
    mark(15.126, shot([-1.667, 1.114, 2.977], [-1.279, .646, .623], 84, .58, -.143), .77),
    mark(16, wing, .74),
  ];
  const focus = [
    [shots.hero, 0], [shots.wing, 1], [shots.bird, 1], [shots.macro, 1], [shots.tail, 1],
    [shots.heart, 1], [shots.face, 1], [shots.flight, .35], [shots.contact, .38], [shots.lift, .26],
  ] as const;
  const rest = new Vector3();
  const offset = new Vector3();
  const point = new Vector3();
  const tracking = focus.flatMap(([main, ratio]) =>
    (main.portrait ? [main, main.portrait] : [main]).map(lens => ({
    main, lens, ratio, eye: lens.eye, target: lens.target, focal: lens.lens, roll: lens.roll ?? 0,
    position: [0, 0, 0] as [number, number, number],
    aim: [0, 0, 0] as [number, number, number],
  })));
  const socket = new Vector3();
  function move(body: Pose, time: number, first = false) {
    if (first) rest.copy(body.position);
    offset.subVectors(body.position, rest);
    const { Spread, Lift } = controls(time);
    socket.fromArray(layout.body.wing).applyQuaternion(body.quaternion).add(body.position);
    for (const { main, lens, ratio, eye, target, position, aim, focal, roll } of tracking) {
      point.copy(offset).multiplyScalar(ratio);
      if (main === shots.hero) point.y = Lift * .24;
      if (main === shots.flight || main === shots.contact) {
        point.x -= main === shots.flight ? .233 : .254;
        point.y -= main === shots.flight ? .174 : .188;
      }
      const wing = main === shots.wing;
      const portrait = lens !== main;
      const { lerp } = MathUtils;
      if (wing) {
        lens.lens = lerp(focal, portrait ? 42.1 : 78, Spread);
        lens.roll = lerp(roll, portrait ? .194 : -.155, Spread);
      }
      const boom: Point = [1.264, 1.052, 2.749];
      const center: Point = [-.079, .114, .341];
      for (let i = 0; i < 3; i++) {
        const base = point.getComponent(i);
        const pin = socket.getComponent(i);
        const weight = wing ? Spread : 0;
        position[i] = lerp((eye[i] ?? 0) + base, pin + (boom[i] ?? 0), weight);
        aim[i] = lerp((target[i] ?? 0) + base, pin + (center[i] ?? 0), weight);
      }
      lens.eye = position;
      lens.target = aim;
    }
  }
  return { shots, opening, move };
}
