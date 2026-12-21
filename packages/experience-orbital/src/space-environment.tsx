import { useFrame } from "@react-three/fiber";
import type { Sky } from "./sky";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BODIES } from "./space-config";

const NEBULA_VERTEX_SHADER = `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const NEBULA_FRAGMENT_SHADER = `
  uniform float uTime;
  varying vec3 vDirection;

  float hash(vec3 point) {
    return fract(sin(dot(point, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }

  float noise3(vec3 point) {
    vec3 cell = floor(point);
    vec3 local = fract(point);
    local = local * local * (3.0 - 2.0 * local);
    return mix(
      mix(mix(hash(cell), hash(cell + vec3(1.0, 0.0, 0.0)), local.x),
          mix(hash(cell + vec3(0.0, 1.0, 0.0)), hash(cell + vec3(1.0, 1.0, 0.0)), local.x), local.y),
      mix(mix(hash(cell + vec3(0.0, 0.0, 1.0)), hash(cell + vec3(1.0, 0.0, 1.0)), local.x),
          mix(hash(cell + vec3(0.0, 1.0, 1.0)), hash(cell + vec3(1.0, 1.0, 1.0)), local.x), local.y),
      local.z
    );
  }

  void main() {
    vec3 direction = normalize(vDirection);
    vec3 galacticNormal = normalize(vec3(0.58, -0.81, 0.08));
    float latitude = abs(dot(direction, galacticNormal));
    float band = exp(-pow(latitude * 5.8, 1.5));
    float broadDust = noise3(direction * 7.0 + vec3(uTime * 0.003));
    float fineDust = noise3(direction * 23.0 - vec3(uTime * 0.0015)) * 0.65 + noise3(direction * 71.0) * 0.35;
    float structure = smoothstep(0.22, 0.94, broadDust * 0.68 + fineDust * 0.32);
    float core = pow(max(0.0, dot(direction, normalize(vec3(-0.52, 0.08, 0.85)))), 5.0);
    float darkLane = exp(-pow(latitude * 14.0, 2.0)) * smoothstep(0.42, 0.78, fineDust);
    vec3 midnight = vec3(0.00075, 0.001, 0.0024);
    vec3 coolDust = vec3(0.018, 0.027, 0.039);
    vec3 warmCore = vec3(0.036, 0.031, 0.026);
    vec3 color = midnight;
    color += mix(coolDust, warmCore, core) * band * (0.06 + structure * structure * .76);
    color *= 1.0 - darkLane * 0.62;
    color += warmCore * core * band * 0.3;
    gl_FragColor = vec4(color, 1.0);
  }
`;

function Nebula({ sky }: { sky: Sky }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useFrame(() => {
    uniforms.uTime.value = sky.time * 0.1;
  });
  return (
    <mesh scale={118}>
      <sphereGeometry args={[1, 48, 48]} />
      <shaderMaterial
        vertexShader={NEBULA_VERTEX_SHADER}
        fragmentShader={NEBULA_FRAGMENT_SHADER}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

function ParallaxStars({ sky }: { sky: Sky }) {
  const geometry = useMemo(() => {
    const count = 18500;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const color = new THREE.Color();
    let seed = 73819;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let index = 0; index < count; index += 1) {
      const theta = random() * Math.PI * 2;
      const vertical = index % 4 ? random() * 2 - 1 : Math.sin(theta * 2) * 0.51 + (random() - 0.5) * 0.18;
      const radial = Math.sqrt(1 - vertical * vertical);
      const radius = 38 + random() * 55;
      positions.set(
        [Math.cos(theta) * radial * radius, vertical * radius, Math.sin(theta) * radial * radius],
        index * 3,
      );
      color.set(index % 13 === 0 ? "#d7b78d" : index % 7 === 0 ? "#b3c5dd" : "#a7b3bd");
      color.multiplyScalar(0.06 + Math.pow(random(), 5) * 1.65);
      colors.set([color.r, color.g, color.b], index * 3);
    }
    const result = new THREE.BufferGeometry();
    result.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    result.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return result;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const uniforms = useMemo(() => ({ level: { value: 1 } }), []);
  useFrame(() => {
    uniforms.level.value = sky.stars;
  });
  return (
    <points geometry={geometry}>
      <shaderMaterial
        uniforms={uniforms}
        vertexColors
        transparent
        depthWrite={false}
        toneMapped={false}
        vertexShader={`
          varying vec3 vColor;
          void main() {
            vColor = color;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(1.35 + color.g * 2.8 + 15. / -mv.z, 1., 5.);
          }
        `}
        fragmentShader={`
          uniform float level;
          varying vec3 vColor;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = 1.0 - smoothstep(0.12, 0.5, d);
            gl_FragColor = vec4(vColor * level, exp(-d*d*25.)*.86*a);
          }
        `}
      />
    </points>
  );
}

function AsteroidBelt({ sky }: { sky: Sky }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const group = useRef<THREE.Group>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const asteroids = useMemo(
    () =>
      Array.from({ length: 240 }, (_, index) => {
        const seed = Math.sin(index * 127.13) * 43758.5453;
        const random = seed - Math.floor(seed);
        const angle = (index / 240) * Math.PI * 2 + random * 0.06;
        const radiusOffset = (random - 0.5) * 3.4;
        return {
          position: new THREE.Vector3(
            Math.cos(angle) * (6.4 + radiusOffset),
            (Math.sin(index * 9.7) + random - 0.5) * 0.28,
            Math.sin(angle) * (4.2 + radiusOffset * 0.8),
          ),
          rotation: new THREE.Euler(index * 0.71, index * 1.13, index * 0.37),
          scale: 0.002 + random ** 3 * 0.017,
        };
      }),
    [],
  );

  useEffect(() => {
    if (!mesh.current) return;
    asteroids.forEach((asteroid, index) => {
      dummy.position.copy(asteroid.position);
      dummy.rotation.copy(asteroid.rotation);
      dummy.scale.set(asteroid.scale * 1.7, asteroid.scale, asteroid.scale * 1.15);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [asteroids, dummy]);

  useFrame(() => {
    if (group.current) group.current.rotation.y = 0.18 + sky.time * 0.002;
  });

  return (
    <group ref={group} position={BODIES[0].position} rotation={[0.32, 0.18, -0.24]}>
      <instancedMesh ref={mesh} args={[undefined, undefined, asteroids.length]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#7e756b" roughness={0.95} metalness={0.05} />
      </instancedMesh>
    </group>
  );
}

export function SpaceEnvironment({ sky }: { sky: Sky }) {
  const moon = useRef<THREE.Mesh>(null);
  useFrame(() => moon.current?.position.copy(sky.moon));
  return (
    <>
      <color attach="background" args={["#020306"]} />
      <Nebula sky={sky} />
      <ParallaxStars sky={sky} />
      <AsteroidBelt sky={sky} />
      <mesh ref={moon}>
        <icosahedronGeometry args={[0.092, 4]} />
        <meshStandardMaterial color="#8f8880" flatShading roughness={0.93} />
      </mesh>
      <hemisphereLight args={["#c1d7ff", "#141823", 0.075]} />
    </>
  );
}
