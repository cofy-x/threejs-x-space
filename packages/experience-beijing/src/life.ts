import * as T from "three";
import { parked, roadster } from "./life/bike.ts";
import { surfaces } from "./life/model.ts";
import { family, rider, vendor } from "./life/people.ts";
import { tabby, type Track } from "./life/tabby.ts";
import type { World } from "./world.ts";

const { sin, cos, PI } = Math;
const { smoothstep: ease, lerp: mix } = T.MathUtils;

export function life(w: World) {
  const s = surfaces();
  const bicycles = parked(w, s);
  const cat = tabby(s, w.scene);
  const stall = new T.Group(),
    room = new T.Group(),
    cyclist = new T.Group();
  w.scene.add(stall, room, cyclist);
  const stove = vendor(s, stall);
  const greet = family(s, room);
  const bicycle = roadster(s);
  bicycle.group.rotation.y = -PI / 2;
  bicycle.prop.visible = false;
  cyclist.add(bicycle.group);
  const pedal = rider(s, cyclist);
  const steam = w.smoke([-0.77, 1.66, -30], "breath", 0.87);
  const seller = w.smoke([-1.65, 1.46, -63.3], "breath", 0.77);
  w.block(-1.65, -63.55, 0.25);

  // Road coordinates. Damped lateral motion gives a stationary walker a berth.
  const start = -29;
  let travel = 0,
    mileage = 0,
    swerve = 0,
    rate = 0;
  function course(d: number, offset: number, slope: number) {
    const x = -0.82 + 0.115 * sin(d * 0.45) + 0.061 * sin(d * 0.92) + offset;
    const yaw = Math.atan(0.05175 * cos(d * 0.45) + 0.05612 * cos(d * 0.92) + slope);
    return { x, z: start + d, yaw };
  }
  function startRide() {
    travel = mileage = swerve = rate = 0;
    cyclist.position.set(-0.82, 0.012, start);
    cyclist.visible = true;
  }
  function reset() {
    startRide();
    cat.reset();
  }
  reset();
  return {
    cyclist,
    cat: cat.root,
    pet: cat.pet,
    reset,
    update(t: number, dt: number, x: number, z: number, greeting: number, stamp: Track, startTour = false) {
      // A visitor reading the controls can miss the first passing cyclist.
      if (startTour && z > -3 && travel >= 36) startRide();
      bicycles(x, z);
      cat.update(t, dt, x, z, stamp);
      room.visible = z < -77;
      if (room.visible) greet(t, greeting, x, z);
      stall.visible = z < -30 && z > -85 && x < 17;
      if (stall.visible) {
        stove(t + 5.55);
        const u = (t + 5.55) % 9;
        const reach = ease(u, 0, 1) - ease(u, 4.6, 5.65);
        seller.at[1] = 1.485 - 0.137 * reach;
        seller.at[2] = -63.32 + 0.15 * reach;
      }
      cyclist.visible = travel < 36 && z > -58;
      steam.strength = Number(cyclist.visible);
      if (!cyclist.visible) return;
      const gap = z - cyclist.position.z;
      const target =
        gap > 1 && gap < 6 && Math.abs(x + 0.82) < 0.68 ? 0.91 : gap > 6 || gap < -1 ? 0 : swerve;
      const previous = swerve,
        oldRate = rate;
      rate += ((target - swerve) * 13 - 7.3 * rate) * dt;
      swerve += rate * dt;
      const speed = 2.56 + 0.123 * sin(t * 1.142);
      const oldTravel = travel;
      travel += dt * speed;
      const pose = course(travel, swerve, rate / speed);
      cyclist.position.set(pose.x, 0.012, pose.z);
      cyclist.rotation.y = pose.yaw;
      const turn = bicycle.drive(travel);
      pedal(turn, t, gap > 0 && gap < 5);
      bicycle.lever.rotation.y = 0.41 * Math.exp(-(((gap - 4) / 0.31) ** 2));
      // Sample both hubs at 18 mm intervals, independent of presentation rate.
      while (mileage < travel) {
        const u = (mileage - oldTravel) / (travel - oldTravel);
        const {
          x: cx,
          z: cz,
          yaw,
        } = course(mileage, mix(previous, swerve, u), mix(oldRate, rate, u) / speed);
        for (const side of [-0.55, 0.55]) {
          stamp("tire", cx + side * sin(yaw), cz + side * cos(yaw), yaw);
        }
        mileage += 0.018;
      }
      steam.at[0] = pose.x;
      steam.at[2] = pose.z + 0.115;
    },
  };
}
