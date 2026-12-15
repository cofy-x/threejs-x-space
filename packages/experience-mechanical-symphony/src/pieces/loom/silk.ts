import * as T from "three";
import type { Frame, Workshop } from "../../contract";
import d from "./dimensions.json" with { type: "json" };
import design from "./design.json" with { type: "json" };
import { course, drape, front, radius, spacing, takeUp, type Pose } from "./motion";
import type { PointPaper } from "./paper";

const { ends, picks } = design;
const rows = Math.floor((takeUp + radius * Math.PI * 1.58) / course);
export const traced = 89;
const passing = 119;

function surface(s: number) {
  const r = radius * .5;
  const t = T.MathUtils.clamp((s - d.breast + d.fell) / r, 0, Math.PI * .5);
  const v = T.MathUtils.clamp(s - drape, 0, takeUp - drape);
  const a = Math.max(s - takeUp, 0) / radius;
  return {
    y: d.warp + r * (Math.cos(t) - 1) - v - radius * Math.sin(a),
    z: Math.min(d.fell + s, d.breast) + r * Math.sin(t) + radius * (Math.cos(a) - 1),
    angle: t + a,
  };
}

const header = /* glsl */`
  uniform sampler2D draft, mill;
  uniform vec3 timing, ground, magnifier;
  varying float stray;
  uniform float trace;
  varying vec3 fiber;
  varying vec3 lateral;
  vec2 paperUV(vec2 p) {
    return vec2((clamp(p.x,0.,${ends - 1}.)+.5)/${ends}., (${d.bias}.-timing.x+p.y+.5)/${picks}.);
  }
`;


const crossing = /* glsl */`
  #include <beginnormal_vertex>
  float item = float(gl_InstanceID);
  float side = uv.y;
  #ifdef END
    vec2 cell = vec2(item, uv.x) + magnifier.xy;
    vec2 stepCell = vec2(0.,1.);
    float dir = 1.;
    float stem = cell.x;
    float pace = cell.y - timing.x;
    float mask = abs(cell.x - ${traced}.);
  #else
    vec2 cell = vec2(uv.x,item) + magnifier.xy;
    vec2 stepCell = vec2(1.,0.);
    float dir = -1.;
    float stem = mod(cell.y - timing.x,${picks}.);
    float pace = cell.x;
    float mask = abs(cell.y - ${passing}.);
  #endif
  float h = texture2D(draft,paperUV(cell)).a;
  float swell = 0.;
  float pulse = (pace*1.58 + stem*74.211);
  stray = 0.;
  if (magnifier.z > .5) {
    // Rounded transitions bend the actual bundle around each crossing.
    float t = fract(dot(cell,stepCell));
    vec2 a = cell - stepCell*t;
    float l = texture2D(draft,paperUV(a)).a;
    float r = texture2D(draft,paperUV(a+stepCell)).a;
    h = mix(l,r,smoothstep(.039,.961,t));
    float sag = .038*sin(stem*16.14+pace*.797)+.019*sin(pulse*1.71);
    float wave = .019*cos(pulse*.58)+.014*sin(1.772*pulse);
    float volume = crown;
    if (crown > 2.) {
      // Two loose fibres on every bundle, growing from the same swept centreline.
      float curl = stem*43.19 + 5.28*crown + .785398*pace + .295*cos(pulse*.55);
      float flex = .048 + .195*pow(max(.0,cos(pulse*.238+3.1*crown)),6.);
      float radius = 1.+flex;
      volume = radius * cos(curl);
      side = radius * sin(curl) + .021*side;
      stray = smoothstep(.211,.886,volume);
    }
    side = side*(.978+sag)+wave;
    swell = volume*.001958*(1.+sag) + .000181*sin(8.4*side+pulse*1.983);
  }
  float height = dir*(h-.5)*.00469 + swell;
  #ifdef END
    if(cell.y < .5) height *= timing.z;
    float extra = 0.;
  #else
    float extra = side*.4997;
  #endif
  float s = (cell.y + timing.y + extra) * ${course};
  float t = clamp((s - ${d.breast - d.fell}) / ${radius * .5}, 0., 1.570796327);
  float drop = clamp(s - ${drape},0.,${takeUp - drape});
  float wind = max(s - ${takeUp},0.) / ${radius};
  vec3 outward = vec3(0.,cos(t+wind),sin(t+wind));
  vec3 q = vec3(
    (cell.x - ${(ends - 1) * .5}) * ${spacing},
    ${d.warp} + ${radius * .5} * (cos(t)-1.) - drop - ${radius} * sin(wind),
    min(${d.fell} + s, ${d.breast.toFixed(3)}) + ${radius * .5} * sin(t) + ${radius} * (cos(wind)-1.)
  ) + outward*height;
  #ifdef END
    q.x += side * ${spacing * .4997};
    lateral = vec3(1.,0.,0.);
  #else
    lateral = vec3(0.,-outward.z,outward.y);
  #endif
  if(trace > 1.5 && mask > .5) q = vec3(0.);
  fiber = vec3(cell,clamp(side,-.999,.999));
  objectNormal = transpose(mat3(instanceMatrix)) * outward;
`;

const dyes = /* glsl */`
  #include <color_fragment>
  #ifdef END
    vec2 delta = vec2(0.,1.);
    vec2 coord = fiber.yx;
    float tag = ${traced}.;
    float instance = coord.y;
    float along = coord.x-timing.x;
  #else
    if(fiber.y < .5 && timing.z < .999) discard;
    vec2 delta = vec2(1.,0.);
    vec2 coord = fiber.xy;
    float tag = ${passing}.;
    float instance = mod(coord.y - timing.x, ${picks}.);
    float along = coord.x;
  #endif
  float rim = sqrt(max(.018,1.-fiber.z*fiber.z));
  float contour = asin(clamp(fiber.z,-.997,.997));
  float widthPx = max(fwidth(fiber.z), .0001);
  float resolve = 1.-smoothstep(.28,1.48,widthPx);
  float strand = 1.-smoothstep(.047,.291,widthPx);
  float wave = along*.637 + instance*84.731;
  vec2 cover = vec2(contour*.159155 + instance*.4614, along/24. + instance*.238);
  cover.x += .013*cos(wave+.74*fiber.z)+.0041*sin(5.74*wave);
  vec3 yarnTex = texture2D(mill,cover,-.683).rgb;
  float fibers = (yarnTex.g-.474)*strand;
  float furrow = smoothstep(.22,.71,yarnTex.b);
  float f = fract(coord.x);
  vec2 pointA = fiber.xy - delta*f;
  vec4 previousCell = texture2D(draft,paperUV(pointA));
  vec4 nextCell = texture2D(draft,paperUV(pointA+delta));
  #ifdef END
    // The edge of an ikat dye varies slightly between adjacent filaments.
    float fringe = smoothstep(.19,.809,f+.312*fibers+.046*sin(wave));
    float swap = previousCell.a - nextCell.a;
    float blend = mix(fringe,nextCell.a,abs(swap));
    vec3 yarn = mix(previousCell.rgb,nextCell.rgb,blend);
  #else
    float swap = nextCell.a - previousCell.a;
    vec3 yarn = ground;
  #endif
  float crimp = swap * (1. - cos(f*6.2831853))*.341;
  float occlusion = 1. - abs(swap)*smoothstep(.048,.491,min(f,1.-f))*.66;
  float body = pow(rim,.716) * mix(.721,1.153,furrow);
  float relief = mix(.943,body*occlusion,resolve);
  float detail = 1. + .031*cos(wave*1.21) + 1.175*fibers;
  bool chosen = trace>.5 && abs(coord.y-tag)<.5;
  if(chosen) yarn = mix(yarn,vec3(1.,.424,.096),.891);
  diffuseColor.rgb = yarn * max(.119,relief*detail);
`;

const sheen = /* glsl */`
  #include <normal_fragment_maps>
  vec3 crossAxis = normalize(mat3(viewMatrix)*lateral);
  #ifdef END
    vec3 threadAxis = normalize(cross(crossAxis,normal));
  #else
    vec3 threadAxis = normalize(cross(normal,crossAxis));
  #endif
  float slope = (.471*fiber.z/rim + .858*(yarnTex.r-.5)*strand + .066*sin(wave))*resolve;
  float curl = crimp + .074*fibers + .026*cos(.863*wave);
  normal = normalize(normal + faceDirection*(crossAxis*slope + threadAxis*curl));
  threadAxis = normalize(threadAxis - normal*dot(normal,threadAxis));
`;

const reflected = /* glsl */`
  vec3 camera = normalize(vViewPosition);
  vec3 kite = normalize(mat3(viewMatrix)*vec3(-.712,.339,.829) + camera);
  vec3 streak = normalize(mat3(viewMatrix)*vec3(.75,-.05,.683) + camera);
  float angle = dot(threadAxis,kite);
  float foil = pow(max(0.,1.-angle*angle),17.) * pow(max(0.,dot(normal,kite)),17.);
  float twinkle = pow(max(0.,dot(streak,normal)),87.);
  vec3 glint = .327*sqrt(yarn) + vec3(.091,.076,.052);
  vec3 rake = normalize(mat3(viewMatrix)*vec3(.437,-.478,.916) + camera);
  float grazing = max(.0,1.-pow(abs(dot(threadAxis,rake)),2.));
  float pearl = pow(grazing,28.)*pow(max(0.,dot(normal,rake)),13.);
  float gleam = max(0.,.726 + 1.92*fibers)*(foil*1.57+twinkle*1.679+pearl*1.457);
  outgoingLight += glint * gleam * mix(.185,occlusion*furrow,resolve);
  outgoingLight += stray*(.088+.42*yarn)*(.757+.215*sin(wave*1.818));
  outgoingLight -= totalEmissiveRadiance;
  outgoingLight += chosen ? yarn*.25 : yarn*.043;
  float energy = max(outgoingLight.r, max(outgoingLight.g,outgoingLight.b));
  if (energy > 1.) outgoingLight *= (1.+.396*(1.-exp(1.59*(1.-energy))))/energy;
  #include <opaque_fragment>
`;

class Silk extends T.MeshPhysicalMaterial {
  magnifier = { value: new T.Vector3() };
  timing = { value: new T.Vector3() };
  ground = { value: new T.Color() };
  trace = { value: 0 };
  mill: { value: T.Texture | null } = { value: null };
  draft: { value: T.DataTexture | null } = { value: null };

  override copy(source: this) {
    super.copy(source);
    this.defines = { ...source.defines };
    this.timing = source.timing;
    this.magnifier = source.magnifier;
    this.ground = source.ground;
    this.trace = source.trace;
    this.draft = source.draft;
    this.mill = source.mill;
    return this;
  }
  override onBeforeCompile(shader: T.WebGLProgramParametersWithUniforms) {
    Object.assign(shader.uniforms, {
      magnifier: this.magnifier, timing: this.timing, ground: this.ground, trace: this.trace, draft: this.draft, mill: this.mill,
    });
    shader.vertexShader = "attribute float crown;\n" + header + shader.vertexShader.replace("#include <beginnormal_vertex>", crossing)
      .replace("#include <begin_vertex>", /* glsl */`
        vec3 transformed = transpose(mat3(instanceMatrix)) * (q - instanceMatrix[3].xyz);
      `);
    shader.fragmentShader = header + shader.fragmentShader.replace("#include <color_fragment>", dyes)
      .replace("#include <normal_fragment_maps>", sheen)
      .replace("#include <opaque_fragment>", reflected);
  }
}

/** Physical crossing geometry for each filament bundle. The undeformed strip
 * follows the same beam path, so CPU picking stays close to the visible cloth. */

const columns = 49, courses = 37;

function strip(warp: boolean, close: boolean) {
  const geometry = new T.BufferGeometry();
  const positions: number[] = [], normals: number[] = [], uv: number[] = [], indices: number[] = [], crown: number[] = [];
  const resolution = close ? 4 : 1;
  const count = close ? ((warp ? courses : columns) - 1) * resolution + 1 : warp ? rows : ends + 2;
  function ribbon(profile: { side: number; height: number }[]) {
    const start = positions.length / 3;
    for (let i = 0; i < count; i++) {
      const { y, z, angle } = surface(i / resolution * course);
      const along = close ? i / resolution : warp ? i : T.MathUtils.clamp(i - 1, -.5, ends - .5);
      for (const { side, height } of profile) {
        if (warp) positions.push(side * spacing * .4997, y, z);
        else positions.push((along - (ends - 1) * .5) * spacing, 0, side * course * .4997);
        normals.push(0, warp ? Math.cos(angle) : 1, warp ? Math.sin(angle) : 0);
        uv.push(along, side);
        crown.push(height);
      }
      if (!i) continue;
      for (let j = 0; j < profile.length - 1; j++) {
        const a = start + (i - 1) * profile.length + j, b = a + profile.length;
        if (warp) indices.push(a, b, a + 1, b, b + 1, a + 1);
        else indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  if (close) {
    ribbon(Array.from({ length: 13 }, (_, i) => {
      const t = (i - 3) * Math.PI / 6;
      return { side: Math.sin(t), height: Math.cos(t) };
    }));
    for (const height of [3, 7]) ribbon([{ side: -1, height }, { side: 1, height }]);
  } else ribbon([{ side: -1, height: 0 }, { side: 1, height: 0 }]);
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("crown", new T.Float32BufferAttribute(crown, 1));
  geometry.setIndex(indices);
  return geometry;
}

export async function fabric(workshop: Workshop, paper: PointPaper) {
  const mill = await new T.TextureLoader().loadAsync(new URL("../../assets/loom/silk.webp", import.meta.url).href);
  mill.wrapS = mill.wrapT = T.RepeatWrapping;
  mill.anisotropy = 4;
  const draft = new T.DataTexture(paper.pixels, ends, picks);
  draft.wrapT = T.RepeatWrapping;
  draft.colorSpace = T.SRGBColorSpace;
  function bundle(warp: boolean) {
    const material = new Silk({
      color: 0xffffff, side: T.DoubleSide, roughness: .423, metalness: .131, specularIntensity: .582,
      sheen: .34, sheenColor: 0xb89571, sheenRoughness: .35, anisotropy: .74,
    });
    material.defines = { ...material.defines, ...(warp ? { END: 1 } : {}) };
    material.draft.value = draft;
    material.mill.value = mill;
    const coarse = strip(warp, false), detail = strip(warp, true);
    const mesh = new T.InstancedMesh(coarse, material, warp ? ends : rows);
    mesh.frustumCulled = false;
    mesh.name = warp ? "WovenWarp" : "WovenWeft";
    mesh.userData.uncapped = mesh.userData.noShadow = true;
    mesh.receiveShadow = true;
    const m = new T.Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      if (warp) m.makeTranslation((i - (ends - 1) * .5) * spacing, 0, 0);
      else {
        const { y, z, angle } = surface(i * course);
        m.makeRotationX(angle).setPosition(0, y, z);
      }
      mesh.setMatrixAt(i, m);
    }
    // CPU rays use the authored full-width strip even under the magnifier.
    const intersect = mesh.raycast.bind(mesh);
    mesh.raycast = (raycaster, hits) => {
      const previous = mesh.geometry, count = mesh.count;
      mesh.geometry = coarse;
      mesh.count = warp ? ends : rows;
      intersect(raycaster, hits);
      mesh.geometry = previous;
      mesh.count = count;
    };
    return {
      material, mesh,
      focus(x: number, y: number, enabled: boolean) {
        mesh.geometry = enabled ? detail : coarse;
        mesh.count = enabled ? (warp ? columns : courses) : warp ? ends : rows;
        material.magnifier.value.set(x, y, Number(enabled));
      },
      dispose() {
        if (mesh.geometry === detail) coarse.dispose();
        else detail.dispose();
      },
    };
  }
  const warp = bundle(true), weft = bundle(false);
  const cloth = new T.Group();
  cloth.name = "Brocade";
  cloth.add(warp.mesh, weft.mesh);
  // Darken only the tiny voids between magnified bundles. Distant highlights
  // seen through pinholes otherwise smear across adjacent yarns in the lens.
  const backing = new T.Mesh(new T.PlaneGeometry(design.width, d.warp - d.roller - radius * .5),
    new T.MeshBasicMaterial({ color: 0x080809 }));
  backing.position.set(0, (d.warp + d.roller - radius * .5) * .5, front - .0054);
  backing.userData.uncapped = backing.userData.noPick = backing.userData.noShadow = true;
  cloth.add(backing);
  let version = -1, palette = -1, allow = true, isolated = false;
  const ray = new T.Vector3();
  const corners = [[-1,-1], [1,-1], [1,1], [-1,1]] as const;
  function beforeRender(camera: T.PerspectiveCamera) {
    // Only replace the regular sheet when the entire frustum fits on a
    // small, flat swatch. Reuse all topology as the lens moves over the silk.
    let valid = allow && camera.position.z > front && camera.position.z < front + 1.9;
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    if (valid) for (const [x, y] of corners) {
      ray.set(x, y, .5).unproject(camera).sub(camera.position);
      if (ray.z >= 0) { valid = false; break; }
      ray.multiplyScalar((front - camera.position.z) / ray.z).add(camera.position);
      if (ray.y > d.warp - radius || ray.y < d.roller + radius * .5) valid = false;
      const col = ray.x / spacing + (ends - 1) * .5;
      const row = (d.warp - radius * .5 - ray.y + drape) / course;
      left = Math.min(left, col);
      right = Math.max(right, col);
      top = Math.min(top, row);
      bottom = Math.max(bottom, row);
    }
    const dx = Math.round((left + right - columns) * .5);
    const dy = Math.round((top + bottom - courses) * .5);
    valid = valid && dx >= 0 && dx + columns < ends && left - dx >= 2 && top - dy >= 2
      && dx + columns - right >= 2 && dy + courses - bottom >= 2;
    backing.visible = valid && !isolated;
    warp.focus(valid ? dx : 0, valid ? dy : 0, valid);
    weft.focus(valid ? dx : 0, valid ? dy : 0, valid);
    return valid;
  }
  function update(frame: Frame, p: Pose) {
    isolated = frame.isolated ?? false;
    allow = (!isolated || frame.selected === "warp" || frame.selected === "weft") && frame.explode === 0;
    if (palette !== paper.palette || version !== paper.version) {
      version = paper.version;
      palette = paper.palette;
      draft.needsUpdate = true;
      warp.material.ground.value.setHex(paper.ground);
      weft.material.ground.value.setHex(paper.ground);
    }
    const trace = frame.isolated ? 2 : frame.mode === "follow" || frame.mode === "macro" ? 1 : 0;
    warp.material.trace.value = frame.selected === "warp" ? trace : 0;
    weft.material.trace.value = frame.selected === "weft" ? trace : 0;
    warp.material.timing.value.set(p.pick, p.advance, p.lock);
    weft.material.timing.value.copy(warp.material.timing.value);
  }
  return {
    cloth, warp: warp.mesh, weft: weft.mesh, update, beforeRender,
    dispose() { draft.dispose(); mill.dispose(); warp.dispose(); weft.dispose(); },
  };
}

export const weftPoint = [0, surface(passing * course).y, front] as const;
