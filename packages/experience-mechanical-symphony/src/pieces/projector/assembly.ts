import * as T from "three";
import type { Workshop } from "../../contract";
import d from "./dimensions.json" with { type: "json" };
import type { Path } from "./transport";
import type { exposure, Lens } from "./optics";
import { consolidate } from "./metals";

const mm = d.scale;
const { smoothstep } = T.MathUtils;

function surfaces(workshop: Workshop) {
  const p: Workshop["material"] = (key, value) => workshop.material(key,{ vertexColors: true, ...value });
  const pack = new T.MeshStandardMaterial({
    color: "#3d251a", roughness: .37, metalness: .39, vertexColors: true,
  });
  pack.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec3 winding;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nwinding = vec3(position.xy,normal.z);",
    );
    shader.fragmentShader = "varying vec3 winding;\n"+shader.fragmentShader.replace(
      "#include <color_fragment>", /* glsl */`
        #include <color_fragment>
        float a=atan(winding.y,winding.x);
        float r=length(winding.xy)*1152.;
        float spec=(.5+.5*cos(a*4.+.25))*.61;
        float lines=sin(r*6.283)*.32*(1.-smoothstep(.03,.91,fwidth(r)));
        float layers=.13*sin(r*.44)+.086*sin(r*1.49)+.056*sin(r*.118);
        diffuseColor.rgb*=1.+abs(winding.z)*(lines+layers+spec);
      `,
    );
  };
  return {
    Iron: p("iron",{ color: "#262623", roughness: .45 }),
    Ink: p("paint",{ color: "#121413", metalness: .51, roughness: .37, clearcoat: .31 }),
    Steel: p("steel",{ color: "#808486", roughness: .265, anisotropy: .2 }),
    Bright: p("polished",{ color: "#d0ccc7", roughness: .159 }),
    Cut: p("titanium",{ color: "#999a99", roughness: .32 }),
    Nickel: p("aluminium",{ color: "#bdb7a5", metalness: .91, roughness: .365, anisotropy: .18 }),
    Blue: p("blued",{ color: "#283949", roughness: .27 }),
    Antique: p("brass",{ color: "#c38a4d", roughness: .3, metalness: .94 }),
    Gold: p("gold",{ color: "#eec787", roughness: .202 }),
    Copper: p("bronze",{ color: "#ab5732" }),
    Enamel: p("paint",{ color: "#23413c", metalness: .56, roughness: .36, clearcoat: .47, clearcoatRoughness: .21 }),
    Deep: p("enamel",{ color: "#122725", metalness: .61, roughness: .39, clearcoat: .32, clearcoatRoughness: .22 }),
    Pinstripe: p("brass",{ color: "#907051", roughness: .36 }),
    Bakelite: p("paint",{ color: "#341d12", metalness: .13, roughness: .33, clearcoat: .52 }),
    Leather: p("leather",{ color: "#452719", sheen: .11 }),
    Viton: p("rubber",{ color: "#161512", roughness: .61 }),
    Ivory: p("ceramic",{ color: "#dcc79e", roughness: .42, clearcoat: .29 }),
    Ruby: p("paint",{ color: "#9a2017" }),
    Glass: p("glass",{ color: "#a5bdcd", roughness: .078, opacity: .073 }),
    Lens: p("sapphire",{ color: "#285283", roughness: .074, opacity: .54, metalness: .5 }),
    Lamp: p("ceramic",{ color: "#e2b87f", emissive: "#ffc373", emissiveIntensity: 0 }),
    Pilot: p("ceramic",{ color: "#ba5421", emissive: "#ff7527", emissiveIntensity: 0 }),
    Arc: p("ceramic",{ color: "#c5a16f", emissive: "#ffdda2", emissiveIntensity: 0 }),
    Tin: p("oxide",{ color: "#505550", roughness: .47, iridescence: .05 }),
    Paper: p("concrete",{ color: "#ac8659", roughness: .81 }),
    Wood: p("walnut",{ color: "#482719", roughness: .49, clearcoat: .23, clearcoatRoughness: .34 }),
    Paint: p("concrete",{ color: "#152a24", roughness: .82 }),
    Border: p("leather",{ color: "#341211", roughness: .94, sheen: .043 }),
    Screen: p("rubber",{ color: "#100e0d", roughness: .99 }),
    Sconce: p("ceramic",{ color: "#ffc383", emissive: "#ffab54", emissiveIntensity: 6 }),
    Pack: pack,
  };
}

/** Instance the two finishes shared by all ten iris leaves. Keep each pivot
 * as an ordinary empty so the animated state and the .blend agree. */
function iris(aperture: T.Object3D, pivots: T.Object3D[]) {
  const groups = new Map<T.BufferGeometry,T.Mesh[]>();
  for (const leaf of pivots) leaf.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    const batch = groups.get(node.geometry) ?? [];
    batch.push(node);
    groups.set(node.geometry,batch);
  });
  const surfaces: T.InstancedMesh[] = [];
  for (const [geometry,meshes] of groups) {
    const first = meshes[0];
    if (!first || meshes.length!==pivots.length) throw new Error("Expected ten linked iris blades");
    const instances = new T.InstancedMesh(geometry,first.material,meshes.length);
    instances.name = first.name;
    instances.frustumCulled = false;
    instances.userData.noShadow = true;
    aperture.add(instances);
    for (const piece of meshes) piece.removeFromParent();
    surfaces.push(instances);
  }
  return function update(angle: number) {
    pivots.forEach((pivot,i) => {
      pivot.rotation.x = i*Math.PI/5 + angle;
      pivot.updateMatrix();
      for (const group of surfaces) group.setMatrixAt(i,pivot.matrix);
    });
    for (const group of surfaces) {
      group.instanceMatrix.needsUpdate = true;
      group.boundingSphere = null;
    }
  };
}

export function assembly(source: T.Group, workshop: Workshop) {
  const palette = surfaces(workshop);
  const blade = workshop.material("blued", {
    color: "#38404a", vertexColors: true, metalness: .87, roughness: .31,
  });
  const nodes = new Map<string,T.Object3D>();
  const original = new Set<T.Material>();
  source.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    const previous = node.material as T.Material;
    const mat = palette[previous.name as keyof typeof palette];
    if (!mat) throw new Error(`Unassigned projector finish ${previous.name}`);
    node.material = node.parent?.name==="Shutter" && mat===palette.Ink ? blade : mat;
    original.add(previous);
    const size = node.geometry.index?.count ?? 0;
    node.userData.noShadow = size < 4140 || mat.transparent;
    if (mat.transparent) node.userData.uncapped = true;
  });
  for (const mat of original) mat.dispose();
  const machine = source.getObjectByName("Projector");
  if (!machine) throw new Error("Missing projector assembly");
  const plate = workshop.material("steel", {
    vertexColors: true, color: 0xffffff, anisotropy: workshop.quality==="performance" ? 0 : .13,
  });
  consolidate(machine,plate,new Set([
    palette.Steel,palette.Bright,palette.Nickel,palette.Gold,palette.Cut,
    palette.Antique,palette.Blue,palette.Pinstripe,palette.Copper,
  ]));
  source.traverse(node => { nodes.set(node.name,node); });
  function get(name: string) {
    const part = nodes.get(name);
    if (!part) throw new Error(`Missing projector pivot ${name}`);
    return part;
  }
  const model = new T.Group();
  const set = new T.Group();
  model.add(get("Projector"));
  set.add(get("Booth"));
  set.traverse(node => { if (node instanceof T.Mesh) node.receiveShadow = true; });
  const leaves = iris(get("Aperture"),Array.from({length:10},(_,i)=>get(`Leaf0${i}`)));
  const working = new T.PointLight(0xffbd62,.1,1.26);
  working.position.set(.04,.684,.24);
  const sconce = new T.PointLight(0xffae5e,2.9,3.38);
  sconce.position.set(-6.1,1.12,-4.8);
  const returnLight = new T.PointLight(0xffc479,1.06,3.18);
  returnLight.position.set(2.86,.38,.26);
  set.add(working,sconce,returnLight);

  const supply = winding(get("SupplyRoll"));
  const takeup = winding(get("TakeupRoll"));
  function drive(path: Path) {
    for (const [key,value] of Object.entries(path.rotations)) {
      const node = get(key);
      if (key === "Shutter") node.rotation.x = value;
      else node.rotation.z = value;
    }
    supply(path.supply);
    takeup(path.takeup);
  }
  function actuate(lens: Lens, lamp: ReturnType<typeof exposure>, phase: number, gain: number) {
    leaves(lens.blade);
    get("IrisRing").rotation.x = .446*Math.log2(lens.stop/2.8);
    get("Zoom").position.x += mm*lens.barrel;
    get("Focus").rotation.x = lens.helicoid*1.94;
    get("Focus").position.x += mm*lens.helicoid;
    get("Switch").rotation.z = .7-1.28*lamp.switchThrow;
    const load = lamp.arc*(.91+.023*Math.sin(phase*3.078)+.011*Math.sin(phase*8.154));
    get("Needle").rotation.z = .85-lamp.pilot*.51-load*.85;
    palette.Arc.emissiveIntensity = 12.5*lamp.arc;
    palette.Pilot.emissiveIntensity = 3.1*lamp.pilot;
    palette.Lamp.emissiveIntensity = 5.83*lamp.pilot;
    working.intensity = (.07+.089*load)*lamp.pilot*gain;
    returnLight.intensity = (1.19*lamp.luminance+.092)*gain;
  }

  const layers: [string,number,number,number][] = [
    ["Door",0,47,326], ["Driver",0,0,146], ["Cross",0,0,223],
    ["Handwheel",0,0,146], ["Belts",0,0,146], ["Shutter",-144,0,0],
    ["Motor",0,0,-124], ["Clutch",0,0,-176],
    ["Hood",-294,108,-117], ["Condenser",-165,0,0], ["Controls",-294,108,-117],
    ["Switch",-294,108,-117], ["Switchboard",-294,108,-117],
    ["Ammeter",-294,108,-117], ["Needle",-294,108,-117],
    ["Prime",100,0,0], ["Focus",162,0,0], ["Cell",245,0,0],
    ["Aperture",345,0,0], ["Zoom",462,0,0],
    ["Yokes",0,0,-163], ["Casting",0,0,-117],
    ["Supply",0,69,183], ["Takeup",0,-68,183],
  ];
  const shifts = layers.map(([key,x,y,z]) => {
    const node = get(key);
    return { node, home: node.position.clone(), delta: new T.Vector3(x,y,z).multiplyScalar(mm) };
  });
  function split(value: number) {
    for (const { node,home,delta } of shifts) {
      const t = smoothstep(value,0,1);
      node.position.copy(home).addScaledVector(delta,t);
    }
    working.position.set(.04,.684,.24).addScaledVector(get("Controls").position,1);
  }

  return { model,set,get,drive,actuate,split };
}

function winding(node: T.Object3D) {
  if (!(node instanceof T.Mesh)) throw new Error("The stock must have a single emulsion surface");
  const geometry = node.geometry as T.BufferGeometry;
  const position = geometry.getAttribute("position");
  const start = position.clone();
  const rim: [number,number,number][] = [];
  let outer = 0;
  for (let i=0; i<position.count; i++) {
    const x = start.getX(i), y = start.getY(i);
    const radius = Math.hypot(x,y);
    outer = Math.max(outer,radius);
    if (radius>(d.coreRadius+1)*mm) rim.push([i,x/radius,y/radius]);
  }
  geometry.boundingSphere = new T.Sphere(new T.Vector3(),.76);
  let previous = NaN;
  return ({ radius,rotate }: Path["supply"]) => {
    node.rotation.z = rotate;
    if (radius===previous) return;
    previous = radius;
    const delta = radius*mm-outer;
    for (const [i,x,y] of rim) position.setXY(i,start.getX(i)+delta*x,start.getY(i)+delta*y);
    position.needsUpdate = true;
  };
}
