import * as T from "three";
import type { Finish, Workshop } from "../../contract";

const woods = new Set(["Walnut", "Rosewood", "Oak", "Boards", "Panel", "Lintel", "Lattice"]);
const surfaces: Record<string, Finish> = {
  Brass: "brass", Bronze: "bronze", Steel: "steel", Blackiron: "iron", Leather: "leather",
  Card: "leather", CardEdge: "leather", Cord: "silk", Ivory: "silk", Indigo: "silk", BlueSilk: "silk",
};

const grain = /* glsl */`
  #ifdef USE_MAP
    vec3 figured = texture2D(map, vMapUv).rgb;
    float rings = clamp(figured.r*2.45-.32,.14,1.84);
    diffuseColor.rgb *= vec3(rings,rings*.98,rings*.934);
  #endif
`;

class Hardwood extends T.MeshPhysicalMaterial {
  override onBeforeCompile(shader: T.WebGLProgramParametersWithUniforms) {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", grain)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=clamp(roughness+(figured.b-.5)*.716,.19,.67);");
  }
}

const world = "varying vec3 w;\n";
const project = /* glsl */`
  #include <project_vertex>
  vec4 q = vec4(position,1.);
  #ifdef USE_INSTANCING
    q = instanceMatrix * q;
  #endif
  w = (modelMatrix * q).xyz;
`;

class Joinery extends T.MeshBasicMaterial {
  override onBeforeCompile(shader: T.WebGLProgramParametersWithUniforms) {
    shader.vertexShader = world + shader.vertexShader.replace("#include <project_vertex>", project);
    shader.fragmentShader = world + shader.fragmentShader.replace("#include <map_fragment>", grain)
      .replace("#include <color_fragment>", /* glsl */`
        float side = dot(normalize(cameraPosition), w);
        if(side > 3.12) discard;
        vec3 lightField = vec3(.36);
        #if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
          lightField = .62 * vColor.rgb / max(vec3(.061), vec3(1.) - vColor.rgb);
        #endif
        #ifdef SHADE
          vec3 paper = mix(vec3(.49,.172,.044), vec3(1.34,.709,.293), 1.-smoothstep(0.,.28,abs(w.y-1.49)));
          diffuseColor.rgb = paper;
        #elif defined(LATTICE)
          float veil = smoothstep(-.38,3.52,w.y);
          float falloff = .956+.048*cos(w.x*6.1+w.z*8.5);
          diffuseColor.rgb = mix(vec3(.143,.083,.061),vec3(1.216,.868,.521),veil)*falloff;
        #else
          float haze = smoothstep(2.11,6.6,length(w.xz));
          diffuseColor.rgb *= (.31+.31*clamp(w.y+1.18,.0,1.)) * min(lightField,vec3(1.245));
          diffuseColor.rgb += vec3(.013,.0071,.0037)*haze;
        #endif
      `);
  }
}

class Planks extends T.MeshStandardMaterial {
  light = { value: null as T.Texture | null };
  override onBeforeCompile(shader: T.WebGLProgramParametersWithUniforms) {
    shader.uniforms.sun = this.light;
    shader.vertexShader = world + shader.vertexShader.replace("#include <project_vertex>", project);
    shader.fragmentShader = world + "uniform sampler2D sun;\n" + shader.fragmentShader
      .replace("#include <map_fragment>", grain)
      .replace("#include <opaque_fragment>", /* glsl */`
        if (cameraPosition.y < -2.405) discard;
        vec3 e = texture2D(sun, vec2(w.x,-w.z)/14.5+.5).rgb;
        vec3 boardLight = e / max(vec3(1.) - e,vec3(.08));
        float pool = 1. - .668*smoothstep(1.92,5.5,length(w.xz));
        outgoingLight = outgoingLight*.14 + boardLight * diffuseColor.rgb * .623;
        outgoingLight *= pool;
        outgoingLight = mix(outgoingLight,vec3(.0028,.0016,.0012),smoothstep(4.36,7.09,max(abs(w.x),abs(w.z))));
        #include <opaque_fragment>
      `);
  }
}

function dust(quality: Workshop["quality"]) {
  const geometry = new T.BufferGeometry();
  let state = 1618;
  const random = () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296;
  const count = quality === "performance" ? 231 : 526;
  const motes = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    motes[3 * i] = random() * 7.9 - 4.53;
    motes[3 * i + 1] = random() * 4.81 - 1.93;
    motes[3 * i + 2] = random() * 5.64 - 2.29;
  }
  geometry.setAttribute("position", new T.BufferAttribute(motes, 3));
  const drift = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { drift }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: /* glsl */`
      varying float intensity;
      uniform float drift;
      void main() {
        float rnd = fract(53.714*position.y);
        float phase = drift+31.71*rnd;
        vec3 p = position + vec3(.132*sin(phase*2.),.304*sin(phase),.189*cos(phase*4.));
        vec4 mv = modelViewMatrix * vec4(p,1.);
        float beam = 1.-smoothstep(.12,2.1,abs(p.y + .56*p.x));
        intensity = (.006+.257*beam)*rnd*smoothstep(.441,1.246,-mv.z);
        gl_Position = projectionMatrix*mv;
        gl_PointSize = clamp((1.+rnd)*13. / -mv.z,1.,5.);
      }
    `,
    fragmentShader: /* glsl */`
      varying float intensity;
      void main() {
        float t = 1.-smoothstep(.03,.49,length(gl_PointCoord-.5));
        gl_FragColor = vec4(1.,.771,.452,t*intensity);
      }
    `,
  });
  const points = new T.Points(geometry, material);
  points.name = "FloatingLint";
  return { points, drift };
}

export async function finish(workshop: Workshop, model: T.Group, set: T.Group) {
  const load = new T.TextureLoader();
  const [grain, floor] = await Promise.all([
    load.loadAsync(new URL("../../assets/loom/grain.webp", import.meta.url).href),
    load.loadAsync(new URL("../../assets/loom/floor.webp", import.meta.url).href),
  ]);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.flipY = false;
  grain.anisotropy = 4;
  floor.colorSpace = T.SRGBColorSpace;
  const materials = new Map<string, T.Material>();
  function map(original: T.MeshStandardMaterial, house: boolean) {
    const name = original.name;
    const color = original.color.clone();
    const wood = woods.has(name);
    if (house && name === "Boards") {
      const mat = new Planks({
        color, map: grain, roughness: .553, metalness: .065, envMapIntensity: .571,
        bumpMap: grain, bumpScale: .0034, name,
      });
      mat.light.value = floor;
      return mat;
    }
    if (house) {
      const mat = new Joinery({ color, name, vertexColors: true, map: wood ? grain : null });
      if (name === "Skylight") mat.defines = { LATTICE: 1 };
      if (name === "Lamp") mat.defines = { SHADE: 1 };
      return mat;
    }
    if (wood) return new Hardwood({
      name, color, map: grain, vertexColors: true, roughness: original.roughness, metalness: .024,
      bumpMap: grain, bumpScale: .00112, clearcoat: .217, clearcoatRoughness: .248,
    });
    const type = surfaces[name] ?? "bronze";
    const tint = type === "silk" || type === "leather" ? { sheenColor: color, anisotropy: .29 } : {};
    return workshop.material(type, {
      name, color, vertexColors: true, metalness: original.metalness,
      roughness: original.roughness, ...tint,
    });
  }

  function assign(root: T.Group, house: boolean) {
    root.traverse(child => {
      if (!(child instanceof T.Mesh) || !(child.material instanceof T.MeshStandardMaterial)) return;
      const m = child.material;
      const key = (house ? "set/" : "machine/") + m.name;
      const material = materials.get(key) ?? map(m, house);
      materials.set(key, material);
      child.material = material;
      child.userData.noShadow = house || child instanceof T.InstancedMesh || !woods.has(m.name);
      child.receiveShadow = !house || m.name === "Boards";
    });
  }
  assign(model, false);
  assign(set, true);
  const lint = dust(workshop.quality);
  set.add(lint.points);
  // Continue the umber falloff beyond the cutaway architecture on tall screens.
  const veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    vertexShader: "void main(){gl_Position=vec4(position.xy,.999998,1.);}",
    fragmentShader: "void main(){gl_FragColor=vec4(.0028,.0016,.0012,1.);}",
    depthTest: false, depthWrite: false,
  }));
  veil.renderOrder = -9998;
  veil.frustumCulled = false;
  set.add(veil);
  return {
    update(time: number, effects: boolean) {
      lint.points.visible = effects;
      lint.drift.value = Math.PI * time / 24;
    },
    dispose: () => floor.dispose(),
  };
}
