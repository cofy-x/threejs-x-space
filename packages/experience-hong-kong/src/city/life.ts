import * as T from "three";
import { type Face, type Street, half, iron, steel, brass } from "./frame";
import { cut, portrait, weave } from "../human";
import { cleaner, patron } from "./people";
import { canopy } from "./block";
import { level, step } from "../layout";

const milk = 0xffe6b6;
const ceramic = 0xffebcd;

const skin = 0xb98263;

function placeSetting(f: Face, u: number, d: number) {
  for (const i of [-1, 1]) {
    const x = u + 0.222 * i;
    f.rod([x, 0.787, d], [x, 0.804, d], 0.068, ceramic);
    f.oval(x, 0.834, d, 0.194, 0.084, 0.194, ceramic);
    f.rod([x, 0.833, d], [x, 0.868, d], 0.107, ceramic);
    f.rod([x, 0.865, d], [x, 0.896, d], 0.124, ceramic);
    f.rod([x, 0.879, d], [x, 0.884, d], 0.125, 0x3a777c);
    f.oval(x, 0.892, d, 0.225, 0.011, 0.225, 0x743921);
    for (let j = 0; j < 12; j++) {
      const dx = 0.085 * Math.cos(j * 8),
        dz = 0.078 * Math.sin(j * 8);
      f.oval(x + dx, 0.898, d + dz, 0.025, 0.012, 0.017, j % 3 ? 0xdbbb73 : 0x70943f);
      f.rod([x + dx * 0.53, 0.9, d + dz * 0.4], [x - dz * 0.57, 0.901, d + dx * 0.38], 0.0029, 0xe5c988);
    }
    f.rod([x, 0.78, d + 0.217], [x, 0.913, d + 0.217], 0.041, brass);
    f.rod([x, 0.849, d + 0.217], [x, 0.897, d + 0.217], 0.042, ceramic);
  }
  for (const i of [-1, 0, 1]) {
    const x = u + i * 0.089;
    f.rod([x, 0.776, d - 0.352], [x, 0.91, d - 0.352], 0.037, i === 0 ? 0xbb331c : 0x4f281b);
    f.rod([x, 0.802, d - 0.352], [x, 0.846, d - 0.352], 0.038, ceramic);
    f.rod([x, 0.89, d - 0.352], [x, 0.952, d - 0.352], 0.021, i === 0 ? milk : 0xe52918);
  }
  f.label(u, 0.924, d + 0.397, 0.167, 0.267, 32, 0.87);
}

function fan(f: Face, u: number, d: number) {
  const { w } = f;
  f.rod([u, 2.432, d], [u, 3.197, d], 0.024, steel);
  f.oval(u, 2.51, d, 0.292, 0.205, 0.292, 0x774529);
  const mesh = new T.InstancedMesh(w.cube, w.paint, 3);
  mesh.position.set(...f.pos(u, 2.456, d));
  const o = new T.Object3D();
  for (let j = 0; j < 3; j++) {
    const a = (j * 2 * Math.PI) / 3;
    o.position.set(0.418 * Math.sin(a), 0, 0.418 * Math.cos(a));
    o.scale.set(0.146, 0.018, 0.715);
    o.rotation.set(0, a, 0.117);
    o.updateMatrix();
    mesh.setMatrixAt(j, o.matrix);
    mesh.setColorAt(j, new T.Color(0x946543));
  }
  w.scene.add(mesh);
  w.updates.push((t, s) => {
    mesh.visible = s < 30;
    mesh.rotation.y = t * 3.21;
  });
}

// Near glass carries beads and mist. Intersect reflected rays with the opposing fascia
// in street coordinates so the pharmacy lettering slides across the pane as you walk.
function shopWindow(f: Face) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { sign: { value: f.w.ink }, clock: { value: 0 } },
    vertexShader: `
      varying vec3 pt;
      varying vec2 pane;
      void main() {
        vec4 p=modelMatrix*vec4(position,1.);
        pt=p.xyz;
        pane=position.xy;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader: `
      varying vec3 pt;
      varying vec2 pane;
      uniform sampler2D sign;
      uniform float clock;
      vec2 seed(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.xx+q.yz)*q.zy);
      }
      float haze(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(seed(i).x,seed(i+vec2(1,0)).x,f.x),
                   mix(seed(i+vec2(0,1)).x,seed(i+1.).x,f.x),f.y);
      }
      vec3 bead(vec2 d,float radius,float pixel) {
        float cap=1.-smoothstep(max(0.,radius-pixel),radius+pixel,length(d));
        cap*=min(1.,radius/pixel);
        return vec3(clamp(d/radius,-1.,1.)*cap,cap);
      }
      void main(){
        float pixel=max(.00025,.58*length(fwidth(pane)));
        float chill=haze(pane*vec2(4.,2.5))+.35*haze(pane*vec2(19.,8.));
        // Stationary beads cluster on cold patches. Keep their radii independent of position.
        vec2 p=mat2(.8,.6,-.6,.8)*pane*36.;
        vec2 rnd=seed(floor(p)), size=seed(floor(p)+71.);
        vec2 d=(fract(p)-.12-.76*rnd)/36.;
        vec3 drop=bead(mat2(.8,-.6,.6,.8)*d,.00045+.002*size.x*size.x,pixel)
                  *smoothstep(.57,.95,size.y+.42*chill);

        // A moving bead clears a narrow wandering path with pinpricks left in its wake.
        float lane=floor(pane.x*10.);
        vec2 stream=seed(vec2(lane,3.7));
        float phase=clock*(.035+.11*stream.y)+stream.x*8.;
        float y=fract(pane.y+phase+.045*sin(phase*16.))-.16;
        float x=pane.x-(lane+.12+.76*stream.x)*.1
                +.002*sin(pane.y*52.+lane)+.0006*sin(pane.y*157.);
        float wet=smoothstep(.16,.8,stream.y)*(1.-smoothstep(.02,.42,y))*step(0.,y);
        float trail=wet*(1.-smoothstep(.0004,.003+pixel,abs(x)));
        float fleck=seed(vec2(lane,floor(pane.y*94.))).x;
        vec2 speck=vec2(x,(fract(pane.y*94.)-.5)/94.);
        drop=drop*(1.-trail)+bead(speck,.0014*fleck+.0001,pixel)*wet
             +bead(vec2(x,y*.72),.001+.0026*stream.y,pixel)*smoothstep(.16,.8,stream.y);
        vec3 v=normalize(pt-cameraPosition);
        vec3 n=normalize(vec3(1.,drop.y*.12,drop.x*.12));
        vec3 r=reflect(v,n);
        vec3 hit=pt+r*(7.-pt.x)/max(.001,r.x);
        vec2 coord=(vec2(-hit.z,hit.y)-vec2(8.3,2.96))/vec2(8.42,.85)+.5;
        vec3 light=vec3(.15,.19,.21);
        if(all(lessThan(abs(coord-.5),vec2(.5)))) {
          vec2 uv=vec2(.5+.5*coord.x,.5625+coord.y*.0625);
          light+=3.2*texture2D(sign,uv).rgb+.7*texture2D(sign,uv+vec2(.0014,.0004),1.5).rgb;
        }
        float rim=min(.98-abs(pane.y),abs(fract((pane.x-.32)*.49+.5)-.5)*2.);
        float fog=smoothstep(.58,1.8,chill+.91*exp(-5.*rim)+.18*abs(pane.y))*(1.-trail);
        float glint=max(0.,dot(drop.xy,vec2(.34,-.94)));
        float edge=pow(1.-max(0.,-v.x),3.);
        gl_FragColor=vec4(light+glint*(.75+1.65*glint)+.095*trail,
                          .046+.22*edge+.23*fog+.19*drop.z+.10*trail);
      }
    `,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(7.58, 1.96), material);
  mesh.rotation.y = f.yaw;
  mesh.position.set(...f.pos(0.62, 1.549, 0.039));
  f.w.scene.add(mesh);
  f.w.updates.push((t, s) => {
    mesh.visible = s < 24;
    if (material.uniforms.clock) material.uniforms.clock.value = t;
  });
}

export function cafe(f: Face) {
  const { w } = f;
  const mint = 0x90c8aa;
  const vinyl = 0x9b2f21;
  const teak = 0x713c2b;
  const trim = 0xb99a6d;
  f.box(0, -0.165, -2.74, 10, 0.414, 5.65, 0xc6aa85, w.tile);
  f.box(0, 1.98, -5.55, 10, 4.12, 0.21, mint, w.tile);
  f.box(0, 3.77, -2.67, 10, 1.06, 5.87, 0xcfb59a);
  f.box(0, 3.67, 0.392, 9.84, 1.19, 0.303, teak);
  f.label(0, 3.67, 0.555, 9.68, 1.092, 16, 2.9);
  for (const a of [-1, 1]) {
    f.box(a * 4.89, 1.783, -2.63, 0.22, 4.338, 5.661, mint, w.tile);
    f.box(a * 4.78, 1.74, 0.067, 0.355, 4.23, 0.19, 0x719786, w.tile);
  }
  f.box(0.62, 0.103, -0.119, 7.68, 0.854, 0.31, 0x4d8272, w.tile);
  f.box(0.62, 0.505, 0.023, 7.88, 0.097, 0.236, teak);
  canopy(f, 10, 2.05, 0x625142);
  w.reach = 42;
  for (const u of [-4.4, -3.19, -1.18, 0.942, 2.94, 4.49]) f.box(u, 1.517, 0.047, 0.084, 3.031, 0.126, trim);
  for (const v of [0.54, 2.29, 2.58, 2.91]) f.box(0, v, 0.053, 9.58, 0.066, 0.117, trim);
  f.box(-3.86, 1.259, -0.17, 1.194, 2.772, 0.13, 0x2e472e, w.glass);
  f.rod([-3.42, 0.99, 0.111], [-3.42, 1.39, 0.111], 0.023, brass);
  f.label(-3.717, 1.768, 0.044, 0.492, 0.36, 38, 0.9);
  shopWindow(f);
  for (const u of [-3.08, 0, 3.08]) {
    f.box(u, 3.062, -1.473, 1.76, 0.106, 0.433, brass);
    for (const d of [-1.55, -1.368]) f.rod([u - 0.813, 2.99, d], [u + 0.813, 2.99, d], 0.032, milk, 4.1);
    f.light(u, 2.54, -1.17, milk, 23);
    f.rod([u - 0.73, 2.745, 0.5], [u + 0.73, 2.745, 0.5], 0.027, 0xffd688, 3.75);
    f.light(u, 2.621, 0.391, 0xffbd69, 7);
  }
  f.box(0, 1.442, -4.998, 9.74, 0.142, 0.397, teak);
  f.box(0, 0.554, -3.758, 7.78, 1.047, 0.897, 0x734423);
  f.box(0, 1.118, -3.758, 8.02, 0.093, 1.061, steel);
  for (let j = -3; j <= 3; j++) {
    f.label(
      j * 1.228,
      2.303,
      -5.374,
      j < 1 ? 0.77 : 0.944,
      1.05,
      j < 1 ? 51 + j : 31 + j + (j === 3 ? 5 : 0),
      0.824,
    );
    f.light(j * 1.228, 2.689, -4.25, 0xffb859, 9);
    for (let k = -3; k <= 3; k++) {
      if ((j * k + 1) % 5 === 0 || (j - k) % 4 === 0) continue;
      const u = j * 1.228 + k * 0.134;
      const c = k % 2 === 0 ? 0x925525 : 0x315038;
      f.rod([u, 1.512, -4.943], [u, 1.717, -4.943], 0.052, c);
      f.rod([u, 1.676, -4.943], [u, 1.812, -4.943], 0.025, c);
      f.rod([u, 1.542, -4.943], [u, 1.634, -4.943], 0.053, k % 2 ? milk : 0x9c411d);
    }
  }
  fan(f, -1.938, -2.684);
  fan(f, 1.836, -2.684);
  for (const u of [-2.098, 0.392, 2.931]) {
    f.box(u, 0.756, -0.918, 0.944, 0.057, 1.14, ceramic);
    f.box(u, 0.719, -0.918, 0.925, 0.036, 1.137, teak);
    f.rod([u, 0.077, -0.937], [u, 0.727, -0.937], 0.066, steel);
    for (const s of [-1, 1]) {
      f.box(u + s * 0.91, 0.749, -0.926, 0.162, 1.028, 1.164, vinyl);
      f.box(u + s * 0.722, 0.302, -0.926, 0.49, 0.338, 1.159, vinyl);
      f.box(u + s * 0.903, 1.218, -0.925, 0.18, 0.065, 1.193, trim);
      f.box(u + s * 0.721, 0.395, -0.925, 0.42, 0.078, 1.17, 0x6e1f14);
    }
    if (u < 2) placeSetting(f, u, -0.875);
  }
  patron(f, -2.76, -0.827, 1, 0x305058);
  patron(f, -1.408, -0.967, -1, 0xae7344);
  patron(f, 1.066, -0.847, -1, 0x55655f);
  cleaner(f);
  f.label(1.857, 1.612, 0.059, 0.524, 0.684, 33, 0.66);
  f.label(2.519, 1.432, 0.06, 0.459, 0.756, 39, 0.54);
  f.label(-2.992, 1.453, 0.062, 0.342, 0.644, 32, 1);
  // The pavement falls below the counter at the downhill end.
  const ground = -0.287;
  f.box(4.073, 0.486 + ground, 0.318, 0.716, 0.918, 0.072, teak, w.paint, 0, 0.092);
  f.label(4.073, 0.512 + ground, 0.43, 0.671, 0.861, 32, 0.95);
  for (const a of [-1, 1])
    f.rod([4.073 + 0.31 * a, ground, 0.124], [4.073 + a * 0.304, 0.99 + ground, 0.355], 0.029, teak);
  f.rod([3.437, ground, 0.333], [3.437, 0.462 + ground, 0.333], 0.192, 0x4b6a65);
  for (let j = 0; j < 5; j++) {
    const x = 3.438 + 0.153 * Math.cos(5 * j);
    const z = 0.333 + 0.147 * Math.sin(5 * j);
    f.rod([x, ground + 0.442, z], [x + 0.045, ground + 0.723, z], 0.051, j % 2 ? iron : 0x6b2a19);
    f.rod([x + 0.045, ground + 0.723, z], [x + 0.06, ground + 0.87, z], 0.013, brass);
  }
  w.reach = 170;
}

// Bake the articulated walkers into one instance stream. Each umbrella rides the
// shoulder, and the two feet contact the sloping pavement half a stride apart.
export function residents(w: Street) {
  const paths = [
    [5.69, 7, 18, 0x821d25, 0xb0895e],
    [-6.055, 26, 18, 0x19424e, 0x263742],
    [5.33, 53, 16, 0x4f4536, 0x433f3c],
    [-5.91, 88, 11, 0x451b1c, 0x7c643e],
    [5.89, 127, 14, 0xba8d36, 0x363c41],
    [-5.63, 154, 19, 0x362538, 0x77583d],
    [-5.63, 194, 13, 0x195254, 0xc7b090],
    [5.11, 235, 23, 0xb6643b, 0x52565c],
    [-5.32, 271, 12, 0x54232f, 0x566040],
    [5.48, 307, 16, 0x34434e, 0x664339],
    [-5.47, 342, 9, 0xb08048, 0x302838],
  ] as const;
  const fabric = weave();
  const crowd = new T.Group();
  w.scene.add(crowd);
  const people = new T.InstancedMesh(w.sphere, w.paint, paths.length * 36);
  const tube = new T.InstancedMesh(new T.CylinderGeometry(0.42, 0.55, 1, 9), w.paint, paths.length * 34);
  const coats = new T.InstancedMesh(
    cut(
      [
        [0.77, 0.166, 0.129, -0.005],
        [0.788, 0.184, 0.135, 0],
        [0.917, 0.169, 0.125, 0.01],
        [0.952, 0.17, 0.133, 0.013],
        [0.99, 0.159, 0.122, 0.011],
        [1.05, 0.159, 0.108, 0.017],
        [1.183, 0.169, 0.109, 0.021],
        [1.288, 0.185, 0.126, 0.024],
        [1.361, 0.201, 0.109, 0.025],
        [1.409, 0.173, 0.082, 0.032],
        [1.438, 0.086, 0.076, 0.038],
        [1.483, 0.076, 0.077, 0.042],
        [1.485, 0.061, 0.061, 0.042],
      ],
      0.005,
      24,
    ),
    w.paint,
    paths.length,
  );
  const canopyGeo = new T.SphereGeometry(0.5, 48, 7, 0, 2 * Math.PI, 0, half);
  const cap = canopyGeo.getAttribute("position");
  for (let i = 0; i < cap.count; i++) {
    const edge = Math.cos(Math.atan2(cap.getX(i), cap.getZ(i)) * 8);
    const f = 1 - 0.036 * (1 - edge);
    cap.setXYZ(i, cap.getX(i) * f, cap.getY(i) - 0.037 * edge * (0.5 - cap.getY(i)), cap.getZ(i) * f);
  }
  canopyGeo.computeVertexNormals();
  const shell = w.paint.clone();
  shell.side = T.DoubleSide;
  shell.roughness = 0.31;
  const canopy = new T.InstancedMesh(canopyGeo, shell, paths.length);
  const shadow = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 coords;
      void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 coords;
      void main(){gl_FragColor=vec4(.003,.008,.011,.84*(1.-smoothstep(.05,.49,length(coords-.5))));}`,
    }),
    paths.length * 2,
  );
  shadow.userData.noReflection = true;
  const heads = [portrait(fabric, 1), portrait(fabric, 2)];
  const faces = paths.map((_, i) => {
    const face = (i % 2 ? heads[0] : heads[1])?.clone() ?? new T.Group();
    crowd.add(face);
    face.userData.noReflection = true;
    return face;
  });
  const streams = [people, tube, coats, canopy, shadow];
  for (const mesh of streams) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    crowd.add(mesh);
  }
  const root = new T.Object3D(),
    tool = new T.Object3D();
  const matrix = new T.Matrix4(),
    hue = new T.Color();
  const up = new T.Vector3(0, 1, 0),
    start = new T.Vector3(),
    axis = new T.Vector3();
  const add = (mesh: T.InstancedMesh, ink: number) => {
    tool.updateMatrix();
    mesh.setMatrixAt(mesh.count, matrix.multiplyMatrices(root.matrix, tool.matrix));
    if (mesh !== shadow) mesh.setColorAt(mesh.count, hue.setHex(ink));
    mesh.count++;
  };
  const form = (
    mesh: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    ink: number,
    rx = 0,
    rz = 0,
  ) => {
    tool.position.set(x, y, z);
    tool.scale.set(a, b, c);
    tool.rotation.set(rx, 0, rz);
    add(mesh, ink);
  };
  const joint = (x: number, y: number, z: number, a: number, b: number, c: number, ink: number, rx = 0) =>
    form(people, x, y, z, a, b, c, ink, rx);
  const segment = (
    x: number,
    y: number,
    z: number,
    x1: number,
    y1: number,
    z1: number,
    r: number,
    ink: number,
  ) => {
    start.set(x, y, z);
    axis.set(x1 - x, y1 - y, z1 - z);
    tool.position.copy(start).addScaledVector(axis, 0.5);
    tool.scale.set(r, axis.length(), r);
    tool.quaternion.setFromUnitVectors(up, axis.normalize());
    add(tube, ink);
  };
  w.updates.push((time, s) => {
    for (const mesh of streams) mesh.count = 0;
    for (const [i, [x, from, len, top, coat]] of paths.entries()) {
      const u = (time * (i % 2 ? 0.93 : 1.149) + i * 4.88 + 8) % (len * 2);
      const p = from + len - Math.abs(u - len),
        distance = Math.abs(s - p);
      const face = faces[i];
      if (!face) continue;
      face.visible = distance < 12;
      if (distance > 58) continue;
      const turn =
        (1 - T.MathUtils.smoothstep(u, len - 0.48, len + 0.48)) * T.MathUtils.smoothstep(u, 0, 0.5) +
        0.5 * (1 - T.MathUtils.smoothstep(u, 0, 0.5) + T.MathUtils.smoothstep(u, 2 * len - 0.5, 2 * len));
      const yaw = turn * Math.PI;
      const phase = (u * Math.PI * Math.round(len / 0.575)) / len;
      const swing = Math.sin(phase);
      const lift = 0.024 * (1 - swing * swing);
      const sway = 0.024 * Math.cos(phase);
      const slope = 0.065 * Math.cos(yaw);
      root.position.set(x, level(p) + step, -p);
      root.rotation.y = yaw;
      root.updateMatrix();
      form(coats, sway, lift, 0, 1, 1, 1, coat, 0.026, 0.005 * swing);
      joint(sway, 1.485 + lift, 0.077, 0.132, 0.167, 0.124, skin);
      if (face.visible) {
        face.position.set(sway, 1.602 + lift, 0.104).applyMatrix4(root.matrix);
        face.rotation.set(
          0.168 + 0.036 * Math.cos(phase),
          yaw + 0.18 * Math.sin(0.88 * time + i),
          0.038 * swing,
          "YXZ",
        );
      } else {
        joint(sway, 1.593 + lift, 0.113, 0.176, 0.23, 0.192, skin);
        joint(sway, 1.645 + lift, 0.062, 0.193, 0.202, 0.202, iron);
      }
      for (const a of [-1, 1]) {
        // Keep the supporting foot planted during stance. Solve the knee in
        // the sagittal plane as the free ankle swings past the other shin.
        const stride = a * swing;
        const air = Math.max(0, a * Math.cos(phase));
        const hip = a * 0.091 + sway,
          foot = a * 0.091;
        const z = 0.182 * Math.asin(stride);
        const floor = slope * z;
        const ankle = 0.098 + floor + 0.106 * air;
        const dz = z - 0.008,
          dy = 0.867 + lift - ankle;
        const bend = Math.sqrt(Math.max(0, 0.417 ** 2 - (dy * dy + dz * dz) * 0.25));
        const kz = 0.5 * z + bend,
          ky = ankle + dy * 0.5 + bend * dz;
        const pants = i % 2 ? 0x27272e : 0x494140;
        segment(hip, 0.893 + lift, 0, foot, ky, kz, 0.175, pants);
        joint(foot, ky, kz, 0.144, 0.151, 0.157, pants);
        segment(foot, ky, kz, foot, ankle - 0.004, z, 0.139, pants);
        segment(foot, ankle + 0.037, z, foot, ankle - 0.012, z, 0.134, pants);
        joint(foot, ankle - 0.028, z + 0.047, 0.128, 0.119, 0.262, 0x28221c, 0.31 * air - slope);
        joint(foot, ankle - 0.067, z + 0.048, 0.13, 0.056, 0.268, 0x151419, 0.31 * air - slope);
        form(shadow, foot, floor + 0.009, z + 0.041, 0.52, 0.69, 1, 0, -half - slope);
        const shoulder = a * 0.189 + sway;
        const elbow = a * 0.211 + sway;
        const ez = a > 0 ? 0.111 : 0.047 - 0.119 * stride;
        const ey = 1.087 + lift;
        joint(shoulder, 1.334 + lift, 0.055, 0.16, 0.164, 0.174, coat);
        segment(shoulder, 1.348 + lift, 0.053, elbow, ey, ez, 0.167, coat);
        joint(elbow, ey, ez, 0.128, 0.115, 0.128, coat);
        const wx = a > 0 ? 0.177 + sway : -0.205 + sway;
        const wy = (a > 0 ? 1.28 : 0.816) + lift;
        const wz = a > 0 ? 0.222 : 0.109 - 0.23 * stride;
        segment(elbow, ey, ez, wx, wy, wz, 0.112, coat);
        joint(wx, wy, wz, 0.081, 0.114, 0.079, skin);
        if (a < 0 && i % 3 === 1) {
          segment(wx - 0.013, wy, wz - 0.079, wx - 0.013, wy, wz + 0.072, 0.022, iron);
          joint(wx - 0.02, wy - 0.193, wz, 0.16, 0.358, 0.308, 0x583725);
        }
      }
      segment(0.176 + sway, 1.18 + lift, 0.244, 0.07 + sway, 2.042 + lift, 0.111, 0.018, brass);
      form(canopy, 0.078 + sway, 1.788 + lift, 0.14, 1.24, 0.494, 1.24, top, 0.093, -0.115);
      if (distance < 16)
        for (let n = 0; n < 8; n++) {
          const x = Math.sin(n * half * 0.5) * 0.607,
            z = Math.cos(n * half * 0.5) * 0.607;
          const y = 1.781 + lift - 0.115 * x - 0.093 * z;
          segment(0.074 + sway, 1.989 + lift, 0.14, 0.078 + sway + x, y, 0.14 + z, 0.01, iron);
          joint(0.078 + sway + x, y, 0.14 + z, 0.023, 0.021, 0.022, brass);
        }
    }
    for (const mesh of streams) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  });
}
