import * as T from "three";
import d from "./dimensions.json" with { type: "json" };

// Local pools of light preserve the dark projection booth under the shared
// gallery softboxes. Coordinates are in the same unscaled room as the GLB.
const spill = /* glsl */`
  vec3 p = boothPoint;
  float reach = distance(p,vec3(-6.10,1.39,-4.85));
  float underShade = .084+1.-smoothstep(1.23,1.66,p.y);
  float sconce = underShade*.94/(.38+reach*reach*1.62);
  float table = distance(p,vec3(-.54,-2.70,.44));
  float pool = 1.-smoothstep(.36,6.64,table);
  float nearLens = distance(p,vec3(2.58,.11,0.));
  float windowLight = distance(p,vec3(6.74,.02,-.81));
  float light = 1./(1.+windowLight*windowLight*.41);
  vec3 filterLight = vec3(.049,.081,.105)+vec3(.202,.159,.113)*pool;
  filterLight += sconce*vec3(1.21,.61,.21);
  filterLight += vec3(.235,.321,.386)*light;
  filterLight += lampPower*vec3(.38,.239,.13)/(1.+nearLens*nearLens*.52);
  filterLight += vec3(.098,.207,.178)*exp(-abs(p.z+5.83))*exp(-.049*dot(p.xy,p.xy));
  filterLight += vec3(.31,.22,.151)*exp(-abs(p.z+5.83))*exp(-.076*dot(p.xy+vec2(5.,-1.),p.xy+vec2(5.,-1.)));
  if (p.x>21.) {
    filterLight = vec3(.293,.173,.213);
    float glow = 1./(1.+dot(vec2(1.17,.24),pow(abs(vec2(abs(p.z)-7.35,p.y+3.76)),vec2(2.))));
    outgoingLight += vec3(.11,.027,.014)*glow;
  }
  if (abs(p.y+2.759)<.012) {
    vec2 edge = abs(p.xz-vec2(-.372,0.))-vec2(1.59,.64);
    float gap = max(0.,length(max(edge,vec2(0.)))-.165);
    float tins = min(length(p.xz-vec2(2.93,.65))-.84,
      min(length(p.xz-vec2(4.41,-1.09))-.88,length(p.xz-vec2(-4.22,.223))-.82));
    gap = min(gap,max(0.,tins));
    filterLight *= .052+.94*(1.-exp(-gap*4.79));
    filterLight *= .59+.41*smoothstep(0.,1.16,gap);
  }
  outgoingLight *= filterLight;
`;

const cans = [
  [473,0,105,141,.28],[482,48.65,92,141,-.26],[476,97.3,106,141,-.11],
  [711,0,-176,146,.49],[721,48.65,-160,145,.61],
  [-681,0,36,138,-.49],[-666,48.65,29,138,.38],[-671,97.3,27,138,.14],
] as const;

/** One stamp sheet for the spines and lid labels. No external fonts or art. */
function stamps() {
  const canvas = document.createElement("canvas");
  const width = 512;
  const row = 128;
  canvas.width = width*2;
  canvas.height = row*8;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to ink the film labels");
  const position: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const m = d.scale;
  const names = ["WIND", "PULSE", "TIME", "LIGHT", "WEAVE", "LIFE", "SCORE", "OPUS"];
  const sheet = [2,4,7];
  let seed = 8539;
  const random = () => {
    seed = (Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };

  for (const [i,[x,y,z,r,angle]] of cans.entries()) {
    const number = String(i+1).padStart(2,"0");
    ctx.save();
    ctx.translate(0,i*row);
    ctx.fillStyle = "#bf9f72";
    ctx.fillRect(0,0,width,row);
    ctx.strokeStyle = "#6f3c21";
    ctx.lineWidth = 3.4;
    ctx.strokeRect(8,8,width-16,row-16);
    ctx.fillStyle = "#301e14";
    ctx.font = "bold 51px serif";
    ctx.fillText(names[i] ?? "OPUS",26,86);
    ctx.fillStyle = "#732822";
    ctx.font = "bold 84px serif";
    ctx.fillText(number,379,96);
    ctx.restore();
    const first = position.length/3;
    for (let j=0; j<=24; j++) {
      const t = j/24;
      const a = angle + (t-.5)*88/(r-2);
      for (const vertical of [0,1]) {
        position.push((x+(r-1.18)*Math.sin(a))*m,
          (d.floor+y+5+22*vertical)*m,(z+(r-1.18)*Math.cos(a))*m);
        uv.push(t/2,1-(i+1-vertical)/8);
      }
      if (j>0) {
        const k = first+j*2;
        indices.push(k-2,k,k-1,k-1,k,k+1);
      }
    }
    const index = sheet.indexOf(i);
    if (index<0) continue;
    ctx.save();
    ctx.translate(width,index*300);
    ctx.fillStyle = "#b39365";
    ctx.fillRect(0,0,width,300);
    ctx.textAlign = "center";
    ctx.fillStyle = "#572917";
    ctx.font = "bold 31px serif";
    ctx.fillText("S T U D I O   P R I N T",256,48);
    ctx.fillStyle = "#29231e";
    ctx.font = "bold 79px serif";
    ctx.fillText(names[i] ?? "OPUS",256,145,460);
    ctx.fillRect(38,161,426,4);
    ctx.font = "37px serif";
    ctx.fillText("35 mm     ·     24 fps",248,211);
    ctx.translate(383,231);
    ctx.rotate(-.126);
    ctx.strokeStyle = "#763922";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0,0,69,40,0,0,2*Math.PI);
    ctx.stroke();
    ctx.fillStyle = "#6d3121";
    ctx.font = "bold 42px serif";
    ctx.fillText(number,0,15);
    ctx.restore();
    const start = position.length/3;
    for (const [u,v] of [[0,0],[1,0],[1,1],[0,1]] as const) {
      const a = (u-.5)*117, b = (v-.5)*61;
      position.push((x+a*Math.cos(angle)-b*Math.sin(angle))*m,(d.floor+y+48.11)*m,
        (z-a*Math.sin(angle)-b*Math.cos(angle))*m);
      uv.push(.5+.5*u,1-(index+1-v)*300/canvas.height);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const ink = ctx.getImageData(0,0,canvas.width,canvas.height);
  for (let k=0; k<ink.data.length; k+=4) {
    const fleck = 46*(random()-.5)+(random()>.985 ? 71 : 0);
    for (let c=0; c<3; c++) ink.data[k+c] = (ink.data[k+c] ?? 0)+fleck;
  }
  ctx.putImageData(ink,0,0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(position,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const labels = new T.Mesh(geometry,new T.MeshStandardMaterial({
    map,roughness:.86,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1,
  }));
  labels.name = "Booth ink";
  return labels;
}

type Paint = T.MeshStandardMaterial;

export function booth(set: T.Group) {
  const lampPower = { value: 0 };
  const shared = new Map<Paint,Paint>();
  const tins = set.getObjectByName("Tins");
  tins?.add(stamps());
  set.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    const mat = node.material as Paint;
    if (mat.emissiveIntensity>1) return;
    let finish = shared.get(mat);
    if (!finish) {
      // Differentiate set surfaces before assigning the clipping plane to
      // materials shared by the shell and the set in the Blender file.
      const paint = mat.map ? mat : mat.clone();
      const prepare = paint.onBeforeCompile.bind(paint);
      paint.customProgramCacheKey = () => "lantern:room";
      paint.onBeforeCompile = (shader,renderer) => {
        prepare(shader,renderer);
        shader.uniforms.lampPower = lampPower;
        shader.vertexShader = "varying vec3 boothPoint;\n"+shader.vertexShader.replace(
          "#include <begin_vertex>", "#include <begin_vertex>\nboothPoint=position;",
        );
        shader.fragmentShader = "uniform float lampPower; varying vec3 boothPoint;\n" +
          shader.fragmentShader.replace("#include <opaque_fragment>",spill+"\n#include <opaque_fragment>");
      };
      shared.set(mat,paint);
      finish = paint;
    }
    node.material = finish;
    node.receiveShadow = true;
  });
  return (power: number) => { lampPower.value = power; };
}
