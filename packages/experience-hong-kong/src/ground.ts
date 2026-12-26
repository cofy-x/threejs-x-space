import * as T from "three";
import { level, grade, step, type Source } from "./layout";
import type { Mirror } from "./mirror";

const asphalt = /* glsl */ `
uniform sampler2D reflection;
uniform sampler2D chips;
uniform mat4 reflectedView;
uniform float seconds;
uniform float mirrorHeight;
varying vec3 street;
float grit(vec2 p){return texture2D(chips,p/256.).r;}
vec3 splash(vec2 p) {
  vec2 q=floor(p);
  vec3 h=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
  h+=dot(h,h.yxz+33.33);
  vec3 rnd=fract((h.xxy+h.yzz)*h.zyx);
  vec2 d=fract(p)-.31-.38*rnd.xy;
  float age=fract(seconds*(1.41+.52*rnd.y)+rnd.z);
  float r=length(d), wave=r-.345*age;
  float energy=(1.-smoothstep(.25,.95,age))*(1.-smoothstep(.24,.315,r));
  float crest=sin(103.*wave)*(1.-smoothstep(.016,.081,abs(wave+.02)))*energy;
  float impact=(1.-smoothstep(.002,.025,r))*(1.-smoothstep(.0,.18,age));
  return vec3(d*crest/max(.027,r),.65*max(0.,crest)+impact);
}

vec3 surface(vec3 p, inout vec3 albedo, inout float rough, inout vec3 normal) {
  vec2 uv=p.xz; float s=-p.z;
  float pavement=step(.09,p.y-.065*max(-350.,p.z));
  float dist=distance(cameraPosition,p);
  float aggregate=grit(uv*217.);
  float grain=grit(uv*48.);
  float undulation=grit(uv*1.36)*.6+grit(uv*.46)*.4;
  float repair=step(.72,grit(uv*.34));
  float track=1.-smoothstep(.12,.52,abs(abs(abs(p.x)-2.13)-.79));
  float gutter=1.-smoothstep(.12,.26,abs(abs(p.x)-4.28));
  float dry=(1.-smoothstep(-5.83,-4.75,p.x))*step(-4.,s)*step(s,6.);
  vec2 tile=uv*vec2(3.45,6.9);
  tile.x+=.5*mod(floor(tile.y),2.);
  vec2 joint=abs(fract(tile)-.5);
  float seam=1.-smoothstep(.455,.5,max(joint.x,joint.y));
  float wear=grit(floor(tile)*2.3);
  albedo=mix(vec3(.012,.016,.022)*(.64+.45*repair+.34*track),vec3(.052,.051,.049)*(.61+.7*wear)*(.4+.6*seam),pavement);
  albedo*=.36+.83*aggregate+.48*grain;
  float marking=0.;
  if(pavement<.5){
    float x=abs(p.x);
    float crossing=min(min(abs(s-105.),abs(s-209.)),min(abs(s-295.),abs(s-370.)));
    float yellow=step(abs(abs(x-4.07)-.097),.046)*step(5.,crossing)*step(s,395.);
    float lane=step(x,.064)*step(mod(s+2.,5.7),2.7)*step(8.,crossing)*step(s,395.);
    float zebra=step(x,3.99)*step(abs(abs(crossing)-7.1),1.5)*step(mod(p.x+.21,.83),.44);
    float stopLine=step(abs(s-356.62),.16)*step(x,4.);
    marking=max(max(yellow,lane),max(zebra,stopLine))*(.37+.55*grain);
    albedo=mix(albedo,mix(vec3(.68,.68,.6),vec3(.93,.59,.064),yellow),marking);
    vec2 cover=vec2(x-1.04,mod(s+5.,15.)-7.5);
    float r=length(cover);
    if(r<.36){
      vec2 knurl=fract(mat2(21.,21.,-21.,21.)*cover);
      albedo=vec3(.048,.043,.038)*(.32+.84*step(.19,abs(knurl.x-.5))*step(.13,abs(knurl.y-.5)));
      if(abs(r-.327)<.009)albedo*=.16;
    }
    if(gutter>.6 && abs(mod(s+3.,8.)-4.)<.38){
      albedo=vec3(.08,.078,.065)*(.03+.74*step(.45,fract(s*18.)));
    }
  }
  float puddle=smoothstep(.45,.72,undulation+.22*gutter+.083*track-.14*pavement);
  float wet=(1.-dry)*(.41+.59*puddle);
  rough=mix(.58,.19,wet)+.021*grain;
  float close=1.-smoothstep(4.,17.,dist);
  float runoffZone=clamp(gutter+.55*step(4.24,abs(p.x))*step(abs(p.x),4.5),0.,1.);
  vec3 rain=vec3(0.);
  if(close>.0 && dry<1.){
    vec2 wash=uv+(vec2(grain,aggregate)-.5)*.004;
    rain=(splash(wash*2.14)+.79*splash(wash*3.24+3.73))*close*(1.-dry);
  }
  float sparkle=rain.z*rain.z*(.32+grain);
  albedo*=1.+.44*rain.z;
  albedo*=1.-.36*runoffZone;
  vec2 runoff=uv+vec2(.0,seconds*(.16+gutter*.89));
  vec2 slope=texture2D(chips,uv*.193).gb-.5;
  slope+=.57*(texture2D(chips,uv*.045).gr-.5);
  slope+=.41*(texture2D(chips,runoff*vec2(.21,.03)).gb-.5);
  slope*=.22+.83*(1.-wet)+.55*gutter;
  slope+=.58*rain.xy;
  float current=grit(runoff*vec2(118.,11.));
  slope.x+=runoffZone*(current-.5)*1.24;
  // Interrupt the broad specular lobes at the water line. This leaves
  // reflective crests in the headlight beam instead of a solid white patch.
  rough=clamp(rough+.095*rain.z+.079*(grain-.5)+runoffZone*(current-.56)*.26,.146,.73);
  vec2 facet=slope*vec2(.18,.092)*(.56+.46*wet);
  normal=normalize(normal+mat3(viewMatrix)*vec3(facet.x,0.,facet.y));
  vec4 clip=reflectedView*vec4(p,1.);
  vec2 q=clip.xy/max(clip.w,.0001);
  q+=slope*vec2(.012,.061)/(1.+.037*dist);
  vec2 offset=vec2(.001,.012)*(1.13-wet);
  float lod=clamp(rough*4.8+log2(mirrorHeight/650.),0.,4.);
  vec3 spec=textureLod(reflection,q,lod).rgb*.5;
  spec+=.25*(textureLod(reflection,q+offset,lod).rgb+textureLod(reflection,q-offset,lod).rgb);
  if(any(isnan(spec)) || any(isinf(spec)))spec=vec3(.018,.025,.04);
  vec3 viewDir=normalize(cameraPosition-p);
  float ndv=clamp(dot(vec3(0.,1.,s<350.?-.065:0.),viewDir),0.,1.);
  float f=.19+.81*pow(1.-ndv,3.5);
  float boundary=1.-smoothstep(.455,.5,max(abs(q.x-.5),abs(q.y-.5)));
  float correctPlane=1.-smoothstep(.2,1.8,abs(p.y-min(0.,.065*max(p.z,-350.))));
  if(cameraPosition.z> -350.) correctPlane*=1.-smoothstep(350.,372.,s);
  else correctPlane*=smoothstep(328.,350.,s);
  vec3 glints=vec3(.078,.11,.135)*sparkle*(.23+wet)+abs(rain.x)*vec3(.012,.016,.023);
  float pebbles=.42+.72*aggregate+.44*grain;
  float seams=mix(1.,.47+.55*seam,pavement);
  return glints+spec*boundary*correctPlane*f*(.105+wet*.95)*pebbles*seams*(1.-marking*.42);
}
`;

export function streets(scene: T.Scene, mirror: Mirror, source: Source) {
  const texels = new Uint8Array(256 * 256 * 4);
  let n = 19;
  for (let i = 0; i < texels.length; i++) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    texels[i] = n >>> 24;
  }
  const chips = new T.DataTexture(texels, 256, 256);
  chips.magFilter = T.LinearFilter;
  chips.minFilter = T.LinearMipmapLinearFilter;
  chips.wrapS = chips.wrapT = T.RepeatWrapping;
  chips.generateMipmaps = true;
  chips.needsUpdate = true;
  const road = new T.MeshStandardMaterial({ roughness: 0.4 });
  road.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, mirror.uniforms, { chips: { value: chips } });
    shader.vertexShader =
      "varying vec3 street;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nstreet=(modelMatrix*vec4(position,1.)).xyz;",
      );
    shader.fragmentShader =
      asphalt +
      shader.fragmentShader
        .replace(
          "#include <lights_physical_fragment>",
          `
      vec3 roadSpec = surface(street,diffuseColor.rgb,roughnessFactor,normal);
      #include <lights_physical_fragment>
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      outgoingLight += roadSpec;
      #include <opaque_fragment>
    `,
        );
  };
  function plane(l: number, r: number, a: number, b: number, high = false) {
    const h = high ? step : 0;
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [l, level(a) + h, -a, r, level(a) + h, -a, l, level(b) + h, -b, r, level(b) + h, -b],
        3,
      ),
    );
    geo.setIndex([0, 1, 2, 2, 1, 3]);
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, road);
    m.userData.noReflection = true;
    scene.add(m);
  }
  const parts: T.Matrix4[] = [],
    colors: T.Color[] = [];
  function block(x: number, h: number, s: number, w: number, y: number, d: number, color: number, tilt = 0) {
    const mat = new T.Matrix4().makeRotationX(tilt);
    mat.scale(new T.Vector3(w, y, d)).setPosition(x, h + level(s), -s);
    parts.push(mat);
    colors.push(new T.Color(color));
  }
  let from = -55;
  for (const [a, b] of [
    [100, 110],
    [204, 214],
    [290, 300],
    [350, 350],
    [365, 375],
    [396, 406],
  ] as const) {
    plane(-4.5, 4.5, from, a);
    if (b > a) plane(-108, 108, a, b);
    for (const side of [-1, 1]) {
      plane(
        side === -1 ? (from >= 350 ? -108 : -17) : 4.5,
        side === -1 ? -4.5 : from >= 350 ? 108 : 17,
        from,
        a,
        true,
      );
      for (let s = from; s < a; s++) {
        block(
          side * 4.59,
          0.059,
          s + 0.5,
          0.19,
          0.17,
          0.992,
          s % 5 === 0 ? 0x4f5051 : 0x716f66,
          grade(s + 0.5),
        );
      }
    }
    from = b;
  }
  plane(-108, 108, 406, 416, true);
  block(0, 0.05, 406, 216, 0.18, 0.12, 0x615e52);
  for (let i = 0; i < 21; i++) {
    const s = 4 + 18.5 * i;
    if ([105, 209, 295, 370].some((v) => Math.abs(s - v) < 6)) continue;
    const k = i % 2 === 0 ? 1 : -1;
    block(k * 4.73, 3.38, s, 0.095, 6.5, 0.095, 0x555850);
    block(k * 4.73, 0.57, s, 0.17, 0.96, 0.17, 0x42413e);
    block(k * 3.95, 6.6, s, 1.65, 0.064, 0.064, 0x7b7969);
    block(k * 3.24, 6.57, s, 0.46, 0.19, 0.83, 0x464847);
    source(k * 3.24, level(s) + 6.28, -s, 0xffbb75, 73);
    const lamp = new T.Mesh(
      new T.BoxGeometry(0.4, 0.071, 0.76),
      new T.MeshBasicMaterial({ color: new T.Color(5, 2.73, 1.22) }),
    );
    lamp.position.set(k * 3.24, level(s) + 6.455, -s);
    scene.add(lamp);
  }
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.46 }),
    parts.length,
  );
  parts.forEach((m, i) => {
    mesh.setMatrixAt(i, m);
    const color = colors[i];
    if (color) mesh.setColorAt(i, color);
  });
  mesh.userData.streetBatch = true;
  scene.add(mesh);
  return () => chips.dispose();
}
