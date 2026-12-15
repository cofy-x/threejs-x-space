import * as T from "three";
import type { Finish, Workshop } from "../../contract";
import { smooth } from "./motion";

const finishes: Record<string, Finish> = {
  Aluminium: "aluminium", Steel: "steel", ColdEdge: "polished", Hub: "iron",
  Smoked: "oxide", HotBlade: "bronze", Oxide: "oxide", Heat: "bronze", Brass: "brass",
  Porcelain: "ceramic", Graphite: "iron", Seal: "rubber", Spinner: "paint",
  Shell: "paint", Liner: "steel", Coating: "paint", Enamel: "paint",
  Saffron: "paint", Vermilion: "paint",
};

// The R and G channels carry long swages and short abrasive strokes. B encodes
// individual scores. UVs run along the actual section, including the hooked tip.
class Foil extends T.MeshPhysicalMaterial {
  shutter = { value: 0 };
  angle = { value: 0 };
  unshrouded = { value: 0 };

  override copy(source: this) {
    super.copy(source);
    this.shutter = source.shutter;
    this.angle = source.angle;
    this.unshrouded = source.unshrouded;
    return this;
  }

  override onBeforeCompile(shader: T.WebGLProgramParametersWithUniforms) {
    shader.uniforms.fanSweep = this.shutter;
    shader.uniforms.fanAngle = this.angle;
    shader.uniforms.unshrouded = this.unshrouded;
    shader.vertexShader = "varying vec2 disk;\n" + shader.vertexShader.replace(
      "#include <project_vertex>", /* glsl */`
        #include <project_vertex>
        vec4 at = vec4(position, 1.);
        #ifdef USE_INSTANCING
          at = instanceMatrix * at;
        #endif
        disk = (modelMatrix * at).xy;
      `);
    shader.fragmentShader = "varying vec2 disk; uniform float fanSweep, fanAngle, unshrouded;\n" + shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>", /* glsl */`
        vec3 press = texture2D(roughnessMap, vRoughnessMapUv).rgb;
        float scuff = max(.96 - press.b, 0.);
        float stroke = (press.r - .5)*.45 + (press.g - .5)*.48;
        float roughnessFactor = clamp(roughness + stroke*.7 + scuff*.4,.13,.61);
        float chamber = smoothstep(.04, .49, vRoughnessMapUv.x);
        diffuseColor.rgb *= (1. + stroke*.76 + scuff*.78) * (1. - .55*chamber*(1.-unshrouded));
      `).replace("#include <opaque_fragment>", /* glsl */`
        // Average one blade pitch at high passage frequencies. Keep the true
        // silhouette and axial depth for sections, self-occlusion and shadows.
        float r = length(disk);
        float hood = .66 + .34*smoothstep(.46,.77,r);
        hood *= 1. - .44*smoothstep(1.21,1.5,r);
        #ifdef NICKEL
          outgoingLight *= mix(hood * .954, 1.07, unshrouded);
        #else
          outgoingLight *= mix(hood * .298, .92, unshrouded);
          outgoingLight += vec3(.0047,.0069,.0106) * (1.-.52*chamber) * (1. + stroke);
        #endif
        // Opening the containment ring exposes the back to a broad
        // overhead source and a narrower strip just outside the lens.
        vec3 reflected = reflect(-normalize(vViewPosition),normal);
        float grazing = dot(reflected,vec3(.859,.471,.19));
        float panel = .082 + .2*smoothstep(-.16,.9,reflected.y)
          + .51*exp(-32.*pow(abs(grazing-.445),2.));
        float lay = .8 + stroke*1.94 + scuff*1.09;
        outgoingLight += unshrouded * vec3(.34,.422,.55) * panel * max(.31,lay);
        if (fanSweep > .0001) {
          float incidence = dot(disk/r, vec2(-.61,.792));
          float span = clamp((r-.454)/1.039,0.,1.);
          // Follow the manufactured leading edge and broaden its highlight
          // over the angle traversed during one virtual exposure.
          float edge = -.175*smoothstep(.055,.725,span)+.112*smoothstep(.67,1.07,span)+.025*span;
          float pitch = fract((atan(disk.x,disk.y) + fanAngle - edge)*2.864789 + .5)-.5;
          float spread = .078 + .34*fanSweep;
          // Gaussian blur of a periodic row, in the frequency domain.
          float falloff = -19.739 * spread * spread;
          float band = 1. + 2.*cos(6.283185*pitch)*exp(falloff)
            + 2.*cos(12.56637*pitch)*exp(4.*falloff)
            + 2.*cos(18.84955*pitch)*exp(9.*falloff);
          vec3 streak = vec3(.028,.039,.059) * (.83+.42*incidence)
            + vec3(.068,.082,.109) * pow(abs(incidence), 8.)
            + max(0., band) * vec3(.029,.033,.039);
          outgoingLight = mix(outgoingLight, hood*streak, fanSweep);
        }
        #include <opaque_fragment>
      `);
  }
}

// A rolled lip has a continuous circumferential grain. The perforated
// liner follows the same cylindrical parameterization under the lip.
class Rolled extends T.MeshStandardMaterial {
  override onBeforeCompile(shader: T.WebGLProgramParametersWithUniforms) {
    shader.vertexShader = "varying vec3 profile;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nprofile=position;");
    shader.fragmentShader = "varying vec3 profile;\n" + shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>", /* glsl */`
        float arc = atan(profile.x,profile.y)/6.2831853;
        #ifdef ACOUSTIC
          vec2 xy = vec2(arc*836.,profile.z*94.);
          float fine = 1.-smoothstep(.31,1.28,length(fwidth(xy)));
          xy.x += .5*mod(floor(xy.y),2.);
          float holes = (1.-smoothstep(.21,.37,length(fract(xy)-.5))) * fine;
          diffuseColor.rgb *= .72 - .648 * holes;
          float roughnessFactor = .51 + holes * .27;
        #else
          float phase = atan((profile.z-2.275)/.34,(length(profile.xy)-1.604)/.14);
          vec3 grit = texture2D(roughnessMap, vec2(phase*.312,arc*6.)).rgb;
          float stroke = .178*(grit.g-.5)+.154*(grit.r-.5);
          float roughnessFactor = .275 + stroke;
          diffuseColor.rgb *= .963 + stroke;
        #endif
      `);
  }
}

class Hall extends T.MeshBasicMaterial {
  override onBeforeCompile(shader: T.WebGLProgramParametersWithUniforms) {
    shader.vertexShader = "varying vec3 wallPoint;\n" + shader.vertexShader.replace(
      "#include <project_vertex>", /* glsl */`
        #include <project_vertex>
        vec4 local = vec4(position,1.);
        #ifdef USE_INSTANCING
          local = instanceMatrix * local;
        #endif
        wallPoint = (modelMatrix * local).xyz;
      `);
    shader.fragmentShader = "varying vec3 wallPoint;\n" + shader.fragmentShader.replace(
      "#include <opaque_fragment>", /* glsl */`
        // The free camera can pull above the trusses or outside the
        // building. Remove only foreground architecture along that ray.
        float eyeDistance = length(cameraPosition);
        float depth = distance(cameraPosition,wallPoint);
        if (cameraPosition.y < -2.25 || eyeDistance > 33.) discard;
        if (depth < eyeDistance && dot(wallPoint,cameraPosition) > 5.7*eyeDistance) discard;
        float edge = smoothstep(8.,33.,depth);
        float y = wallPoint.y;
        #ifdef DAWN
          float band = smoothstep(2.1,5.75,y);
          float facing = sin(wallPoint.x*.31+wallPoint.z*.213)*.5+.5;
          vec3 glow = mix(vec3(.465,.696,.843),vec3(.092,.167,.272),band);
          float glare = exp(-max(0.,y+.14)*.253);
          outgoingLight = wallPoint.x < -22. ? mix(vec3(.21,.392,.62), vec3(1.22,1.03,.85),glare)
            : glow * (.19+.52*facing);
        #elif !defined(LUMINOUS)
          // The bake stores photon return before albedo, compressed to [0,1].
          vec3 incident = .62*vColor.rgb / max(vec3(.08), 1.-vColor.rgb);
          outgoingLight = diffuse * (.031 + incident*.357);
          outgoingLight *= .78 + .22*smoothstep(-2.25,-.8,y);
          outgoingLight += vec3(.009,.018,.034)*edge*(.48+.52*smoothstep(-2.25,4.,y));
        #endif
        #include <opaque_fragment>
      `);
  }
}

class Concrete extends T.MeshStandardMaterial {
  override onBeforeCompile(shader: T.WebGLProgramParametersWithUniforms) {
    shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", /* glsl */`
      float scratch = texture2D(roughnessMap, vMapUv*17.).g-.5;
      float roughnessFactor = clamp(.43+scratch*.19+.95*(diffuseColor.g-.06),.18,.61);
    `).replace("#include <opaque_fragment>", /* glsl */`
      if (cameraPosition.y < -2.25 || length(cameraPosition) > 33.) discard;
      vec2 apron = (vMapUv-.5)*32.;
      vec2 under = apron*vec2(.61,.44);
      vec2 contacts = vec2(abs(apron.x)-1.047,abs(apron.y+.1)-1.808)*vec2(8.,10.);
      float carriage = exp(-dot(under,under)*1.13);
      float footprint = exp(-dot(contacts,contacts));
      vec3 bounced = texture2D(lightMap, vMapUv).rgb;
      vec3 indirect = bounced / max(vec3(.18), 1.-bounced);
      vec3 at = vec3(apron.x, -2.25, apron.y);
      vec3 ray = reflect(normalize(at-cameraPosition), vec3(0.,1.,0.));
      vec2 scale = (vec2(18.,21.) - sign(ray.xz)*apron)/max(abs(ray.xz),vec2(.001));
      vec3 pane = at + ray*min(scale.x,scale.y);
      float bar = min(1.,smoothstep(1.,4.,pane.y)-smoothstep(4.,7.,pane.y));
      float glass = sin((pane.x + pane.z)*2.93)*.12+.44;
      float cement = clamp(1. + 6.*(diffuseColor.g-.067)+scratch*.24,.51,1.42);
      vec3 softbox = vec3(.045,.069,.115)*bar*glass*cement;
      float pool = exp(-dot(apron,apron)*.045);
      outgoingLight = outgoingLight * (.12 + .087*indirect)*(.37+.69*pool)*cement
                    + softbox*(.13+.67*pool);
      outgoingLight *= (1. - .78*carriage)*(1. - .956*footprint);
      #include <opaque_fragment>
    `);
  }
}

export async function finish(workshop: Workshop, engine: T.Object3D, hall: T.Object3D) {
  const loader = new T.TextureLoader();
  const [grain, bay, bounce] = await Promise.all([
    loader.loadAsync(new URL("../../assets/turbofan/drawn.webp", import.meta.url).href),
    loader.loadAsync(new URL("../../assets/turbofan/bay.webp", import.meta.url).href),
    loader.loadAsync(new URL("../../assets/turbofan/bounce.webp", import.meta.url).href),
  ]);
  grain.name = "Drawn titanium";
  grain.flipY = bay.flipY = false;
  grain.anisotropy = bay.anisotropy = 4;
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  bay.colorSpace = bounce.colorSpace = T.SRGBColorSpace;
  bounce.name = "Apron diffuse";
  bounce.flipY = false;
  bay.name = "Dawn apron";
  const shutter = { value: 0 };
  const angle = { value: 0 };
  const unshrouded = { value: 0 };
  const stock = new Map<string, T.Material>();
  const metal = (source: T.MeshStandardMaterial) => {
    const { color, name, roughness, metalness } = source;
    if (name === "FanTitanium" || name === "ErosionStrip") {
      const edge = name === "ErosionStrip";
      const mat = new Foil({
        name, color: edge ? "#ccc8bc" : "#536279", metalness, roughness,
        roughnessMap: grain, bumpMap: grain, bumpScale: edge ? .00019 : .00031,
        anisotropy: edge ? .32 : .53, anisotropyRotation: Math.PI / 2,
        vertexColors: source.vertexColors,
      });
      if (edge) mat.defines = { ...mat.defines, NICKEL: 1 };
      mat.shutter = shutter;
      mat.angle = angle;
      mat.unshrouded = unshrouded;
      return mat;
    }
    if (name === "Liner" || name === "Rim") {
      const mat = new Rolled({
        name, color, metalness, roughness, vertexColors: source.vertexColors, roughnessMap: grain,
      });
      if (name === "Liner") mat.defines = { ...mat.defines, ACOUSTIC: 1 };
      return mat;
    }
    const paint = finishes[name] === "paint";
    const tones: Record<string, string> = { Spinner: "#191d22", Saffron: "#e59526", Shell: "#344959" };
    return workshop.material(finishes[name] ?? "steel", {
      name, metalness, anisotropy: 0, color: tones[name] ?? color,
      roughness: name === "Spinner" ? .413 : name === "Shell" ? .325 : roughness,
      clearcoat: name === "Spinner" ? .065 : paint ? .26 : 0,
      clearcoatRoughness: .22, vertexColors: source.vertexColors,
      ...(name === "Porcelain" ? { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 } : {}),
    });
  };
  engine.traverse(n => {
    if (!(n instanceof T.Mesh)) return;
    const source = n.material as T.MeshStandardMaterial;
    const rim = n.parent?.name === "RolledLip" && source.name === "Aluminium";
    const guide = n.parent?.name === "OutletGuideArray";
    const key = rim ? "Rim" : guide ? "Guide" + source.name : source.name;
    let mat = stock.get(key);
    if (!mat) {
      if (rim) {
        const shell = source.clone();
        shell.name = "Rim";
        mat = metal(shell);
        shell.dispose();
      } else {
        mat = metal(source);
        if (guide) {
          mat = mat.clone();
          const metalGuide = mat as T.MeshStandardMaterial;
          metalGuide.color.multiplyScalar(.465);
          metalGuide.envMapIntensity = .49;
        }
      }
      stock.set(key, mat);
    }
    n.material = mat;
    source.dispose();
  });

  const room = new Map<string, T.Material>();
  const flooring = new Concrete({
    name: "Concrete apron", map: bay, color: "#acb5bf", roughness: .58, metalness: .19,
    lightMap: bounce, lightMapIntensity: 0, roughnessMap: grain,
  });
  room.set("Ground", flooring);
  hall.traverse(n => {
    if (!(n instanceof T.Mesh)) return;
    const source = n.material as T.MeshStandardMaterial;
    const { name, color } = source;
    if (!room.has(name)) {
      const light = name === "Opening" ? 1.13 : name === "Beacon" ? 2.34 : name === "Softbox" ? 3.1 : 0;
      const mat = new Hall({ name, color: color.clone().multiplyScalar(light || 1), vertexColors: !light });
      mat.defines = name === "Opening" ? { DAWN: 1 } : light ? { LUMINOUS: 1 } : {};
      room.set(name, mat);
    }
    n.material = room.get(name) ?? source;
    n.receiveShadow = name === "Ground";
    source.dispose();
  });

  const heat = stock.get("Heat") as T.MeshStandardMaterial;
  heat.emissive.set("#d66d2c");
  return (speed: number, fan: number, openness: number) => {
    const magnitude = Math.abs(speed);
    shutter.value = smooth(1.9, 7.8, magnitude);
    angle.value = fan;
    unshrouded.value = openness;
    heat.emissiveIntensity = .09 + .37 * smooth(0, 2.4, magnitude);
  };
}
