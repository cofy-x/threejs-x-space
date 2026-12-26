import * as T from "three";
import { Parts, decal, luminous, plate, type V } from "./parts";

const trim = 0x17181a;
const rim = 0xb1aea2;

function wheels(root: T.Group, base: T.Material) {
  const tyre = new Parts(base);
  tyre.rod([-0.094, 0, 0], [0.094, 0, 0], 0.3, 0x111316, 0.3, 36);
  for (const [radius, tube, x, color] of [
    [0.247, 0.049, 0.062, 0x19191b],
    [0.201, 0.013, 0.108, rim],
    [0.17, 0.007, 0.109, 0x777371],
    [0.279, 0.002, 0.1, 0x393939],
  ] as const) {
    tyre.add(new T.TorusGeometry(radius, tube, 8, 40).rotateY(Math.PI * 0.5).translate(x, 0, 0), color);
  }
  tyre.rod([0.102, 0, 0], [0.119, 0, 0], 0.2, 0x686768, 0.157, 32);
  tyre.rod([0.116, 0, 0], [0.13, 0, 0], 0.108, rim, 0.078, 20);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 2 * Math.PI;
    tyre.oval([0.117, 0.145 * Math.sin(a), 0.145 * Math.cos(a)], [0.006, 0.018, 0.018], trim, 8);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * Math.PI;
    const y = 0.06 * Math.sin(a),
      z = 0.06 * Math.cos(a);
    tyre.rod([0.13, y, z], [0.14, y, z], 0.012, 0x393737);
  }
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * 2 * Math.PI;
    tyre.box([0, 0.299 * Math.cos(a), 0.299 * Math.sin(a)], [0.152, 0.006, 0.028], 0x232222, 0, a);
  }
  const wheel = new T.Group();
  tyre.finish(wheel);
  const wheels: T.Group[] = [];
  for (const side of [-1, 1])
    for (const z of [-1.41, 1.42]) {
      const joint = wheel.clone();
      joint.position.set(side * 0.749, 0.302, z);
      if (side < 0) joint.scale.x = -1;
      joint.rotation.order = "YXZ";
      wheels.push(joint);
      root.add(joint);
    }
  return (distance: number, steer: number) => {
    for (const w of wheels) {
      w.rotation.x = -distance / 0.302;
      w.rotation.y = w.position.z < 0 ? steer : 0;
    }
  };
}

function lettering() {
  // Paint the two door characters as strokes to keep them independent of the
  // system's installed fonts. No downloaded decal artwork or manufacturer marks.
  const map = decal(512, 288, (c) => {
    c.fillStyle = c.strokeStyle = "#fff9ed";
    c.lineWidth = 14;
    c.lineCap = "square";
    c.lineJoin = "round";
    c.stroke(
      new Path2D(
        "M 153 22 L 143 46 M 116 154 L 116 46 H 180 V 146 H 116 M 116 96 H 180 M 222 20 Q 214 55 192 78 M 218 49 H 256 L 251 142 Q 250 161 220 151 M 208 88 L 225 111 M 291 77 H 431 M 361 22 V 144 M 305 144 H 417",
      ),
    );
    c.textAlign = "center";
    c.font = "900 117px Arial";
    c.fillText("T A X I", 266, 272, 375);
  });
  const mat = new T.MeshStandardMaterial({ map, alphaTest: 0.35, emissive: 0x34312a, roughness: 0.37 });
  return mat;
}

// A pressed wheel arch cut from a continuously curved fender surface. The
// quarter panels share the beltline heights of the independent door leaves.
function fender(parts: Parts, paint: T.Material, side: number, front: boolean) {
  const zc = front ? -1.41 : 1.42;
  const extent = front ? -2.27 : 2.27;
  const start = front ? -1.046 : 1.03;
  const sections = [0, 0.12, 0.5, 0.87, 0.93, 1];
  const g = new T.PlaneGeometry(1, 1, 44, sections.length - 1);
  const p = g.getAttribute("position");
  const edge: V[] = [];
  for (let i = 0; i <= 44; i++) {
    const z = start + ((extent - start) * i) / 44;
    const d = Math.abs(z - zc);
    const low = d > 0.361 ? 0.238 : 0.31 + Math.sqrt(0.361 ** 2 - d ** 2);
    const fx = Math.max(0, Math.abs(z) - 1.88);
    const high = 0.891 - (front ? 0.183 : 0.01) * Math.max(0, -z - 1.05) * 0.5;
    sections.forEach((f, j) => {
      const x = side * (0.845 + 0.035 * Math.sin(f * 3.05) - 0.09 * fx - 0.018 * f ** 9);
      p.setXYZ(i + j * 45, x, low + (high - low) * f, z);
      if (j === 0 && d <= 0.361) edge.push([x, low, z]);
    });
  }
  g.computeVertexNormals();
  parts.add(g, paint);
  parts.line(edge, 0.01, paint, 28);
  parts.line(
    edge.map(([x, y, z]) => [x - side * 0.033, y - 0.016, z]),
    0.029,
    trim,
    28,
  );
  parts.box([side * 0.744, 0.324, zc + 0.33], [0.17, 0.306, 0.023], trim);
}

function doorPanel(
  parts: Parts,
  side: number,
  rear: boolean,
  paint: T.Material,
  chrome: T.Material,
  text: T.Material,
) {
  const z = rear ? 0.585 : -0.467;
  const span = rear ? 0.873 : 1.143;
  parts.box([side * 0.805, 0.577, z], [0.139, 0.658, span], paint, 0.057);
  // Trim bands break up highlights over the pressed door skins.
  parts.box([side * 0.87, 0.459, z], [0.034, 0.061, span], trim, 0.012);
  parts.box([side * 0.887, 0.476, z], [0.005, 0.01, span], chrome);
  parts.box([side * 0.847, 0.907, z], [0.036, 0.037, span], trim, 0.01);
  parts.box([side * 0.865, 0.912, z], [0.009, 0.012, span], chrome);
  parts.box([side * 0.873, 0.793, z + span * 0.5 - 0.132], [0.019, 0.063, 0.166], trim, 0.013);
  parts.box([side * 0.89, 0.806, z + span * 0.5 - 0.132], [0.019, 0.027, 0.142], chrome, 0.008);
  parts.rod(
    [side * 0.872, 0.754, z + span * 0.5 - 0.05],
    [side * 0.886, 0.754, z + span * 0.5 - 0.05],
    0.011,
    chrome,
  );
  if (rear)
    parts.add(
      new T.PlaneGeometry(0.497, 0.262).rotateY(side * Math.PI * 0.5).translate(side * 0.876, 0.627, z - 0.033),
      text,
    );
  // Inside handle, latch, ashtray, ribbed fabric panel, sill and lock pin.
  parts.box([side * 0.727, 0.592, z], [0.052, 0.61, span - 0.024], 0x4a4340, 0.019);
  parts.box([side * 0.691, 0.615, z], [0.034, 0.27, span - 0.084], 0x605753, 0.014);
  parts.box([side * 0.762, 0.875, z], [0.157, 0.078, span - 0.018], 0x29282a, 0.029);
  parts.box([side * 0.651, 0.594, z - 0.064], [0.124, 0.063, 0.39], 0x343134, 0.019);
  parts.box([side * 0.637, 0.632, z - 0.1], [0.055, 0.016, 0.143], trim, 0.006);
  parts.box([side * 0.677, 0.73, z - 0.214], [0.031, 0.063, 0.128], trim, 0.012);
  parts.box([side * 0.656, 0.738, z - 0.2], [0.016, 0.02, 0.087], rim, 0.007);
  parts.box([side * 0.68, 0.454, z + 0.022], [0.061, 0.133, 0.43], 0x312e2d, 0.024);
  parts.rod([side * 0.767, 0.882, z + 0.284], [side * 0.767, 0.948, z + 0.284], 0.007, trim, 0.01);
  for (let i = 0; i < 20; i++)
    parts.box([side * 0.674, 0.668, z - 0.28 + i * 0.028], [0.002, 0.157, 0.002], 0x403936);
}

export function exterior(root: T.Group, door: T.Group, base: T.Material, grain: T.Texture) {
  const shell = new Parts(base);
  const leaf = new Parts(base);
  const paint = new T.MeshPhysicalMaterial({
    color: 0xd5141c,
    emissive: 0x390103,
    roughness: 0.245,
    metalness: 0.29,
    clearcoat: 1,
    clearcoatRoughness: 0.125,
    envMapIntensity: 0.72,
    bumpMap: grain,
    bumpScale: 0.00012,
    side: T.DoubleSide,
  });
  const chrome = new T.MeshStandardMaterial({ color: 0xc7c3b9, metalness: 0.71, roughness: 0.215 });
  const roof = new T.MeshPhysicalMaterial({ color: 0xdbdad4, metalness: 0.39, roughness: 0.28, clearcoat: 0.8 });
  const letters = lettering();
  const headlights = luminous(0xffe1ac, 6.4);
  const tail = luminous(0xff2710, 2);
  const blinker = luminous(0xff8b25, 1.4);

  shell.box([0, 0.215, 0.025], [1.64, 0.129, 2.174], trim, 0.028);
  shell.box([0, 0.5, -1.651], [1.46, 0.59, 1.277], trim, 0.047);
  shell.box([0, 0.509, 1.653], [1.43, 0.621, 1.248], trim, 0.037);
  shell.box([0, 0.798, -1.655], [1.711, 0.126, 1.284], paint, 0.061, -0.078);
  shell.box([0, 0.851, 1.677], [1.719, 0.14, 1.22], paint, 0.066);
  shell.box([0, 1.496, 0.271], [1.399, 0.107, 1.623], roof, 0.051);
  shell.box([0, 0.451, -2.252], [1.722, 0.237, 0.184], trim, 0.049);
  shell.box([0, 0.511, -2.276], [1.706, 0.027, 0.144], chrome, 0.012);
  shell.box([0, 0.461, 2.259], [1.722, 0.279, 0.188], trim, 0.042);
  shell.box([0, 0.521, 2.288], [1.68, 0.025, 0.139], chrome, 0.01);
  shell.box([0, 0.672, -2.279], [0.834, 0.228, 0.07], chrome, 0.022);
  shell.box([0, 0.672, -2.311], [0.798, 0.191, 0.016], trim);
  for (let i = 0; i < 6; i++) shell.box([0, 0.605 + i * 0.026, -2.322], [0.781, 0.009, 0.014], chrome);
  shell.oval([0, 0.676, -2.328], [0.043, 0.032, 0.009], rim);
  shell.box([0, 0.436, -2.351], [0.502, 0.138, 0.023], trim);
  shell.box([0, 0.711, 2.286], [1.64, 0.23, 0.055], paint, 0.027);
  shell.box([0, 0.799, 2.312], [0.57, 0.024, 0.024], chrome);
  shell.add(
    new T.PlaneGeometry(0.48, 0.12).rotateY(Math.PI).translate(0, 0.436, -2.364),
    plate("HJ  9347", "#faf5e2", "#101314", 0.76),
  );
  shell.add(
    new T.PlaneGeometry(0.47, 0.118).translate(0, 0.706, 2.318),
    plate("HJ  9347", "#ffbb32", "#151210", 0.61),
  );
  shell.box([0, 1.57, -0.133], [0.525, 0.052, 0.196], trim, 0.018);
  const roofLight = luminous(0xfff1d4, 1.52);
  const taxi = plate("TAXI", "#ffead3", "#861208", 1.59);
  shell.box([0, 1.659, -0.133], [0.507, 0.166, 0.173], roofLight, 0.031);
  for (const side of [-1, 1]) {
    shell.add(
      new T.PlaneGeometry(0.441, 0.128).rotateY(side > 0 ? 0 : Math.PI).translate(0, 1.659, -0.133 + side * 0.087),
      taxi,
    );
    fender(shell, paint, side, true);
    fender(shell, paint, side, false);
    shell.box([side * 0.593, 0.671, -2.269], [0.385, 0.2, 0.093], chrome, 0.025);
    shell.box([side * 0.593, 0.673, -2.313], [0.344, 0.151, 0.021], headlights, 0.009);
    for (let i = 0; i < 14; i++)
      shell.box([side * (0.44 + i * 0.024), 0.673, -2.324], [0.002, 0.143, 0.002], 0xbbaa81);
    shell.box([side * 0.806, 0.666, -2.229], [0.071, 0.151, 0.148], blinker, 0.011);
    shell.box([side * 0.594, 0.716, 2.301], [0.496, 0.19, 0.067], trim, 0.027);
    shell.box([side * 0.59, 0.688, 2.337], [0.466, 0.087, 0.016], tail, 0.007);
    shell.box([side * 0.706, 0.765, 2.337], [0.23, 0.043, 0.013], blinker);
    shell.box([side * 0.472, 0.765, 2.337], [0.211, 0.043, 0.013], 0xb7b5a7);
    for (let i = 0; i < 3; i++) shell.box([side * 0.59, 0.667 + 0.027 * i, 2.347], [0.456, 0.003, 0.002], 0x8d271c);
    shell.box([side * 0.797, 0.229, 0], [0.113, 0.128, 2.15], paint, 0.025);
    shell.box([side * 0.805, 0.576, 0.128], [0.098, 0.675, 0.086], trim, 0.022);
    shell.box([side * 0.787, 0.602, 1.07], [0.117, 0.564, 0.118], paint, 0.036);
    doorPanel(shell, side, false, paint, chrome, letters);
    const rear = side < 0 ? leaf : shell;
    doorPanel(rear, side, true, paint, chrome, letters);
    const x = 0.826 * side,
      xt = 0.69 * side;
    // C pillar, quarter light, rear demister and B post.
    const post = new T.BufferGeometry();
    post.setAttribute(
      "position",
      new T.Float32BufferAttribute([x, 0.888, 1.115, x, 0.888, 1.625, xt, 1.485, 1.045, xt, 1.485, 0.938], 3),
    );
    post.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    // A folded exterior panel has an independent, darker lining.
    const face = [0, 1, 2, 0, 2, 3];
    if (side === 1) face.reverse();
    post.setIndex(face);
    post.computeVertexNormals();
    shell.add(post.clone(), roof);
    post.setIndex([...face].reverse());
    post.computeVertexNormals();
    shell.add(post, 0x474341);
    for (const [z, top, r] of [
      [-1.05, -0.48, 0.039],
      [0.12, 0.12, 0.039],
      [1.61, 1.045, 0.037],
    ] as const) {
      shell.rod([x, 0.89, z], [xt, 1.473, top], r + 0.011, trim);
      shell.rod([x + 0.022 * side, 0.89, z], [xt + 0.023 * side, 1.473, top], r, roof);
    }
    rear.rod([x, 0.89, 1.125], [xt, 1.457, 0.944], 0.018, trim);
    rear.rod([x, 0.89, 0.164], [xt, 1.457, 0.164], 0.014, trim);
    rear.rod([xt, 1.457, 0.164], [xt, 1.457, 0.944], 0.018, trim);
    rear.rod([x, 0.89, 0.935], [xt, 1.457, 0.823], 0.01, trim);
    shell.rod([xt, 1.458, -0.48], [xt, 1.458, 0.128], 0.022, trim);
    shell.rod([xt + side * 0.012, 1.49, -0.49], [xt + side * 0.012, 1.49, 1.065], 0.009, chrome);
    shell.rod([x, 0.88, -0.856], [side * 0.952, 0.986, -0.86], 0.026, trim);
    shell.box([side * 0.951, 1.006, -0.855], [0.201, 0.118, 0.117], trim, 0.033, 0, -side * 0.175);
    shell.box([side * 0.942, 1.006, -0.795], [0.175, 0.094, 0.011], chrome, 0.005, 0, -side * 0.175);
    shell.rod([side * 0.635, 0.816, -2.21], [side * 0.635, 0.906, -1.073], 0.004, 0x5c1219);
  }
  for (let i = 1; i < 13; i++) {
    const t = i / 13;
    shell.rod(
      [-0.809 + t * 0.126, 0.9 + t * 0.555, 1.607 - 0.565 * t],
      [0.809 - t * 0.126, 0.9 + t * 0.555, 1.607 - 0.565 * t],
      0.00082,
      0x785343,
    );
  }
  shell.finish(root);
  leaf.finish(door, [-door.position.x, 0, -door.position.z]);
  const spin = wheels(root, base);
  return (distance: number, steer: number, brake: boolean, time: number) => {
    spin(distance, steer);
    tail.color.setHex(0xff2616).multiplyScalar(brake ? 5.8 : 1.04);
    blinker.color.setHex(0xff8b25).multiplyScalar(Math.abs(steer) > 0.026 && Math.sin(time * 9) > 0 ? 4.5 : 0.42);
  };
}

// Project a feathered chassis shadow and four denser tyre contact patches
// onto the grade. The road stays still during braking and suspension travel.
export function contactShadow(root: T.Group) {
  const shade = new T.Mesh(
    new T.PlaneGeometry(2.94, 5.95, 1, 8).rotateX(-Math.PI * 0.5),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 plan;
      void main() {
        plan=position.xz;
        vec4 p=modelMatrix*vec4(position,1.);
        p.y=.065*max(p.z,-350.)+.008;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
      fragmentShader: `
      varying vec2 plan;
      void main(){
        vec2 corner=abs(plan)-vec2(.65,2.);
        float soft=length(max(corner,vec2(0.)));
        vec2 wheel=(abs(plan)-vec2(.749,1.416))*vec2(1.,1.5);
        float weight=.71*(1.-smoothstep(0.,.68,soft));
        weight+=.27*(1.-smoothstep(.084,.295,length(wheel)));
        gl_FragColor=vec4(.001,.002,.002,weight);
      }
    `,
    }),
  );
  shade.userData.noReflection = true;
  root.add(shade);
}
