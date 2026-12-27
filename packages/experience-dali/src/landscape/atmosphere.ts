import * as T from "three";

// One lookup is shared by all materials. Field coordinates are intersections
// of sun rays with the low deck, in metres. The LUT stores optical coverage.
export const cloudGLSL = /* glsl */ `
  uniform sampler2D lowDeck;
  vec2 cloudUV(vec2 crossing, float t) {
    return .5 + (crossing + vec2(3960.,5720.) - t*vec2(3.2,13.4))*vec2(1.,-1.)/8000.;
  }
  float sunlight(vec3 p, float t){
    vec2 hit = p.xz + vec2(-.41,-.63) * ((2100.-p.y)/.66);
    float cover = textureLod(lowDeck,cloudUV(hit,t),2.65).r;
    return 1.-.93 * smoothstep(.08,.94,cover)*(1.-smoothstep(1830.,2490.,p.y));
  }
`;

const air = /* glsl */ `
  uniform sampler2D towers;
  uniform vec3 solar;
  uniform float seconds;
  ${cloudGLSL}

  // Extinction, direct light (square root encoded) and diffuse skylight
  // have different colour temperatures. Keep their radiance in HDR.
  vec3 scatterCloud(vec3 channel, float forward) {
    float sun = min(channel.r,channel.g*channel.g);
    float sky = min(channel.r,channel.b);
    // Cloud cores pick up cool skylight through the top. Deep occlusion
    // leaves less of that light under the convective lobes.
    float fill = sky * (.48 + .52 * sky);
    return vec3(.116,.169,.27)*channel.r + vec3(.55,.67,.79)*fill
      + mix(vec3(1.95,1.71,1.45),vec3(3.1,2.73,2.38),forward)*sun;
  }
  vec3 skyLight(vec3 d) {
    float h = max(.001,d.y);
    float separation = length(d-solar);
    float mie = exp(-3.7*separation);
    vec3 clear = mix(vec3(.012,.123,.462),vec3(.79,1.01,1.22),exp(-7.94*h));
    clear += vec3(.66,.64,.51)*(mie+.135*exp(-1.9*separation));

    // Distant banks are integrated through a full 3D density field offline.
    // Intersect a shell before reprojecting so motion falls off with depth.
    vec2 drift = vec2(.23,.97)*1580.*sin(seconds*.0031);
    vec3 top = normalize(d+vec3(cameraPosition.x-drift.x,0.,cameraPosition.z-drift.y)/12100.);
    vec2 uv = vec2(.5+atan(top.x,-top.z)*.15915494,asin(clamp(top.y,0.,1.))*.63661977);
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x+.5);
    dy.x -= floor(dy.x+.5);
    vec3 bank = textureGrad(towers,uv,dx*.78,dy*.78).rgb;
    // Recover small changes in self-shadowing that soften when the angular
    // transport map is filtered. Leave wispy silhouettes translucent.
    vec3 envelope = textureLod(towers,uv,3.1).rgb;
    bank.gb = clamp(bank.gb + (bank.gb-envelope.gb)*(.39*bank.r),0.,1.);
    bank *= smoothstep(.006,.11,h)*(1.-smoothstep(.968,1.,top.y));
    vec3 sky = mix(clear,scatterCloud(bank,mie) + clear*(1.-bank.r),.974);

    // Integrate the lower, broken deck along the view ray. On the solar
    // axis all slices have identical UV, matching the shadow on the ground.
    float shade = 1.;
    if (h > .27) {
      vec2 ray = d.xz/h;
      vec2 base = cloudUV(cameraPosition.xz+ray*(2100.-cameraPosition.y),seconds);
      vec2 stepUV = (ray-solar.xz/solar.y)*vec2(.00225,-.00225);
      float footprint = clamp(log2(max(1.,length(stepUV)*945.)),.2,2.7);
      vec3 cloud = vec3(0.);
      for(int i=0; i<4; ++i){
        vec3 cell = textureLod(lowDeck,base+(float(i)-1.5)*stepUV,footprint).rgb;
        float opacity = 1.-sqrt(sqrt(max(.000001,1.-cell.r)));
        cloud += cell*((1.-cloud.r)*opacity/max(.002,cell.r));
      }
      cloud *= smoothstep(.29,.57,h);
      shade -= cloud.r;
      sky = sky*shade+scatterCloud(cloud,mie);
    }
    float disk = 1.-smoothstep(.0038,.0064,separation);
    if (any(isnan(sky)) || any(isinf(sky))) return clear;
    return sky+vec3(1.,.913,.766)*(86.*disk+4.9*exp(-21.*separation))*shade;
  }
`;

export function sky(uniforms: Record<string, T.IUniform>) {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 direction;
      void main() {
        direction = position;
        vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position = clip.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 direction;
      ${air}
      void main() {
        gl_FragColor = vec4(skyLight(normalize(direction)),1.);
      }
    `,
  });
  const sky = new T.Mesh(new T.BoxGeometry(2, 2, 2), material);
  sky.name = "Cumulus over Dali";
  sky.frustumCulled = false;
  sky.renderOrder = 100;
  return sky;
}
