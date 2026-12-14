import * as T from "three";
import type { Frame } from "../types.ts";
import type { XYZ } from "../layout.ts";
import { ivy, meadow, posy, shrub, tree } from "./botany.ts";
import { bench, fence, flowerpot, lantern } from "./props.ts";
import {
  BRASS,
  Batch,
  component,
  CREME,
  type Finishes,
  IRON,
  O,
  OAK,
  PATINA,
  pivot,
  POST,
  type Random,
  TAU,
  WALNUT,
} from "./workshop.ts";

function greenhouse(g: Batch, r: Random) {
  g.local([8.37, -0.029, -3.77], [0, -0.059, 0], () => {
    g.box("stone", 0x937859, [0, 0.129, 0], [1.926, 0.277, 1.199]);
    g.box("copper", PATINA, [0, 0.274, 0], [1.972, 0.084, 1.235]);
    g.box("copper", PATINA, [0, 1.288, 0], [1.998, 0.061, 1.264]);
    g.box("glass", 0x92bcbb, [0, 0.77, 0], [1.891, 1.038, 1.142]);
    for (const z of [-0.584, 0.584]) {
      for (let j = 0; j < 7; j++) {
        const x = -0.946 + j * 0.315;
        g.box("copper", 0x456e61, [x, 0.82, z], [0.044, 1.153, 0.038]);
        g.beam("copper", PATINA, [x, 1.297, z], [x, 1.769, 0], 0.046, 0.042);
      }
      g.box("copper", 0x456e61, [0, 0.923, z], [1.979, 0.042, 0.037]);
      // A single vent is propped open beneath the ridge cap.
      for (let j = 0; j < 6; j++) {
        const x = -0.7875 + j * 0.315;
        const open = z > 0 && j === 3;
        const a = open ? 0.181 : Math.sign(z) * 0.68;
        const v = Math.sign(z) * 0.365;
        if (open) g.rod("brass", BRASS, [x + 0.139, 1.319, z], [x + 0.139, 1.638, 0.664], 0.012);
        g.local([x, 1.762, 0], [a, 0, 0], () => {
          g.box("glass", 0xb7d6d5, [0, 0, v], [0.311, 0.016, 0.734]);
          if (open) {
            for (const s of [-1, 1]) g.box("copper", PATINA, [s * 0.15, 0.01, v], [0.024, 0.027, 0.758]);
            g.box("copper", PATINA, [0, 0.011, 2 * v], [0.311, 0.029, 0.033]);
          }
        });
      }
    }
    for (const x of [-0.962, 0.962]) {
      g.box("copper", PATINA, [x, 0.98, 0], [0.038, 1.569, 0.046]);
      g.box("copper", PATINA, [x, 0.913, 0], [0.038, 0.049, 1.192]);
      const end: XYZ[] = [
        [x, 1.319, -0.577],
        [x, 1.319, 0.577],
        [x, 1.757, 0],
      ];
      g.face("glass", 0x8fced0, x < 0 ? end : end.reverse());
      g.cylinder("brass", BRASS, [x, 1.803, 0], 0.053, 0.187, 8, 0.014);
    }
    g.box("copper", PATINA, [0, 1.764, 0], [2.04, 0.079, 0.078]);
    for (let i = 0; i < 5; i++) {
      const x = -0.716 + i * 0.358;
      g.cylinder("tile", 0xad522b, [x, 0.43, 0.183], 0.12, 0.24, 10, 0.147);
      posy(g, r, [x, 0.548, 0.183], r.between(0.21, 0.482), i % 2 === 1);
      ivy(g, r, [x, 1.259, -0.082], 0.673);
    }
    g.rod("copper", PATINA, [-0.276, 0.507, 0.644], [-0.276, 0.736, 0.644], 0.018);
    for (const y of [0.507, 0.736]) g.rod("brass", BRASS, [-0.276, y, 0.577], [-0.276, y, 0.682], 0.026);
    g.contact([0, 0.033, 0], 1.377, 0.819);
  });
}

function cart(g: Batch, r: Random) {
  g.local([8.331, -0.015, 2.53], [0, -0.871, 0], () => {
    g.box("wood", OAK, [0, 0.309, 0], [0.653, 0.068, 0.934]);
    for (const side of [-1, 1]) {
      g.box("wood", 0xa96f3c, [0.319 * side, 0.459, 0], [0.053, 0.273, 0.934]);
      g.box("paint", 0x4f7862, [0, 0.456, 0.458 * side], [0.654, 0.294, 0.051]);
      g.box("wood", WALNUT, [side * 0.286, 0.266, -0.468], [0.055, 0.055, 0.917]);
      for (const z of [-0.309, 0.314]) {
        const x = side * 0.374;
        g.local([x, 0.181, z], [0, Math.PI * 0.5, 0], () => {
          g.hoop("iron", IRON, O, 0.208, 0.029, 12, O);
          for (let i = 0; i < 4; i++) {
            g.box("wood", OAK, O, [0.406, 0.019, 0.02], [0, 0, i * Math.PI * 0.25]);
          }
          g.rod("brass", BRASS, [0, 0, -0.106], [0, 0, 0.101], 0.046, 8);
        });
      }
    }
    for (const z of [-0.32, -0.103, 0.158, 0.334]) {
      posy(g, r, [r.between(-0.137, 0.135), 0.507, z], r.between(0.261, 0.361), z < 0, 0xffb125);
    }
    g.contact([0, 0.002, 0], 0.626, 0.789);
  });
}

function tools(g: Batch) {
  g.local([8.983, -0.024, 2.955], [0, -0.117, 0], () => {
    g.cylinder("copper", 0x598270, [0, 0.126, 0], 0.146, 0.26, 14, 0.143);
    g.cylinder("iron", IRON, [0, 0.259, 0], 0.122, 0.006, 12);
    g.hoop("brass", BRASS, [0, 0.26, 0], 0.143, 0.014, 14);
    g.tube(
      "copper",
      PATINA,
      [
        [-0.09, 0.251, 0],
        [-0.107, 0.403, 0],
        [0.121, 0.407, 0],
        [0.092, 0.251, 0],
      ],
      0.017,
      8,
    );
    g.rod("copper", 0x50745f, [0.091, 0.057, 0], [0.421, 0.292, 0], 0.034, 8);
    g.rod("brass", BRASS, [0.409, 0.283, 0], [0.466, 0.323, 0], 0.063, 8);
    g.rod("wood", OAK, [0.052, -0.029, 0.159], [0.411, 1.097, 0.159], 0.028);
    g.box("iron", IRON, [0.093, 0.051, 0.155], [0.159, 0.243, 0.033], [0, 0.33, -0.255]);
    g.box("paint", 0x496e58, [0.423, 1.102, 0.16], [0.184, 0.044, 0.045], [0, 0.26, -0.298]);
  });
}

function stream(g: Batch) {
  g.local([11.331, -0.012, 3.392], O, () => {
    g.box("stone", 0x8c8270, [0, 0.054, 0], [1.692, 0.172, 0.781]);
    g.box("water", 0x4d9492, [0, 0.173, 0.017], [1.533, 0.073, 0.792]);
    for (const side of [-1, 1]) {
      g.box("stone", 0xb59e80, [0.813 * side, 0.148, 0.027], [0.138, 0.315, 0.944]);
      g.box("stone", 0x968269, [0.572 * side, 0.132, 0.433], [0.401, 0.284, 0.111]);
      g.box("wood", WALNUT, [0.364 * side, 0.125, 0.589], [0.043, 0.265, 0.484]);
    }
    for (let i = 0; i < 5; i++) {
      g.box("stone", 0xb8a37e, [-0.582 + i * 0.288, 0.137, -0.411], [0.281, 0.29, 0.127]);
    }
    g.box("wood", OAK, [0, 0.133, 0.596], [0.761, 0.082, 0.492]);
    g.box("water", 0x56a0a0, [0, 0.187, 0.575], [0.696, 0.039, 0.536]);
    for (let i = 0; i < 9; i++) {
      const a = 1.829 + i * 0.406;
      const d = i % 3 === 0 ? 0.085 : 0.055;
      g.pebble(
        "rock",
        i % 2 ? 0x666745 : 0x4b675a,
        [-0.524 + Math.cos(a) * 0.199, 0.192, Math.sin(a) * 0.266],
        [d, d * 0.619, d * 0.831],
        [0.133, a, 0.188],
      );
    }
  });

  // A return pipe from the mill pump feeds the basin along the garden wall.
  const pipe: XYZ[] = [
    [15.29, 0.62, 0.319],
    [14.959, 0.245, 1.431],
    [14.669, 0.183, 2.554],
    [13.881, 0.158, 3.095],
    [12.743, 0.187, 3.349],
    [12.21, 0.393, 3.39],
    [11.967, 0.464, 3.377],
    [11.881, 0.371, 3.358],
  ];
  g.tube("copper", PATINA, pipe, 0.067, 23, 8);
  g.cylinder("water", 0x8dcccd, [11.882, 0.297, 3.353], 0.046, 0.167, 9);
  for (const [x, y, z] of pipe.slice(1, 5)) {
    g.box("stone", 0x75685b, [x, y * 0.25, z], [0.136, y, 0.152]);
    const yaw = x > 14.29 ? 0 : -Math.PI * 0.43;
    g.hoop("brass", 0xb78649, [x, y, z], 0.077, 0.021, 9, [0, yaw, 0]);
  }
}

/** A bowed sheet of water plus detached rivulets. Ballistic distance increases
 * quadratically, while a travelling breakup mask dissolves the lower edge. */
function waterfall(town: T.Group) {
  const positions: number[] = [],
    coords: number[] = [],
    faces: number[] = [];
  for (let k = 0; k < 4; k++) {
    const offset = positions.length / 3;
    for (let j = 0; j <= 28; j++) {
      const t = j / 28;
      const height = 0.213 - t * t * 7.23;
      const reach = 4.223 + t * (0.896 + k * 0.122);
      const width = k ? 0.037 : 0.346 - t * 0.089;
      for (let i = 0; i <= 6; i++) {
        const a = i / 6;
        positions.push(
          11.331 + 0.426 * t * t + (a * 2 - 1) * width + (k ? (k - 2) * 0.252 : 0),
          height,
          reach + 0.024 * Math.sin(k + i + t * 5),
        );
        coords.push(a, t);
        if (i && j) {
          const p = offset + j * 7 + i;
          faces.push(p - 8, p - 1, p, p, p - 7, p - 8);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
  geo.setIndex(faces);
  const flow = { value: 0 },
    dusk = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { flow, dusk },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
      uniform float flow;
      varying vec2 sheet;
      void main() {
        sheet = uv;
        vec3 p = position;
        p.x += .025 * sin(flow * 2. + p.y * 3.) * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }
    `,
    fragmentShader: `
      varying vec2 sheet;
      uniform float flow;
      uniform float dusk;
      void main(){
        float u = sheet.x, v = sheet.y;
        float travel = v * 64. - flow * 27.;
        float glint = .46 + .24 * sin(68.*u + sin(travel*.27))
          + .19 * sin(123.*u + travel*.54) + .15 * sin(travel + 21.*u);
        float rim = smoothstep(.0,.15,min(u, 1.-u));
        float foam = 1. - smoothstep(.0,.11,v);
        float a = (.46 + .28*glint + foam*.21) * rim * (1.-smoothstep(.18,.82,v));
        a *= smoothstep(v-.18, v + .18, glint);
        vec3 blue = mix(vec3(.21,.47,.56),vec3(1.24,1.19,1.05),glint*.69+foam*.19);
        gl_FragColor = vec4(blue * mix(vec3(1.),vec3(.29,.47,.77),dusk),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const sheet = new T.Mesh(geo, material);
  sheet.name = "Spillway";
  town.add(sheet);
  return (frame: Frame) => {
    flow.value = frame.reduced ? 0 : frame.time;
    dusk.value = frame.dusk;
  };
}

/** The seam follows the common tangents and both pulley arcs. The unequal
 * radii give each drum a different wrap angle and the same belt velocity. */
function millBelt(mount: T.Group, palette: Finishes) {
  const upper = 3.385,
    lower = 2.648,
    small = 0.176,
    large = 0.295,
    z = 1.575;
  const theta = Math.asin((large - small) / (upper - lower));
  const straight = (upper - lower) * Math.cos(theta);
  const bottom = (Math.PI + 2 * theta) * large;
  const lap = 2 * straight + bottom + (Math.PI - 2 * theta) * small;
  const belt = new Batch(),
    clip = new Batch(),
    seam = new T.Group();
  seam.name = "Leather belt splice";
  mount.add(seam);
  for (const [y, radius] of [
    [upper, small],
    [lower, large],
  ] as const) {
    belt.rod("leather", 0x533026, [0, y, z - 0.044], [0, y, z + 0.044], radius + 0.012, 24);
  }
  belt.addTo(mount, palette);
  clip.box("brass", 0xc99b66, [0.015, 0, 0], [0.022, 0.048, 0.092]);
  clip.box("brass", 0xcc9768, [0.002, 0, 0.046], [0.034, 0.048, 0.012]);
  clip.addTo(seam, palette);
  return (pinion: number, drum: T.Group) => {
    const travel = -pinion * small;
    drum.rotation.z = -travel / large;
    const d = (travel + 0.282) % lap;
    let normal: number, x: number, y: number;
    if (d < straight) {
      normal = theta;
      x = small * Math.cos(theta) + d * Math.sin(theta);
      y = upper + small * Math.sin(theta) - d * Math.cos(theta);
    } else if (d < straight + bottom) {
      normal = theta - (d - straight) / large;
      x = large * Math.cos(normal);
      y = lower + large * Math.sin(normal);
    } else if (d < 2 * straight + bottom) {
      normal = Math.PI - theta;
      const up = d - straight - bottom;
      x = -large * Math.cos(theta) + up * Math.sin(theta);
      y = lower + large * Math.sin(theta) + up * Math.cos(theta);
    } else {
      normal = Math.PI - theta - (d - 2 * straight - bottom) / small;
      x = small * Math.cos(normal);
      y = upper + small * Math.sin(normal);
    }
    seam.position.set(x, y, z);
    seam.rotation.z = normal;
  };
}

export function windGarden(
  town: T.Group,
  model: T.Group,
  palette: Finishes,
  g: Batch,
  close: Batch,
  r: Random,
) {
  const mount = new T.Group();
  mount.name = "Garden pump";
  mount.position.set(15.287, -0.018, -0.406);
  mount.rotation.y = -1.034;
  town.add(mount);
  const rotor = pivot(mount, component(model, "MillRotor"), palette);
  const gear = pivot(mount, component(model, "MillPinion"), palette);
  const drum = pivot(mount, component(model, "MillDrum"), palette);
  const belt = millBelt(mount, palette);
  g.local(mount.position.toArray(), [0, mount.rotation.y, 0], () => {
    g.import(component(model, "MillHouse"));
    g.contact([0, 0.002, 0.028], 1.799, 1.744, 0.913);
    for (const side of [-1, 1]) {
      flowerpot(g, r, side < 0 ? [-1.188, 0.003, 0.731] : [0.817, 0.004, 1.119], 0.298, 0xffcb55);
      for (let i = 0; i < 7; i++) {
        const theta = (0.534 + 0.269 * i) * side;
        ivy(g, r, [Math.sin(theta) * 1.338, 0.059, Math.cos(theta) * 1.338], r.between(0.72, 1.73), true);
      }
    }
  });
  greenhouse(g, r);
  tree(g, r, 14.24, -3.395, 1.116, false);
  tree(g, r, 15.586, 1.556, 0.911);
  tree(g, r, 7.462, -2.365, 0.862);
  cart(g, r);
  tools(g);
  bench(g, [9.81, -0.04, 3.318], Math.PI - 0.07);
  stream(g);
  fence(
    g,
    r,
    [
      [7.72, -2.138],
      [8.105, -2.862],
    ],
    true,
    0.508,
  );
  fence(
    g,
    r,
    [
      [12.591, -3.181],
      [13.521, -3.257],
      [14.435, -2.561],
    ],
    false,
    0.544,
  );
  fence(
    g,
    r,
    [
      [9.142, 3.314],
      [9.987, 3.615],
      [10.421, 3.699],
    ],
    true,
    0.524,
  );
  lantern(g, 14.768, 2.118, 1.766);
  for (let i = 0; i < 14; i++) {
    const x = i < 7 ? 7.863 : 14.221,
      z = i % 7;
    posy(
      close,
      r,
      [x + r.between(-0.112, 0.109), -0.039, z < 4 ? -2.363 + 0.199 * z : 1.173 + (z - 4) * 0.25],
      r.between(0.259, 0.411),
      true,
    );
  }
  for (const [x, z] of [
    [14.282, -2.346],
    [9.352, -3.284],
    [12.564, -3.171],
    [8.382, 2.895],
    [7.726, 1.754],
    [12.373, 3.274],
    [14.648, 2.433],
  ] as const) {
    shrub(g, r, x, z, r.between(0.21, 0.465));
  }
  meadow(close, r);
  windsock(g);
  waterIrises(close);
  const flow = waterfall(town);
  return (frame: Frame) => {
    const t = frame.reduced ? 0 : frame.time;
    const angle = 0.36 * t + 0.086 * Math.sin(0.573 * t);
    rotor.rotation.z = angle;
    gear.rotation.z = (-angle * 24) / 16;
    belt(gear.rotation.z, drum);
    flow(frame);
  };
}

function windsock(g: Batch) {
  const x = 7.292,
    z = -3.848;
  g.cylinder("brass", BRASS, [x, 0.214, z], 0.089, 0.492, 8, 0.068);
  g.cylinder("iron", IRON, [x, 1.704, z], 0.045, 3.053, 10, 0.027);
  g.cylinder("brass", BRASS, [x, 3.234, z], 0.058, 0.119, 8, 0.021);
  const vent = (i: number, j: number): XYZ => {
    const u = i / 8,
      a = (j * TAU) / 10;
    const radius = 0.164 - 0.102 * u;
    return [
      x + 0.224 + u * 1.012,
      3.103 - 0.191 * u * u + radius * Math.cos(a),
      z + 0.05 + u * 0.222 + radius * Math.sin(a),
    ];
  };
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 10; j++) {
      const w = i * 0.027;
      g.face(
        "cloth",
        i % 2 ? CREME : POST,
        [vent(i, j), vent(i, j + 1), vent(i + 1, j + 1), vent(i + 1, j)],
        [1, 0.965, 0.927, 1],
        [w, w, w + 0.027, w + 0.027],
      );
      if (i === 0 && j % 3 === 0) g.rod("rope", 0x9c7a47, [x, 3.094, z], vent(0, j), 0.008, 4);
    }
  }
}

function waterIrises(g: Batch) {
  for (const [x, z] of [
    [10.356, 3.645],
    [12.356, 3.715],
    [12.646, 3.59],
  ] as const) {
    for (let i = 0; i < 19; i++) {
      const a = i * 2.399;
      const u = x + Math.cos(a) * 0.166,
        v = z + Math.sin(a) * 0.154;
      const h = 0.238 + 0.134 * Math.sin(i * 1.032);
      g.face(
        "herb",
        i % 2 === 0 ? 0x4c6c3c : 0x788541,
        [
          [u - 0.027, -0.034, v],
          [u + 0.026, -0.034, v],
          [u + 0.161 * Math.cos(a), h, v + 0.118 * Math.sin(a)],
        ],
        [0.71, 0.725, 1.217],
        [0, 0, 0.052],
      );
      if (i % 4) continue;
      const y = 0.353 + 0.064 * Math.sin(a);
      g.face(
        "herb",
        0x587542,
        [
          [u - 0.009, 0, v],
          [u + 0.009, 0, v],
          [u + 0.015, y, v],
          [u - 0.011, y, v],
        ],
        1,
        [0, 0, 0.057, 0.057],
      );
      for (let k = 0; k < 6; k++) {
        const t = (k * TAU) / 6;
        const c = Math.cos(t) * 0.052,
          s = Math.sin(t) * 0.052;
        const height = k % 2 ? 0.088 : 0.011;
        g.face(
          "herb",
          k % 2 ? 0x8a70b2 : 0x574589,
          [
            [u, y, v],
            [u + c - s * 0.6, y + 0.042, v + s + c * 0.6],
            [u + c * 1.22, y + height, v + s * 1.22],
            [u + c + s * 0.624, y + 0.04, v + s - c * 0.624],
          ],
          [0.5, 1.23, 1.27, 1.26],
          0.057,
        );
      }
    }
  }
}
