import * as T from "three";
import type { Quality } from "../../contract";
import { ribbon } from "./ribbon";
import { gateHome, locate, type Path } from "./transport";

const prints = [
  new URL("../../assets/projector/turbofan.webp", import.meta.url),
  new URL("../../assets/projector/v12.webp", import.meta.url),
  new URL("../../assets/projector/tourbillon.webp", import.meta.url),
  new URL("../../assets/projector/hummingbird.webp", import.meta.url),
];

export async function magazine(quality: Quality, initial = 0) {
  const loader = new T.TextureLoader();
  let revision = 0;
  let sequence = 0;
  let active = initial;

  async function decode(number: number) {
    const texture = await loader.loadAsync((prints[number] ?? prints[0] as URL).href);
    // Only the mounted print goes to the GPU. The small tier retains its full
    // frame count, with 192 by 108 pixels per projected cell.
    if (quality === "performance") {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (ctx) {
        canvas.width = 1536;
        canvas.height = 864;
        ctx.drawImage(texture.image as HTMLImageElement,0,0,canvas.width,canvas.height);
        texture.image = canvas;
      }
    }
    texture.name = `Reel ${number+1}`;
    texture.colorSpace = T.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = texture.magFilter = T.LinearFilter;
    return texture;
  }

  const texture = { value: await decode(initial) };
  const index = { value: 0 };
  const whole = { value: 0 };
  let pending = Promise.resolve();
  function mount(film: number) {
    if (film === active) return;
    const ticket = ++sequence;
    active = film;
    pending = decode(film).then(next => {
      if (ticket !== sequence) return next.dispose();
      const previous = texture.value;
      texture.value = next;
      revision++;
      previous.dispose();
    });
    // A stale decode can fail while a later print succeeds. Leave the
    // previous image mounted, and expose the current job through ready().
    void pending.catch(() => undefined);
  }
  return {
    texture, index, whole, mount,
    get revision() { return revision; },
    ready: () => pending,
    dispose() {
      sequence++;
      texture.value.dispose();
    },
  };
}
export type Magazine = Awaited<ReturnType<typeof magazine>>;

export const sampleFrame = /* glsl */`
  uniform sampler2D printAtlas;
  vec3 sampleFrame(vec2 uv, float f) {
    float n = mod(f,64.);
    vec2 cell = vec2(mod(n,8.),7.-floor(n*.125));
    return texture2D(printAtlas, (cell+clamp(uv,vec2(.003,.005),vec2(.997,.995)))*.125).rgb;
  }
`;

class Emulsion extends T.MeshStandardMaterial {
  source?: Magazine;

  override copy(source: this) {
    super.copy(source);
    this.source = source.source;
    return this;
  }

  override onBeforeCompile(program: T.WebGLProgramParametersWithUniforms) {
    if (!this.source) return;
    program.uniforms.printAtlas = this.source.texture;
    program.uniforms.wholeFrame = this.source.whole;
    program.vertexShader = "varying vec2 emulsion;\n" + program.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nemulsion = uv;",
    );
    program.fragmentShader = "uniform float wholeFrame; varying vec2 emulsion;\n" + sampleFrame
      + program.fragmentShader.replace("#include <color_fragment>", /* glsl */`
        #include <color_fragment>
        // Emulsion faces the lamp. Rotate the image through the optical
        // axis, leaving margins for the soundtrack and two rows of holes.
        float frame = floor(emulsion.y+.5);
        vec2 local = vec2(-emulsion.x/20.96, (emulsion.y-frame)*(18.9992/11.79));
        float mask = 1.-smoothstep(.495,.504,max(abs(local.x),abs(local.y)));
        vec3 image = sampleFrame(local+.5,wholeFrame-frame);
        diffuseColor.rgb *= 1.-.86*mask;
        diffuseColor.rgb += mask*image*.34;
        float grain = .65 + .22*sin(211.*emulsion.y) + .13*sin(836.*emulsion.y);
        float sound = 1.-smoothstep(.45,.61,abs(emulsion.x+11.97)/grain);
        diffuseColor.rgb += vec3(.32,.145,.067)*sound;
        float stripes = abs(abs(emulsion.x)-13.18);
        diffuseColor.rgb += vec3(.25,.14,.058)*(1.-smoothstep(.03,.19,stripes));
      `).replace("#include <emissivemap_fragment>", /* glsl */`
        #include <emissivemap_fragment>
        totalEmissiveRadiance += mask*image*vec3(.79,.66,.53);
      `);
  }
}

export function film(source: Magazine) {
  const stock = ribbon(gateHome,locate);
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(stock.position,3).setUsage(T.DynamicDrawUsage);
  const normals = new T.BufferAttribute(stock.normal,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position",positions);
  geometry.setAttribute("normal",normals);
  geometry.setAttribute("uv",new T.BufferAttribute(stock.uv,2));
  geometry.setIndex(new T.BufferAttribute(stock.index,1));
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0,0,0),2.65);
  const material = new Emulsion({ color: "#4a2616", roughness: .27, metalness: .27 });
  material.source = source;
  const strip = new T.Mesh(geometry,material);
  strip.name = "Stock";
  // A 0.14 mm sheet is thinner than the key shadow's depth bias. Keep its
  // optical thickness and use the actual aperture mask for the beam.
  strip.userData.noShadow = true;
  let last = NaN;
  function update(path: Path) {
    const current = path.drive.whole+path.drive.phase;
    if (last === current) return;
    last = current;
    source.whole.value = ((path.drive.whole%64)+64)%64;
    stock.deform(path);
    positions.needsUpdate = normals.needsUpdate = true;
  }
  return { strip,update };
}
