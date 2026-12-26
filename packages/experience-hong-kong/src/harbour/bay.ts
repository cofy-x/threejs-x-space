import * as T from "three";
import { level } from "../layout";
import { Batch, light, random, type Surfaces } from "./geometry";

const sea = level(416) - 1.65;

const noise = /*glsl*/ `
float hash(vec2 p){
  vec3 p3 = fract(vec3(p.xyx)*.1031);
  p3 += dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float valueNoise(vec2 p){
  vec2 uv = fract(p), id = floor(p);
  uv = uv*uv*(3.-2.*uv);
  return mix(mix(hash(id),hash(id+vec2(1.,0.)),uv.x),
             mix(hash(id+vec2(0.,1.)),hash(id+1.),uv.x),uv.y);
}
`;

function heavens(group: T.Scene, clock: T.Uniform<number>) {
  const material = new T.ShaderMaterial({
    uniforms: { clock },
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix * vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:
      noise +
      `
      uniform float clock;
      varying vec3 ray;
      void main(){
        vec3 v=normalize(ray);
        float elevation=abs(v.y);
        vec2 uv=v.xz*2.2/(.15+elevation)+vec2(clock*.008,0.);
        float n=0.,amp=.55;
        for(int i=0;i<5;i++){
          n+=amp*valueNoise(uv); amp*=.51;
          uv=mat2(1.63,-1.24,1.24,1.63)*uv+4.3;
        }
        float cloud=smoothstep(.18,.81,n);
        vec3 haze=vec3(.066,.098,.14);
        vec3 base=mix(haze,vec3(.006,.015,.034),smoothstep(0.,.52,elevation+.22*(n-.47)));
        vec3 col=base*mix(.35,1.3,cloud)+vec3(.043,.023,.009)*exp(-7.*elevation)*cloud;
        float nearHorizon=(1.-smoothstep(.015,.19,v.y))*(1.-smoothstep(220.,365.,-cameraPosition.z));
        gl_FragColor=vec4(mix(col,vec3(.013,.034,.061),nearHorizon),1.);
      }`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(1, 28, 16), material);
  sky.frustumCulled = false;
  sky.renderOrder = 100;
  group.add(sky);
}

function skyline(group: T.Scene, mat: Surfaces) {
  const rand = random(1998),
    details = new Batch();
  const blocks: T.Matrix4[] = [];
  const colors: T.Color[] = [];
  const accents = [0xe84124, 0xffb349, 0xff6746, 0x5edaca, 0xffeed7, 0x7caeff];
  for (let layer = 0; layer < 3; layer++) {
    for (let x = -1330; x < 1330;) {
      const z = -1090 - 145 * layer - rand() * 60;
      const w = 19 + rand() * 42;
      const h = 17 + layer * 21 + Math.pow(rand(), 2.6) * (77 + 18 * layer);
      const d = 22 + rand() * 24;
      const color = accents[Math.floor(rand() * accents.length)] ?? 0xff8e47;
      const y = sea + h;
      const base = new T.Matrix4().makeScale(w, h, d).setPosition(x, sea + h * 0.5, z);
      blocks.push(base);
      colors.push(new T.Color().setRGB(rand(), layer * 0.33, rand()));
      details.box(x, y + 3, z, w * 0.66, 6, d * 0.75, 0x263740);
      if (h > 94) {
        details.box(x, y + 8, z, w * 0.21, 6, d * 0.35, 0x253441);
        details.box(x, y + 14, z, 1.3, 13, 1.3, 0x344656);
        details.box(x, y + 21, z, 1.6, 1.4, 1.6, light(0xff3717, 3.5));
      }
      if (rand() < 0.53) {
        details.box(x, y - 1, z + d * 0.5, w * 0.92, 1.25, 0.8, light(color, 0.8));
        if (rand() < 0.45)
          for (const side of [-1, 1]) {
            details.box(
              x + side * w * 0.46,
              y - h * 0.43,
              z + d * 0.5,
              1.14,
              0.85 * h,
              0.8,
              light(color, 0.74),
            );
          }
      }
      if (layer === 0) {
        details.box(x, sea + 3, z + 25, w * 1.2, 6, 12, 0x172839);
        for (let i = 0; i < 5; i++) {
          details.box(
            x - w * 0.5 + i * w * 0.2,
            sea + 6.8,
            z + 30,
            1.9,
            1.2,
            1,
            light(rand() > 0.45 ? 0xffbe65 : color, rand() * 5 + 1),
          );
        }
      }
      x += w + rand() * 17;
    }
  }
  // The brick railway clock tower and folded waterfront roof sit below
  // the hotel band. Both objects have relief and independent parallax.
  const amber = light(0xff9b44, 0.69);
  const x = -94;
  details.box(x, sea + 17, -1002, 10, 34, 10, 0x994825);
  for (const side of [-1, 1]) {
    details.box(x + side * 4.14, sea + 18, -996.8, 1.42, 34, 0.83, amber);
    details.box(x + side * 2.5, sea + 17, -996.8, 0.8, 22, 0.72, 0x562615);
  }
  details.box(x, sea + 35, -1002, 12, 4.3, 12, amber);
  details.rod([x, sea + 31, -996], [x, sea + 31, -995], 5.4, light(0xffdd95, 3.1));
  details.box(x, sea + 31, -994, 0.65, 3.8, 0.4, 0x37271a, 0, 0, 0.58);
  details.box(x, sea + 37.5, -1002, 8.6, 2.7, 8.6, 0x693427);
  details.rod([x, sea + 39, -1002], [x, sea + 47, -1002], 0.74, 0x452633);
  details.box(-13, sea + 7, -1012, 130, 14, 43, 0x394356);
  for (let i = 0; i < 17; i++) {
    const t = (i - 8) / 8,
      h = 18 + 14 * t * t;
    details.box(-13 + t * 62, sea + h * 0.5, -1012, 7.91, h, 40, 0x644840);
    details.box(-13 + t * 62, sea + h, -990, 8.69, 1.28, 4, amber, 0, 0, t * 0.43);
    details.box(-13 + t * 62, sea + 6, -989, 6.1, 2.64, 2, light(0xff9f55, 0.83));
  }
  // A jagged ridge behind the hotel towers catches the city's uplight.
  const ridge = new T.PlaneGeometry(4100, 550, 171, 1);
  const v = ridge.getAttribute("position");
  for (let i = 0; i < 172; i++) {
    const x = v.getX(i);
    v.setY(
      i,
      218 + 61 * Math.sin(x * 0.007) + 29 * Math.sin(x * 0.016) + 12 * Math.sin(x * 0.047) + rand() * 17,
    );
  }
  const hill = new T.Mesh(
    ridge,
    new T.ShaderMaterial({
      vertexShader: `varying vec2 coord; void main(){coord=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        noise +
        `varying vec2 coord; void main(){
      float mist=0.35*valueNoise(coord*vec2(.009,.028))+0.22*valueNoise(coord*.004);
      vec3 ridge=mix(vec3(.018,.035,.061),vec3(.070,.085,.13),mist+.22*smoothstep(90.,255.,coord.y));
      gl_FragColor=vec4(mix(vec3(.013,.034,.061),ridge,smoothstep(190.,355.,-cameraPosition.z)),1.);}`,
    }),
  );
  hill.position.set(0, sea, -1810);
  group.add(hill);
  details.mesh(group, mat.distant);

  // Project facade windows in metres. Area-filter the sills as they fall
  // below a pixel, then attenuate the whole block by its depth in rain.
  const towers = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      vertexShader: `
      varying vec3 seed;
      varying vec2 meters;
      varying float dist;
      void main(){
        vec4 world=instanceMatrix*vec4(position,1.);
        meters=vec2(dot(world.xz,abs(normal.zx)),world.y);
        seed=instanceColor;
        dist=length(world.xyz-cameraPosition);
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
      fragmentShader:
        noise +
        `
      varying vec3 seed;
      varying vec2 meters;
      varying float dist;
      void main(){
        vec2 uv=meters/vec2(1.86+seed.z*2.,3.03+seed.x*.6);
        vec2 box=abs(fract(uv)-.5);
        vec2 aa=max(vec2(.005),fwidth(uv)*.5);
        vec2 lit=1.-smoothstep(vec2(.3,.22)-aa,vec2(.3,.22)+aa,box);
        float windowId=hash(floor(uv)+seed.x*10.);
        float floorId=hash(vec2(floor(uv.y),seed.z)*12.);
        float bright=step(.61+.24*floorId,windowId);
        vec3 color=mix(vec3(1.,.49,.2),vec3(.45,.8,1.),seed.z*.7+.3*floorId);
        float transmittance=exp(-.00165*max(0.,dist-540.));
        vec3 surface=vec3(.004,.011,.022)*(seed.x+.35);
        surface+=color*bright*lit.x*lit.y*pow(windowId,5.)*2.3;
        vec3 tower=mix(vec3(.034,.05,.076),surface,transmittance);
        gl_FragColor=vec4(mix(vec3(.013,.034,.061),tower,smoothstep(190.,355.,-cameraPosition.z)),1.);
      }`,
    }),
    blocks.length,
  );
  blocks.forEach((m, i) => {
    towers.setMatrixAt(i, m);
    towers.setColorAt(i, colors[i] ?? new T.Color());
  });
  group.add(towers);
}

function vessel(group: T.Scene, mat: Surfaces) {
  const ferry = new T.Group(),
    b = new Batch(),
    rand = random(532);
  const hull = 0x103633,
    stripe = 0x225952,
    white = 0x90a9a3,
    black = 0x0b1d24;
  b.rounded(0, 0.49, 0, 33.7, 1.8, 8.55, 0.82, hull);
  b.rounded(0, 1.28, 0, 33.6, 0.32, 8.6, 0.14, black);
  b.rounded(0, 1.56, 0, 31.7, 0.37, 8.23, 0.18, stripe);
  for (const deck of [1.78, 4.17]) {
    const len = deck > 3 ? 28 : 30;
    b.rounded(0, deck + 2.15, 0, len + 1.7, 0.35, 8.1, 0.17, white);
    b.rounded(0, deck + 0.39, 0, len, 0.8, 7.92, 0.38, deck > 3 ? white : stripe);
    for (const side of [-1, 1]) {
      b.box(0, deck + 1.32, 3.58 * side, len - 0.42, 1.38, 0.09, light(0xffd68c, 1.8));
      for (let i = -10; i <= 10; i++) {
        const x = (i * len) / 21;
        b.box(x, deck + 1.34, side * 3.92, 0.16, 1.46, 0.14, black);
        if (rand() < 0.45) b.ball(x + 0.43, deck + 0.88, 3.75 * side, 0.36, 0.65, 0.29, 0x272524);
        if (i % 3 === 0) b.box(x, deck + 1.91, side * 3.95, 0.25, 0.12, 0.1, light(0xffeaaa, 5));
      }
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 11.5;
    b.rounded(x, 7.15, 0, 3.3, 1.76, 4, 0.32, white);
    b.box(x, 7.53, 0, 3.45, 0.74, 4.05, 0x253b3a);
    b.box(x, 8.09, 0, 4, 0.16, 4.45, stripe);
    b.rod([x, 7.5, 0], [x, 10.41, 0], 0.13, black);
    b.box(x, 10.4, 0, 0.21, 0.22, 0.22, light(0xfff9e1, 10));
    b.box(x, 7.48, 2.1, 0.24, 0.27, 0.2, light(side > 0 ? 0x1bfd96 : 0xfc2414, 5));
    b.rod([x, 10, 0], [0, 8, 0], 0.045, black, 0.045);
  }
  b.rod([0, 6.22, 0], [0, 9.1, 0], 2.4, hull);
  b.rod([0, 8.89, 0], [0, 9.4, 0], 2.54, black);
  b.rod([0, 7.6, 0], [0, 8, 0], 2.46, white);
  b.mesh(ferry, mat.distant);
  group.add(ferry);
  return ferry;
}

function water(group: T.Scene, scene: T.Scene, clock: T.Uniform<number>, boat: T.Vector3) {
  const target = new T.WebGLRenderTarget(512, 256, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const mirror = new T.PerspectiveCamera(),
    dir = new T.Vector3(),
    matrix = new T.Matrix4();
  const material = new T.ShaderMaterial({
    uniforms: {
      clock,
      boat: { value: boat },
      mirror: { value: matrix },
      reflection: { value: target.texture },
    },
    vertexShader: `
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:
      noise +
      `
      uniform sampler2D reflection;
      uniform mat4 mirror;
      uniform vec3 boat;
      uniform float clock;
      varying vec3 world;
      void main() {
        vec3 eye=cameraPosition-world;
        float dist=length(eye);
        // Three differently oriented surface bands, with an advected
        // trailing wake and short capillary waves at the bow.
        vec2 p=world.xz;
        vec2 hull=p-boat.xz;
        float wake=abs(hull.y)-max(0.,16.-hull.x)*.19;
        float crest=exp(-abs(wake)*.42)*smoothstep(-73.,-2.,hull.x)*(1.-smoothstep(15.,19.,hull.x));
        float broad=valueNoise(p*vec2(.34,1.32)+clock*vec2(.51,-.7));
        float shortWave=valueNoise(p*vec2(1.9,5.7)+clock*vec2(-.86,1.4));
        float drizzle=valueNoise(p*vec2(6.,17.)-clock*2.18);
        float slope=(broad-.5)*.75+(shortWave-.5)+(drizzle-.5)*.74+crest*.4;
        vec4 r=mirror*vec4(world,1.);
        vec2 uv=.5+.5*r.xy/max(.0001,r.w);
        vec2 offset=vec2(.016*(shortWave-.5),.119*slope);
        vec3 reflected=textureLod(reflection,uv+offset,0.65+abs(slope)).rgb;
        vec3 col=mix(vec3(.003,.016,.025),reflected,.35+.55*pow(clamp(1.-abs(eye.y/dist),0.,1.),4.));
        col=mix(vec3(.013,.034,.061),col,smoothstep(290.,360.,-cameraPosition.z));
        col+=vec3(.17,.22,.24)*crest*drizzle;
        col+=vec3(.012,.018,.019)*smoothstep(.19,.66,slope);
        gl_FragColor=vec4(col,1.);
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(3900, 900), material);
  mesh.position.set(0, sea, -866);
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.userData.noReflection = true;
  material.addEventListener("dispose", () => target.dispose());
  mesh.onBeforeRender = (renderer, _scene, camera) => {
    // Restrict this pass to the ship, sky and opposite shore. The projected
    // camera follows the water mirror in the Suzhou experience.
    if (camera.position.y <= sea || camera.position.z > -290) return;
    const prev = renderer.getRenderTarget();
    camera.getWorldDirection(dir);
    mirror.position.copy(camera.position);
    mirror.position.y = sea * 2 - camera.position.y;
    dir.y *= -1;
    mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    mirror.up.y *= -1;
    mirror.lookAt(dir.add(mirror.position));
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.projectionMatrix.elements[0] *= 0.84;
    mirror.projectionMatrix.elements[5] *= 0.84;
    mirror.updateMatrixWorld();
    matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    renderer.setRenderTarget(target);
    if (!renderer.autoClear) renderer.clear();
    renderer.render(group, mirror);
    renderer.setRenderTarget(prev);
  };
  scene.add(mesh);
  return mesh;
}

export function createBay(scene: T.Scene, mat: Surfaces) {
  const group = new T.Scene();
  scene.add(group);
  const clock = new T.Uniform(0);
  heavens(group, clock);
  const shore = new T.Scene();
  group.add(shore);
  skyline(shore, mat);
  const ferry = vessel(shore, mat);
  const ocean = water(group, scene, clock, ferry.position);
  group.traverse((obj) => {
    if (obj instanceof T.Mesh && obj.material instanceof T.MeshBasicMaterial) {
      obj.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
          outgoingLight=mix(vec3(.013,.034,.061),outgoingLight,smoothstep(190.,355.,-cameraPosition.z));
          #include <opaque_fragment>`,
        );
      };
    }
  });
  let epoch = -8,
    previous = 0,
    previousS = 0;
  return (time: number, s: number, cabS: number, signal: number) => {
    clock.value = time;
    ocean.visible = s > 285;
    shore.visible = s > 172;
    if (time < previous) epoch = -8;
    // A dock departure is cued before the cab can see the water.
    if (previousS < 135 && cabS >= 135 && cabS < 235) epoch = time;
    previousS = cabS;
    previous = time;
    if (signal >= -3 && signal < 0) epoch = time - signal - 27.5;
    ferry.position.set((((time - epoch + 182) * 1.58) % 675) - 350, sea + 0.13 * Math.sin(time * 1.1), -538);
    ferry.rotation.z = Math.sin(time * 0.7) * 0.012;
  };
}
