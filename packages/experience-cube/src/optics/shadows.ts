import * as T from "three";

// Percentage-closer soft shadows. The search estimates blocker distance in
// the sun's orthographic frustum. A narrow penumbra near a sucker opens out
// as the same arm casts its shadow farther down on the sand.
export const softShadows = /* glsl */ `
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  float waterShadow(sampler2D depths, vec2 size, float intensity, float bias, float radius, vec4 projected) {
    vec3 p = projected.xyz;
    vec3 dx = dFdx(p);
    vec3 dy = dFdy(p);
    vec3 plane = cross(dx,dy);
    vec2 slope = plane.xy * (-sign(plane.z)/max(abs(plane.z),1e-12));
    slope = clamp(slope,vec2(-.75),vec2(.75));
    float border = max(abs(p.x-.5),abs(p.y-.5));
    if(border >= .5 || p.z > 1.) return 1.;
    p.z += bias;
    float angle = 6.28 * fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 axis = vec2(cos(angle),sin(angle));
    const mat2 spiral = mat2(-.73737,.67549,-.67549,-.73737);
    float blocker = 0.;
    float count = 0.;
    const int searchSamples = SHADOW_TAPS / 2;
    for(int i=0;i<searchSamples;i++){
      vec2 d = axis * (.0011 + float(i)*.01568/float(searchSamples));
      float lightDepth = unpackRGBAToDepth(texture2D(depths,p.xy + d));
      float difference = p.z + dot(slope,d) - lightDepth;
      if(difference > .0007){
        blocker += difference;
        count += 1.;
      }
      axis = spiral * axis;
    }
    float penumbra = clamp(.194 * blocker / max(count,1.), 1.6/size.x, .022);
    float shadow = 0.;
    for(int i=0;i<SHADOW_TAPS;i++){
      vec2 d = axis * sqrt((float(i)+.35)/float(SHADOW_TAPS)) * penumbra;
      float lightDepth = unpackRGBAToDepth(texture2D(depths,p.xy + d));
      shadow += smoothstep(-.00015,.00035,p.z + dot(slope,d) - lightDepth);
      axis = spiral * axis;
    }
    return 1. - intensity * (1.-smoothstep(.466,.5,border)) * shadow / float(SHADOW_TAPS);
  }
  #endif
`;

// Record the elevation of the lowest arm surface above each patch of sand.
// A close, dark footprint and a broader penumbra respond to different mips
// of this height field. This also works on the shaded side of the den.
export function createFootprint(reef: T.Group, arms: T.Group, mobile: boolean) {
  const size = mobile ? 256 : 512;
  const field = new T.WebGLRenderTarget(size, size, {
    format: T.RedFormat,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const scene = new T.Scene();
  const material = new T.MeshDepthMaterial({ side: T.DoubleSide });
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.04, 1.04);
  camera.position.set(0, -0.04, 0);
  camera.up.set(0, 0, 1);
  camera.lookAt(0, 0, 0);
  // Arm vertices are already in world space. Share their live buffers
  // without sending a second copy of the fine sucker geometry to the GPU.
  for (const part of arms.children) {
    if (!(part instanceof T.Mesh) || part instanceof T.InstancedMesh) continue;
    const shape = new T.Mesh(part.geometry, material);
    shape.frustumCulled = false;
    scene.add(shape);
  }

  const sand = reef.getObjectByName("Sand apron");
  if (sand instanceof T.Mesh && sand.material instanceof T.MeshStandardMaterial) {
    const ground = sand.material;
    const previous = ground.onBeforeCompile;
    const key = ground.customProgramCacheKey();
    ground.customProgramCacheKey = () => key + "-footprint";
    ground.onBeforeCompile = (shader, renderer) => {
      previous.call(ground, shader, renderer);
      shader.uniforms.armHeight = { value: field.texture };
      shader.fragmentShader =
        "uniform sampler2D armHeight;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          /* glsl */ `
          vec3 sandPoint = cameraPosition - vViewPosition * mat3(viewMatrix);
          vec2 below = sandPoint.xz / 6. + .5;
          float low = textureLod(armHeight, below, ${mobile ? "0.38" : "1.38"}).r;
          float broad = textureLod(armHeight, below, ${mobile ? "2.7" : "3.7"}).r;
          float contact = .69*pow(low, 7.) + .44*broad*broad;
          outgoingLight *= max(vec3(.12), vec3(1.) - contact*vec3(.97,1.,1.));
          #include <opaque_fragment>
        `,
        );
    };
    ground.needsUpdate = true;
  }
  return {
    update(renderer: T.WebGLRenderer) {
      renderer.setRenderTarget(field);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
    },
    dispose() {
      material.dispose();
      field.dispose();
    },
  };
}
