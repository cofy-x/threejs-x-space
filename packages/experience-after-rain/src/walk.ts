/** The alley bends out of sight at either end of the walk. */
export function lane(z: number): number {
  return 0.92 * Math.sin(-z * 0.103) - 0.013 * z + 0.005 * Math.max(0, -z - 32) ** 2 + 0.009 * Math.max(z - 12, 0) ** 2;
}

const NEAR_END = 12;
const FAR_END = -29;
const MARGIN = 1.53;
const START_Z = 5.08;
const START_YAW = -0.046;
const START_PITCH = 0.094;
const EYE_HEIGHT = 1.57;
const clamp = (x: number, extent: number) => Math.max(-extent, Math.min(extent, x));
const approach = (x: number, target: number, t: number) => x + (target - x) * (1 - Math.exp(-t));
const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export interface Input {
  strafe: number;
  advance: number;
  pan: number;
  tilt: number;
  brisk: boolean;
}

/** Physical position is independent of the small, visual-only gait offsets. */
export class Walker {
  x = lane(START_Z) + 0.09;
  z = START_Z;
  yaw = START_YAW;
  pitch = START_PITCH;
  height = EYE_HEIGHT;
  roll = 0;
  sway = 0;
  distance = 0;
  direction = 0;
  private vx = 0;
  private vz = 0;
  private weight = 0;
  private follow = false;

  look(horizontal: number, vertical: number) {
    if (horizontal || vertical) this.follow = false;
    this.yaw -= horizontal;
    this.pitch = clamp(this.pitch - vertical, 1.38);
  }

  private heading() {
    const dz = this.direction * 8;
    return Math.atan2(lane(this.z) - lane(this.z + dz), -dz);
  }

  toggleWalk() {
    if (this.direction) {
      this.direction = 0;
    } else {
      const forward = Math.cos(this.yaw) >= 0 ? -1 : 1;
      this.direction = this.z > NEAR_END - 0.4 ? -1 : this.z < FAR_END + 0.4 ? 1 : forward;
      // A second walk from a terminus starts facing back down the lane.
      if (forward !== this.direction) {
        this.yaw = this.heading();
        this.pitch = START_PITCH;
      }
      this.follow = Math.abs(shortest(this.heading() - this.yaw)) < 0.5 && Math.abs(this.pitch) < 0.3;
    }
  }

  stop() {
    this.direction = this.vx = this.vz = 0;
    this.weight = this.roll = this.sway = 0;
    this.height = EYE_HEIGHT;
  }

  tick(dt: number, input: Input, reduced: boolean) {
    // Bound travel after a slow frame, e.g. switching applications.
    dt = Math.min(0.12, Math.max(0, dt));
    this.look(input.pan * dt * 1.46, input.tilt * dt * 1.08);
    const { strafe, advance } = input;
    if (strafe || advance) this.direction = 0;
    // A glance in any direction releases this gentle steering immediately.
    if (this.direction && this.follow && !reduced) {
      this.yaw += approach(0, shortest(this.heading() - this.yaw), dt * 1.45);
      const arrival = this.direction < 0 ? clamp((this.z - FAR_END) / 7, 1) : 1;
      this.pitch = approach(this.pitch, 0.068 - 0.18 * (1 - arrival), dt * 1.6);
    }
    const speed = (input.brisk ? 2.46 : 1.42) / Math.max(1, Math.hypot(strafe, advance));
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    const dx = this.direction
      ? clamp((lane(this.z + this.direction * 1.4) - this.x) * 0.9, 0.68)
      : (strafe * c - advance * s) * speed;
    const dz = this.direction ? this.direction * 1.26 : (-advance * c - strafe * s) * speed;
    this.vx = approach(this.vx, dx, dt * 13);
    this.vz = approach(this.vz, dz, dt * 13);
    const z = Math.max(FAR_END, Math.min(NEAR_END, this.z + this.vz * dt));
    const x = lane(z) + clamp(this.x + this.vx * dt - lane(z), MARGIN);
    const travel = Math.hypot(x - this.x, z - this.z);
    this.x = x;
    this.z = z;
    this.distance += travel;
    if ((this.direction < 0 && z === FAR_END) || (this.direction > 0 && z === NEAR_END)) this.direction = 0;
    this.weight = reduced ? 0 : approach(this.weight, Math.min(1, travel / Math.max(0.001, 1.3 * dt)), dt * 11);
    const step = (this.distance * Math.PI) / 0.756;
    this.sway = Math.sin(step) * this.weight;
    this.height = EYE_HEIGHT + this.weight * (0.023 * Math.sin(step * 2) + 0.004 * Math.sin(step * 4 - 0.42));
    this.roll = this.sway * 0.008;
  }
}
