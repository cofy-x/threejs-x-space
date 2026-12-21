import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { rust, type Sky } from "./sky";

const albedo = new URL("./assets/mars-viking.jpg", import.meta.url).href;
const topography = new URL("./assets/mars-relief.jpg", import.meta.url).href;

const relief = /* glsl */ `
  uniform sampler2D uRelief;
  float elevation(float code) {
    // Reserve the top 30 codes for the Tharsis volcanoes.
    return min(code*255.,225.)*68. - 8300. + max(code*255.-225.,0.)*470.;
  }
`;

const groundVertex = /* glsl */ `
  ${relief}
  varying vec3 vRadial, vEast, vPoint;
  varying vec2 vUv;
  void main() {
    float height = elevation(textureLod(uRelief,uv,2.).b);
    vec3 p = position * (1. + height*.00000047);
    vUv = uv;
    vPoint = (modelMatrix*vec4(p,1.)).xyz;
    vRadial = mat3(modelMatrix)*normal;
    float longitude = uv.x*6.2831853;
    vEast = mat3(modelMatrix)*vec3(sin(longitude),0.,cos(longitude));
    gl_Position = projectionMatrix * viewMatrix * vec4(vPoint,1.);
  }
`;

const ground = /* glsl */ `
  ${relief}
  uniform sampler2D uViking;
  uniform vec3 uSun;
  uniform bool uDetail;
  varying vec3 vRadial, vEast, vPoint;
  varying vec2 vUv;

  // Look toward the light in the elevation grid, with a longer baseline
  // toward the terminator. A broad penumbra softens distant ridgelines.
  float sunlight(vec2 ray, float angle, float base) {
    float shadow = 0.;
    float stepSize = 1.5;
    for (int i=0; i<5; ++i) {
      float crest = elevation(textureLod(uRelief,vUv+ray*stepSize,float(i)*.45).b);
      float slope = (crest-base)/(stepSize*1280.);
      shadow = max(shadow,smoothstep(angle+.025, angle+.27,slope));
      stepSize *= 2.35;
    }
    return 1.-shadow*.86;
  }

  void main() {
    vec3 radial = normalize(vRadial);
    vec3 view = normalize(cameraPosition-vPoint);
    vec3 sun = normalize(uSun-vPoint);
    vec3 east = normalize(vEast);
    vec3 north = cross(radial,east);
    float angle = dot(sun,radial);
    float incidence = max(dot(radial,view),0.);
    vec3 map = texture2D(uRelief,vUv).rgb;
    float height = elevation(map.b);
    vec2 gradient = (map.rg*255.-128.)/120.;
    vec3 detail = texture2D(uRelief,vUv*vec2(8.,5.)+vec2(.08,.18)).rgb;
    gradient += (detail.rg-.5)*.2;
    vec3 slope = normalize(radial*sqrt(max(.08,1.-dot(gradient,gradient))) + east*gradient.x + north*gradient.y);
    float shade = 1.;
    if (uDetail && angle>-.14 && angle<.74) {
      vec2 polar = vec2(max(.15,sin(vUv.y*3.14159)),1.);
      vec2 direction = vec2(dot(sun,east),dot(sun,north));
      shade = sunlight(direction/(polar*vec2(3600.,1800.)), angle, height);
    }
    vec3 obs = texture2D(uViking,vUv).rgb;
    vec3 oxide = mix(vec3(.045,.023,.021),vec3(.52,.153,.063),smoothstep(.055,.60,obs.r));
    oxide = mix(oxide,vec3(.89,.46,.23),smoothstep(.43,.87,obs.r));
    oxide *= .81 + .28*detail.b + .18*smoothstep(-4500.,4000.,height);
    oxide *= 1.-.28*length(gradient);
    float daylight = smoothstep(-.13,.18,angle);
    float direct = max(0.,dot(slope,sun))*shade;
    vec3 radiance = oxide * (.006 + daylight*(.077+1.55*direct-.42*pow(direct,4.)));
    vec3 twilight = mix(vec3(1.,.52,.23),vec3(1.,.94,.87),smoothstep(.02,.45,angle));
    float haze = pow(1.-incidence,3.)*smoothstep(-.24,.4,angle);
    radiance = mix(radiance*twilight,vec3(.92,.36,.135),.42*haze);
    gl_FragColor = vec4(radiance,1.);
  }
`;

const dustVertex = /* glsl */ `
  varying vec3 vPoint;
  void main() {
    vPoint = (modelMatrix*vec4(position,1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPoint,1.);
  }
`;
const dust = /* glsl */ `
  varying vec3 vPoint;
  uniform vec3 uSun, uCenter;
  uniform float uRadius;
  void main() {
    vec3 ray = normalize(vPoint-cameraPosition);
    vec3 horizon = cameraPosition-uCenter;
    horizon -= ray*dot(horizon,ray);
    float h = max(0.,length(horizon)/uRadius-1.);
    float light = dot(normalize(uSun-uCenter-horizon),normalize(horizon));
    float depth = exp(-h*190.)*smoothstep(-.26,.52,light);
    gl_FragColor = vec4(vec3(.67,.217,.062)*depth,1.);
  }
`;

export function Nyx({ sky }: { sky: Sky }) {
  const { viking, terrain } = useTexture({ viking: albedo, terrain: topography });
  const surface = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uViking: { value: viking },
      uRelief: { value: terrain },
      uSun: { value: sky.solar },
      uCenter: { value: rust.position },
      uRadius: { value: rust.radius },
      uDetail: { value: true },
    }),
    [viking, terrain, sky],
  );
  useEffect(() => {
    viking.colorSpace = THREE.SRGBColorSpace;
    for (const map of [viking, terrain]) {
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.MirroredRepeatWrapping;
      map.anisotropy = 4;
      map.needsUpdate = true;
    }
  }, [viking, terrain]);
  useFrame(({ camera }) => {
    // Aim Valles Marineris into the guided pass. Only the surface rotates.
    surface.current?.rotation.set(0, 1.12 + sky.rotation + sky.time * 0.003, 0.43, "ZYX");
    uniforms.uDetail.value = sky.detail && camera.position.distanceToSquared(rust.position) < 23;
  });
  return (
    <group position={rust.position}>
      <mesh ref={surface}>
        <sphereGeometry args={[rust.radius, 224, 128]} />
        <shaderMaterial vertexShader={groundVertex} fragmentShader={ground} uniforms={uniforms} />
      </mesh>
      <mesh>
        <sphereGeometry args={[rust.radius * 1.031, 112, 80]} />
        <shaderMaterial
          vertexShader={dustVertex}
          fragmentShader={dust}
          uniforms={uniforms}
          transparent
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
