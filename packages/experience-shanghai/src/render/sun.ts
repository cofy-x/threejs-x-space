import * as T from "three";

// Search a small disc for blockers. A 0.53 degree solar disc gives about
// 4.6 mm of penumbra radius for each metre of blocker separation.
const variablePenumbra = /* glsl */ `
  float getShadow(sampler2D depths, vec2 resolution, float intensity, float bias, float radius, vec4 sc) {
    vec3 p = sc.xyz/sc.w;
    p.z += bias;
    if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
    vec2 px=1./resolution;
    float sep=0.;
    float weight=.001;
    vec2 offset=vec2(1.,0.);
    mat2 rotate=mat2(-.73737,.67549,-.67549,-.73737);
    for(int i=0;i<5;++i) {
      float distanceToBlocker=p.z-unpackRGBAToDepth(texture2D(depths,p.xy+px*offset*float(i)*.92));
      float a=step(.00029,distanceToBlocker);
      sep+=a*distanceToBlocker;
      weight+=a;
      offset=rotate*offset;
    }
    vec2 blur=max(.91*px,vec2(min(.0023,sep/weight*84.8*.00463/24.)));
    // Stochastic disc orientation breaks up regular taps at soft edges.
    float phi=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    offset=vec2(cos(phi),sin(phi));
    float visible=0.;
    for(int k=0;k<12;k++){
      vec2 uv=p.xy+offset*sqrt((float(k)+.5)/12.)*blur;
      visible+=texture2DCompare(depths,uv,p.z);
      offset=rotate*offset;
    }
    return mix(1.,visible/12.,intensity);
  }
`;

export const shadowSampling = T.ShaderChunk.shadowmap_pars_fragment
  .replace("float getShadow(", "float unusedFixedRadius(")
  .replace("float unusedFixedRadius(", variablePenumbra + "float unusedFixedRadius(");

export function motes(sun: T.DirectionalLight) {
  const positions = new Float32Array(360 * 3);
  for (let i = 0; i < 360; i++) {
    positions[i * 3] = Math.sin(i * 824.52) * 2.3;
    positions[i * 3 + 1] = 0.23 + 2.74 * ((i * 0.61803) % 1);
    positions[i * 3 + 2] = (i % 2 ? -52 : -9) + Math.cos(i * 38.58) * 3;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(positions, 3));
  const uniforms = {
    sunProjection: { value: sun.shadow.matrix },
    depthMap: { value: null as T.Texture | null },
    clock: { value: 0 },
    wind: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      #include <packing>
      uniform mat4 sunProjection;
      uniform sampler2D depthMap;
      uniform float clock,wind;
      varying float glow;
      void main(){
        vec3 p=position;
        float t=clock*.56+position.z*1.84;
        p+=vec3(.15*cos(t),.19*sin(t+position.x),.5*sin(t*.65)+wind*.35);
        vec4 shadow=sunProjection*vec4(p,1.);
        float light=step(shadow.z,unpackRGBAToDepth(texture2D(depthMap,shadow.xy)));
        vec3 offset=p-cameraPosition;
        float r=length(offset);
        float back=dot(normalize(offset),normalize(vec3(.112,.36,-1.)));
        glow=light*smoothstep(.65,.99,back)*(1.-smoothstep(3.,9.,r))*.36;
        gl_PointSize=clamp(7./max(.01,r),1.,4.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float glow;
      void main(){
        gl_FragColor=vec4(1.,.78,.47,glow*(1.-smoothstep(.13,.51,length(gl_PointCoord-.5))));
      }
    `,
  });
  const dust = new T.Points(geo, material);
  dust.userData.noReflection = true;
  dust.onBeforeRender = () => {
    uniforms.depthMap.value = sun.shadow.map?.texture ?? null;
  };
  return {
    object: dust,
    update(time: number, pressure: number, reduced: boolean) {
      dust.visible = !reduced;
      uniforms.clock.value = time;
      uniforms.wind.value = pressure;
    },
  };
}
