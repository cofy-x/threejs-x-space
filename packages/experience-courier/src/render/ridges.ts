import * as T from "three";
import { buffer } from "./pass";

// A continuous mountain range sits beyond the cloud banks. Store the actual
// distance to each fragment so the atmosphere can pass in front of the rock.
function range() {
  const sides = 670, bands = 27;
  const geometry = new T.BufferGeometry();
  const vertices = new Float32Array((bands+1) * sides * 3);
  const indices = new Uint16Array(bands * sides * 6);
  const { sin, cos, abs, exp } = Math;
  const random = (i: number, j: number) => {
    const n = sin(i * 84.207 + j * 24.67) * 753.7;
    return n - Math.floor(n);
  };
  let cursor = 0;
  for (let i = 0; i < sides; i++) {
    const a = i * 2 * Math.PI / sides;
    for (let j = 0; j <= bands; j++) {
      const row = j / bands;
      const r = 54 + row * 51 + random(i,j) * .97 + sin(a * 7) * 3;
      const b = a + sin(row * 6 + a * 7) * .018 + random(j,i)*.004;
      const spine = .5 + .126 * sin(a * 11) + .086 * sin(a * 21) + .031 * cos(a * 67);
      const ridge = 1 - Math.min(1, abs(spine - row) * 2.35);
      // Fractured ridgelines, with broad saddles between the massifs and
      // small secondary crests running down into the valley fog.
      const f = b + row * .031;
      const knoll = 4.39 * (1 - abs(sin(f * 13))) + 1.92 * (1 - abs(sin(f * 31))) +
        .93 * (1 - abs(sin(f * 117))) + .85 * random(j+8,i);
      const peak = 12.8 * exp(-9 * (1 - cos(f+1.19))) + 10.9 * exp(-9 * (1 - cos(f-.95))) +
        12.4 * exp(-8 * (1 - cos(f+2.42))) + 11.2 * exp(-8 * (1 - cos(f-2.23)));
      const y = (10 + peak + knoll + 3.6 * sin(14*f) + 1.74 * cos(27*f)) *
        Math.pow(ridge, .61) - 13.76 - 1.92 * abs(sin(34*f+row*5));
      const n = i * (bands+1) + j;
      vertices[n*3] = 10 + r * cos(b);
      vertices[n*3+1] = y;
      vertices[n*3+2] = -4.5 + r * sin(b);
      if (j === bands) continue;
      const k = (i+1)%sides * (bands+1) + j;
      indices.set([n,k,n+1, n+1,k,k+1],cursor);
      cursor += 6;
    }
  }
  geometry.setAttribute("position", new T.BufferAttribute(vertices,3));
  geometry.setIndex(new T.BufferAttribute(indices,1));
  geometry.computeVertexNormals();
  return geometry;
}

export function mountainPass(hdr: boolean, noise: T.Data3DTexture) {
  const target = buffer(hdr);
  target.depthBuffer = true;
  const geometry = range();
  const material = new T.ShaderMaterial({
    uniforms: { detail: {value: noise} },
    vertexShader: `
      varying vec3 rock;
      varying vec3 n;
      void main() {
        rock = position;
        n = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 rock;
      varying vec3 n;
      uniform highp sampler3D detail;
      void main(){
        vec3 normal = normalize(n);
        vec3 facets = normalize(cross(dFdx(rock),dFdy(rock)));
        float water = texture(detail,rock*vec3(.089,.035,.079)).r;
        float snow = smoothstep(7.4, 13.9, rock.y + 4.3*water) *
          smoothstep(.27,.73,normal.y + (water-.5)*1.1);
        float direct = max(0.,dot(mix(normal,facets,.5),normalize(vec3(1.,.4,-.29))));
        float distance = length(cameraPosition - rock);
        gl_FragColor = vec4(direct, snow, clamp(rock.y/17.,0.,1.), distance/192.);
      }`,
    toneMapped: false,
  });
  const terrain = new T.Mesh(geometry,material);
  const clear = new T.Color();
  return {
    texture: target.texture,
    render(gl: T.WebGLRenderer, camera: T.PerspectiveCamera, w: number, h: number) {
      target.setSize(w,h);
      gl.getClearColor(clear);
      const alpha = gl.getClearAlpha();
      gl.setClearColor(0, 0);
      gl.setRenderTarget(target);
      gl.render(terrain, camera);
      gl.setClearColor(clear, alpha);
    },
    dispose() { material.dispose(); geometry.dispose(); target.dispose(); },
  };
}
