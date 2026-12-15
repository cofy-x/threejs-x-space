import type { MeshPhysicalMaterial } from "three";
import { glintFilter } from "../../stage/finish";

// Anti-reflection film leaves the moving image of the softboxes on the curved
// crystal. Diffuse light belongs to the dial several millimetres behind it.
const sapphire = /* glsl */`
  float oblique = pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.0);
  diffuseColor.a = .029 + .46 * oblique;
  outgoingLight = totalSpecular * vec3(.91, .96, 1.) + vec3(.002, .005, .012);
`;

// Trace a refracted ray into the same linear PMREM as the outer glass. The
// polished sink returns more red light near the perimeter of the stone.
const jewel = /* glsl */`
  #ifdef ENVMAP_TYPE_CUBE_UV
    vec3 inside = refract(-geometryViewDir, normal, 1.0/1.77);
    vec3 ray = envMapRotation * inverseTransformDirection(inside, viewMatrix);
    vec3 through = textureCubeUV(envMap, ray, .17).rgb * envMapIntensity;
    float thickness = .78 + .66 * saturate(dot(normal, geometryViewDir));
    vec3 tint = exp(-vec3(.57, 7.9, 2.31) * thickness);
    vec3 transmissionColor = (through * .62 + .074) * tint;
    float glint = smoothstep(.22, .48, totalSpecular.g);
    outgoingLight = .26 * totalDiffuse + transmissionColor + totalSpecular * (.16 + 2.8 * glint);
  #endif
`;

export function opticalFinish(material: MeshPhysicalMaterial, kind: "Crystal" | "Corundum") {
  const effect = kind === "Crystal" ? sapphire : jewel;
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>", effect + glintFilter + "\n#include <opaque_fragment>",
    );
  };
  material.customProgramCacheKey = () => kind;
}
