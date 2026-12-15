/** Run from the Vite lens lab. Exercises GLB transforms and the live WebGL scene. */
import { Raycaster, Vector3 } from "three";
import { tie, pose } from "../../src/pieces/loom/motion.ts";
import d from "../../src/pieces/loom/dimensions.json" with { type: "json" };

const requireValue = (test, message) => { if (!test) throw new Error(message); };
const near = (a, b, name) => requireValue(Math.abs(a - b) < 1.e-6, name);

function mechanics({ study, values }) {
  const get = name => study.model.getObjectByName(name);
  const root = get("Jacquard");
  requireValue(root, "Select WEAVE in the camera lab");
  const hooks = get("HookArray").instanceMatrix.array;
  const loops = get("NeedleEyeArray").instanceMatrix.array;
  const eyes = get("HeddleArray").instanceMatrix.array;
  const pick = get("LacedCards").children[12];
  const silk = get("WovenWarp").material;
  const ray = new Raycaster(new Vector3(), new Vector3(-1,0,0), 0, .028);
  let holes = 0, tests = 0, scans = 0;

  // Test a complete pass, then set a rare bit on the custom card.
  for (let n = 0; n < 104; n++) {
    const custom = n >= 96;
    const pattern = [255,128,64,32,16,8,4,0];
    const options = { pattern: custom ? 3 : 0, palette: custom ? 1 : 0 };
    const time = n * .5 + .181;
    study.update({ ...values, time, pattern, options });
    study.model.updateMatrixWorld(true);
    const p = pose(time);
    near(get("ClothBeam").rotation.x,p.roll,"Take-up");
    near(get("Shuttle").position.x,p.shuttle,"Shuttle");
    near(get("Griffe").position.y,d.stroke,"Lift");
    near(get("Sword").rotation.x,p.reed.sword,"Reed");
    near(get("Carriage").position.x,d.drumX,"Cylinder press");
    near(get("Cylinder").rotation.z,p.drumAngle,"Quarter turn");
    const scan = [0,21,34,47,83,96,97,103].includes(n);
    const dye = silk.draft.value.image.data;
    for (const [i,end] of tie.entries()) {
      const index = (d.bias - p.pick + 96) % 96 * 192 + i;
      const flag = dye[4 * index + 3] > 127;
      if (custom) requireValue(flag === Boolean(pattern[n % 8] & (1 << (i % 8))), "Custom punch");
      const lift = flag ? d.stroke : 0;
      const x = end.hookX + (flag ? 0 : d.needleThrow);
      near(hooks[16*i+12],x,"Rejected hook");
      near(hooks[16*i+13],lift,"Lifted hook");
      near(loops[16*i+12],x,"Needle eye");
      near(eyes[16*i+13],lift + d.warp,"Shed");
      if (scan) {
        ray.ray.origin.set(d.drumX + d.drum*.5 + .014, end.needleY, end.hookZ);
        const through = ray.intersectObject(pick, false).length === 0;
        requireValue(flag === through, "Bore and card disagree at " + n + ", " + i);
        scans++;
        if (through) holes++;
      }
      tests++;
    }
  }

  // Return from an arbitrary separation and backward seek.
  const step = { ...values, time: .837 };
  study.update(step);
  study.model.updateMatrixWorld(true);
  const initial = [];
  root.traverse(child => initial.push([child,child.matrixWorld.clone()]));
  for (let i = 0; i <= 60; i++) {
    study.update({ ...values, time: -.9 + i*.08, explode: 1 - Math.abs(i - 30)/30, mode: "explode" });
  }
  study.update(step);
  study.model.updateMatrixWorld(true);
  for (const [child, matrix] of initial) {
    requireValue(child.matrixWorld.equals(matrix), "Part drift at " + child.name);
  }
  return { hooks: tests, scans, holes, transforms: initial.length };
}

export function audit(review) {
  const movement = mechanics(review);
  const context = review.renderer.getContext();
  const width = 296, height = 168;
  const buffer = new Uint8Array(width*height*4);
  const base = { width, height, time:.837, effects:false, shot:"hero", mode:"follow" };
  const check = (selected,isolate) => {
    const stats = review.sample({ ...base, selected, view:{ isolate } });
    context.readPixels(0,0,width,height,context.RGBA,context.UNSIGNED_BYTE,buffer);
    requireValue(context.getError() === context.NO_ERROR, "WebGL state");
    let lit = 0;
    for (let i = 0; i < buffer.length; i+=4) {
      if (buffer[i]+buffer[i+1]+buffer[i+2] > 286) lit++;
    }
    requireValue(stats.triangles > 200 && lit > 28, "Unlit view " + selected);
    return lit;
  };
  const silhouette = {};
  for (const part of review.study.parts) silhouette[part.id] = check(part.id,true);
  check("silk",false);
  const a = buffer.slice();
  review.sample({ ...base, selected:"silk", options:{ pattern:3 }, pattern:[0,0,0,0,0,0,0,0] });
  context.readPixels(0,0,width,height,context.RGBA,context.UNSIGNED_BYTE,buffer);
  const delta = a.reduce((sum,v,i) => sum + Math.abs(v-buffer[i]),0) / buffer.length;
  requireValue(delta>4, "Pattern change missed the cloth");
  review.sample({ shot:"hero" });
  return { ...movement, silhouette, delta };
}
