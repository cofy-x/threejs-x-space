import * as T from "three";

// Linear radiance, also sampled by the diffuse transport baker.
export const skyShader = /* glsl */ `
  float cloud(vec2 p) {
    vec2 f = fract(p);
    f = f*f*(3.-2.*f);
    vec2 i = floor(p);
    vec4 n = dot(i,vec2(1.,71.))+vec4(0.,1.,71.,72.);
    vec4 r = fract(sin(n)*15239.47);
    return mix(mix(r.x,r.y,f.x),mix(r.z,r.w,f.x),f.y);
  }
  vec3 skyLight(vec3 d) {
    vec2 p = d.xz / (.18+max(0.,d.y));
    float v = cloud(p*1.7)*.54+cloud(p*4.5)*.29+cloud(p*10.)*.12+cloud(p*27.)*.05;
    float silver = pow(max(0.,dot(d,normalize(vec3(-.58,.66,-.43)))),6.);
    vec3 low = vec3(.83,.929,.96);
    vec3 high = vec3(.82,.936,1.052)*(.55+v*.89) + silver*vec3(1.1,.99,.76);
    return mix(low,high,smoothstep(-.03,.42,d.y));
  }
`;

export function makeSky() {
  const sky = new T.Mesh(
    new T.SphereGeometry(130, 28, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 direction;
        void main() {
          direction=position;
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
          gl_Position.z=gl_Position.w;
        }`,
      fragmentShader:
        skyShader +
        `
        varying vec3 direction;
        void main(){ gl_FragColor=vec4(skyLight(normalize(direction)),1.); }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 1000;
  return sky;
}
