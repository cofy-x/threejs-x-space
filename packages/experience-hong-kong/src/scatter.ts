import * as T from "three";
import type { Walker } from "./walk";

interface Emitter {
  pos: T.Vector3;
  tint: T.Color;
  power: number;
}

// Depth-tested light scatter in the rain. The halos are in metres so a tube
// disappearing down the street shrinks, dims and is occluded with its sign.
export function scatter(scene: T.Scene, sources: Emitter[], headlights: T.SpotLight[]) {
  const signs = sources.filter((light) => light.power >= 40);
  const count = signs.length + 4;
  const centres = new T.InstancedBufferAttribute(new Float32Array(3 * count), 3);
  const energy = new T.InstancedBufferAttribute(new Float32Array(4 * count), 4);
  const plane = new T.InstancedBufferGeometry();
  plane.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  plane.setIndex([0, 1, 2, 2, 1, 3]);
  plane.setAttribute("centre", centres);
  plane.setAttribute("power", energy);
  plane.instanceCount = count;

  for (const [i, { pos, tint, power }] of signs.entries()) {
    centres.setXYZ(i + 4, pos.x, pos.y, pos.z);
    energy.setXYZW(i + 4, tint.r, tint.g, tint.b, power === 73 ? 1 : 2);
  }
  const haze = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: /* glsl */ `
      attribute vec3 centre;
      attribute vec4 power;
      varying vec2 uvFog;
      varying vec4 flux;
      void main(){
        vec4 p=viewMatrix*vec4(centre,1.);
        float dist=length(p.xyz);
        uvFog=position.xy;
        bool lamp=power.w==0.;
        float radius=lamp?2.1:power.w==1.?2.8:3.75;
        vec2 stretch=power.w==2.?vec2(1.,.74):vec2(1.,1.);
        float density=lamp?.245:power.w==1.?.088:.087;
        float envelope=smoothstep(.9,3.5,dist)*(1.-smoothstep(23.,75.,dist));
        flux=vec4(power.rgb*(density*envelope),power.w);
        if(p.z>-.6||envelope==0.||power.r==0.){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        p.xy+=position.xy*radius*stretch;
        p.xyz*=1.-(lamp?.36:.29)/dist;
        gl_Position=projectionMatrix*p;
      }
    `,
      fragmentShader: /* glsl */ `
      varying vec2 uvFog;
      varying vec4 flux;
      void main(){
        float d=dot(uvFog,uvFog);
        float glow=max(0.,1.-d);
        glow=glow*glow/(1.+10.*d);
        if(flux.w==0.){
          float flare=exp2(-abs(uvFog.y)*106.)*max(0.,1.-abs(uvFog.x));
          glow+=.95*flare+2.84*exp2(-256.*d);
        }
        gl_FragColor=vec4(flux.rgb*glow,1.);
      }
    `,
    }),
  );
  haze.frustumCulled = false;
  haze.layers.set(2);
  haze.renderOrder = 6;
  scene.add(haze);

  const point = new T.Vector3(),
    direction = new T.Vector3(),
    toEye = new T.Vector3();
  return (walker: Walker, eye: T.Vector3) => {
    for (let i = 0; i < 4; i++) {
      const light = headlights[i < 2 ? 0 : i - 1];
      if (!light) continue;
      point.copy(light.position);
      direction.subVectors(light.target.position, point).normalize();
      if (i < 2) {
        const side = i === 0 ? -0.593 : 0.593;
        point.x -= direction.z * side;
        point.z += direction.x * side;
      }
      const incidence = toEye.subVectors(eye, point).normalize().dot(direction);
      const fog =
        light.angle < 1 && !(i < 2 && walker.inside)
          ? T.MathUtils.smoothstep(incidence, 0.28, 0.97) * Math.min(1, light.intensity / 85)
          : 0;
      centres.setXYZ(i, point.x, point.y, point.z);
      energy.setXYZW(i, fog, 0.73 * fog, 0.42 * fog, 0);
    }
    centres.needsUpdate = energy.needsUpdate = true;
  };
}
