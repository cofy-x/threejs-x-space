import { BackSide, BoxGeometry, Mesh, RepeatWrapping, ShaderMaterial, TextureLoader } from "three";
const cloudsUrl = new URL("../assets/cumulus.webp", import.meta.url).href;

// The LUT stores extinction, square root of single + multiple sunlight
// scattering, and skylight scattering. Keep all three independent until shading.
export const skyShader = /* glsl */ `
  uniform sampler2D clouds;
  vec3 skyLight(vec3 d) {
    float h = max(d.y, 0.0);
    vec3 solar = normalize(vec3(.112,.36,-1.));
    float distanceToSun = length(d-solar);
    float sunset = exp(-2.8*distanceToSun);
    float gleam = exp(-18.*distanceToSun);
    vec2 uv = vec2(.5 + atan(d.x, -d.z) * .159154943, asin(min(1., h)) * .636619772);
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

    vec3 blue = mix(vec3(.113,.343,.765),vec3(.61,.815,1.035), exp(-h*3.9));
    vec3 clear = mix(blue,vec3(.98,.85,.68),exp(-h*7.));
    clear += vec3(.99,.64,.30)*sunset;
    vec3 bank = vec3(.33,.42,.54)*cover + vec3(.34,.46,.62)*scatter +
      mix(vec3(1.64,1.48,1.19),vec3(2.6,1.92,1.21),sunset)*light;
    vec3 col = clear*(1.-cover)+bank;
    vec3 haze = mix(col,vec3(.89,.85,.79),1.-exp(-.018/max(.004,h)));
    float disk = 1.-smoothstep(.0039,.0059,distanceToSun);
    return haze+(1.-.94*cover)*vec3(1.,.75,.42)*(gleam*3.8+disk*86.);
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
