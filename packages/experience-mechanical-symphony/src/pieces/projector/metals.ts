import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Surface = T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>;

/**
 * Lathed parts share a ground finish but require different reflectances.
 * Make one draw for each rigid pivot. The vertex data carries the measured
 * alloy tint, contact field, metalness and width of the specular lobe.
 */
export function consolidate(model: T.Object3D, plate: T.MeshPhysicalMaterial, alloys: Set<T.Material>) {
  class Alloy extends T.MeshPhysicalMaterial {
    override onBeforeCompile(shader: T.WebGLProgramParametersWithUniforms, renderer: T.WebGLRenderer) {
      plate.onBeforeCompile(shader,renderer);
      shader.vertexShader = "attribute vec2 alloy; varying vec2 finish;\n"+shader.vertexShader.replace(
        "#include <begin_vertex>", "#include <begin_vertex>\n finish=alloy;",
      );
      shader.fragmentShader = "varying vec2 finish;\n"+shader.fragmentShader.replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\nmetalnessFactor=finish.x; roughnessFactor=finish.y;",
      );
    }
  }
  const combined = new Alloy().copy(plate);
  combined.name = "Turned alloys";
  function geometry(mesh: Surface) {
    const source = mesh.geometry;
    const batch = new T.BufferGeometry();
    batch.index = source.index;
    for (const key of ["position","normal","uv"]) batch.setAttribute(key,source.getAttribute(key));
    const tint = source.getAttribute("color");
    const rgb = new T.Uint16BufferAttribute(tint.count*3,3,true);
    const alloy = new T.Uint8BufferAttribute(tint.count*2,2,true);
    const { color,metalness,roughness } = mesh.material;
    for (let i=0; i<tint.count; i++) {
      rgb.setXYZ(i,tint.getX(i)*color.r,tint.getY(i)*color.g,tint.getZ(i)*color.b);
      alloy.setXY(i,metalness,roughness);
    }
    batch.setAttribute("color",rgb);
    batch.setAttribute("alloy",alloy);
    return batch;
  }
  const pivots: [T.Object3D,Surface[]][] = [];
  model.traverse(node => {
    const lathe = node.children.filter((child): child is Surface =>
      child instanceof T.Mesh && alloys.has(child.material) && child.matrix.equals(identity));
    if (lathe.length>1) pivots.push([node,lathe]);
  });
  const cache = new Map<string,T.BufferGeometry>();
  for (const [node,meshes] of pivots) {
    const key = meshes.map(mesh=>mesh.geometry.uuid).join("-");
    let group = cache.get(key);
    if (!group) {
      group = mergeGeometries(meshes.map(geometry));
      cache.set(key,group);
    }
    const surface = new T.Mesh(group,combined);
    surface.name = `${node.name} · turned fittings`;
    surface.userData.noShadow = (group.index?.count ?? 0)<4150;
    for (const mesh of meshes) mesh.removeFromParent();
    node.add(surface);
  }
}
const identity = new T.Matrix4();
