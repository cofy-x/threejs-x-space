import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const PROBE_URL = new URL("./assets/astra-probe.glb", import.meta.url).href;

// The presentation clock and normalized actuator positions belong to the
// director. The same pose can be restored while paused or scrubbing replay.
export interface ProbeRig {
  time: number;
  sunlight: number;
  thrust: number;
  deployment: number;
  science: number;
  transmission: number;
  target?: THREE.Vector3; // Unit direction in the probe's local frame.
}

function outfit(scene: THREE.Group) {
  const model = scene.clone(true);
  const materials = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  function own(source: THREE.Material) {
    if (!(source instanceof THREE.MeshStandardMaterial)) return source;
    let material = materials.get(source);
    if (!material) {
      material = source.clone();
      materials.set(source, material);
    }
    return material;
  }

  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = object.receiveShadow = true;
    object.material = Array.isArray(object.material) ? object.material.map(own) : own(object.material);
  });

  function joint(name: string, part: string) {
    const node = model.getObjectByName(name);
    node?.traverse((object) => {
      if (object instanceof THREE.Mesh) object.userData.part = part;
    });
    return node;
  }

  const wings = [-1, 1].map(side => {
    const id = side < 0 ? "Port" : "Starboard";
    return { side, root: joint(id, "Arrays"), tip: joint(id + "Tip", "Arrays") };
  });
  const antenna = joint("Dish", "Antenna");
  const camera = joint("CameraHead", "Optics");
  joint("Propulsion", "Engine");
  return { model, wings, antenna, camera, materials: Array.from(materials.values()) };
}

const PLUME_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vView = -viewPosition.xyz;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const PLUME_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float falloff = (1.0 - smoothstep(0.0, 1.0, vUv.y)) * abs(dot(normalize(vNormal), normalize(vView)));
    gl_FragColor = vec4(mix(vec3(0.03, 0.24, 1.), vec3(0.6, 1.1, 1.6), falloff), falloff * .7);
    #include <colorspace_fragment>
  }
`;

export function Spacecraft({ rig }: { rig: ProbeRig }) {
  const { scene } = useGLTF(PROBE_URL);
  const gl = useThree(state => state.gl);
  const { model, wings, antenna, camera, materials } = useMemo(() => outfit(scene), [scene]);
  const exhaust = useRef<THREE.Group>(null);

  useEffect(() => {
    // Only the probe sees this reflection map. Its brightness follows the
    // eclipse factor so the key light disappears even in polished surfaces.
    const room = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(gl);
    const target = generator.fromScene(room, 0.04);
    room.dispose();
    generator.dispose();
    for (const material of materials) {
      material.envMap = target.texture;
      material.needsUpdate = true;
    }
    return () => {
      for (const material of materials) {
        material.envMap = null;
        material.dispose();
      }
      target.dispose();
    };
  }, [gl, materials]);

  useFrame(() => {
    const { time, deployment, thrust, science, transmission, sunlight, target } = rig;
    const { smoothstep } = THREE.MathUtils;
    for (const { root, tip, side } of wings) {
      // Paired Z hinges fold the leaves back to back. Tracking on the X
      // spindle begins only once the inboard hinge has cleared the bus.
      if (root) root.rotation.set(
        (0.22 + Math.sin(time * 0.13) * 0.14) * smoothstep(deployment, 0.6, 1),
        0,
        side * 1.52 * (1 - smoothstep(deployment, 0, 0.65)),
      );
      if (tip) tip.rotation.z = -side * 3.1 * (1 - smoothstep(deployment, 0.32, 1));
    }
    if (antenna) antenna.rotation.y = 1.09 + 0.125 * Math.sin(time * 0.24) - transmission * 1.45;
    if (camera) {
      // The narrow-angle imager has hard stops at the edge of the yoke.
      camera.rotation.y = (target?.x ?? Math.sin(time * 0.54)) * 0.72 * science;
      camera.rotation.x = -(target?.y ?? 0.45) * 0.48 * science;
    }
    for (const material of materials) {
      material.envMapIntensity = 0.006 + 0.27 * sunlight;
      switch (material.name) {
        case "Astra_Ion": material.emissiveIntensity = 0.035 + 4 * thrust; break;
        case "Astra_Imager": material.emissiveIntensity = 0.12 + 2.8 * science; break;
        case "Astra_Signal": material.emissiveIntensity = 0.06 + transmission * (1.7 + 1.45 * Math.sin(time * 8)); break;
      }
    }
    if (exhaust.current) {
      exhaust.current.visible = thrust > 0.01;
      exhaust.current.scale.set(1, 1, thrust * (1 + 0.035 * Math.sin(18 * time)));
    }
  });

  return (
    <>
      <primitive object={model} dispose={null} />
      <group ref={exhaust} position={[0, 0, -1.18]}>
        <mesh position={[0, 0, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.132, 0.43, 24, 1, true]} />
          <shaderMaterial
            vertexShader={PLUME_VERTEX}
            fragmentShader={PLUME_FRAGMENT}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </>
  );
}
