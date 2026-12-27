import * as T from "three";
import { chassis, radius } from "./bike/frame.ts";
import { drivetrain, ratio } from "./bike/drivetrain.ts";
import { finishes } from "./bike/model.ts";
import { rider } from "./bike/rider.ts";
import { clamp, ease } from "./world.ts";

const wheelbase = 1.1,
  mass = 86,
  gravity = 9.81;

export class Bike {
  readonly root = new T.Group();
  private readonly frame: ReturnType<typeof chassis>;
  private readonly transmission: ReturnType<typeof drivetrain>;
  private readonly body: ReturnType<typeof rider>;
  private spin = 0;
  private nextStrike = false;
  private strike = -1;
  speed = 0;
  crank = 0;
  lean = 0;
  yawRate = 0;
  steer = 0;
  mount = 0;
  brake = 0;
  pedalling = false;
  roughness = 0;
  rings = 0;

  constructor(scene: T.Scene) {
    const s = finishes(),
      local = new T.Group();
    local.rotation.y = Math.PI / 2;
    this.root.add(local);
    scene.add(this.root);
    this.frame = chassis(local, s);
    this.transmission = drivetrain(local, s);
    this.body = rider(local, this.frame.fork, s);
    // The parked bicycle and rider are above the bank, hidden from the
    // water-level reflection by the verge. Keep them in the sun pass.
    local.traverse((part) => part.layers.set(1));
  }

  reset() {
    this.speed = this.lean = this.steer = this.yawRate = this.mount = this.brake = this.roughness = 0;
    this.spin = this.crank = 0;
    this.strike = -1;
    this.pedalling = this.nextStrike = false;
  }

  ring() {
    this.rings++;
    this.nextStrike = true;
  }

  // Call once per fixed simulation step. A rider can place a foot on the
  // ground at zero speed, so no reverse drift or balancing mini-game.
  step(
    dt: number,
    throttle: number,
    brake: number,
    steer: number,
    grade: number,
    headwind: number,
    roughness: number,
  ) {
    const v = this.speed,
      air = v + headwind;
    const angle = Math.atan(grade);
    this.roughness = clamp(roughness);
    this.brake = clamp(brake);
    const rolling = mass * gravity * Math.cos(angle) * (0.006 + 0.011 * this.roughness);
    const drag = 0.5 * 1.01 * 0.61 * air * Math.abs(air);
    const force =
      clamp(throttle) *
      Math.min(115, 139 / Math.max(1, v)) *
      (1 - ease(4.5, 6.7, v)) *
      (1 + 0.118 * Math.sin(2 * this.crank));
    this.pedalling = force > 0.01 && this.brake < 0.01;
    const drive = (this.pedalling ? force : 0) - this.brake * mass * 4.65;
    const dv = (drive - rolling - drag) / mass - gravity * Math.sin(angle);
    this.speed = v === 0 && !this.pedalling ? 0 : Math.max(0, v + dv * dt);
    const turnLimit = Math.min(0.61, Math.atan((3.8 * wheelbase) / Math.max(1, v * v)));
    this.steer = T.MathUtils.damp(this.steer, clamp(steer, -1, 1) * turnLimit, 10, dt);
    this.yawRate = (this.speed * Math.tan(this.steer)) / wheelbase;
    this.lean = T.MathUtils.damp(this.lean, Math.atan((this.speed * this.yawRate) / gravity), 5.4, dt);
    const rotation = (this.speed * dt) / radius;
    this.spin += rotation;
    if (this.pedalling) this.crank += rotation / ratio;
  }

  pose(
    x: number,
    y: number,
    z: number,
    heading: number,
    grade: number,
    mount: number,
    wind: number,
    time: number,
  ) {
    this.mount = mount;
    const { steering, stand, wheel, rear, hammer, brakes, cloth } = this.frame;
    this.root.position.set(x, y, z);
    this.root.rotation.set(Math.atan(grade), -heading, 0.122 * (1 - mount) - this.lean * mount, "YXZ");
    stand.rotation.z = -1.28 * ease(0, 0.38, mount);
    steering.rotation.y = -this.steer;
    rear.rotation.z = wheel.rotation.z = -this.spin;
    this.transmission(this.crank);
    this.body(this.crank, this.steer, this.brake, mount);
    for (const lever of brakes) lever.rotation.y = -Math.sign(lever.position.z) * 0.28 * this.brake;
    if (this.nextStrike) {
      this.nextStrike = false;
      this.strike = time;
    }
    const t = time - this.strike;
    hammer.rotation.y = t >= 0 && t < 0.26 ? -0.61 * Math.sin((Math.PI * t) / 0.26) : 0;
    cloth.rotation.z =
      -(wind + 0.045 * this.speed) * (0.3 + 0.17 * Math.sin(time * 5) + 0.14 * Math.sin(time * 9.4));
  }
}
