import * as T from "three";
import type { Workshop } from "../../contract";

type Material = T.MeshPhysicalMaterial;
type Surface = T.Mesh<T.BufferGeometry, Material>;

function finishes(workshop: Workshop): Record<string, Material> {
  const material: Workshop["material"] = (key, parameters) =>
    workshop.material(key, { vertexColors: true, ...parameters });
  return {
    Oxblood: material("paint", { color: "#6e0b1e", metalness: .64, roughness: .29, clearcoat: .87, clearcoatRoughness: .143 }),
    Inlay: material("paint", { color: "#590f1f" }),
    Alloy: material("iron", { color: "#aeaeb0", metalness: .82, roughness: .365 }),
    Cut: material("aluminium", { color: "#d2cfd0", roughness: .235 }),
    Bright: material("polished", { color: "#f1ede9", roughness: .15 }),
    Titanium: material("titanium", { color: "#b9b6b2", roughness: .189, metalness: .95, anisotropy: .135 }),
    Steel: material("steel", { color: "#7e7f86" }),
    Iron: material("iron", { roughness: .36 }),
    Forged: material("steel", { color: "#48464e", roughness: .3 }),
    Carbon: material("carbon", { color: "#1d1c20" }),
    Ink: material("paint", { color: "#18171b", clearcoat: .29, roughness: .33 }),
    Viton: material("rubber", { color: "#1a191c", roughness: .56 }),
    Brass: material("brass"),
    Honey: material("gold", { color: "#e9d2a1" }),
    Copper: material("bronze", { color: "#b96744" }),
    Blue: material("blued", { color: "#505477" }),
    Ivory: material("ceramic"),
  };
}

interface Mount {
  assembly: T.Group;
  offset: T.Vector3;
  cylinder?: string;
}

interface Item extends Mount {
  source: T.Mesh;
}

interface Bucket {
  surface: Surface;
  material: Material;
  items: Item[];
}

/**
 * Leave the Blender pivots intact. Build a separate render tree, so each material
 * on a shared part can draw every copy in one pass, including the 304 belt teeth.
 */
export function assembly(source: T.Group, workshop: Workshop) {
  const materials = finishes(workshop);
  const saddle = workshop.material("carbon", {
    color: "#17161b", clearcoat: .16, roughness: .5, metalness: .23, envMapIntensity: .48, vertexColors: true,
  });
  const ghosts = new Map<Material, Material>();
  function ghost(surface: Material) {
    let glass = ghosts.get(surface);
    if (!glass) {
      glass = surface.clone();
      glass.transparent = true;
      glass.depthWrite = false;
      ghosts.set(surface, glass);
    }
    return glass;
  }
  const nodes = new Map<string, T.Object3D>();
  const mounts = new Map<T.Object3D, Mount>();
  const buckets = new Map<string, Bucket>();
  const offset = new T.Vector3();
  const matrix = new T.Matrix4();
  source.traverse(node => { nodes.set(node.name, node); });
  const model = new T.Group();
  const set = new T.Group();
  function group(label: string, parent = model) {
    const item = new T.Group();
    item.name = label;
    parent.add(item);
    return item;
  }
  const layers = {
    wheel: group("Accessories"), crank: group("Crankshaft"), flywheel: group("Flywheel"),
    links: group("Connecting rods"), pistons: group("Pistons"), belts: group("Timing"),
    cams: group("Camshafts"), lobes: group("Lobes"), valves: group("Valve train"),
    inlets: group("Inlet tract"), outlets: group("Primaries"), lids: group("Cam covers"),
    jacket: group("Castings"), stand: group("Pedestal", set),
  };

  function get(name: string) {
    const part = nodes.get(name);
    if (!part) throw new Error(`Missing V12 pivot ${name}`);
    return part;
  }
  function mount(name: string, assembly: T.Group, shift = offset, cylinder?: string) {
    const node = get(name);
    mounts.set(node, { assembly, offset: shift, cylinder });
    return node;
  }

  function bake() {
    source.traverse(node => {
      if (!(node instanceof T.Mesh)) return;
      let attachment: Mount | undefined;
      for (let parent: T.Object3D | null = node; parent; parent = parent.parent) {
        attachment = mounts.get(parent);
        if (attachment) break;
      }
      if (!attachment) throw new Error(`Unassigned V12 mesh ${node.name}`);
      const { assembly } = attachment;
      const finish: string = node.material.name;
      const material = assembly === layers.stand && finish === "Carbon" ? saddle : materials[finish];
      if (!material) throw new Error(`Unknown V12 finish ${finish}`);
      // The left header is a reflected linked copy. Preserve its determinant by
      // rendering each side as a regular mesh, never a negative instance matrix.
      const mirror = assembly === layers.outlets ? node.id : 0;
      const key = `${assembly.id}/${node.geometry.id}/${finish}/${mirror}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { surface: new T.Mesh(node.geometry, material), material, items: [] };
        buckets.set(key, bucket);
      }
      bucket.items.push({ ...attachment, source: node });
    });

    for (const bucket of buckets.values()) {
      const { items, material } = bucket;
      const first = items[0];
      if (!first) continue;
      if (items.length > 1) {
        const instances = new T.InstancedMesh(bucket.surface.geometry, material, items.length);
        instances.instanceMatrix.setUsage(T.DynamicDrawUsage);
        instances.frustumCulled = false;
        bucket.surface = instances;
      }
      const surface = bucket.surface;
      surface.name = first.source.name;
      surface.matrixAutoUpdate = false;
      first.assembly.add(surface);
      const count = surface.geometry.index?.count ?? surface.geometry.getAttribute("position").count;
      surface.receiveShadow = true;
      // Small trim receives occlusion without duplicating its draw in the shadow map.
      surface.userData.noShadow = count * items.length < 3600 || first.assembly === layers.stand;
    }
  }

  function coat(alpha: number) {
    for (const { surface, material } of buckets.values()) {
      const layer = surface.parent;
      if (!layer?.visible) continue;
      const body = layer === layers.jacket || layer === layers.lids;
      const trim = layer === layers.inlets || layer === layers.outlets || layer === layers.wheel;
      if (body || trim) {
        if (alpha < 1) {
          surface.material = ghost(material);
          surface.material.opacity = alpha;
          surface.castShadow = false;
        } else {
          surface.material = material;
          surface.castShadow = !surface.userData.noShadow;
        }
      }
    }
  }

  function place(solo: string, alpha: number) {
    coat(alpha);
    source.updateMatrixWorld(true);
    for (const { items, surface } of buckets.values()) {
      if (!surface.parent?.visible) continue;
      const instances = surface instanceof T.InstancedMesh ? surface : undefined;
      let count = 0;
      for (const item of items) {
        if (solo && item.cylinder && !solo.startsWith(item.cylinder)) continue;
        const shift = item.offset;
        matrix.copy(item.source.matrixWorld);
        matrix.elements[12] += shift.x;
        matrix.elements[13] += shift.y;
        matrix.elements[14] += shift.z;
        if (instances) instances.setMatrixAt(count, matrix);
        else {
          surface.matrix.copy(matrix);
          surface.matrixWorldNeedsUpdate = true;
        }
        count++;
      }
      surface.visible = count > 0;
      if (instances) {
        instances.count = count;
        instances.instanceMatrix.needsUpdate = true;
        instances.boundingSphere = null;
      }
    }
  }
  function dispose() {
    for (const surface of ghosts.values()) surface.dispose();
  }
  return { model, set, layers, get, mount, bake, place, coat, dispose };
}
