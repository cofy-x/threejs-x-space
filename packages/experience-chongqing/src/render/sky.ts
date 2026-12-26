import {
  BufferGeometry,
  Float32BufferAttribute,
  DoubleSide,
  type Scene,
  BackSide,
  BoxGeometry,
  Mesh,
  RepeatWrapping,
  ShaderMaterial,
  TextureLoader,
} from "three";
const cloudsUrl = new URL("../assets/storm.webp", import.meta.url).href;

// The LUT stores extinction, square root of single + multiple sunlight
// scattering, and skylight scattering. Keep all three independent until shading.
export const skyShader = /* glsl */ `
  uniform sampler2D clouds;
  uniform float clock;
  vec3 skyLight(vec3 d) {
    float h = max(d.y, 0.0);
    float facing = max(0.0, dot(d.xz, vec2(-.197, -.9804)));
    float sunset = pow(facing, 3.6);
    float gleam = exp(-length(vec2(d.x + .175, h - .02)) * 7.) * sunset;
    vec2 uv = vec2(.524 + clock*.000037 + atan(d.x, -d.z) * .159154943, asin(min(1., h)) * .636619772);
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

    vec3 blue = mix(vec3(.033,.065,.177), vec3(.159,.25,.66), exp(-h*3.1));
    vec3 clear = mix(blue, vec3(.42,.25,.53), exp(-h*7.0));
    clear += vec3(1.8,.34,.076) * sunset * exp(-h*6.4);
    clear += vec3(1.53,.54,.28) * gleam;

    vec3 shadow = mix(vec3(.032,.043,.104), vec3(.067,.043,.12), sunset);
    vec3 soft = mix(vec3(.072,.096,.19), vec3(.144,.115,.178), sunset);
    vec3 hot = mix(vec3(2.59,.66,.19), vec3(.59,.171,.22), smoothstep(.27,.64,h));
    vec3 sunward = mix(vec3(.126,.087,.155), hot, .055+.945*sunset);
    vec3 bank = shadow*cover + soft*scatter + sunward*pow(light,1.22)*1.58;
    vec3 col = clear*(1.-cover) + bank;

    float air = 1.-exp(-.022/max(.005,h));
    col += vec3(.87,.185,.032)*sunset*exp(-abs(h-.122)*12.);
    vec3 horizon = mix(vec3(.275,.31,.61), vec3(1.54,.525,.261), sunset);
    return mix(col, horizon + vec3(2.4,.94,.19)*gleam, air);
  }
`;

export async function createSky() {
  const clouds = await new TextureLoader().loadAsync(cloudsUrl);
  clouds.wrapS = RepeatWrapping;
  const material = new ShaderMaterial({
    uniforms: { clock: { value: 0 }, clouds: { value: clouds } },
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

// Three broken ridgelines beyond the floodplain. Their bases disappear
// into the warmer, much more humid air below the summit line.
export function ridges(scene: Scene) {
  for (let layer = 0; layer < 3; layer++) {
    const radius = 4800 + 3600 * layer;
    const positions = [],
      indices = [];
    for (let i = 0; i <= 2048; i++) {
      const a = (i * Math.PI) / 1024;
      let h = 0.052 + 0.024 * layer;
      for (let j = 0; j < 8; j++) h += 0.032 * Math.sin(a * (7 * 2 ** j + 1) + layer * 3 + j * 1.3) * 0.52 ** j;
      for (const y of [-0.45, h]) positions.push(radius * Math.sin(a), radius * y, -radius * Math.cos(a));
      if (i > 0) {
        const k = i * 2;
        indices.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    const mat = new ShaderMaterial({
      side: DoubleSide,
      vertexShader: `
        varying vec3 pos;
        void main() {
          pos=position;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec3 pos;
        void main(){
          vec3 d = normalize(pos);
          float sunset=pow(max(0.,dot(d,vec3(-.2,0.,-.98))),4.);
          vec3 haze=mix(vec3(.185,.19,.34),vec3(.895,.374,.29),sunset);
          float mist=.049*sin(17.*d.x+63.*d.y)+.041*cos(47.*d.x+123.*d.y);
          haze*=1.+mist;
          vec3 crest=mix(vec3(.054,.079,.151),vec3(.248,.134,.193),sunset);
          gl_FragColor=vec4(mix(crest,haze,clamp(${(layer * 0.22).toFixed(2)}+.63*exp(-max(d.y,0.)*11.),0.,1.)),1.);
        }`,
    });
    const hill = new Mesh(geo, mat);
    hill.renderOrder = 90;
    scene.add(hill);
  }
}
