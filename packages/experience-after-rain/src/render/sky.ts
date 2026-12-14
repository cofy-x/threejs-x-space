import { BackSide, BoxGeometry, Mesh, RepeatWrapping, ShaderMaterial, TextureLoader } from "three";
const cloudsUrl = new URL("../assets/cumulus.webp", import.meta.url).href;

// The LUT stores extinction, square root of single + multiple sunlight
// scattering, and skylight scattering. Keep all three independent until shading.
export const skyShader = /* glsl */ `
  uniform sampler2D clouds;
  vec3 skyLight(vec3 d) {
    float h = max(d.y, 0.0);
    float facing = max(0.0, dot(d.xz, vec2(.085, -.9964)));
    float sunset = pow(facing, 3.6);
    float gleam = exp(-length(vec2(d.x - .11, h - .02)) * 7.) * sunset;
    vec2 uv = vec2(.472 + atan(d.x, -d.z) * .159154943, asin(min(1., h)) * .636619772);
    // Longitude wraps by one full turn behind the viewer. An implicit
    // derivative there would select the coarsest mip and draw a bright seam.
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x+.5);
    dy.x -= floor(dy.x+.5);
    // At the zenith many longitudes converge onto a few pixels.
    dx.x = clamp(dx.x,-.004,.004);
    dy.x = clamp(dy.x,-.004,.004);
    vec3 c = textureGrad(clouds, uv, dx, dy).rgb;
    c *= 1.-smoothstep(.974,1.,h);
    float cover = c.r;
    float light = min(c.g * c.g, cover);
    float scatter = min(c.b, cover);

    vec3 blue = mix(vec3(.008,.034,.122), vec3(.095,.28,.63), exp(-h*3.1));
    vec3 clear = mix(blue, vec3(.34,.24,.46), exp(-h*7.0));
    clear += vec3(1.44,.22,.056) * sunset * exp(-h*7.55);
    clear += vec3(2.16,.65,.1) * gleam;

    vec3 shadow = mix(vec3(.018,.023,.061), vec3(.049,.032,.083), sunset);
    vec3 soft = mix(vec3(.072,.096,.19), vec3(.17,.048,.073), sunset);
    vec3 hot = mix(vec3(2.96,.5,.038), vec3(1.35,.143,.112), smoothstep(.27,.64,h));
    vec3 sunward = mix(vec3(.126,.087,.155), hot, .055+.945*sunset);
    vec3 bank = shadow*cover + soft*scatter + sunward*pow(light,1.22)*1.58;
    vec3 col = clear*(1.-cover) + bank;

    float air = 1.-exp(-.012/max(.005,h));
    vec3 horizon = mix(vec3(.275,.31,.61), vec3(1.54,.362,.11), sunset);
    return mix(col, horizon + vec3(2.4,.94,.19)*gleam, air);
  }
`;

export async function createSky() {
  const clouds = await new TextureLoader().loadAsync(cloudsUrl);
  clouds.wrapS = RepeatWrapping;
  const material = new ShaderMaterial({
    uniforms: { clouds: { value: clouds } },
    side: BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 direction;
      void main() {
        direction = position;
        vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position = clip.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 direction;
      ${skyShader}
      void main() {
        gl_FragColor = vec4(skyLight(normalize(direction)), 1.);
      }
    `,
  });
  const sky = new Mesh(new BoxGeometry(2, 2, 2), material);
  sky.name = "Scattering above the roofs";
  sky.frustumCulled = false;
  sky.renderOrder = 100;
  return sky;
}
