import { BoxGeometry, Mesh, ShaderMaterial, Vector3, type Group } from "three";
import { air, instances, reflectionLayer, seeded, type Clock, type Lights, type Structure } from "./geometry";

const vertex = /* glsl */ `
  attribute vec4 site, span, style;
  varying vec3 world, normalWS;
  varying vec4 facade, finish;
  flat varying float seed;
  void main() {
    float c = cos(site.w), s = sin(site.w);
    mat2 turn = mat2(c,s,-s,c);
    vec3 offset = position*span.xyz;
    offset.xz = turn * offset.xz;
    world = site.xyz+offset;
    normalWS = normal;
    normalWS.xz = turn*normal.xz;
    vec2 size = vec2(abs(normal.x)*span.z + abs(normal.z)*span.x,span.y);
    facade = vec4(uv*size,size);
    finish = style;
    seed = span.w;
    gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
  }
`;

// Each apartment has its own light source, curtain and reveal. Windows smaller
// than a pixel fade into the average floor illumination instead of strobing.
const fragment = /* glsl */ `
  varying vec3 world, normalWS;
  varying vec4 facade, finish;
  flat varying float seed;
  uniform float time;
  ${air}
  float hash(vec2 p) {
    vec3 q = fract(p.xyx*vec3(.1031,.11369,.13787));
    q += dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
  }
  float block(float x, float halfwidth, float filterWidth) {
    return 1.-smoothstep(halfwidth-filterWidth,halfwidth+filterWidth,abs(x));
  }
  void main() {
    float old = 1.-step(.2,finish.x);
    float glass = step(.65,finish.x);
    float n = clamp(.45 - normalWS.x*.41 + normalWS.y*.6, .13,1.);
    vec3 concrete = mix(vec3(.026,.032,.056),vec3(.117,.097,.098),n);
    concrete *= .42+finish.y*.75;
    vec3 eye = normalize(world-cameraPosition);
    vec3 sky = reflect(eye,normalWS);
    float sunset = smoothstep(.88,1.,dot(normalize(sky.xz),vec2(-.49,-.872)));
    vec3 reflection = mix(vec3(.017,.034,.079),vec3(.51,.19,.099),sunset*.85);
    reflection *= (.56 + .45*smoothstep(20.,260.,world.y));
    vec2 uv = facade.xy;
    vec2 edge = min(uv,facade.zw-uv);
    float upper = facade.w-uv.y;
    vec2 pitch = vec2(mix(3.22,2.74,glass),mix(3.14,3.81,glass));
    vec2 repeat = max(vec2(1.),floor(facade.zw/pitch+.5));
    vec2 cells = uv*repeat/max(facade.zw,.01);
    vec2 id = floor(cells);
    vec2 tile = fract(cells)-.5;
    vec2 deriv = max(fwidth(cells),vec2(.0001));
    float span = max(deriv.x,deriv.y);
    float floorId = hash(vec2(seed,id.y));
    float room = hash(id+seed*97.);
    float tone = hash(id+seed+41.);
    float group = hash(vec2(floor(id.x/3.),id.y+seed));
    vec2 reveal = mix(vec2(.286,.263),vec2(.456,.37),glass);
    reveal.x *= mix(.65,1.04,step(.19,hash(vec2(seed,id.x))));
    float litPane = block(tile.x,reveal.x,min(.225,.47*deriv.x))
                  * block(tile.y,reveal.y,min(.22,.47*deriv.y));
    float mullion = block(tile.x,.023,.4*deriv.x) * (1.-smoothstep(.02,.16,span));
    float revealShade = .69+.31*step(-.22,tile.y);
    float density = finish.z * (.52+floorId*.83);
    float occupied = step(mix(room,group,.34*glass),density);
    float shutter = smoothstep(.05,.13,sin(time*.19+room*49.));
    occupied *= 1.-.94*step(.966,tone)*shutter;
    vec3 lamp = mix(vec3(1.,.366,.101),vec3(1.,.76,.54),tone);
    if(tone>.805) lamp = mix(vec3(.39,.565,.88),vec3(.98,.95,.82),floorId);
    vec3 lighting = lamp * occupied * (old*.14+.19+2.42*pow(hash(id+seed*5.7),3.));
    float recess = mod(id.x+floor(seed),5.)<1. ? .61 : 1.;
    vec3 wall = mix(concrete,reflection*.49,glass);
    wall *= recess;
    vec3 pane = reflection*(.43+tone*.64)*(.5+.5*glass)+lighting;
    vec3 col = mix(wall,pane*revealShade,litPane*(1.-.78*mullion));
    float visible = 1.-smoothstep(.59,1.65,span);
    col = mix(wall + density*vec3(.28,.17,.103),col,visible);
    float trim = max(.14,fwidth(uv.x)*.55);
    float floorTrim = max(.14,fwidth(uv.y)*.55);
    if (old>.5) {
      vec2 stone = floor(vec2(uv.x*3.+.5*mod(floor(uv.y*9.),2.),uv.y*9.));
      float stain = hash(vec2(floor(uv.x*1.5),seed));
      float frame = block(tile.y-.11,.026,.49*deriv.y);
      float blind = (.12+.16*hash(floor(uv*vec2(6.,.46))))*(.3+.7*floorId);
      col *= 1.-litPane*(.73*frame+blind)*(1.-smoothstep(.12,.4,span));
      col *= (.81+.25*hash(stone)+.16*stain) * (.54+.46*smoothstep(0.,1.5,upper));
      col *= .31+.69*smoothstep(0.,6.,uv.y);
    } else {
      float line = block(edge.x,.64,trim);
      if(finish.w>1.) {
        float bays = abs(fract(uv.x*.165)-.5);
        col += vec3(.48,.22,.071)*block(bays,.041,.1);
      }
      float parapet = block(upper,1.18,floorTrim);
      float band = block(upper-5.2,.56,floorTrim);
      vec3 accent = mix(vec3(.75,.97,1.36),vec3(2.25,.89,.233),step(.31,fract(seed)));
      float strips = step(.685,finish.w)*line*(.38+.62*smoothstep(.0,.64,uv.y/facade.w));
      float crown = step(.31,finish.w)*(parapet+.61*band);
      col += accent*(strips+crown)*finish.w;
      col *= .84 + .16*smoothstep(0.,1.4,edge.x);
      col *= .71+.29*smoothstep(-71.,-3.,world.y);
    }
    if (normalWS.y>.5) col=concrete*.91;
    gl_FragColor = vec4(aerial(col,world),1.);
  }
`;

export class Blocks {
  private readonly site: number[] = [];
  private readonly span: number[] = [];
  private readonly style: number[] = [];
  private readonly rand = seeded(7027);

  block(
    x: number,
    z: number,
    bottom: number,
    top: number,
    w: number,
    d: number,
    angle: number,
    type: number,
    density: number,
    trim: number,
  ) {
    this.site.push(x, (bottom + top) / 2, z, angle);
    this.span.push(w, top - bottom, d, this.rand(1, 197));
    this.style.push(type, this.rand(0.06, 0.99), density, trim);
  }

  add(group: Group, time: Clock, mirrored: boolean) {
    const geo = instances(new BoxGeometry(), {
      site: [this.site, 4],
      span: [this.span, 4],
      style: [this.style, 4],
    });
    const mesh = new Mesh(
      geo,
      new ShaderMaterial({
        uniforms: { time },
        vertexShader: vertex,
        fragmentShader: fragment,
      }),
    );
    if (mirrored) mesh.layers.enable(reflectionLayer);
    mesh.frustumCulled = false;
    group.add(mesh);
  }
}

/** Build from transects across the opposite bank. Successively coarser blocks
 * climb rolling terrain, with a low saddle behind the bridge. */
export function skyline(blocks: Blocks, steel: Structure, lights: Lights, mobile: boolean) {
  const rand = seeded(13025);
  // Both bends close the sightline along the valley at grazing angles.
  // Overlap the far retaining wall behind a sloping headland on each side.
  const bend = seeded(9621);
  for (const dir of [-1, 1]) {
    for (let i = 0; i <= 26; i++) {
      const z = 190 - i * 46;
      const start = 482 + 0.59 * i * i + 1320 * Math.max(0, i / 26 - 0.2) ** 0.85 + Math.sin(i * 0.57) * 85;
      for (let j = 0; j < 8; j++) {
        const x = dir * (start + j * 66);
        const roof = -93 + Math.sin(i * 0.53) * 24 + bend(9, 130) + j * 17;
        blocks.block(
          x,
          z,
          -118,
          roof,
          bend(52, 90),
          bend(44, 68),
          bend(-0.35, 0.35),
          0.53,
          bend(0.09, 0.48),
          bend(0.07, 0.7),
        );
        if (j === 0) {
          const back = new Vector3(x, -98, z);
          steel.bar(new Vector3(x - dir * 54, -98, z), back, 54, [0.03, 0.035, 0.056], 22);
          lights.lamp(new Vector3(x - dir * 51, -81, z), [4, 1.93, 0.82], 14);
        }
      }
    }
  }
  const major = [
    [-827, 1370, 218, 71],
    [-691, 1270, 271, 58],
    [-581, 1322, 354, 68],
    [-498, 1375, 240, 56],
    [-338, 1403, 300, 69],
    [-219, 1280, 205, 50],
    [115, 1340, 233, 62],
    [862, 1248, 285, 63],
    [939, 1290, 219, 51],
  ] as const;
  for (let row = 0; row < (mobile ? 12 : 19); row++) {
    const depth = 1015 + row * 63 + row * row * 5.84;
    const step = 47 + row * 3.1;
    const limit = Math.min(5600, depth * 2.86);
    for (let x = -limit; x < limit; x += step) {
      const d = depth + rand(-14, 13);
      if (d > 1195 && d < 1440 && major.some(([cx]) => Math.abs(x - cx) < 66)) continue;
      if (d < 1200 && Math.abs(x + 330) < 40) continue;
      const hill = Math.min(1, row * 0.13);
      const belt = 0.43 + 0.32 * Math.sin(x * 0.008 + row * 0.09) + 0.25 * Math.cos(x * 0.014 + row * 0.31);
      const business = Math.exp(-(((x / d + 0.41) * 3.6) ** 2));
      const ledge = row === 0 ? -69 : -62 + hill * (42 + 99 * belt);
      const peak =
        (12 + Math.min(1, 0.06 + row * 0.21) * (37 + 112 * rand() + 48 * business)) * (0.65 + 0.56 * belt);
      const roof = ledge + peak + rand(3, 32);
      const density = rand(0.18, 0.52);
      const yaw = Math.round(rand(-2.8, 2.8)) * 0.23 + rand(-0.07, 0.07);
      const w = step * rand(0.52, 0.96);
      const z = -d;
      const type = rand(0.26, 0.89);
      const trim = rand() ** 2 * (row > 8 ? 0.22 : 1);
      blocks.block(x, z, -107, roof, w, step * rand(0.48, 0.81), yaw, type, density, trim);
      if (row < 8 && rand() < 0.61) {
        blocks.block(x, z, roof - 0.5, roof + rand(3, 14), w * 0.58, step * 0.381, yaw, type, density, trim * 0.47);
      }
      if (row < 7 && rand() < 0.162) {
        const p = new Vector3(x, roof + 5, z);
        lights.lamp(p, [2.65, 0.093, 0.042], 9, p, -rand(0.34, 0.68), rand());
      }
    }
  }

  for (const [x, d, h, w] of major) {
    const z = -d;
    const yaw = rand(0.19, 0.59);
    const taper = x === -581 || x === 862;
    const ledge = h - (taper ? 84 : rand(11, 37));
    const floating = x === -691 || x === 115;
    blocks.block(x, z, -100, ledge, w, w * 0.94, yaw, 1, 0.4, floating ? 1.04 : rand(0.49, 0.81));
    if (taper) {
      for (let j = 0; j < 4; j++) {
        const size = w * (0.88 - j * 0.157);
        blocks.block(x, z, ledge + j * 21, ledge + (j + 1) * 21, size, size * 0.95, yaw, 1, 0.28, 0.95);
      }
    } else {
      blocks.block(x, z, ledge, h - 7, w * 0.89, w * 0.81, yaw, 1, 0.36, 0.97);
      if (!floating) blocks.block(x, z, h - 7, h, w * 0.71, w * 0.68, yaw, 0.8, 0.52, 0.75);
      else steel.bar(new Vector3(x, h - 7, z), new Vector3(x, h, z), w * 0.75, [0.78, 0.39, 0.14], w * 0.75);
    }
    const p = new Vector3(x, h + (taper ? 58 : rand(8, 17)), z);
    steel.bar(new Vector3(x, h, z), p, 2.62, [0.38, 0.303, 0.315], 2, 1.1, 1.1);
    lights.lamp(p, [4, 0.09, 0.041], 10, p, -0.44, rand());
    for (const side of [-1, 1]) {
      const dx = side * w * 0.44;
      blocks.block(
        x + dx * Math.cos(yaw),
        z + dx * Math.sin(yaw),
        -100,
        ledge - 48,
        w * 0.28,
        w * 0.774,
        yaw,
        0.91,
        0.34,
        0.306,
      );
    }
  }

  // A cluster of parallel towers tied by a glazed skywalk on the river bend.
  for (let i = 0; i < 4; i++) {
    const x = 553 + i * 54,
      z = -1180 + i * 13;
    blocks.block(x, z, -100, 173, 41, 57, 0.23, 1, 0.39, 0.84);
    blocks.block(x, z, 173, 181, 32, 50, 0.23, 1, 0.35, 0.72);
  }
  blocks.block(635, -1160, 157, 179, 238, 64, 0.233, 1, 0.55, 0.62);
}
