import * as T from "three";
import { random } from "../world.ts";

function wash(contact: boolean) {
  const c = document.createElement("canvas");
  c.width = c.height = contact ? 64 : 256;
  const g = c.getContext("2d");
  if (!g) throw Error("Unable to draw the stones");
  if (contact) {
    const tint = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    tint.addColorStop(0, "#201d1add");
    tint.addColorStop(0.49, "#201d1988");
    tint.addColorStop(1, "#201d1900");
    g.fillStyle = tint;
    g.fillRect(0, 0, 64, 64);
  } else {
    const rand = random(208);
    const map = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const a = (x / 256) * Math.PI * 2,
          b = (y / 256) * Math.PI * 2;
        const band = Math.sin(4 * a + 6 * b + Math.sin(9 * a + 2 * b) + Math.cos(5 * b));
        const v = 191 + rand() * 48 - 28 * rand() ** 6 + 23 * band + 18 * Math.sin(19 * a + 8 * b);
        map.data.set([v, v, v, 255], (y * 256 + x) * 4);
      }
    g.putImageData(map, 0, 0);
  }
  const result = new T.CanvasTexture(c);
  result.colorSpace = T.SRGBColorSpace;
  return result;
}
export function gravel() {
  const map = wash(false);
  const rock = {
    material: new T.MeshStandardMaterial({ roughness: 0.54, map, bumpMap: map, bumpScale: 0.006 }),
  };
  const shade = {
    material: new T.MeshBasicMaterial({ map: wash(true), depthWrite: false, transparent: true }),
  };
  const stone = new T.SphereGeometry(1, 8, 5);
  const p = stone.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const r = 1 + 0.11 * Math.sin(4 * x + y) * Math.cos(3 * z - y) + 0.07 * y * z;
    p.setXYZ(i, x * r, y * (r + 0.27 - 0.17 * y * y), z * r);
  }
  // A darkening band at the embedded foot follows the instance rotation.
  rock.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <color_vertex>",
      `#include <color_vertex>
     float localHeight=(mat3(instanceMatrix)*position).y/length(instanceMatrix[1].xyz);
     vColor.rgb*=.37+.73*smoothstep(-.15,.79,localHeight);`,
    );
  };
  return {
    stone,
    rock,
    shade,
    chip: new T.SphereGeometry(1, 5, 3),
    spot: new T.PlaneGeometry(1, 1).rotateX(-Math.PI * 0.5),
  };
}
