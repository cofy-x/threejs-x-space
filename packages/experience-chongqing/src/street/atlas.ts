import {
  BufferGeometry,
  TextureLoader,
  type Texture,
  type Color,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Scene,
} from "three";
import type { Point } from "../world";
import { Contacts } from "./contacts";

import { regions, side } from "./regions";

export async function loadPrints() {
  const texture = await new TextureLoader().loadAsync(new URL("../assets/prints.webp", import.meta.url).href);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

class Sheet {
  private readonly xyz: number[] = [];
  private readonly colors: number[] = [];
  private readonly uv: number[] = [];
  private readonly idx: number[] = [];

  add(name: string, position: Point, w: number, h: number, yaw: number, angle: number, light: Color) {
    const r = regions[name];
    if (!r) throw new Error(`Unknown decal ${name}`);
    const start = this.xyz.length / 3;
    const [x, y, z] = position;
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ] as const) {
      const ox = (i - 0.5) * w * cos - (j - 0.5) * h * sin;
      const oy = (i - 0.5) * w * sin + (j - 0.5) * h * cos;
      this.xyz.push(x + ox * Math.cos(yaw), y + oy, z - ox * Math.sin(yaw));
      this.uv.push((r[0] + 3 + i * (r[2] - 6)) / side, 1 - (r[1] + 3 + (1 - j) * (r[3] - 6)) / side);
      this.colors.push(light.r, light.g, light.b);
    }
    this.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  geometry() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.xyz, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    geometry.setIndex(this.idx);
    geometry.computeVertexNormals();
    return geometry;
  }
}

export class Prints {
  readonly contacts = new Contacts();
  readonly paint = new Sheet();
  readonly light = new Sheet();

  mount(scene: Scene, map: Texture) {
    const paint = new Mesh(
      this.paint.geometry(),
      new MeshStandardMaterial({ map, vertexColors: true, roughness: 0.57 }),
    );
    // Only the three blades move. The wire grille and motor cap stay still.
    const clock = { value: 0 };
    const [x, y, w, h] = regions.fan ?? [];
    if (!x || !y || !w || !h) throw new Error("Missing fan decal");
    paint.material.onBeforeCompile = (shader) => {
      shader.uniforms.motorTime = clock;
      shader.fragmentShader =
        "uniform float motorTime;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          vec2 fanUV = (vMapUv * ${side}. - vec2(${x + w / 2}., ${side - y - h / 2}.)) / ${w / 2}.;
          float distanceToHub = length(fanUV);
          if (distanceToHub < .93 && distanceToHub > .155) {
            float phase = 3. * atan(fanUV.y, fanUV.x) + 1.9 * distanceToHub + 3.8 * motorTime;
            float rotor = smoothstep(.07, .24, sin(phase));
            float air = 1. - smoothstep(.027, .12, diffuseColor.g);
            diffuseColor.rgb += vec3(.114, .112, .092) * rotor * air * (1. - smoothstep(.78, .88, distanceToHub));
          }
        `,
        );
    };
    paint.receiveShadow = true;
    paint.name = "Faded enamel, notices and kitchen tiles";
    const light = new Mesh(this.light.geometry(), new MeshBasicMaterial({ map, vertexColors: true }));
    light.name = "Curtains and backlit signs";
    scene.add(paint, light, this.contacts.mesh());
    return (time: number) => {
      clock.value = time;
    };
  }
}
