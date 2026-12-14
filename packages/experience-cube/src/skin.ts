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
    normalScale: source.normalScale.clone().multiplyScalar(1.18),
    roughness: 0.855,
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
        float pallor = smoothstep(.28, .66, vColor.g / max(vColor.r, .01));
        vec2 cell = vMapUv * 6.2831853;
        #ifdef OCTO_ARM
          // Sample the broad baked pigment field with a different phase along
          // the shaft. Preserve the UV seam around the underside of the arm.
          float crest = sin(cell.x * .69 + sin(cell.y + cell.x));
          vec2 fieldUv = vMapUv + vec2(.067 * crest, .061 * sin(1.8 * cell.x + cell.y));
          float rosette = textureLod(map, fieldUv, 4.5).g + .048 * crest;
          vec3 shaft = mix(vColor.rgb, vec3(.175,.023,.019),
                           .75 * (1. - smoothstep(.372, .606, rosette)));
          shaft = mix(shaft, vec3(.833,.426,.201),
                      .87 * smoothstep(.63,.832,rosette));
          diffuseColor.rgb = mix(shaft * sampledDiffuseColor.rgb, diffuseColor.rgb, pallor);
        #endif
        // The shoulder and its moving continuation share an oblique
        // projection of the same low-frequency pigment field. The finer
        // pores and normals stay in skin UVs as the arms stretch.
        vec3 point = cameraPosition - vViewPosition * mat3(viewMatrix);
        float collar = (1. - smoothstep(.794, 1.086, length(point.xz)))
                     * smoothstep(.159, .429, point.y)
                     * (1. - smoothstep(.874, 1.079, point.y));
        if (collar > .001) {
          vec2 local = point.xz * .79 + point.y * vec2(.338,-.247);
          float pigment = textureLod(map, local, 4.43).g + .053 * sin(dot(point,vec3(7.,9.,11.)));
          vec3 ground = mix(vec3(.185,.032,.019), vec3(.594,.102,.043), smoothstep(.389,.648,pigment));
          vec3 skin = mix(ground, vec3(.822,.387,.167), smoothstep(.64,.838,pigment));
          diffuseColor.rgb = mix(diffuseColor.rgb, skin * sampledDiffuseColor.rgb, .96 * collar);
          pallor *= 1. - collar;
        }
        float pulse = sin(cell.x + .69 * pigmentTime + sin(cell.y - .37 * pigmentTime));
        float chroma = (.069 * pulse - .067 * muscleTension)
                      * (1. - pallor) * smoothstep(.25, .82, diffuseColor.r * 2.);
        diffuseColor.rgb *= 1. + vec3(.64, 1.35, 1.1) * chroma;
        diffuseColor.rgb = mix(diffuseColor.rgb, vColor.rgb, .51 * pallor);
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
          "#include <lights_fragment_end>",
          /* glsl */ `
        #include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          // Soften the terminator with warm diffuse wrap. The thin membranes
          // transmit more sunlight at grazing angles. Use the sun radiance
          // after shadowing and refraction, preserving the shelter of the den.
          float cosine = dot(geometryNormal, directLight.direction);
          float thin = .26 + .74 * pallor;
          float wrap = smoothstep(-.33, .06, cosine) * (1. - smoothstep(.0, .62, cosine));
          float edge = 1. - saturate(dot(geometryNormal, geometryViewDir));
          float through = thin * edge * edge * max(-cosine, 0.);
          reflectedLight.directDiffuse += directLight.color * material.diffuseColor
            * vec3(1., .46, .32) * (.047 * wrap + .12 * through);
        #endif
      `,
        );
  };
  const armMaterial = material.clone();
  armMaterial.name = "Arm web and chromatophores";
  armMaterial.defines = { ...material.defines, OCTO_ARM: 1 };
  armMaterial.customProgramCacheKey = () => "octo-arm";
  armMaterial.onBeforeCompile = material.onBeforeCompile;
  return {
    armMaterial,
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
      varying float eyeSide;
    `;
    shader.vertexShader =
      varyings +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        /* glsl */ `
        #include <project_vertex>
        cornealNormal = normal;
        incomingRay = mvPosition.xyz * mat3(modelViewMatrix);
        eyeSide = sign(modelMatrix[3].x);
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
        // The slit opens vertically. Compress its fibres near the pupil
        // while keeping the outer boundary of the iris stationary.
        float fromPupil = stroma.y - .516;
        stroma.y -= fromPupil * irisDilation * (1. - smoothstep(.08,.263,abs(fromPupil)));
        diffuseColor *= texture2D(map, clamp(stroma, .01, .99));
      `,
        )
        .replace(
          "#include <lights_fragment_end>",
          /* glsl */ `
      #include <lights_fragment_end>
      // The iris is lit through a clear, concentrating dome. Its fine
      // fibres scatter the bounced sand light back through the pupil rim.
      reflectedLight.indirectDiffuse *= vec3(1.86, 1.52, 1.25);
      // The sunlit gravel to either side of the head casts a glint below
      // the broader reflection of the water window. Each eye sees only the
      // patch on its side, too small to resolve in the filtered probe.
      vec3 mirrorRay = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
      vec3 glintAxis = normalize(vec3(eyeSide * .75 + .058, -.279, .643));
      float lobe = max(0., dot(mirrorRay, glintAxis));
      float glint = .206 * pow(lobe, 84.) + 2.89 * pow(lobe, 487.);
      float sky = max(0., dot(mirrorRay, normalize(vec3(-.822, .141, .627))));
      float windowEdge = smoothstep(.03, .52, mirrorRay.y);
      reflectedLight.indirectSpecular *= .23 + .96 * windowEdge;
      reflectedLight.indirectSpecular += vec3(.71,.92,1.) * (.22 * pow(sky, 133.) + .069 * windowEdge)
        + vec3(.94,1.,.95) * glint;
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
