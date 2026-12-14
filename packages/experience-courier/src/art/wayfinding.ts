import * as T from "three";
import { STAMPS } from "../game";
import { destination, type Journey } from "../journey";
import { FITTINGS, type Fitting, place, LEVEL, SPAN, DRAW_X, TURN_X } from "./layout";
import type { Frame, Materials } from "./types";

function contact(parent: T.Group, size: number, alpha: number) {
  const material = new T.ShaderMaterial({
    vertexShader: `
      varying vec2 p;
      void main() {
        p = position.xy * 2.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      void main() {
        float r = dot(p,p);
        float falloff = (1. - smoothstep(.04, .98, r)) * exp(-r * 2.48);
        gl_FragColor = vec4(.018, .01, .015, falloff * ${alpha.toFixed(3)});
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  const pad = new T.Mesh(new T.PlaneGeometry(1, 1), material);
  pad.scale.setScalar(size);
  pad.rotation.order = "ZXY";
  pad.rotation.x = -Math.PI / 2;
  parent.add(pad);
  return pad;
}
function ring(parent: T.Group, r: number, tint: string) {
  const plate = new T.Mesh(new T.RingGeometry(r * .842, r, 48),
    new T.MeshBasicMaterial({ color: tint, transparent: true, depthWrite: false }));
  plate.rotation.x = -Math.PI / 2;
  parent.add(plate);
  return plate;
}

export function createWayfinding(materials: Materials, art: T.Texture[]) {
  const root = new T.Group();
  const shade = contact(root, 1.16, .75);
  const spots = (Object.keys(FITTINGS) as Fitting[]).map((k) => {
    const foot = contact(root, 1.18, .62);
    const [x,y,z] = FITTINGS[k];
    foot.position.set(x, y + .024, z);
    return foot;
  });
  const lift = spots[(Object.keys(FITTINGS) as Fitting[]).indexOf("lift")];
  const stamps = STAMPS.map((p, i) => {
    const base = new T.Group();
    base.position.set(...place(p, false));
    root.add(base);
    const brass = new T.Mesh(new T.CylinderGeometry(.258, .284, .044, 24), materials.get("brass"));
    brass.position.y = .013;
    const cap = new T.Mesh(new T.CylinderGeometry(.211, .211, .044, 24), materials.get("iron"));
    cap.position.y = .023;
    const map = art[i]?.clone();
    if (!map) throw new Error("Could not print the stamp collection.");
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const stamp = new T.Mesh(new T.PlaneGeometry(.48, .576),
      new T.MeshStandardMaterial({ map, side: T.DoubleSide, alphaTest: .45, emissive: 0xffd388,
        emissiveMap: map, emissiveIntensity: .59 }));
    stamp.castShadow = true;
    base.add(brass, cap, stamp);
    const glint = ring(base, .33, "#ffe482");
    glint.position.y = .034;
    return { stamp, glint, base };
  });
  const hover = ring(root, .274, "#fff2c0");
  const target = ring(root, .278, "#ffcc73");
  const goal = ring(root, .438, "#ffe797");
  const entry = new T.Vector3();
  return {
    root,
    update(f: Frame, j: Journey, over: readonly [number,number] | null, hidden: boolean) {
      const pos = f.actor.position;
      shade.position.copy(pos);
      shade.position.y += .024;
      const deck = pos.y < LEVEL[1] ? DRAW_X : TURN_X;
      shade.rotation.z = pos.x > deck && pos.x < deck + SPAN ? Math.atan(.55 / SPAN) : 0;
      shade.scale.y = .86;
      if (lift) lift.position.y = f.liftY + .023;
      const t = f.reduced ? 0 : f.time;
      for (const [i,s] of stamps.entries()) {
        s.base.visible = !f.game.stamps.includes(i);
        s.stamp.position.y = .677 + .05 * Math.sin(t * 2.18 + i);
        s.stamp.quaternion.copy(f.camera.quaternion);
        s.stamp.rotateY(.34 * Math.sin(t * 1.15 + i));
        s.stamp.rotateZ(.105 + .075 * Math.sin(t * .985 + i));
        s.glint.material.opacity = .57 + .29 * Math.sin(t * 2.25 + i);
      }
      const active = !hidden && j.active && !j.busy;
      hover.visible = active && !!over;
      if (over) {
        hover.position.set(...place(over, f.game.liftHigh));
        hover.position.y += .038;
        hover.material.opacity = .73;
      }
      const to = j.read().target;
      target.visible = active && !!to;
      if (to) {
        target.position.set(...place(to, f.game.liftHigh));
        target.position.y += .049;
        target.scale.setScalar(1 + .122 * Math.sin(t * 5));
      }
      const id = destination(f.game);
      goal.visible = active;
      entry.fromArray(FITTINGS[id]);
      if (id === "lift") entry.y = f.liftY;
      goal.position.copy(entry);
      goal.position.y += .035;
      goal.material.opacity = .78 + .18 * Math.sin(t*3.23);
      goal.scale.setScalar(1 + .072 * Math.sin(t*3.23));
    },
  };
}
