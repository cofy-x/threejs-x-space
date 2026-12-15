import * as T from "three";
import type { Exhibit } from "./loader";

// Compilation can finish before a driver specializes its drawing pipeline.
// Submit one program per display update while the outgoing study plays.
// Layer 11 exists only for the duration of an offscreen exposure.
const layer = 11;

export function rehearsal(gl: T.WebGLRenderer, exhibit: Exhibit) {
  const { scene, key, study } = exhibit;
  const lens = new T.PerspectiveCamera(50,16/9,.01,100);
  const { eye, target } = study.shots.hero;
  lens.position.set(...eye);
  lens.lookAt(...target);
  lens.layers.set(layer);
  const lights: T.Light[] = [];
  const batches = new Map<object,T.Object3D[]>();
  scene.traverseVisible(node=>{
    if (node instanceof T.Light) lights.push(node);
    if (!(node instanceof T.Mesh || node instanceof T.Line || node instanceof T.Points)) return;
    const material = Array.isArray(node.material) ? node.material[0] : node.material;
    if (!material) return;
    const cache = gl.properties.get(material) as { currentProgram?: object };
    const program = cache.currentProgram ?? material;
    if (!batches.has(program)) batches.set(program,[]);
    batches.get(program)?.push(node);
  });
  const jobs = [...batches.values()].sort((a,b)=>a.length-b.length);
  return (shadowSize: number) => {
    const batch = jobs.pop();
    if (!batch) return false;
    const objects = [...lights,...batch];
    const masks = objects.map(object=>object.layers.mask);
    const update = gl.shadowMap.needsUpdate;
    try {
      for (const object of objects) object.layers.enable(layer);
      if (gl.shadowMap.enabled && !key.shadow.map) {
        key.shadow.mapSize.setScalar(shadowSize);
        gl.shadowMap.needsUpdate = true;
      }
      gl.render(scene,lens);
    } finally {
      gl.shadowMap.needsUpdate = update;
      objects.forEach((object,i)=>{ object.layers.mask = masks[i] ?? 1; });
    }
    return jobs.length>0;
  };
}
