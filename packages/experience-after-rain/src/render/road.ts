import {
  HalfFloatType,
  LinearMipmapLinearFilter,
  Matrix4,
  PerspectiveCamera,
  ShaderMaterial,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type Mesh,
  type WebGLRenderer,
} from "three";
import type { World } from "../world";
import { atmosphere, probes, type Lighting } from "./lighting";

const asphalt = /* glsl */ `
  uniform sampler2D albedo;
  uniform sampler2D relief;
  uniform sampler2D puddles;
  uniform sampler2D lid;
  uniform sampler2D lidDetail;
  uniform sampler2D mirror;
  uniform float time;
  uniform float resolution;
  uniform vec4 sources[SOURCES];
  varying vec3 p;
  varying vec2 metres;
  varying vec4 projected;
  ${atmosphere}
  ${probes}

  // Rings from the occasional drop falling from an eave or a branch.
  vec2 drip(vec2 point) {
    vec2 cell = floor(point);
    vec3 seed = fract(vec3(cell.xyx)*vec3(.733,.847,.953));
    seed += dot(seed,seed.yzx+33.33);
    vec3 rnd = fract((seed.xxy+seed.yzz)*seed.zyx);
    vec2 delta = fract(point) - .29 - .42*rnd.xy;
    float t = mod(.52*time+rnd.z*4.,4.);
    float r = length(delta);
    float phase = r-t*.59;
    float envelope = smoothstep(-.097,0.,phase)*(1.-smoothstep(0.,.03,phase));
    return delta/max(r,.01) * sin(phase*204.) * envelope * max(0.,1.-2.6*t);
  }

  // The extended lights in the mirror supply the sharp reflections. A
  // microfacet lobe around each filament gives the moving streak on rough tar.
  vec3 ribbons(vec3 eye, vec3 n, float roughness) {
    vec3 light = vec3(0.);
    float a = .036 + .145*roughness;
    float a2 = a*a;
    for (int i=0; i<SOURCES; ++i) {
      vec4 bulb = sources[i];
      vec3 l = bulb.xyz-p;
      float d2 = max(dot(l,l),.001);
      bool car = bulb.y < 1.;
      if (d2 > 1600. || (car && l.z>0.)) continue;
      l *= inversesqrt(d2);
      vec3 h = normalize(l+eye);
      float nh = max(dot(h,n),0.);
      float nv = max(.06, dot(eye,n));
      float nl = max(.01, dot(l,n));
      float f = .044 + .956*pow(1.-clamp(dot(h,eye),0.,1.),5.);
      float den = 1.-nh*nh*(1.-a2);
      float D = a2/(3.14159*den*den);
      float V = .5/max(.005,mix(2.*nv*nl,nv+nl,a));
      vec3 power = car ? vec3(1.75,1.31,.84) : vec3(1.,.44,.128);
      float fade = 1.-smoothstep(490.,1600.,d2);
      light += power*bulb.a*(fade*f*D*V*nl/(d2+.56));
    }
    return light;
  }

  void main() {
    vec3 eye = normalize(cameraPosition-p);
    vec2 uv = metres/6.;
    vec3 tar = texture2D(albedo,uv).rgb;
    vec3 slope = texture2D(relief,uv).rgb;
    vec3 depth = texture2D(puddles,vec2(metres.x/4.12+.5,metres.y/18.)).rgb;
    // A cast iron cover is flush with the road. Sheet water gathers in
    // the cut around it while the raised rim and worn lugs stay exposed.
    vec2 delta = metres - (metres.y < 7. ? vec2(-.91,.31) : vec2(.56,18.7));
    float r = length(delta);
    float edge = max(.001,.6*fwidth(r));
    float iron = 1.-smoothstep(.3-edge,.3+edge,r);
    if (r < .36) {
      vec2 disk = delta*(.98/.60)+.5;
      vec3 detail = texture2D(lidDetail,disk).rgb;
      float cut = 1.-smoothstep(.317,.329,r+.014*(depth.b-.5));
      tar = mix(tar*(1.-.62*cut),texture2D(lid,disk).rgb,iron);
      slope = mix(slope,detail,iron);
      depth.r = mix(depth.r,.42,.8*cut);
    }
    float pool = (1.-smoothstep(.385,.424,depth.r))*(1.-iron);
    float damp = 1.-smoothstep(.415,.803,depth.r);
    float coarse = clamp(slope.b * (1.-.79*damp)*(1.-.98*pool), .018, 1.);
    coarse = mix(coarse,slope.b*.78,iron);
    vec2 grit = slope.xy*2.-1.;
    vec2 runoff = texture2D(relief,uv*.127).rg*2.-1.;
    vec2 ripple = drip(metres*.86)*pool*.023;
    vec2 slopeXY = (grit*mix(.56,.74,iron)+runoff*.046) * (1.-.987*pool) + ripple;
    vec3 n = normalize(vec3(slopeXY.x,1.,-slopeXY.y));
    vec3 irradiance = groundLight(p,n,incident(p+n*.08,n)) + vec3(.006,.01,.019);
    vec3 color = tar*(.48+.52*depth.g) * mix(1.-damp*.54-pool*.13,.91,iron)*irradiance;

    // Project from a reflected camera, extending the frustum to preserve the
    // image at distorted screen edges. Mip level follows the width of the lobe.
    vec2 mirrored = projected.xy/projected.w*.5+.5;
    float blur = log2(1.16 + coarse*coarse*resolution*.074);
    vec2 warped = mirrored + vec2(n.x,n.z)*vec2(.12,.34)*(1.-eye.y*.57);
    vec3 reflection = textureLod(mirror,clamp(warped,vec2(.01),vec2(.99)),blur).rgb;
    float nv = clamp(dot(n,eye), 0.,1.);
    float fresnel = mix(.054,.19,iron) + .86*pow(1.-nv,4.35);
    float coating = (.079+.623*damp+.308*pool)*(.87+.26*depth.b);
    coating *= mix(1.,smoothstep(.002,.04,tar.g),iron);
    float spec = fresnel*coating*(1.-coarse*.27);
    color = mix(color,reflection,clamp(spec,0.,.92));
    color += ribbons(eye,n,coarse)*coating*(.91-.62*pool);
    gl_FragColor = vec4(haze(color,p-cameraPosition),1.);
  }
`;

export function createRoad(world: World, road: Mesh, lighting: Lighting) {
  const target = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  });
  const view = new PerspectiveCamera();
  const projection = new Matrix4();
  const focus = new Vector3();
  const sources = world.lights
    .filter((l) => l.direction)
    .map((l) => new Vector4(l.position.x, l.position.y, l.position.z, l.intensity));
  const { albedo, relief, puddles } = world.surfaces.road;
  const uniforms = {
    lid: { value: world.surfaces.cover.albedo },
    lidDetail: { value: world.surfaces.cover.relief },
    albedo: { value: albedo },
    puddles: { value: puddles },
    relief: { value: relief },
    time: { value: 0 },
    resolution: { value: 1 },
    mirror: { value: target.texture },
    radiance: { value: lighting.volume },
    ground: { value: lighting.ground },
    mirrorProjection: { value: projection },
    sources: { value: sources },
  };
  if (!Array.isArray(road.material)) road.material.dispose();
  road.material = new ShaderMaterial({
    uniforms,
    defines: { SOURCES: sources.length },
    vertexShader: /* glsl */ `
      uniform mat4 mirrorProjection;
      varying vec3 p;
      varying vec2 metres;
      varying vec4 projected;
      void main() {
        p = position;
        metres = uv;
        projected = mirrorProjection * vec4(p,1.);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }
    `,
    fragmentShader: asphalt,
  });

  return {
    resize(width: number, height: number) {
      target.setSize(Math.ceil(width * 0.73), Math.ceil(height * 0.73));
      uniforms.resolution.value = target.height;
    },
    update(time: number) {
      uniforms.time.value = time;
    },
    reflect(renderer: WebGLRenderer, camera: PerspectiveCamera) {
      view.position.copy(camera.position);
      view.position.y *= -1;
      camera.getWorldDirection(focus);
      focus.y *= -1;
      view.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      view.up.y *= -1;
      view.lookAt(focus.add(view.position));
      view.projectionMatrix.copy(camera.projectionMatrix);
      view.projectionMatrix.elements[0] *= 0.87;
      view.projectionMatrix.elements[5] *= 0.87;
      // Only the region under the horizon is visible on the road. Keep
      // extra pixels for roughness, camera roll and the wider mirror frustum.
      const horizon = 0.5 - 0.5 * Math.tan(camera.rotation.x) * view.projectionMatrix.elements[5];
      target.scissorTest = true;
      target.scissor.set(0, 0, target.width, Math.ceil(target.height * Math.min(1, Math.max(0, horizon + 0.19))));
      view.updateMatrixWorld();
      projection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse);
      road.visible = false;
      renderer.setRenderTarget(target);
      renderer.render(world.scene, view);
      road.visible = true;
    },
    dispose() {
      target.dispose();
    },
  };
}
