import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { sun, type Sky } from "./sky";

const hmi = new URL("./assets/sun-sdo-surface.jpg", import.meta.url).href;
const aia = new URL("./assets/sun-aia-304.jpg", import.meta.url).href;

const sphereVertex = /* glsl */ `
  varying vec3 vNormalWorld, vPoint;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vPoint = (modelMatrix * vec4(position, 1.)).xyz;
    vNormalWorld = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPoint, 1.);
  }
`;

const photosphere = /* glsl */ `
  uniform sampler2D uHmi, uAia;
  uniform float uTime, uActivity;
  uniform bool uDetail;
  varying vec3 vNormalWorld, vPoint;
  varying vec2 vUv;

  // The narrow-band emission field advects the two scales of visible granulation.
  void main() {
    float facing = max(0., dot(normalize(vNormalWorld), normalize(cameraPosition - vPoint)));
    float t = uTime * .027;
    vec2 p = vUv * vec2(4., 2.);
    vec2 flow = vec2(sin(p.y*8. + t), cos(p.x*6.283 - t));
    vec2 eddy = vec2(texture2D(uAia, p + flow*.032).r,
                     texture2D(uAia, p.yx*1.5 - flow.yx*.05).r) - .405;
    vec2 warped = p + .024 * flow + .058 * eddy;
    float network = texture2D(uAia, warped.yx + vec2(.2, .1)).r;
    float cells = texture2D(uAia, warped * 2.5 - flow*.02).r;
    float fine = uDetail ? texture2D(uAia, warped * 6.5 + t*.12).r : cells;
    float granules = clamp((cells*.66 + fine*.34 - .25) * 3., 0., 1.);
    float bright = smoothstep(.42, .77, network*.77 + cells*.23);
    vec3 hmi = texture2D(uHmi, p*.5 + .18*eddy + flow*.015).rgb;
    float pore = texture2D(uHmi, warped*.5 + vec2(.11, .35)).r;
    float spots = smoothstep(.08, .89, min(hmi.r, pore));
    float dark = 1. - smoothstep(.15, .98, pore);
    float penumbra = smoothstep(.12, .62, pore) * dark;
    vec3 visible = mix(vec3(1.5,.45,.098), vec3(4.2,2.35,.78), granules);
    vec3 activity = mix(vec3(.39,.057,.007), vec3(3.24,.96,.06), granules);
    activity *= mix(.29, 1.28, smoothstep(.17, .59, network));
    vec3 color = mix(visible, activity, uActivity);
    color += vec3(6.,2.65,.5) * (bright*bright + .45*penumbra) * (.16+.84*uActivity);
    color *= mix(.017, 1., spots) * (.38+.62*pow(facing, .52));
    color += vec3(1.7,.24,.019) * exp(-facing*18.) * (.42+network);
    gl_FragColor = vec4(color, 1.);
  }
`;

// Integrate apparent altitude at the ray's closest approach. The back faces
// handle camera positions inside the corona, and depth hides the far limb.
const corona = /* glsl */ `
  uniform sampler2D uAia;
  uniform vec3 uCenter;
  uniform float uRadius, uTime, uActivity;
  varying vec3 vPoint;
  void main() {
    vec3 view = normalize(vPoint - cameraPosition);
    vec3 p = (cameraPosition - uCenter) / uRadius;
    float along = max(0., -dot(view, p));
    vec3 limb = p + view * along;
    float h = max(0., length(limb) - 1.);
    vec3 n = normalize(limb);
    float t = uTime * .002;
    vec2 field = n.xy + n.z * vec2(.65,-.4);
    float lanes = texture2D(uAia, field*.37 + t).r;
    float filaments = texture2D(uAia, field*1.6 - vec2(t,.11*h)).r;
    float stream = smoothstep(.32,.68,lanes*.57+filaments*.43);
    float spicules = exp(-h * (88.-52.*stream));
    vec3 light = vec3(1.93,.29,.017) * spicules * (.23 + stream * 1.8);
    light += vec3(.45,.082,.014) * exp(-h*10.) * (.5+stream);
    light += vec3(.052,.014,.005) * exp(-h*3.) * (.38+stream);
    light *= 1. - smoothstep(.6, .94, h);
    gl_FragColor = vec4(light * (.4+.6*uActivity), 1.);
  }
`;

const arcVertex = /* glsl */ `
  attribute vec3 aTangent;
  attribute vec2 aSeed;
  uniform float uTime;
  varying vec2 vUv, vSeed;
  void main() {
    vUv = uv;
    vSeed = aSeed;
    float phase = uv.x*14. + aSeed.x*28. - uTime*.48;
    vec3 p = position * (1.+(.003*sin(phase)+.0015*cos(phase*3.))*sin(uv.x*3.14159));
    vec4 eye = modelViewMatrix * vec4(p, 1.);
    vec3 dir = mat3(modelViewMatrix) * aTangent;
    vec3 side = normalize(cross(dir, eye.xyz));
    eye.xyz += side * uv.y * aSeed.y * length(modelMatrix[0].xyz);
    gl_Position = projectionMatrix * eye;
  }
`;

const arcFragment = /* glsl */ `
  uniform sampler2D uAia;
  uniform float uActivity, uTime;
  varying vec2 vUv, vSeed;
  void main() {
    float slide = vUv.x - uTime*.032;
    float turbulence = texture2D(uAia, vec2(slide*.52,vUv.y*.037) + vSeed.x).r;
    float core = exp(-abs(vUv.y)*8.) + .3*pow(max(0.,1.-abs(vUv.y)),1.7);
    float rays = .58 + .42*sin(slide*23. + vSeed.x*17.);
    float light = rays * core * smoothstep(.27, .63, turbulence);
    gl_FragColor = vec4(vec3(1.93,.32,.032)*light*(.14+.86*uActivity), 1.);
  }
`;

// Each magnetic arcade joins two regions on the sphere. A single indexed
// draw holds all the twisted, branching ribbons, including the faint strands.
function buildArcades() {
  const points: number[] = [],
    tangents: number[] = [],
    uv: number[] = [],
    seeds: number[] = [],
    indices: number[] = [];
  const axis = new THREE.Vector3(0, 1, 0);
  const regions: [number, number, number, number, number][] = [
    [0.92, -0.27, -0.3, 0.245, -0.66],
    [0.965, 0.065, 0.31, 0.135, 1.35],
    [0.42, -0.3, 0.87, 0.15, -0.16],
    [-0.84, -0.4, 0.34, 0.27, 0.7],
    [-0.5, 0.5, 0.7, 0.09, 1.05],
    [0.72, 0.45, -0.42, 0.11, 0.23],
    [-0.25, -0.49, -0.83, 0.15, -0.68],
    [0.58, -0.62, -0.58, 0.09, -0.72],
    [-0.47, 0.33, -0.8, 0.19, 0.82],
    [-0.3, -0.92, 0.28, 0.12, 0.09],
    [0.04, 0.83, 0.55, 0.13, 0.6],
    [0.17, 0.45, 0.88, 0.07, -0.14],
    [-0.77, 0.21, -0.38, 0.09, -0.37],
  ];
  const steps = 60;
  for (const [x, y, z, height, tilt] of regions) {
    const normal = new THREE.Vector3(x, y, z).normalize();
    const east = axis.clone().cross(normal).normalize().applyAxisAngle(normal, tilt);
    const north = normal.clone().cross(east);
    for (let i = 0; i < 18; i++) {
      const seed = (i * 0.61803) % 1;
      const reach = height * (0.62 + 0.37 * Math.sin(i * 2.51 + 0.2) ** 2);
      const angle = (i - 9) * 0.044;
      const along = (t: number) => {
        const a = Math.PI * t;
        const bow = Math.sin(a);
        return normal
          .clone()
          .addScaledVector(
            east,
            reach *
              ((0.93 + 0.14 * seed) * Math.cos(a) +
                (0.13 + angle * 0.42) * bow +
                0.055 * Math.sin(a * 3 - angle)),
          )
          .addScaledVector(
            north,
            height * (angle * (0.48 + 0.54 * bow) + 0.05 * Math.sin(4 * a + i * 0.32) * bow),
          )
          .normalize()
          .multiplyScalar(0.996 + reach * bow * (1 + 0.038 * Math.sin(5 * a + seed * 2)));
      };
      for (let j = 0; j <= steps; j++) {
        const t = j / steps;
        const p = along(t);
        const tangent = along(t + 0.002)
          .sub(along(t - 0.002))
          .normalize();
        const index = points.length / 3;
        for (const s of [-1, 1]) {
          points.push(p.x, p.y, p.z);
          tangents.push(tangent.x, tangent.y, tangent.z);
          uv.push(t, s);
          seeds.push(seed, 0.006 + 0.024 * seed);
        }
        if (j) indices.push(index - 2, index - 1, index, index, index - 1, index + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute("aTangent", new THREE.Float32BufferAttribute(tangents, 3));
  geometry.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 2));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}

export function Helios({ sky }: { sky: Sky }) {
  const { spots, plasma } = useTexture({ spots: hmi, plasma: aia });
  const star = useRef<THREE.Group>(null);
  const arcades = useRef<THREE.Mesh>(null);
  const geometry = useMemo(buildArcades, []);
  const uniforms = useMemo(
    () => ({
      uHmi: { value: spots },
      uAia: { value: plasma },
      uTime: { value: 0 },
      uActivity: { value: 1 },
      uDetail: { value: true },
      uCenter: { value: sky.solar },
      uRadius: { value: sun.radius as number },
    }),
    [spots, plasma, sky],
  );

  useEffect(() => {
    for (const map of [spots, plasma]) {
      map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
      map.needsUpdate = true;
    }
    return () => geometry.dispose();
  }, [geometry, plasma, spots]);

  useFrame(({ camera }) => {
    const radius = sun.radius * sky.sunScale;
    uniforms.uTime.value = sky.time;
    uniforms.uActivity.value = sky.activity ? 1 : 0;
    uniforms.uRadius.value = radius;
    uniforms.uDetail.value = sky.detail;
    if (star.current) {
      star.current.scale.setScalar(radius);
      star.current.rotation.y = sky.rotation + sky.time * 0.004;
      star.current.position.copy(sky.solar);
    }
    if (arcades.current)
      arcades.current.visible = camera.position.distanceToSquared(sky.solar) < (radius * 14) ** 2;
  });

  return (
    <group ref={star} position={sky.solar}>
      <mesh>
        <sphereGeometry args={[1, 128, 80]} />
        <shaderMaterial vertexShader={sphereVertex} fragmentShader={photosphere} uniforms={uniforms} />
      </mesh>
      <mesh ref={arcades} geometry={geometry}>
        <shaderMaterial
          vertexShader={arcVertex}
          fragmentShader={arcFragment}
          uniforms={uniforms}
          side={THREE.DoubleSide}
          forceSinglePass
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[2, 64, 40]} />
        <shaderMaterial
          vertexShader={sphereVertex}
          fragmentShader={corona}
          uniforms={uniforms}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}
