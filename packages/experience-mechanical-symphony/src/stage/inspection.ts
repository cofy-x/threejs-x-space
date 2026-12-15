import * as T from "three";
import type { Frame, Part, Shot, Study } from "../contract";

type Solid = T.Mesh<T.BufferGeometry, T.Material | T.Material[]>;
const materials = (object: Solid) => Array.isArray(object.material) ? object.material : [object.material];
const mask = 7;
const up = new T.Vector3(0, 1, 0);

function stencil(plane: T.Plane, side: T.Side, op: T.StencilOp) {
  return new T.MeshBasicMaterial({
    depthWrite: false, depthTest: false, colorWrite: false, stencilWrite: true, side,
    stencilFunc: T.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op,
    clippingPlanes: [plane],
  });
}

export function inspection(study: Study) {
  const cut = new T.Plane();
  const clipping = [cut];
  const back = stencil(cut, T.BackSide, T.IncrementWrapStencilOp);
  const front = stencil(cut, T.FrontSide, T.DecrementWrapStencilOp);
  const copper = new T.MeshStandardMaterial({
    color: 0xd9844b, metalness: .64, roughness: .37, emissive: 0x331300,
    side: T.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: T.NotEqualStencilFunc,
    stencilFail: T.ZeroStencilOp, stencilZFail: T.ZeroStencilOp, stencilZPass: T.ZeroStencilOp,
    polygonOffset: true, polygonOffsetUnits: -1, polygonOffsetFactor: -1,
  });
  // The cut is its own machined surface. Keep the hatch pitch in model
  // units and filter both levels to prevent moiré at a grazing angle.
  copper.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec2 cutPlane;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\ncutPlane=position.xy;",
    );
    shader.fragmentShader = "varying vec2 cutPlane;\n" + shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>", /* glsl */`
      #include <roughnessmap_fragment>
      float line = (cutPlane.x + cutPlane.y)*127.;
      float hatch = sin(line)*(1.-smoothstep(1.4,4.,fwidth(line)));
      float tooth = sin(line*8. + sin(line))*(1.-smoothstep(1.,3.,fwidth(line)*8.));
      diffuseColor.rgb *= 1.+.134*hatch+.069*tooth;
      roughnessFactor += .038*hatch+.027*tooth;
      `,
    );
  };
  const cap = new T.Mesh(new T.PlaneGeometry(36,36),copper);
  const capScene = new T.Scene();
  const fill = new T.DirectionalLight(0xffecd5,.74);
  capScene.add(cap,fill);
  const { model, parts } = study;
  // The stand, floor and machine can share a metal in the source GLB.
  // Only the machine may inherit a moving cut plane.
  const subject = new Set<T.Material>();
  model.traverse(object => {
    if (object instanceof T.Mesh || object instanceof T.Line || object instanceof T.Points) {
      for (const mat of materials(object as Solid)) subject.add(mat);
    }
  });
  const copies = new Map<T.Material,T.Material>();
  function outside(mat: T.Material) {
    if (!subject.has(mat)) return mat;
    const copy = copies.get(mat) ?? mat.clone();
    copies.set(mat,copy);
    return copy;
  }
  study.set.traverse(object => {
    if (object instanceof T.Mesh || object instanceof T.Line || object instanceof T.Points) {
      object.material = Array.isArray(object.material) ? object.material.map(outside) : outside(object.material);
    }
  });
  const assignments = new Map<T.Object3D, Part>();
  const hidden = new Map<T.Object3D, number>();
  const exposed = new Set<T.Object3D>();
  const tinted = new Map<Solid, Solid["material"]>();
  const highlights = new Map<T.Material, T.Material>();
  const clipped = new Set<T.Material>();
  for (const part of parts) for (const node of part.nodes) assignments.set(node, part);
  function identify(object: T.Object3D): Part | undefined {
    for (let node: T.Object3D | null = object; node; node = node.parent) {
      const part = assignments.get(node);
      if (part) return part;
    }
  }

  function highlight(mat: T.Material) {
    let modified = highlights.get(mat);
    if (modified) return modified;
    modified = mat.clone();
    if (modified instanceof T.MeshStandardMaterial) {
      modified.color.lerp(new T.Color("#f7b965"), .15);
      modified.emissive.setRGB(.063, .023, .006);
      modified.emissiveIntensity = 1;
    }
    highlights.set(mat, modified);
    return modified;
  }

  function restore() {
    for (const [object, original] of tinted) object.material = original;
    tinted.clear();
    for (const [node, original] of hidden) node.layers.mask = original;
    hidden.clear();
    for (const node of exposed) node.visible = false;
    exposed.clear();
  }

  const facing = new T.Vector3(0, 0, 1);
  function prepare(frame: Frame, offset: number, angle: number, isolate: boolean) {
    const section = frame.mode === "section";
    if (section) {
      cut.normal.set(...(study.cut?.normal ?? [0, 0, -1])).normalize().applyAxisAngle(up, angle);
      cut.constant = (study.cut?.offset ?? 0) + offset * (study.cut?.range ?? 2.65);
      cut.coplanarPoint(cap.position);
      cap.quaternion.setFromUnitVectors(facing, cut.normal);
    } else if (clipped.size) {
      for (const mat of clipped) mat.clippingPlanes = null;
      clipped.clear();
    }
    const focus = parts.find(p => p.id === frame.selected);
    if (!section && !focus) return;
    if (isolate && focus) for (const part of focus.nodes) {
      for (let object: T.Object3D | null = part; object && object !== model; object = object.parent) {
        if (!object.visible) {
          exposed.add(object);
          object.visible = true;
        }
      }
    }
    model.traverse(node => {
      if (!(node instanceof T.Mesh || node instanceof T.Line || node instanceof T.Points)) return;
      const object = node as Solid;
      const belongs = focus?.nodes.some(parent => {
        for (let item: T.Object3D | null = object; item; item = item.parent) {
          if (item === parent) return true;
        }
        return false;
      });
      if (focus && isolate && !belongs) {
        hidden.set(node, node.layers.mask);
        node.layers.disableAll();
        return;
      }
      if (belongs && !isolate && frame.mode === "follow") {
        tinted.set(object, object.material);
        object.material = Array.isArray(object.material) ? object.material.map(highlight) : highlight(object.material);
      }
      if (section) {
        for (const mat of materials(object)) {
          if (mat.clippingPlanes !== clipping) {
            mat.clippingPlanes = clipping;
            clipped.add(mat);
          }
        }
        if (node instanceof T.Mesh && !node.userData.uncapped && materials(object).every(m => !m.transparent || m.opacity > .9)) {
          hidden.set(node, node.layers.mask);
          node.layers.enable(mask);
        }
      }
    });
  }

  const box = new T.Box3();
  const envelope = new T.Box3();
  const point = new T.Vector3();
  const eye = new T.Vector3();
  const direction = new T.Vector3();
  const right = new T.Vector3();
  const vertical = new T.Vector3();
  const axes = new T.Matrix4();
  const transform = new T.Matrix4();
  const instance = new T.Matrix4();

  // Fit in lens space. A world bounding sphere wastes most of the frame on
  // long parts such as the concentric shafts and the timing belts.
  function portrait(part: Part, aspect: number): Shot {
    if (part.isolatedShot) return part.isolatedShot;
    const { shot } = part;
    direction.set(...shot.eye).sub(eye.set(...shot.target)).normalize();
    right.crossVectors(up,direction);
    if (right.lengthSq() < 1.e-6) right.set(1,0,0);
    right.normalize();
    vertical.crossVectors(direction,right);
    axes.makeBasis(right,vertical,direction).transpose();
    box.makeEmpty();
    for (const node of part.nodes) {
      node.traverseVisible(object => {
        if (!(object instanceof T.Mesh) || object.userData.noPick || !object.layers.isEnabled(0)) return;
        const geometry = object.geometry as T.BufferGeometry;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        if (!geometry.boundingBox) return;
        transform.multiplyMatrices(axes,object.matrixWorld);
        if (object instanceof T.InstancedMesh) {
          for (let i=0; i<object.count; i++) {
            object.getMatrixAt(i,instance);
            box.union(envelope.copy(geometry.boundingBox).applyMatrix4(instance.premultiply(transform)));
          }
        } else box.union(envelope.copy(geometry.boundingBox).applyMatrix4(transform));
      });
    }
    if (box.isEmpty()) return shot;
    box.getCenter(point).applyMatrix4(axes.transpose());
    const size = box.getSize(eye);
    const lens = 61;
    const distance = size.z*.5 + Math.max(.015,size.x/aspect,size.y)*lens/21;
    eye.copy(point).addScaledVector(direction,distance);
    return { target: point.toArray(), eye: eye.toArray(), lens, aperture: .045 };
  }

  // Nonzero winding on the retained half of the mesh marks solid material.
  // The original instance buffers and transforms serve all three passes.
  function seal(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) {
    const oldLayers = camera.layers.mask;
    const oldClear = renderer.autoClear;
    const oldOverride = scene.overrideMaterial;
    renderer.autoClear = false;
    camera.layers.set(mask);
    scene.overrideMaterial = back;
    renderer.render(scene, camera);
    scene.overrideMaterial = front;
    renderer.render(scene, camera);
    scene.overrideMaterial = oldOverride;
    camera.layers.mask = oldLayers;
    capScene.environment = scene.environment;
    capScene.environmentRotation.copy(scene.environmentRotation);
    capScene.environmentIntensity = scene.environmentIntensity * .81;
    fill.position.copy(camera.position);
    renderer.render(capScene, camera);
    renderer.autoClear = oldClear;
  }
  return {
    prepare, seal, restore, identify, cut, portrait,
    dispose() {
      restore();
      for (const mat of highlights.values()) mat.dispose();
      for (const item of [cap.geometry, cap.material, front, back]) item.dispose();
    },
  };
}
