import * as T from "three";
import { vertex } from "./lens";

// Retain just the resolved samples. Both exposures use the same MSAA plate.
// Window depth, like the signed circle of confusion, is affine in 1 / z.
const fragment = /* glsl */`
  varying vec2 uv0;
  uniform sampler2D exterior, interior, outerDepth, innerDepth;
  uniform float weight;
  void main() {
    vec3 a = texture2D(exterior, uv0).rgb;
    vec3 b = texture2D(interior, uv0).rgb;
    gl_FragColor = vec4(mix(a, b, weight), 1.);
    gl_FragDepth = mix(texture2D(outerDepth, uv0).r, texture2D(innerDepth, uv0).r, weight);
  }
`;

export function doubleExposure(
  plate: T.WebGLRenderTarget,
  draw: (material: T.ShaderMaterial, target: T.WebGLRenderTarget) => void,
) {
  function buffer(mips: boolean) {
    const target = new T.WebGLRenderTarget(1, 1, {
      type: plate.texture.type,
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
      generateMipmaps: mips,
      minFilter: mips ? T.LinearMipmapLinearFilter : T.NearestFilter,
    });
    target.texture.colorSpace = plate.texture.colorSpace;
    return target;
  }
  const held = buffer(false), combined = buffer(true);
  const uniforms = {
    exterior: { value: plate.texture }, outerDepth: { value: plate.depthTexture },
    interior: { value: plate.texture }, innerDepth: { value: plate.depthTexture },
    weight: { value: 0 },
  };
  const mix = new T.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, uniforms,
    blending: T.NoBlending, depthFunc: T.AlwaysDepth, toneMapped: false,
  });
  return {
    warm(proof: T.WebGLRenderTarget) {
      draw(mix, proof);
    },
    release() {
      // Drop both resolved plates between transitions. Keep the program
      // until the player releases this study, so replay never links it again.
      held.setSize(1, 1);
      combined.setSize(1, 1);
    },
    hold() {
      held.setSize(plate.width, plate.height);
      uniforms.exterior.value = plate.texture;
      uniforms.outerDepth.value = plate.depthTexture;
      uniforms.weight.value = 0;
      draw(mix, held);
    },
    combine(weight: number) {
      combined.setSize(plate.width, plate.height);
      uniforms.exterior.value = held.texture;
      uniforms.outerDepth.value = held.depthTexture;
      uniforms.weight.value = weight;
      draw(mix, combined);
      return combined;
    },
    dispose() {
      held.dispose();
      combined.dispose();
      mix.dispose();
    },
  };
}
