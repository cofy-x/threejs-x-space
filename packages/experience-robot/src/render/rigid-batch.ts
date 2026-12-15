import {
  Bone,
  BufferAttribute,
  Matrix4,
  MeshDepthMaterial,
  RGBADepthPacking,
  Skeleton,
  SkinnedMesh,
  Sphere,
  type BufferGeometry,
  type Material,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Detail = "near" | "far" | "moving";

// The skin has a single influence. The ordinary four-way blend would
// fetch and discard three extra matrices per vertex in every pass.
export function rigidVertex(shader: { vertexShader: string }) {
  shader.vertexShader = shader.vertexShader
    .replace(
      "#include <skinbase_vertex>",
      /* glsl */ `
      #ifdef USE_SKINNING
        mat4 linkPose = getBoneMatrix(skinIndex.x);
      #endif
    `,
    )
    .replace(
      "#include <skinnormal_vertex>",
      /* glsl */ `
      #ifdef USE_SKINNING
        objectNormal = mat3(linkPose) * objectNormal;
        #ifdef USE_TANGENT
          objectTangent = mat3(linkPose) * objectTangent;
        #endif
      #endif
    `,
    )
    .replace(
      "#include <skinning_vertex>",
      /* glsl */ `
      #ifdef USE_SKINNING
        transformed = (linkPose * vec4(transformed,1.)).xyz;
      #endif
    `,
    );
}

interface Part {
  geometry: BufferGeometry;
  matrix: Matrix4;
}

// Keep neighbours together in rig order with 16-bit element indices. Leave
// lenses separate so Three can still sort them at every viewing angle.
function segments(parts: Part[], glass: boolean) {
  const groups: Part[][] = [];
  let count = 0;
  let group: Part[] = [];
  for (const part of parts) {
    const n = part.geometry.getAttribute("position").count;
    if (glass || count + n > 65535 || !group.length) {
      group = [];
      groups.push(group);
      count = 0;
    }
    group.push(part);
    count += n;
    if (!part.geometry.boundingSphere) part.geometry.computeBoundingSphere();
  }
  return groups;
}

// Without WEBGL_multi_draw a BatchedMesh issues one draw per link per pass.
// Share one pose texture instead. Identity bind transforms let the skin,
// velocity buffer and picking graph use exactly the same world matrices.
export function rigidBatch(
  parts: Part[],
  material: Material,
  travel: ReadonlyMap<BufferGeometry, BufferAttribute>,
  glass: boolean,
) {
  const matrices = parts.map((part) => part.matrix);
  const bones = matrices.map((world) => {
    const bone = new Bone();
    bone.matrixWorld = world;
    return bone;
  });
  const skeleton = new Skeleton(
    bones,
    bones.map(() => new Matrix4()),
  );
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  depth.onBeforeCompile = rigidVertex;
  const sphere = new Sphere();
  let id = 0;
  const groups = segments(parts, glass).map((links) => {
    const geometry = mergeGeometries(links.map((part) => part.geometry));
    if (!geometry?.index) throw new Error("The moving parts could not be combined.");
    const n = geometry.getAttribute("position").count;
    const joints = new (parts.length > 256 ? Uint16Array : Uint8Array)(n * 4);
    const weights = new Uint8Array(n * 4);
    let start = 0;
    for (const part of links) {
      const end = start + part.geometry.getAttribute("position").count;
      for (let i = start; i < end; i++) {
        joints[4 * i] = id;
        weights[4 * i] = 255;
      }
      start = end;
      id++;
    }
    geometry.setAttribute("skinIndex", new BufferAttribute(joints, 4));
    geometry.setAttribute("skinWeight", new BufferAttribute(weights, 4, true));
    const mesh = new SkinnedMesh(geometry, material);
    mesh.bind(skeleton, new Matrix4());
    mesh.customDepthMaterial = depth;
    mesh.castShadow = !glass;
    mesh.receiveShadow = true;
    const bounds = (mesh.boundingSphere = new Sphere());
    return { mesh, links, bounds, index: geometry.index };
  });

  let detail: Detail = "near";
  return {
    meshes: groups.map((group) => group.mesh),
    matrices,
    pose() {
      // Avoid skinning the whole assembly on the CPU for frustum culling.
      for (const { links, bounds } of groups) {
        bounds.makeEmpty();
        for (const part of links) {
          const local = part.geometry.boundingSphere;
          if (local) bounds.union(sphere.copy(local).applyMatrix4(part.matrix));
        }
      }
    },
    detail(level: Detail) {
      if (detail === level) return false;
      detail = level;
      for (const { mesh, index, links } of groups) {
        let base = 0;
        let cursor = 0;
        for (const { geometry } of links) {
          const moving = level === "moving" && travel.get(geometry);
          const faces = moving || geometry.index;
          if (!faces) throw new Error("A casting has no indices.");
          const n = level === "near" || moving ? faces.count : geometry.userData.baseCount || faces.count;
          for (let j = 0; j < n; j++) index.array[cursor++] = base + faces.getX(j);
          base += geometry.getAttribute("position").count;
        }
        mesh.geometry.setDrawRange(0, cursor);
        index.needsUpdate = true;
      }
      return true;
    },
    dispose() {
      depth.dispose();
      skeleton.dispose();
      for (const { mesh } of groups) mesh.geometry.dispose();
    },
  };
}
