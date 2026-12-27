import { MeshPhysicalMaterial, type MeshStandardMaterial } from "three";

// The arm mesh and the sculpt share the same pigment, relief and roughness
// tiles. The amount of pigment varies locally with the chromatophore field.
export function createSkin(source: MeshStandardMaterial) {
  const time = { value: 0 };
  const tension = { value: 0 };
  const material = new MeshPhysicalMaterial({
    name: "Living chromatophores",
    color: source.color,
    vertexColors: true,
    map: source.map,
    roughnessMap: source.roughnessMap,
    normalMap: source.normalMap,
    normalScale: source.normalScale.clone().multiplyScalar(0.75),
    roughness: 0.91,
    metalness: 0,
    ior: 1.38,
  });
  material.customProgramCacheKey = () => "octo-skin";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.pigmentTime = time;
    shader.uniforms.muscleTension = tension;
    shader.fragmentShader =
      /* glsl */ `
      uniform float pigmentTime;
      uniform float muscleTension;
    ` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          /* glsl */ `
        #include <color_fragment>
        // Ventral tissue lacks the dense dorsal chromatophore layer.
        float pallor = smoothstep(.31, .54, vColor.g / max(vColor.r, .01));
        vec2 cell = vMapUv * 6.2831853;
        // Match the mantle and the deforming arms across the collar. Use
        // world position for the broad gradient and skin UVs for pores.
        vec3 point = cameraPosition - vViewPosition * mat3(viewMatrix);
        float radius = length(point.xz);
        float collar = (1. - smoothstep(.902, 1.172, radius))
                     * smoothstep(.078, .278, point.y)
                     * (1. - smoothstep(.857, 1.09, point.y));
        vec3 coral = mix(vec3(.86,.179,.079), vec3(.95,.239,.094),
                         smoothstep(.41,.94,point.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, coral * sampledDiffuseColor.rgb, collar);
        pallor *= 1. - collar;
        float pulse = sin(cell.x + .69 * pigmentTime + sin(cell.y - .37 * pigmentTime));
        float chroma = (.024 * pulse - .055 * muscleTension)
                      * (1. - pallor) * smoothstep(.25, .82, diffuseColor.r * 2.);
        diffuseColor.rgb *= 1. + vec3(.35, 1.35, 1.1) * chroma;
        diffuseColor.rgb = mix(diffuseColor.rgb, vColor.rgb, .34 * pallor);
        // A thin red layer above the yellow chromatophores also tints
        // skylight on the shadowed side of the mantle.
        diffuseColor.rgb *= mix(vec3(.975,.945,.883), vec3(1.), pallor);
      `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          /* glsl */ `
        #include <roughnessmap_fragment>
        roughnessFactor *= 1. - .218 * pallor;
      `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          /* glsl */ `
        #include <normal_fragment_maps>
        // At the junction of the sculpt and the eight moving arms, use
        // the normal of one fluted collar to carry highlights across seams.
        if (collar > .001 && radius > .05) {
          vec2 outward = point.xz / radius;
          vec2 flank = vec2(outward.y, -outward.x);
          float ridge = sin(8. * atan(outward.x, outward.y));
          vec2 radial = outward - .505 * ridge * flank;
          vec3 shoulder = vec3(radial.x, .65 - .45 * smoothstep(.46,.83,point.y), radial.y);
          vec3 sharedNormal = transformDirection(shoulder, viewMatrix);
          normal = normalize(mix(normal, sharedNormal, .985 * collar));
        }
      `,
        )
        .replace(
          "#include <lights_fragment_end>",
          /* glsl */ `
        #include <lights_fragment_end>
        // Light from the sand is occluded near the floor. The broad
        // mantle also shelters the upper arms, even on the unlit side.
        float contact = smoothstep(.0, .20, point.y);
        float shelter = smoothstep(.45,.94,point.y) * (1. - smoothstep(.61,1.05,radius));
        float bounce = (.41 + .59 * contact) * (1. - .285 * shelter);
        reflectedLight.indirectDiffuse *= vec3(1.06,.95,.89) * bounce;
        reflectedLight.indirectSpecular *= .43 * bounce;
        #if NUM_DIR_LIGHTS > 0
          // Soften the terminator with warm diffuse wrap. The thin membranes
          // transmit more sunlight at grazing angles. Use the sun radiance
          // after shadowing and refraction, preserving the shelter of the den.
          float cosine = dot(geometryNormal, directLight.direction);
          float thin = .34 + .66 * pallor;
          float wrap = smoothstep(-.54, .03, cosine) * (1. - smoothstep(.0, .62, cosine));
          float edge = 1. - saturate(dot(geometryNormal, geometryViewDir));
          float through = thin * edge * edge * max(-cosine, 0.);
          reflectedLight.directDiffuse += directLight.color * material.diffuseColor
            * vec3(1., .66, .46) * (.077 * wrap + .16 * through) * bounce;
          // Warm transmission at the thin sun-facing contour.
          float sheen = pow(max(edge, 0.), 3.) * smoothstep(-.56,.4,cosine);
          reflectedLight.indirectSpecular += sheen * vec3(.83, .35, .154) * bounce;
        #endif
      `,
        );
  };
  return {
    material,
    update(seconds: number, effort: number) {
      time.value = seconds;
      tension.value = effort;
    },
  };
}

// Light entering the globe bends towards the surface normal. Trace it from
// the cornea to the iris in eye space, so a close orbit shows real parallax.
export function createCornea(source: MeshStandardMaterial) {
  const dilation = { value: 0 };
  const material = new MeshPhysicalMaterial({
    name: "Cornea",
    map: source.map,
    roughness: 0.155,
    ior: 1.4,
    clearcoat: 0.74,
    clearcoatRoughness: 0.105,
  });
  material.customProgramCacheKey = () => "octo-cornea";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.irisDilation = dilation;
    const varyings = /* glsl */ `
      varying vec3 cornealNormal;
      varying vec3 incomingRay;
    `;
    shader.vertexShader =
      varyings +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        /* glsl */ `
        #include <project_vertex>
        cornealNormal = normal;
        incomingRay = mvPosition.xyz * mat3(modelViewMatrix);
      `,
      );
    shader.fragmentShader =
      "uniform float irisDilation;\n" +
      varyings +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          /* glsl */ `
        vec3 surface = normalize(cornealNormal);
        vec3 inside = refract(normalize(incomingRay), surface, .94);
        vec2 stroma = vMapUv + vec2(inside.x, -inside.y) * .066;
        // The pupil opens vertically. Compress its fibres near the pupil
        // while keeping the outer boundary of the iris stationary.
        float fromPupil = stroma.y - .5;
        stroma.y -= fromPupil * irisDilation * (1. - smoothstep(.13,.358,abs(fromPupil)));
        diffuseColor *= texture2D(map, clamp(stroma, .01, .99));
      `,
        )
        .replace(
          "#include <lights_fragment_end>",
          /* glsl */ `
      #include <lights_fragment_end>
      // The iris is lit through a clear, concentrating dome. Its fine
      // fibres scatter the bounced sand light back through the pupil rim.
      float brow = smoothstep(-.18, .83, surface.y);
      float limb = smoothstep(.1,.71,dot(geometryNormal,geometryViewDir));
      reflectedLight.indirectDiffuse *= mix(vec3(1.43, 1.33, 1.21), vec3(.81,.73,.58), brow) * (.33 + .67 * limb);
      // Reflections of the surface opening and a smaller neighboring
      // patch of daylight move across both globes as the camera travels.
      vec3 ray = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
      float sky = smoothstep(.02,.53,ray.y);
      float openWater = max(0., dot(ray, normalize(vec3(.166, .145, .976))));
      float ripple = max(0., dot(ray, normalize(vec3(-.069, .336, .94))));
      float glint = .205 * pow(openWater, 30.) + 1.88 * pow(openWater, 322.)
                  + .80 * pow(ripple, 544.);
      reflectedLight.indirectSpecular *= .17 + .71 * sky;
      reflectedLight.indirectSpecular += vec3(.45,.75,1.) * .035 * sky
                                     + vec3(.91,.985,1.) * glint;
    `,
        );
  };
  return {
    material,
    update(seconds: number, effort: number) {
      dilation.value = 0.026 + 0.044 * Math.sin(0.92 * seconds) + 0.077 * effort;
    },
  };
}
