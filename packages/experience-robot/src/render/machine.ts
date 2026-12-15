import { motionBuffer } from "./velocity";
import {
  BatchedMesh,
  BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Scene,
  type BufferGeometry,
  type Material,
  type Matrix4,
  type Object3D,
} from "three";
import type { Metal } from "./metal";
import type { Rig } from "./rig";
import { release } from "./assets";
import { cellSize, occluder } from "./occluders";
import { rigidBatch, type Detail } from "./rigid-batch";
import type { Machine } from "../state/sequence";

// A single transform table drives duplicate castings as well as unique panels.
// Keep the unbatched graph for named picking and linkage measurements on CPU.
function carriageBatch(
  source: Mesh[],
  material: Material,
  glass: boolean,
  rig: Rig,
  multiDraw: boolean,
  cell = 0,
) {
  const shapes = new Map<BufferGeometry, BufferGeometry | null>();
  const matrices: Matrix4[] = [];
  const instances = new Map<BufferGeometry, number>();
  let vertices = 0;
  let indices = 0;
  for (const { geometry: original } of source) {
    if (shapes.has(original)) continue;
    const g = cell ? occluder(original, rig.travel.get(original), cell) : original;
    shapes.set(original, g);
    if (!g) continue;
    g.deleteAttribute("color");
    vertices += g.getAttribute("position").count;
    indices += g.index?.count ?? 0;
  }
  if (!multiDraw) {
    const parts = source.flatMap((mesh) => {
      const geometry = shapes.get(mesh.geometry);
      return geometry ? [{ geometry, matrix: mesh.matrixWorld }] : [];
    });
    return rigidBatch(parts, material, rig.travel, glass);
  }
  const batch = new BatchedMesh(source.length, vertices, indices, material);
  batch.frustumCulled = false;
  batch.castShadow = !glass;
  batch.receiveShadow = true;
  batch.sortObjects = glass;
  for (const mesh of source) {
    const g = shapes.get(mesh.geometry);
    if (!g) continue;
    const id = instances.get(g) ?? batch.addGeometry(g);
    instances.set(g, id);
    batch.addInstance(id);
    matrices.push(mesh.matrixWorld);
  }
  // BatchedMesh owns the copied attributes. Temporary occluders have no LODs.
  if (cell) instances.clear();
  let detail: Detail = "near";
  return {
    meshes: [batch],
    matrices,
    pose() {
      for (let i = 0; i < matrices.length; i++) {
        const matrix = matrices[i];
        if (matrix) batch.setMatrixAt(i, matrix);
      }
    },
    detail(level: Detail) {
      if (detail === level) return false;
      detail = level;
      for (const [g, id] of instances) {
        const index = g.index;
        const count: number = g.userData.baseCount;
        const travel = rig.travel.get(g);
        if (!index || !(count > 0) || (!travel && count >= index.count)) continue;
        if (level === "moving" && travel) g.setIndex(travel);
        else if (level !== "near") g.setIndex(new BufferAttribute(index.array.subarray(0, count), 1));
        batch.setGeometryAt(id, g);
        g.setIndex(index);
      }
      return true;
    },
    dispose() {
      batch.dispose();
    },
  };
}

export function machineDraws(rig: Rig, metal: Metal, multiDraw = true) {
  const group = new Group();
  const mask = new Scene();
  const white = new MeshBasicMaterial();
  const batches = [false, true].flatMap((glass) => {
    const items = rig.meshes.filter(
      (m) => (!Array.isArray(m.material) && m.material.name === "Optics") === glass,
    );
    return items.length
      ? [carriageBatch(items, glass ? metal.glass : metal.solid, glass, rig, multiDraw)]
      : [];
  });
  for (const b of batches) group.add(...b.meshes);
  const solid = batches[0];
  if (!solid) throw new Error("The machine has no surface geometry.");
  const hull = solid.meshes;
  for (const mesh of hull) mesh.layers.enable(1);
  const motion = motionBuffer(solid.matrices);
  let reflected: ReturnType<typeof carriageBatch> | undefined;
  let picked: string | null = null;
  let time = -1;
  let spread = -1;

  function select(node: Object3D) {
    if (node instanceof Mesh) {
      const silhouette = new Mesh(node.geometry, white);
      silhouette.matrixAutoUpdate = false;
      silhouette.matrix = node.matrixWorld;
      silhouette.matrixWorld = node.matrixWorld;
      silhouette.matrixWorldAutoUpdate = false;
      mask.add(silhouette);
    }
    for (const child of node.children) {
      if (!child.userData.track) select(child);
    }
  }

  return {
    rig,
    group,
    mask,
    motion,
    previewReflections(machine: Machine | null) {
      if (machine && !reflected) {
        const solids = rig.meshes.filter((m) => Array.isArray(m.material) || m.material.name !== "Optics");
        reflected = carriageBatch(solids, metal.moving, false, rig, multiDraw, cellSize[machine]);
        group.add(...reflected.meshes);
      }
      if (reflected) {
        if (machine) reflected.pose();
        for (const mesh of reflected.meshes) mesh.visible = !!machine;
        for (const mesh of hull) mesh.visible = !machine;
      }
    },
    previewMaterials(moving: boolean) {
      for (const mesh of hull) mesh.material = moving ? metal.moving : metal.solid;
    },
    update(t: number, separation: number, selection: string | null, detail: Detail) {
      for (const mesh of hull) mesh.material = detail === "moving" ? metal.moving : metal.solid;
      if (selection !== picked) {
        picked = selection;
        // The solid and optical batches own their GPU copies. The original
        // CPU geometry is used for picking, and uploaded only for the mask.
        const previous = new Set<BufferGeometry>();
        for (const child of mask.children) {
          if (child instanceof Mesh) previous.add(child.geometry);
        }
        for (const shape of previous) shape.dispose();
        mask.clear();
        if (picked) select(rig.node(picked));
      }
      let changed = false;
      for (const b of batches) changed = b.detail(detail) || changed;
      if (t === time && separation === spread) return changed;
      time = t;
      spread = separation;
      rig.pose(t, separation);
      for (const b of batches) b.pose();
      return true;
    },
    dispose() {
      group.removeFromParent();
      mask.clear();
      white.dispose();
      motion.dispose();
      reflected?.dispose();
      for (const b of batches) b.dispose();
      release(rig.root);
    },
  };
}

export type Draws = ReturnType<typeof machineDraws>;
