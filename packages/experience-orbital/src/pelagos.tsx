import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Sky } from "./sky";
import { BODIES } from "./space-config";

const world = BODIES[2];
const orientation = new THREE.Quaternion().setFromEuler(new THREE.Euler(.48, .51, -.68));
const polarAxis = new THREE.Vector3(0, 1, 0);
const maps = {
  day: new URL("./assets/earth-blue-marble.png", import.meta.url).href,
  cloud: new URL("./assets/earth-clouds.jpg", import.meta.url).href,
  night: new URL("./assets/earth-night-lights.jpg", import.meta.url).href,
};
const fineMaps = {
  ...maps,
  day: new URL("./assets/earth-surface.webp", import.meta.url).href,
  night: new URL("./assets/earth-cities.webp", import.meta.url).href,
};

const vertex = /* glsl */ `
  varying vec2 coord;
  varying vec3 point, outward, east;
  void main() {
    coord = uv;
    point = (modelMatrix * vec4(position, 1.)).xyz;
    outward = mat3(modelMatrix) * normal;
    east = mat3(modelMatrix) * vec3(normal.z, 0., -normal.x);
    gl_Position = projectionMatrix * viewMatrix * vec4(point, 1.);
  }
`;

const optics = /* glsl */ `
  uniform sampler2D dayMap, cloudMap, nightMap;
  uniform vec3 solar, moon, center;
  uniform float time, radius, sunSize;
  uniform bool highDetail, showClouds;
  varying vec2 coord;
  varying vec3 point, outward, east;

  // Advance along local longitude and latitude towards the star. Longitude
  // converges at the poles, so account for the shrinking parallel.
  vec2 drift(vec3 light) {
    vec3 tangent = east / max(length(east), .0001);
    return vec2(dot(tangent, light) / max(length(east), .12),
                dot(cross(outward, tangent), light) * 2.) * .159155;
  }
  // Twist a patch of the weather mosaic into a southern cyclone. Work in
  // angular distance so both sides of the 180 degree meridian agree.
  float weather(vec2 uvCloud) {
    vec2 pos = uvCloud + vec2(time * .00042, 0.);
    vec2 metric = vec2(5.54, 3.14159);
    vec2 offset = vec2(fract(pos.x + .496) - .5, pos.y - .331) * metric;
    float r = length(offset);
    if (r > .115) return texture2D(cloudMap, pos).r;
    float core = 1. - smoothstep(0., .115, r);
    float billow = texture2D(cloudMap, pos * 9.).r;
    float angle = core * core * (3.3 + .13 * sin(time * .17) + .93 * billow);
    float c = cos(angle), s = sin(angle);
    vec2 swirl = mat2(c, s, -s, c) * offset;
    vec2 sampleAt = pos + (swirl - offset) / metric;
    float storm = texture2D(cloudMap, sampleAt).r;
    float bands = texture2D(cloudMap, sampleAt * 3. + vec2(.5, .28)).r;
    float eyeWall = (.72 + .32 * billow) * exp(-abs(r - .012) * 81.);
    return (storm + core * bands * .85 + eyeWall) * smoothstep(.003, .008 + .005 * billow, r);
  }
  float eclipse(vec3 light) {
    vec3 gap = moon - point;
    float t = dot(gap, light);
    float penumbra = .005 + max(.0, t) * sunSize / length(solar - point);
    float distanceToAxis = length(gap - t * light);
    float coverage = min(1., .092 * .092 / (penumbra * penumbra));
    float shadow = 1. - smoothstep(.092 - penumbra, .092 + penumbra, distanceToAxis);
    return t <= 0. ? 1. : 1. - coverage * shadow;
  }
  // Short wavelengths are preferentially lost along slant paths at dusk.
  vec3 transmission(float mu) {
    return mix(vec3(.99, .285, .065), vec3(1., .973, .94), smoothstep(-.055, .24, mu));
  }
  vec3 air(float mu, float facing, float forwardScatter) {
    float column = exp(-5.3 * facing);
    float daylight = smoothstep(-.155, .24, mu);
    float aureole = exp(-abs(mu) * 9.) * forwardScatter;
    vec3 blue = vec3(.018, .156, .53) * (.03 + daylight);
    vec3 sunset = vec3(2.6, .83, .21) * aureole * exp(-7. * facing);
    return blue * column + sunset;
  }
`;

const surface = optics + /* glsl */ `
  void main() {
    vec3 n = normalize(outward);
    vec3 sun = normalize(solar - point);
    vec3 eye = normalize(cameraPosition - point);
    float mu = dot(n, sun);
    float facing = max(dot(eye, n), 0.);
    float daylight = smoothstep(-.125, .13, mu) * eclipse(sun);
    vec3 ground = texture2D(dayMap, coord).rgb;
    float water = smoothstep(.003, .019, ground.b - max(ground.r, ground.g));
    water *= 1. - smoothstep(.048, .22, ground.g);
    float ice = smoothstep(.47, .91, min(min(ground.r, ground.g), ground.b));
    float sand = smoothstep(.08, .35, ground.r - ground.b);
    vec3 albedo = mix(ground * vec3(.81, .84, .83),
                       vec3(.0023, .034, .115) + ground * vec3(.2, .81, .63), water);
    float shadow = 0.;
    if (showClouds) {
      vec2 projected = coord + drift(sun) * .0036 / max(.14, mu);
      shadow = min(weather(projected), 1.);
    }
    // Fine wavelets break the solar reflection into facets. Use the
    // undisturbed geodetic normal for day/night and cloud projection.
    vec2 waves = vec2(texture2D(cloudMap, coord * 17.).r, texture2D(cloudMap, coord * 35.).r) - .33;
    vec3 facet = normalize(n + (east * waves.x + cross(n, east) * waves.y) * (.036 + water * .041));
    float roughness = mix(.77 + .16 * sand - .33 * ice, .18 + .063 * waves.x, water);
    float specular = pow(max(0., dot(facet, normalize(eye + sun))), 11. / (roughness * roughness));
    float reflection = .014 + ice * .31 + water * (.86 + 2.2 * pow(1. - facing, 3.));
    float direct = (.19 + 1.32 * max(.0, dot(facet, sun))) * daylight * (1. - .73 * shadow);
    vec3 color = (albedo * direct + reflection * specular * daylight * (1. - shadow)) * transmission(mu);
    color += albedo * vec3(.002, .004, .008);
    vec3 cities = texture2D(nightMap, coord).rgb;
    float lights = smoothstep(.035, .81, cities.r) * (1. - smoothstep(-.21, .03, mu));
    color += vec3(.71, .316, .084) * lights * (.62 + waves.y);
    color += air(mu, facing, pow(max(dot(-eye, sun), 0.), 18.));
    gl_FragColor = vec4(color, 1.);
  }
`;

const clouds = optics + /* glsl */ `
  void main() {
    vec3 n = normalize(outward);
    vec3 sun = normalize(solar - point);
    vec3 eye = normalize(cameraPosition - point);
    float mu = dot(n, sun);
    float facing = max(dot(eye, n), 0.);
    float density = weather(coord);
    float relief = weather(coord + drift(sun) * .004);
    float micro = texture2D(cloudMap, coord * vec2(11., 7.) + time * .0009).r;
    density *= .73 + .82 * micro;
    if (highDetail) {
      float wisps = texture2D(cloudMap, coord * vec2(31., 27.) + micro * .003).r;
      density += (wisps - .3) * min(.34, density);
    }
    float opacity = smoothstep(.052, .93, density + density * .32 * (1. - facing));
    float light = smoothstep(-.15, .16, mu) * eclipse(sun);
    float slope = clamp(.95 + 1.55 * (density - relief), .38, 1.35);
    vec3 color = transmission(mu + .03) * light * (.33 + 1.25 * max(mu, 0.)) * slope;
    color += vec3(.003, .006, .013) * (.3 + density);
    color += air(mu, facing, pow(max(dot(-eye, sun), 0.), 18.));
    gl_FragColor = vec4(color, opacity);
  }
`;

const limb = optics + /* glsl */ `
  void main() {
    // The solid surface occludes the back shell. Calculate optical depth from
    // the *tangent* altitude of each remaining ray, also for cameras in orbit.
    vec3 ray = normalize(point - cameraPosition);
    vec3 local = point - center;
    vec3 tangent = local - ray * dot(local, ray);
    float h = max(0., length(tangent) / radius - 1.);
    vec3 sun = normalize(solar - center - tangent);
    float mu = dot(normalize(tangent), sun);
    float phase = pow(max(0., dot(ray, sun)), 17.);
    float light = .01 + smoothstep(-.34, .18, mu);
    float opticalDepth = exp(-h * 310.);
    float mie = exp(-abs(mu) * 7.) * phase;
    vec3 upper = vec3(.018, .233, 1.12) * light * opticalDepth;
    vec3 lower = vec3(1., .43, .111) * mie * 5.2 * exp(-h * 659.);
    vec3 haze = vec3(.05, .18, .46) * exp(-h * 138.) * light;
    gl_FragColor = vec4((upper + lower + haze) * (1. - smoothstep(.016, .024, h)), 1.);
  }
`;

// A pair of folded ribbons above the polar caps, with vertical structure
// visible edge-on. Depth testing hides the far side behind the planet.
const curtainVertex = /* glsl */ `
  uniform float radius, time;
  uniform vec3 solar;
  varying vec2 ribbon;
  varying float dark;
  void main() {
    float a = uv.x * 6.283185;
    float phase = time * .069;
    float lat = 1.19 + sin(a * 6. + phase) * .029 + .009 * sin(a * 17. - phase)
      + .002 * cos(a * 48. + phase * 3. + sin(13. * a));
    vec3 normalAt = vec3(cos(a) * cos(lat), sin(lat), sin(a) * cos(lat));
    vec3 pos = normalAt * radius * (1.014 + uv.y * .045);
    vec4 p = modelMatrix * vec4(pos, 1.);
    vec3 n = normalize(mat3(modelMatrix) * normalAt);
    dark = 1. - smoothstep(-.6, -.04, dot(n, normalize(solar - p.xyz)));
    ribbon = vec2(a, uv.y);
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;
const curtainFragment = /* glsl */ `
  uniform float time;
  varying vec2 ribbon;
  varying float dark;
  void main() {
    float a = ribbon.x + time * .004;
    float h = ribbon.y;
    float flux = .31 + .14 * sin(a * 5.) + .11 * sin(a * 13.) + .06 * sin(a * 159.);
    float height = smoothstep(.0, .24, h) * pow(1. - h, 3.);
    gl_FragColor = vec4(mix(vec3(.026,.19,.091), vec3(.008,.11,.18), h), flux * height * dark);
  }
`;

export function Pelagos({ sky }: { sky: Sky }) {
  const globe = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Mesh>(null);
  const gl = useThree((state) => state.gl);
  // Select a single tier per mount. Rotating a phone or adapting DPR in
  // flight should never suspend the scene to load another set of textures.
  const [atlas] = useState(() => {
    const { clientWidth, clientHeight } = gl.domElement;
    return Math.min(clientWidth, clientHeight) >= 540 && gl.capabilities.maxTextureSize >= 4096 ? fineMaps : maps;
  });
  const { day, cloud, night } = useTexture(atlas);
  useLayoutEffect(() => {
    day.colorSpace = night.colorSpace = THREE.SRGBColorSpace;
    cloud.wrapT = THREE.MirroredRepeatWrapping;
    for (const map of [day, cloud, night]) {
      map.wrapS = THREE.RepeatWrapping;
      map.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
      map.needsUpdate = true;
    }
  }, [day, cloud, night, gl]);
  const uniforms = useMemo(() => ({
    dayMap: { value: day }, cloudMap: { value: cloud }, nightMap: { value: night },
    center: { value: world.position }, radius: { value: world.radius },
    time: { value: 0 }, solar: { value: sky.solar }, moon: { value: sky.moon }, sunSize: { value: 1.3 },
    highDetail: { value: true }, showClouds: { value: true },
  }), [cloud, day, night, sky]);
  useFrame(() => {
    uniforms.time.value = sky.time;
    uniforms.sunSize.value = BODIES[0].radius * sky.sunScale;
    uniforms.highDetail.value = sky.detail;
    uniforms.showClouds.value = sky.clouds;
    // Rotate about the geographical poles of the tilted globe.
    globe.current?.quaternion.setFromAxisAngle(polarAxis, sky.rotation + sky.time * .006).premultiply(orientation);
    if (shell.current) shell.current.visible = sky.clouds;
  });

  return (
    <group position={world.position} ref={globe}>
      <mesh>
        <sphereGeometry args={[world.radius, 192, 128]} />
        <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={surface} />
      </mesh>
      <mesh ref={shell}>
        <sphereGeometry args={[world.radius * 1.0036, 192, 128]} />
        <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={clouds} transparent depthWrite={false} />
      </mesh>
      <mesh renderOrder={1}>
        <sphereGeometry args={[world.radius * 1.025, 128, 80]} />
        <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={limb}
          side={THREE.BackSide} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {[0, Math.PI].map((tilt) => (
        <mesh key={tilt} rotation-x={tilt} renderOrder={2} frustumCulled={false}>
          <planeGeometry args={[1, 1, 1024, 1]} />
          <shaderMaterial uniforms={uniforms} vertexShader={curtainVertex} fragmentShader={curtainFragment}
            side={THREE.DoubleSide} transparent forceSinglePass depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </group>
  );
}
