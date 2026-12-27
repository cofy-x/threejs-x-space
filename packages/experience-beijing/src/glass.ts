import * as T from "three";
import { rng } from "./surfaces";

const vertexShader = /* glsl */ `
  varying vec2 coordinates;
  varying vec3 viewRay;
  void main(){
    coordinates=uv;
    viewRay=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const fragmentShader = /* glsl */ `
  varying vec2 coordinates;
  varying vec3 viewRay;
  uniform sampler2D frame,wet;
  uniform float time;
  float rand(vec2 a){
    vec3 b=fract(a.xyx*vec3(.1031,.114,.173));
    b+=dot(b,b.yzx+19.19);return fract((b.x+b.y)*b.z);
  }
  float drops(vec2 p, float motion){
    vec2 cell=floor(p);
    float offset=rand(cell);
    vec2 v=fract(p)-.5+.46*(vec2(offset,rand(cell+53.))-.5);
    v.y+=motion*.21*sin(time*.47+32.*offset);
    return max(0.,1.-length(v*vec2(1.,.85))/(.048+.153*offset*offset))*step(.22,offset);
  }
  void main(){
    vec2 st=gl_FragCoord.xy/vec2(textureSize(frame,0));
    vec2 uv=coordinates;
    vec2 p=uv*vec2(2.,1.);
    vec2 clear=texture2D(wet,uv).rg;
    vec2 texel=1./vec2(textureSize(wet,0));
    vec2 grad=vec2(texture2D(wet,uv+vec2(texel.x,0.)).r,texture2D(wet,uv+vec2(0.,texel.y)).r)-clear.r;
    float edge=1.-smoothstep(.015,.128,min(min(p.x,2.-p.x),min(p.y,1.-p.y)));
    float ridge=length(grad);
    float micro=rand(floor(p*925.));
    float cloud=.55+.21*sin(p.x*7.+sin(p.y*11.))+.09*sin(37.*p.y+sin(p.x*52.));
    float mist=clamp((.53+cloud*.27+edge*.21)*(1.-clear.r),0.,1.);
    float bead=drops(p*92.,.8)+drops(p*211.,.12)*.5;
    float run=rand(vec2(floor(p.x*379.),0.))*pow(max(0.,sin(211.*p.x+sin(p.y*5.)*.21)),24.);
    bead*=mist+min(1.,ridge*10.);
    mist=clamp(mist+ridge*.98-.5*bead-run*.15*mist,0.,1.);
    vec2 offset=vec2(dFdx(bead),dFdy(bead))*.016+grad*.057;
    vec2 refractUV=st+offset;
    float dist=max(1.,length(viewRay));
    vec2 radius=vec2(.022,.04)*mist/dist;
    vec3 c=texture2D(frame,refractUV).rgb;
    vec3 fogged=vec3(0.);
    float phase=6.28*micro;
    for(int i=0;i<14;i++){
      float spin=float(i)*2.4+phase;
      fogged+=texture2D(frame,refractUV+radius*sqrt((float(i)+.5)/14.)*vec2(cos(spin),sin(spin))).rgb;
    }
    vec3 through=mix(c,fogged/14.,min(1.,mist*1.57));
    float fresnel=pow(1.-abs(normalize(viewRay).z),3.);
    float lamp=exp(-3.*length((uv-vec2(.55,.61))*vec2(1.48,1.)));
    vec3 tint=gl_FrontFacing?vec3(.33,.153,.037)*(.52+lamp*2.38):vec3(.177,.132,.097);
    if(gl_FrontFacing)through*=vec3(1.29,.958,.64);
    through=mix(through,tint,.023+mist*.49+fresnel*.36);
    through+=mist*((micro-.47)*.049+edge*.046)+bead*.055+ridge*.09;
    gl_FragColor=vec4(through,1.);
  }
`;

export function windows(renderer: T.WebGLRenderer, eye: T.PerspectiveCamera) {
  const scene = new T.Scene(),
    frame = new T.FramebufferTexture(1, 1),
    clock = { value: 0 };
  frame.type = T.HalfFloatType;
  frame.minFilter = frame.magFilter = T.LinearFilter;
  const shape = new T.PlaneGeometry(3.12, 1.57);
  const maps = [17.37, 22.63].map((x) => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 384;
    const brush = canvas.getContext("2d");
    if (!brush) throw Error("No glass canvas");
    brush.fillStyle = "black";
    brush.fillRect(0, 0, 768, 384);
    const wet = new T.CanvasTexture(canvas);
    const material = new T.ShaderMaterial({
      uniforms: { frame: { value: frame }, wet: { value: wet }, time: clock },
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
    });
    const pane = new T.Mesh(shape, material);
    pane.position.set(x, 1.965, -98.01);
    scene.add(pane);
    pane.updateMatrixWorld();
    return { pane, wet, brush, material };
  });
  const screen = new T.Vector2(),
    ray = new T.Raycaster(),
    random = rng(36);
  let last: { i: number; x: number; y: number; t: number } | undefined;
  let next = 0;
  function stroke(i: number, x: number, y: number, t: number) {
    const pane = maps[i];
    if (!pane) return;
    const { brush: b, wet } = pane;
    const a = last?.i === i ? last : { x, y, t };
    const dist = Math.hypot(x - a.x, y - a.y);
    const speed = dist / Math.max(0.01, t - a.t);
    const n = 1 + Math.floor(dist / 6);
    for (let k = 1; k <= n; k++) {
      const cx = a.x + ((x - a.x) * k) / n,
        cy = a.y + ((y - a.y) * k) / n;
      const r = 18.5 + random() * 1.8;
      const g = b.createRadialGradient(cx, cy, r * 0.41, cx, cy, r);
      g.addColorStop(0, "rgba(255,255,255," + (1 - 0.49 * Math.min(speed / 1300, 1)) + ")");
      g.addColorStop(0.8, "rgba(255,255,255,.42)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      b.fillStyle = g;
      b.fillRect(cx - r, cy - r, r * 2, r * 2);
      for (let j = 0; j < 6; j++) {
        const rad = random() * Math.PI * 2;
        b.fillStyle = "rgba(0,0,0,.21)";
        b.fillRect(
          cx + Math.cos(rad) * r * 0.82,
          cy + Math.sin(rad) * r * 0.82,
          1 + random(),
          1 + random() * 3,
        );
      }
    }
    last = { x, y, i, t };
    wet.needsUpdate = true;
  }
  return {
    touch(x: number, y: number, apply: boolean) {
      if (eye.position.z >= -98.1 || eye.position.z < -100.12) return false;
      const rect = renderer.domElement.getBoundingClientRect();
      const a = ((x - rect.left) / rect.width) * 2 - 1,
        b = 1 - (2 * (y - rect.top)) / rect.height;
      const aspect = eye.aspect;
      const d =
        aspect > 1
          ? (a * a + (b * b) / aspect ** 2) / (1 + 1 / aspect ** 2)
          : (a * a * aspect ** 2 + b * b) / (1 + aspect ** 2);
      screen.set(a, b).multiplyScalar(0.952 + 0.047 * d);
      ray.setFromCamera(screen, eye);
      for (let i = 0; i < 2; i++) {
        const panel = maps[i];
        if (!panel) continue;
        const hit = ray.intersectObject(panel.pane)[0];
        if (hit?.uv && hit.distance < 2.38) {
          if (apply) stroke(i, hit.uv.x * 768, (1 - hit.uv.y) * 384, performance.now() * 0.001);
          return true;
        }
      }
      last = undefined;
      return false;
    },
    stroke,
    // Read a single local sample during deterministic browser review.
    clarity(i: number, u: number, v: number) {
      return maps[i]?.brush.getImageData(Math.floor(768 * u), Math.floor(384 * (1 - v)), 1, 1).data[0] ?? 0;
    },
    end() {
      last = undefined;
    },
    reset() {
      last = undefined;
      next = 0;
      for (const { brush, wet } of maps) {
        brush.fillStyle = "black";
        brush.fillRect(0, 0, 768, 384);
        wet.needsUpdate = true;
      }
    },
    update(t: number) {
      clock.value = t;
      if (t > next) {
        next = t + 0.68;
        for (const { wet, brush } of maps) {
          brush.fillStyle = "rgba(0,0,0,.016)";
          brush.fillRect(0, 0, 768, 384);
          wet.needsUpdate = true;
        }
      }
    },
    composite() {
      const { width, height } = renderer.domElement;
      if (frame.image.width !== width || frame.image.height !== height) {
        frame.dispose();
        frame.image.width = width;
        frame.image.height = height;
        frame.needsUpdate = true;
      }
      renderer.copyFramebufferToTexture(frame);
      renderer.autoClear = false;
      renderer.render(scene, eye);
      renderer.autoClear = true;
    },
    dispose() {
      for (const { wet, material } of maps) {
        wet.dispose();
        material.dispose();
      }
      frame.dispose();
      shape.dispose();
    },
  };
}
