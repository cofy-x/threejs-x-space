import * as T from "three";
import type { Fitting } from "./layout";
import { createDrawbridge, createTurnbridge } from "./machines/crossings.ts";
import { createEnergy } from "./machines/energy.ts";
import { createLift } from "./machines/lift.ts";
import { createLighthouse } from "./machines/lighthouse.ts";
import { createShip } from "./machines/mailship.ts";
import { Workshop } from "./machines/workshop.ts";
import type { Frame, Materials } from "./types";

export function createMachines(model: T.Group, materials: Materials) {
  const root = new T.Group();
  root.name = "The postal route";
  const shop = new Workshop(materials);
  const energy = createEnergy(shop, root);
  const draw = createDrawbridge(shop, root);
  const lift = createLift(shop, root);
  const turn = createTurnbridge(shop, root);
  const tower = createLighthouse(shop, root);
  const mail = createShip(model, root);
  shop.finish();
  return {
    root,
    cargo: energy.cargo,
    ship: mail.ship,
    lens: tower.lens,
    contact(key: Fitting, out: T.Vector3) {
      if (key === "lockBridge") draw.grip.getWorldPosition(out);
      else if (key === "lockTurn") turn.grip.getWorldPosition(out);
      else energy.contact(key, out);
    },
    update(frame: Frame) {
      energy.update(frame);
      draw.update(frame);
      lift(frame);
      turn.update(frame);
      tower.update(frame);
      mail.update(frame);
      shop.cull(frame.camera);
    },
  };
}
