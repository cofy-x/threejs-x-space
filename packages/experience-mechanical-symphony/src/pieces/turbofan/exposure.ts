import * as T from "three";
import { ratio, smooth, tau } from "./motion";

// Frontal, oblique and side views of a fast row require different projections.
// Revolve the actual axial footprint of each airfoil through a full pitch. An
// exposure shell covers successive blade passages while the physical blades
// beneath it still turn, cast silhouettes, admit light and take a section.
function envelope(rows: T.InstancedMesh[]) {
  const vertices: number[] = [], indices: number[] = [], radii: number[] = [];
  const n = 76;
  for (const row of rows) {
    const points = row.geometry.getAttribute("position");
    const profile = new Map<number, number[]>();
    for (let i = 0; i < points.count; i++) {
      const radius = Math.hypot(points.getX(i), points.getY(i));
      // Group points on the same machined cylinder within Meshopt tolerance.
      const r = Array.from(profile.keys()).find(a => Math.abs(a - radius) < .00012) ?? radius;
      const slice = profile.get(r) ?? [];
      slice.push(points.getZ(i));
      profile.set(r, slice);
    }
    const stations = Array.from(profile.keys()).sort((a, b) => a - b);
    const tipRadius = stations.at(-1);
    const ring = [
      ...stations.map(r => [r, Math.max(...(profile.get(r) ?? [])) + .00065] as const),
      ...[...stations].reverse().map(r => [r, Math.min(...(profile.get(r) ?? [])) - .00065] as const),
    ];
    const count = ring.length;
    // Duplicate the four corner normals so the tips retain a definite rim.
    for (let i = 0; i < count; i++) {
      const from = ring[i], to = ring[(i+1) % count];
      if (!from || !to) continue;
      const base = vertices.length / 3;
      const tip = i === count / 2 - 1;
      const side = i < count / 2 - 1 ? 1 : tip ? 0 : -1;
      for (let j = 0; j < n; j++) {
        const a = tau * j / n;
        for (const [r, z] of [from, to]) {
          const radius = r + (r === tipRadius ? .0008 : 0);
          vertices.push(radius * Math.cos(a), radius * Math.sin(a), z);
          radii.push(radius, side);
        }
        const q = base + j*2, k = base + ((j+1) % n)*2;
        indices.push(q, q+1, k+1, q, k+1, k);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(radii, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

class Passage extends T.MeshStandardMaterial {
  shutter = { value: 0 };

  override copy(source: this) {
    super.copy(source);
    this.shutter = source.shutter;
    return this;
  }

  override onBeforeCompile(shader: T.WebGLProgramParametersWithUniforms) {
    shader.uniforms.passage = this.shutter;
    shader.vertexShader = "varying vec2 stage;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nstage = uv;");
    shader.fragmentShader = "varying vec2 stage; uniform float passage;\n" + shader.fragmentShader.replace(
      "#include <opaque_fragment>", /* glsl */`
        float stroke = sin(stage.x*1372.)*.064 + sin(stage.x*365.)*.048;
        outgoingLight *= .62 + abs(stage.y)*.12 + stroke*(1.-smoothstep(.0004,.002,fwidth(stage.x)));
        diffuseColor.a *= passage;
        #include <opaque_fragment>
      `);
  }
}

export function exposures(node: (name: string) => T.Object3D) {
  const stages = ["Booster", "Compressor", "HighTurbine", "LowTurbine"].map((id, i) => {
    const rotor = node(id + "Rotor");
    const rows = rotor.children.filter((child): child is T.InstancedMesh => child instanceof T.InstancedMesh);
    const material = new Passage({
      name: id + " passage", transparent: true, opacity: .89, depthWrite: false,
      color: i < 2 ? "#a8b5c2" : "#af9275", metalness: .83, roughness: .415,
    });
    const shell = new T.Mesh(envelope(rows), material);
    shell.userData.uncapped = shell.userData.noShadow = true;
    shell.name = id + " exposure";
    shell.visible = false;
    rotor.add(shell);
    const count = rows.reduce((sum, row) => sum + row.count, 0) / rows.length;
    const rate = count * (i === 1 || i === 2 ? ratio : 1) / 4;
    return (speed: number) => {
      const amount = smooth(17, 58, rate * Math.abs(speed));
      material.shutter.value = amount;
      shell.visible = amount > .001;
    };
  });
  return (speed: number) => {
    for (const stage of stages) stage(speed);
  };
}
