import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial, Vector3, Vector4 } from "three";
import type { World } from "../world";
import type { XYZ } from "./parts";

/** A round cable usually spans a fraction of a pixel in this shot. Rasterize
 * a strip with a one-pixel fringe, then integrate its projected width. */
export class Cables {
  private positions: number[] = [];
  private axes: number[] = [];
  private widths: number[] = [];
  private indices: number[] = [];

  span(sample: (t: number) => XYZ, steps: number, radius: number) {
    for (let i = 0; i <= steps; ++i) {
      const t = i / steps;
      const p = sample(t);
      const axis = new Vector3(...sample(t + 0.001)).sub(new Vector3(...sample(t - 0.001))).normalize();
      const k = this.widths.length;
      this.axes.push(...axis, ...axis);
      this.positions.push(...p, ...p);
      this.widths.push(-radius, radius);
      if (i) this.indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }

  mount({ scene }: World) {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("axis", new Float32BufferAttribute(this.axes, 3));
    geo.setAttribute("width", new Float32BufferAttribute(this.widths, 1));
    geo.setIndex(this.indices);
    const height = { value: 1 };
    const mesh = new Mesh(
      geo,
      new ShaderMaterial({
        uniforms: { height },
        side: DoubleSide,
        transparent: true,
        forceSinglePass: true,
        depthWrite: false,
        vertexShader: /* glsl */ `
        attribute vec3 axis;
        attribute float width;
        uniform float height;
        varying vec3 tint;
        varying vec2 span;
        void main() {
          vec3 p = (modelViewMatrix * vec4(position,1.)).xyz;
          vec3 side = normalize(cross(p,mat3(modelViewMatrix)*axis));
          float pixel = 2.*max(.001,-p.z)/(height*projectionMatrix[1][1]);
          float edge = width + sign(width)*pixel*.77;
          span = vec2(edge,abs(width))/pixel;
          float fog = 1.-exp(-.007*length(p)-.0001*dot(p,p));
          tint = mix(vec3(.002,.0026,.005),vec3(.16,.15,.22),fog);
          gl_Position = projectionMatrix*vec4(p+edge*side,1.);
        }
      `,
        fragmentShader: /* glsl */ `
        varying vec3 tint;
        varying vec2 span;
        void main() {
          float outer = min(.5,span.y-span.x);
          float inner = max(-.5,-span.y-span.x);
          gl_FragColor = vec4(tint,max(0.,outer-inner));
        }
      `,
      })
    );
    const viewport = new Vector4();
    mesh.onBeforeRender = (renderer) => {
      height.value = renderer.getCurrentViewport(viewport).w;
    };
    mesh.name = "Power and service lines";
    scene.add(mesh);
  }
}
