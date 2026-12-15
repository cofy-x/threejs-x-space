import * as T from "three";
import type { Frame, Quality } from "../../contract";
import { stream, tau } from "./motion";

const shade = /* glsl */`
  uniform float phase, outer;
  #include <clipping_planes_pars_fragment>
  vec4 light(float t, float strength) {
    float fade = smoothstep(.015,.146,t)*(1.-smoothstep(.792,1.,t));
    float glow = mix(0.,smoothstep(.455,.598,t),1.-outer);
    vec3 tint = mix(vec3(.196,.535,.813),vec3(1.,.387,.087),glow);
    return vec4(tint, fade*strength);
  }
`;

function ribbons(bypass: boolean, quality: Quality) {
  const geometry = new T.BufferGeometry();
  const n = quality === "performance" ? 12 : 22;
  const steps = 174;
  const positions = [], tangents = [], phases = [], widths = [], indices = [];
  const strands = Array.from({ length: n }, (_, i) => ({
    angle: (i + .246) * tau / n,
    seed: i * .61803398875,
    layer: Math.cos(i * 2.42),
  }));
  for (const { angle, seed, layer } of strands) {
    const path = Array.from({ length: steps + 1 }, (_, i) => stream(bypass, i / steps, angle, layer));
    for (let i = 0; i <= steps; i++) {
      const point = path[i], prev = path[Math.max(0,i-1)], next = path[Math.min(i+1,steps)];
      if (!point || !prev || !next) continue;
      if (i < steps) {
        const v = widths.length;
        indices.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      }
      for (const side of [-1, 1]) {
        positions.push(point.x, point.y, point.z);
        tangents.push(next.x-prev.x, next.y-prev.y, next.z-prev.z);
        phases.push(i / steps, seed);
        widths.push(side);
      }
    }
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("along", new T.Float32BufferAttribute(tangents, 3));
  geometry.setAttribute("side", new T.Float32BufferAttribute(widths, 1));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(phases, 2));
  geometry.setIndex(indices);
  const uniforms = { phase: { value: 0 }, outer: { value: Number(bypass) } };
  const common = { clipping: true, blending: T.AdditiveBlending, depthWrite: false, transparent: true, uniforms };
  const material = new T.ShaderMaterial({
    ...common, side: T.DoubleSide, forceSinglePass: true,
    vertexShader: /* glsl */`
      varying vec3 route;
      attribute float side;
      attribute vec3 along;
      #include <clipping_planes_pars_vertex>
      void main() {
        route = vec3(uv,side);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        vec3 tangent = mat3(modelViewMatrix)*along;
        vec2 slope = tangent.xy * mvPosition.z - tangent.z * mvPosition.xy;
        vec2 normalToPath = normalize(vec2(-slope.y,slope.x) + vec2(.00001));
        mvPosition.xy += side * normalToPath * clamp(-mvPosition.z*.00073,.0025,.014);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }
    `,
    fragmentShader: shade + /* glsl */`
      varying vec3 route;
      void main() {
        #include <clipping_planes_fragment>
        float sweep = fract(phase + route.y - route.x*3.);
        float wake = exp(-11.5*sweep) + exp(-196.*(1.-sweep));
        float width = 1.-smoothstep(.05,1.,abs(route.z));
        gl_FragColor = light(route.x,width*(.093+.48*wake));
      }
    `,
  });
  const lines = new T.Mesh(geometry, material);
  lines.userData.uncapped = lines.userData.noShadow = true;
  lines.renderOrder = 3;

  // Three bright particles travel the length of each streamline. The path
  // and the travelling wake use the same absolute clock, including reverse.
  const dots = new T.BufferGeometry();
  const centers = new T.BufferAttribute(new Float32Array(9*n), 3).setUsage(T.DynamicDrawUsage);
  dots.setAttribute("position", centers);
  const points = new T.Points(dots, new T.ShaderMaterial({
    ...common,
    vertexShader: /* glsl */`
      varying float progress;
      #include <clipping_planes_pars_vertex>
      void main() {
        progress = (4.5-position.z)/8.65;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(59. / max(.2,-mvPosition.z),2.,7.);
        #include <clipping_planes_vertex>
      }
    `,
    fragmentShader: shade + /* glsl */`
      varying float progress;
      void main() {
        #include <clipping_planes_fragment>
        vec2 delta = gl_PointCoord-.5;
        gl_FragColor = light(progress,1.19*exp(-18.*dot(delta,delta)));
      }
    `,
  }));
  points.frustumCulled = false;
  points.renderOrder = 4;
  return {
    lines, points,
    sample(time: number, enabled: boolean) {
      lines.visible = points.visible = enabled;
      if (!enabled) return;
      const phase = uniforms.phase.value = (time * (bypass ? .76 : 1.18)) % 1;
      let index = 0;
      for (const { angle, seed, layer } of strands) {
        const offset = phase + seed - Math.floor(phase + seed);
        for (let j = 0; j < 3; j++) {
          const p = stream(bypass, (j + offset)/3, angle, layer);
          centers.setXYZ(index++, p.x, p.y, p.z);
        }
      }
      centers.needsUpdate = true;
    },
  };
}

function dust(quality: Quality) {
  // Deterministic placement keeps a stationary photograph repeatable.
  let seed = 44393;
  const next = () => {
    seed = Math.imul(seed, 16807) >>> 0;
    return seed / 4294967296;
  };
  const data = [];
  for (let i = 0; i < (quality === "high" ? 1264 : 645); i++) {
    data.push((next() - .5) * 11, next() * 6 - 2.1, next() * 7 - 2.27);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(data, 3));
  const time = { value: 0 };
  const points = new T.Points(geometry, new T.ShaderMaterial({
    blending: T.AdditiveBlending, transparent: true, depthWrite: false, uniforms: { time },
    vertexShader: /* glsl */`
      uniform float time;
      varying float glint;
      void main() {
        vec3 p = position;
        float drift = time*.18 + dot(position, vec3(3.,14.,6.));
        vec3 v = vec3(.15*sin(drift),.09*cos(drift*.5),.12*sin(drift*.72));
        p += v;
        float swirl = .18*time * (1.-smoothstep(1.,2.6,length(position.xy))) * smoothstep(1.6,2.9,position.z);
        p.xy = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * p.xy;
        vec4 view = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(14./max(.5,-view.z), 1., 4.);
        glint = (.056 + .19*pow(abs(cos(drift)), 5.)) * smoothstep(.5, 2.8, -view.z);
      }
    `,
    fragmentShader: /* glsl */`
      varying float glint;
      void main() {
        float a = 1.-smoothstep(.12,.5,length(gl_PointCoord-.5));
        gl_FragColor = vec4(.82,.86,.98,glint*a);
      }
    `,
  }));
  return {
    points,
    sample(frame: Frame) {
      time.value = frame.time;
      points.visible = frame.effects && !frame.reduced && !frame.cover;
    },
  };
}

export function atmosphere(model: T.Group, set: T.Group, quality: Quality) {
  const bypass = ribbons(true, quality);
  const core = ribbons(false, quality);
  const motes = dust(quality);
  model.add(bypass.lines, bypass.points, core.lines, core.points);
  set.add(motes.points);
  return (frame: Frame) => {
    const flow = frame.explode > .01 ? 0 : frame.options.flow ?? 0;
    bypass.sample(frame.time, !!(flow & 1));
    core.sample(frame.time, !!(flow & 2));
    motes.sample(frame);
  };
}
