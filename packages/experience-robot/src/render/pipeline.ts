import {
  DepthTexture,
  HalfFloatType,
  LinearMipmapLinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RedFormat,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type Texture,
  type WebGLRenderer,
} from "three";
import type { Settings } from "../state/director";
import { hold, leadIn, machines } from "../state/sequence";
import { adaptation, atmosphere, develop, gather, luminance, screen } from "./film";
import type { Events } from "./events";
import type { Draws } from "./machine";

export function pipeline(gl: WebGLRenderer, weather: Texture, hdr: boolean) {
  const type = hdr ? HalfFloatType : UnsignedByteType;
  const frame = new WebGLRenderTarget(1, 1, { type, depthTexture: new DepthTexture(1, 1) });
  const mask = new WebGLRenderTarget(1, 1, { format: RedFormat, depthBuffer: false });
  const buffer = (size = 1) => new WebGLRenderTarget(size, size, { type, depthBuffer: false });
  const meter = buffer(64);
  meter.texture.generateMipmaps = true;
  meter.texture.minFilter = LinearMipmapLinearFilter;
  let exposure = buffer();
  let prior = buffer();
  const air = buffer();
  const bloom = [buffer(), buffer(), buffer(), buffer()] as const;
  const meterMaterial = new ShaderMaterial({
    vertexShader: screen,
    fragmentShader: luminance,
    uniforms: { source: { value: frame.texture } },
  });
  const measure = {
    meter: { value: meter.texture },
    previous: { value: prior.texture },
    seconds: { value: 20 },
  };
  const meterAdapt = new ShaderMaterial({
    vertexShader: screen,
    fragmentShader: adaptation,
    uniforms: measure,
  });
  const halo = {
    source: { value: frame.texture },
    pixel: { value: new Vector2() },
    threshold: { value: true },
  };
  const scatter = new ShaderMaterial({ vertexShader: screen, fragmentShader: gather, uniforms: halo });
  const fog = {
    depth: { value: frame.depthTexture },
    weather: { value: weather },
    projectionToView: { value: new Matrix4() },
    viewToWorld: { value: new Matrix4() },
    pixel: { value: new Vector2() },
    phase: { value: 0 },
    scale: { value: 0 },
    strength: { value: 0 },
    shafts: { value: false },
  };
  const shafts = new ShaderMaterial({ vertexShader: screen, fragmentShader: atmosphere, uniforms: fog });
  const home = new Vector3(),
    part = new Vector3();
  const film = {
    frame: { value: frame.texture },
    depth: fog.depth,
    air: { value: air.texture },
    exposure: { value: exposure.texture },
    glowA: { value: bloom[0].texture },
    glowB: { value: bloom[1].texture },
    glowC: { value: bloom[2].texture },
    glowD: { value: bloom[3].texture },
    marking: { value: mask.texture },
    selected: { value: false },
    guide: { value: new Vector4() },
    motion: { value: mask.texture },
    shutter: { value: 0 },
    projectionToWorld: { value: new Matrix4() },
    previous: { value: new Matrix4() },
    pixel: { value: new Vector2() },
    planes: { value: new Vector2() },
    lens: { value: new Vector2() },
    outline: { value: new Vector3(1, 0.48, 0.098) },
    phase: fog.phase,
    ev: { value: 1 },
    jets: { value: [new Vector3(), new Vector3()] },
    wash: { value: 0 },
    diffusion: { value: 1 },
    iridescence: { value: 0.003 },
    effects: { value: true },
    autoMeter: { value: true },
    detail: { value: true },
    defocus: { value: true },
    fade: { value: false },
    iris: { value: 1 },
  };
  const print = new ShaderMaterial({ vertexShader: screen, fragmentShader: develop, uniforms: film });
  const screenCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const scene = new Scene();
  const quad = new Mesh(new PlaneGeometry(2, 2), print);
  quad.frustumCulled = false;
  scene.add(quad);
  let metered = false;
  function pass(material: ShaderMaterial, target: WebGLRenderTarget | null) {
    quad.material = material;
    gl.setRenderTarget(target);
    gl.render(scene, screenCamera);
  }

  return {
    frame,
    size(width: number, height: number, msaa: number) {
      if (frame.samples !== msaa) {
        frame.dispose();
        frame.samples = msaa;
      }
      frame.setSize(width, height);
      film.pixel.value.set(1 / width, 1 / height);
      let w = width,
        h = height;
      for (const target of bloom) {
        w = Math.ceil(w * 0.5);
        h = Math.ceil(h * 0.5);
        target.setSize(w, h);
      }
      air.setSize(bloom[0].width, bloom[0].height);
      fog.pixel.value.set(1 / air.width, 1 / air.height);
    },
    expose(
      camera: PerspectiveCamera,
      world: Scene,
      draws: Draws,
      focus: number,
      dt: number,
      events: Events,
      state: Settings,
      advancing: boolean,
      output: WebGLRenderTarget | null = null,
      releaseReflection?: () => void,
    ) {
      const { quality, mode, sequence, drawer, reduced } = state;
      const { reel, machine, selection } = sequence;
      const photo = drawer === "Photo";
      const enabled = state.effects && mode !== "Engineering";
      const high = quality === "High" || !!output;
      const light = quality === "Performance" && !output;
      gl.setRenderTarget(frame);
      gl.render(world, camera);
      releaseReflection?.();
      if (selection && !photo) {
        film.guide.value.set(0, 0, 0, 0);
        if (sequence.explode > 0) {
          draws.rig.separationLine(selection, sequence.explode, home, part);
          home.project(camera);
          part.project(camera);
          if (Math.abs(home.z) <= 1 && Math.abs(part.z) <= 1) {
            film.guide.value.set(home.x, home.y, part.x, part.y).multiplyScalar(0.5).addScalar(0.5);
          }
        }
        mask.setSize(frame.width, frame.height);
        gl.setRenderTarget(mask);
        gl.render(draws.mask, camera);
      } else mask.setSize(1, 1);
      film.selected.value = !!selection && !photo;
      film.effects.value = enabled;
      film.detail.value = high;
      film.autoMeter.value = enabled && !photo;
      film.defocus.value = photo || (enabled && (!light || mode === "Macro"));
      film.phase.value = reduced ? 0 : events.seconds;
      film.jets.value = events.jets;
      film.wash.value = events.wash;
      film.diffusion.value = machine === "seraph" || state.finish === "Pearl ceramic" ? 0.53 : 1;
      if (film.autoMeter.value) {
        pass(meterMaterial, meter);
        [prior, exposure] = [exposure, prior];
        measure.previous.value = prior.texture;
        measure.seconds.value = !metered || !advancing ? 20 : dt;
        pass(meterAdapt, exposure);
        film.exposure.value = exposure.texture;
        metered = true;
      } else metered = false;
      fog.viewToWorld.value.copy(camera.matrixWorld);
      fog.projectionToView.value.copy(camera.projectionMatrixInverse);
      fog.scale.value = 0.126 * air.height * camera.projectionMatrix.elements[5];
      fog.strength.value = light ? 0 : 0.813;
      fog.shafts.value = enabled && !light;
      pass(shafts, air);
      if (enabled) {
        let previous = frame;
        for (const target of bloom) {
          halo.source.value = previous.texture;
          halo.pixel.value.set(1 / previous.width, 1 / previous.height);
          halo.threshold.value = previous === frame;
          pass(scatter, target);
          previous = target;
        }
      }
      const motion = draws.motion;
      const blur = enabled && !photo && high && advancing && !reduced && dt > 0;
      if (blur) motion.target.setSize(air.width, air.height);
      const active = motion.sample(gl, world, camera, blur);
      film.motion.value = motion.target.texture;
      film.previous.value.copy(motion.prior);
      film.shutter.value = active ? Math.min(0.59, 0.0083 / dt) : 0;
      motion.remember(camera);
      film.projectionToWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      film.planes.value.set(camera.near, camera.far);
      film.ev.value = photo ? 2 ** state.exposure : 1;
      // Circle of confusion on a 24 mm high sensor, in pixels at this resolution.
      const focal = 0.012 / Math.tan((camera.fov * Math.PI) / 360);
      const fStop = photo ? state.aperture : mode === "Macro" ? 4.1 : mode === "Orbit" ? 4.8 : 2.06;
      const scale = (0.5 * focal * focal * frame.height) / (0.024 * fStop * Math.max(0.001, focus - focal));
      film.lens.value.set(focus, scale);
      film.fade.value = reel !== null;
      if (reel !== null) {
        const end = machines[machine].seconds + leadIn + hold;
        film.iris.value =
          MathUtils.smoothstep(reel, 0, 0.411) * (1 - MathUtils.smoothstep(reel, end - 0.478, end));
      }
      pass(print, output);
    },
    dispose() {
      for (const item of [
        frame,
        mask,
        meter,
        exposure,
        prior,
        air,
        ...bloom,
        quad.geometry,
        meterMaterial,
        meterAdapt,
        scatter,
        shafts,
        print,
      ])
        item.dispose();
    },
  };
}
