import * as T from "three";
import { cloudGLSL } from "./atmosphere.ts";

const common = /* glsl */ `
  uniform sampler2D relief;
  varying vec3 p;
  varying vec2 topo;
`;

// Closely spaced samples across the dissected eastern face of Cangshan.
// The outer bands use a coarser mesh but share edges with their neighbours.
export function ridges(uniforms: Record<string, T.IUniform>, mobile: boolean) {
  const geometry = new T.BufferGeometry();
  const coords: number[] = [],
    faces: number[] = [];
  let row = 0;
  const cols = mobile ? 164 : 228;
  for (const [start, end, rows] of [
    [-22000, -18500, 9],
    [-18500, -10500, 58],
    [-10500, -2000, 22],
    [-2000, -490, 9],
    [-490, 1200, 34],
    [1200, 3000, 13],
    [3000, 13000, 17],
  ] as const) {
    const n = mobile ? Math.ceil(rows * 0.69) : rows;
    for (let j = 0; j <= n; j++) {
      if (j === 0 && row > 0) continue;
      for (let i = 0; i <= cols; i++) {
        const u = (i / cols - 0.5) * 2;
        const x = 400 + 26400 * (0.24 * u + 0.76 * u * Math.sqrt(Math.abs(u)));
        const z = start + ((end - start) * j) / n;
        const v = row * (cols + 1) + i;
        coords.push(x, 0, z);
        if (i && row) faces.push(v - cols - 2, v - 1, v, v - cols - 2, v, v - cols - 1);
      }
      row++;
    }
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  geometry.setIndex(faces);
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      ${common}
      void main() {
        p = position;
        topo = (position.xz+vec2(26000.,22000.))/vec2(52800.,35000.);
        float h = textureLod(relief,topo,.14).b;
        float limit = length((p.xz-vec2(450.,-98.))*vec2(.84,2.));
        float apron = smoothstep(640.,2230.,limit);
        float lift = mix(1.13,1.56,smoothstep(6000.,11200.,-p.z));
        p.y = mix(-22.,(2300.*h*h-1.6)*lift,apron);
        // Eroded intermediate shoulders lead down to the hand-built fields.
        float shoulder = smoothstep(330.,730.,limit)*(1.-smoothstep(1050.,1920.,limit));
        float rock = 28.+10.*sin(.012*p.x+.008*p.z)+7.*sin(.024*p.z-.027*p.x);
        p.y += shoulder*(rock+13.)*smoothstep(-219.,130.,p.z);
        gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      ${common}
      ${cloudGLSL}
      uniform vec3 solar;
      uniform float seconds;
      uniform sampler2D waves;

      void main() {
        vec3 reliefSample = texture2D(relief,topo,-1.12).rgb;
        vec2 gradient = (reliefSample.rg-.5)*4.;
        // A local height difference measures exposure on projecting
        // spurs and sky occlusion in the folded valleys between them.
        float mean = textureLod(relief,topo,4.).b;
        float spur = smoothstep(-.046,.059,reliefSample.b-mean);
        vec3 n = normalize(vec3(gradient.x,.67,gradient.y));
        float distanceToEye = length(cameraPosition-p);
        float beam = sunlight(p,seconds);
        vec2 s = (p.xz+p.y*vec2(.46,-.29))*.001;
        vec3 erosion = texture2D(waves,s*.376).rgb;
        float detail = (erosion.r-.5)*.51+(texture2D(waves,s*1.27).g-.5)*.47;
        n=normalize(n+vec3(detail,(erosion.b-.5)*.32,erosion.g*.52-.26));
        vec3 patchwork = texture2D(waves,s*.045).rgb;
        vec3 forest = mix(vec3(.008,.022,.029),vec3(.084,.132,.067),patchwork.r);
        vec3 granite = mix(vec3(.049,.058,.069),vec3(.22,.215,.193),patchwork.g);
        float barren = smoothstep(1810.,3260.,p.y+(1.-n.y)*910.+(patchwork.b-.5)*960.);
        vec3 cover = mix(forest,granite,barren);
        float inland = 1.-smoothstep(1600.,4500.,distanceToEye);
        vec2 detailUV = (p.xz+p.y*vec2(.34,.81))*.007;
        vec3 clumps = texture2D(waves,detailUV).rgb;
        vec3 needles = texture2D(waves,detailUV*4.58).rgb;
        vec3 scrub = mix(vec3(.031,.054,.032),vec3(.19,.201,.091),clumps.b);
        float clearing = smoothstep(.42,.74,patchwork.r+.45*(erosion.g-.5)+.3*(clumps.r-.5));
        cover = mix(cover,scrub,clearing*inland);
        cover *= 1.+inland*((clumps.g-.5)*.86+(needles.b-.5)*.94);

        // The alluvial plain holds tiny whitewashed roofs and field strips.
        vec2 parcel = mat2(.945,.327,-.327,.945)*p.xz*vec2(.009,.017);
        vec3 cell = textureLod(waves,floor(parcel)/256.,0.).rgb;
        vec3 crop = mix(vec3(.12,.18,.082),vec3(.31,.28,.101),cell.g);
        float village = smoothstep(.51,.61,cell.r) * smoothstep(.36,.52,patchwork.b);
        vec3 roof = mix(vec3(.058,.076,.124),vec3(.81,.79,.72),patchwork.g);
        vec3 fields = mix(crop,roof,village);
        float low = (1.-smoothstep(27.,179.,p.y))*smoothstep(.85,.985,n.y)*smoothstep(2200.,4400.,distanceToEye);
        cover = mix(cover,fields,low);
        float lit = max(0.,dot(n,solar));
        vec3 colour = cover*(vec3(.37,.54,.76)+lit*beam*vec3(1.77,1.42,1.07));
        colour *= (1.+detail)*mix(.68,1.22,spur);
        float valley = .47 + .31*patchwork.r + .32*(1.-spur);
        float fog = 1.-exp(-distanceToEye*(.000012+.000022*valley*exp(-max(0.,p.y)*.0017)));
        vec3 haze = mix(vec3(.295,.52,.86),vec3(.31,.52,.72),low);
        colour = mix(colour,haze,fog);
        // Project a thin condensation sheet along the base of the upper
        // towers. A second, finer sample breaks up the leading edge.
        vec3 ray = normalize(p-cameraPosition);
        vec2 layer = vec2(atan(ray.x,-ray.z),ray.y)*vec2(.32,1.56);
        vec2 travel = layer - seconds*vec2(.00024,.000085);
        float tuft = textureLod(lowDeck,travel+vec2(.49,.53),1.8).r;
        float streak = textureLod(lowDeck,travel*vec2(1.71,1.27)+.37,1.25).r;
        float mist = (.57*tuft+.43*streak)*smoothstep(.103,.182,ray.y);
        mist *= smoothstep(8000.,13500.,distanceToEye);
        colour = mix(colour,vec3(.76,.885,1.02),mist*.29);
        if (any(isnan(colour)) || any(isinf(colour))) colour = haze;
        gl_FragColor = vec4(colour,1.);
      }
    `,
  });
  const ridges = new T.Mesh(geometry, material);
  ridges.name = "Cangshan and the Erhai basin";
  ridges.frustumCulled = false;
  ridges.renderOrder = 98;
  return ridges;
}
