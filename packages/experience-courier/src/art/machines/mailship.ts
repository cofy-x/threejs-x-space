import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Frame } from "../types";
import { corona, group, mix, smooth } from "./workshop.ts";

const flight = new T.CatmullRomCurve3([
  new T.Vector3(11, 5, -38),
  new T.Vector3(14, 13, -29),
  new T.Vector3(18.14, 13.84, -25.13),
  new T.Vector3(19.91, 13.91, -22.06),
  new T.Vector3(18.5, 13.9, -21.5),
]);

export function createShip(source: T.Group, parent: T.Group) {
  const ship = group(parent, "Cloudline 05");
  const hull = group(ship, "Airframe");
  const materials = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>();
  const pieces = new Map<T.MeshStandardMaterial, T.BufferGeometry[]>();
  const bunting: { vertices: T.BufferAttribute; rest: T.BufferAttribute }[] = [];
  const port = group(hull, "PropellerPort"), starboard = group(hull, "PropellerStarboard");
  const pennant = group(hull, "MailPennant"), lamp = group(hull, "SignalLamp");
  const moves = [port, starboard, pennant, lamp];
  for (const joint of moves) {
    const part = source.getObjectByName(joint.name);
    if (!part) throw new Error("Missing ship fitting " + joint.name);
    joint.position.copy(part.position);
  }

  // The GLTF cache is shared across visits. Own all deforming geometry,
  // materials and maps, and batch the eleven editable assemblies by surface.
  const flash = new T.MeshStandardMaterial({ color: "#fff8d0", emissive: "#ffe592" });
  source.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    const src = obj.material;
    if (!(src instanceof T.MeshStandardMaterial)) return;
    const joint = moves.find((node) => obj.parent?.name === node.name || obj.name === node.name);
    let mat = materials.get(src);
    if (!mat) {
      mat = src.clone();
      mat.side = T.FrontSide;
      if (mat.map) {
        mat.map = mat.map.clone();
        mat.emissiveMap = mat.map;
        mat.emissive.set("#ffc186");
      }
      mat.transparent = true;
      mat.depthWrite = true;
      materials.set(src, mat);
    }
    const geo = obj.geometry.clone() as T.BufferGeometry;
    if (joint) {
      joint.add(new T.Mesh(geo, joint === lamp && src.name === "Running lights" ? flash : mat));
      if (joint === pennant) {
        mat.side = T.DoubleSide;
        mat.forceSinglePass = true;
        const vertices = geo.getAttribute("position") as T.BufferAttribute;
        bunting.push({ vertices, rest: vertices.clone() });
      }
    } else {
      const batch = pieces.get(mat) ?? [];
      batch.push(geo);
      pieces.set(mat, batch);
    }
  });
  for (const [material, parts] of pieces) {
    const geometry = mergeGeometries(parts);
    hull.add(new T.Mesh(geometry, material));
  }
  flash.transparent = true;
  const finishes = [...materials.values(), flash];
  const flare = corona(lamp, "#ffb45d", [0.145, 0, 0]);
  const running = corona(hull, "#ffc062", [0.82, -2.66, 0.63]);
  running.scale.set(4.8, 1.87, 1);
  ship.visible = false;
  return {
    ship,
    update(f: Frame) {
      const t = f.finale;
      ship.visible = t > 7;
      if (!ship.visible) return;
      const seconds = f.reduced ? 0 : f.time;
      const rise = Math.min(1, (t - 7) / 4);
      const turn = smooth(t, 11.72, 17.85);
      const progress = t <= 11 ? rise * 0.25 : Math.min(1, 0.25 + (t - 11) * (0.75 / 7));
      flight.getPoint(progress, ship.position);
      hull.rotation.order = "YXZ";
      hull.rotation.x = 0.055 * Math.sin(Math.PI * turn);
      hull.rotation.y = -mix(0.42, 2.976, turn);
      hull.rotation.z = (1 - rise) * 0.156 + 0.016 * Math.sin(seconds * 0.75);
      hull.position.y = 0.093 * Math.sin(seconds * 0.94);
      port.rotation.x = 22.65 * seconds;
      starboard.rotation.x = -port.rotation.x;
      for (const { vertices, rest } of bunting) {
        for (let i = 0; i < vertices.count; i++) {
          const u = Math.max(-rest.getX(i), 0);
          vertices.setZ(i, rest.getZ(i) + u * 0.087 * Math.sin(5 * u - seconds * 6.5));
        }
        vertices.needsUpdate = true;
      }
      const mist = smooth(t, 7, 8.55);
      for (const material of finishes) {
        material.opacity = mist;
        if (material.emissiveMap) {
          material.emissiveIntensity = 0.106 + 0.57 * Math.exp(-1.93 * (t - 9.67) ** 2);
        }
      }
      running.material.opacity = mist * 0.17;
      const reply = f.reduced ? 0.21
        : Math.exp(-85 * (t - 10.67) ** 2) + Math.exp(-78 * (t - 11.09) ** 2) + Math.exp(-15 * (t - 11.74) ** 2);
      flare.material.opacity = (0.27 + 1.15 * reply) * mist;
      flare.scale.setScalar(0.84 + 2.73 * reply);
      flash.emissiveIntensity = 1.43 + 14 * reply;
    },
  };
}
