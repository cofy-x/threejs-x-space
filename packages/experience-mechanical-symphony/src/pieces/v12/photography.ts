import * as T from "three";
import type { Point, Shot, Study } from "../../contract";
import type { Cylinder } from "./mechanics";
import d from "./dimensions.json";

function shot(eye: Point, target: Point, lens: number, aperture = 0, roll = 0): Shot {
  return { eye, target, lens, aperture, roll };
}

export function cylinderShot(cylinder: Cylinder): Shot {
  const side = cylinder.bank === "A" ? 1 : -1;
  const z = cylinder.station * d.scale;
  const end = Math.sign(z);
  const center: Point = [.55 * side, .2, z];
  return {
    ...shot([side*4.4, .84, z+end*4.42], center, 49),
    portrait: shot([side*4.74, 1.05, z+end*6.35], center, 44),
  };
}

export function photography() {
  const hero = {
    ...shot([9, 6.48, 10.8], [0, -.18, -.13], 54, .07),
    portrait: shot([1.5, 11.3, 13.5], [0, -.1, -.24], 39),
  };
  const inspection = {
    ...shot([7.12, 3.28, 6.41], [0, -.085, -.08], 55, .025),
    portrait: shot([5.42, 5.47, 15.1], [0, .02, -.1], 39),
  };
  const profile = {
    ...shot([9, 2.85, 11.7], [0, -.16, -.13], 56, .055),
    portrait: shot([6.26, 2.9, 16.1], [0, -.09, -.16], 34),
  };
  const intake = {
    ...shot([2.5, 3.4, 4.15], [.41, 1.85, .38], 98, .55, -.115),
    portrait: shot([1.1, 3.6, 5.15], [.22, 1.77, .05], 64, .46, -.1),
  };
  const macro = {
    ...shot([3.45, 1.51, 2.88], [1.16, .955, .97], 95, .45, -.1),
    portrait: shot([2.62, 1.6, 4.83], [1.16, .88, .95], 71, .4, -.09),
  };
  const pistons = shot([5.21, 1.65, 1.88], [.52, .05, .11], 70, .23, -.095);
  const timing = shot([2.05, .81, 5.35], [.95, .98, 2.1], 85, .42, .072);
  const valves = shot([3.5, .68, 1.74], [1.01, .79, .75], 101, .45, -.1);
  const crank = shot([4.91, -.29, 2.13], [0, -.57, 0], 82, .2, -.06);
  const wheels = shot([1.5, .17, 6.75], [0, -.21, 2.37], 59, .15);
  const jacket = shot([6.6, .44, 4.81], [.65, .26, .04], 62, .08);
  const headers = shot([6.81, 2.32, -3.95], [1.46, .14, -.4], 59, .19);
  const lids = shot([4.9, 5.3, 2.82], [1, 1.15, .14], 76, .23);
  const section = {
    ...shot([9.35, .84, 2.74], [.22, .22, -.12], 45),
    portrait: shot([14.55, .95, 3.3], [.24, -.07, .05], 29),
  };
  const explode = {
    ...shot([11.6, 5.7, 15.25], [0, .68, .09], 50),
    portrait: shot([3.2, 5.4, 22.4], [0, .68, .1], 32),
  };
  const front = {
    ...shot([0, 1.54, 12.2], [0, -.07, .1], 53),
    portrait: shot([0, 3.1, 20.2], [0, -.07, .1], 42),
  };
  const shots: Study["shots"] = {
    hero, profile, macro, section, explode, intake, timing, crank, pistons, valves, front,
    cylinder: pistons,
  };
  const opening: Study["opening"] = [
    { ...intake, at: 0 },
    { ...shot([2.16, 3.41, 2.27], [.09, 1.86, -.54], 82, .52, -.075), at: .18 },
    { ...shot([3.95, 2.06, 2.64], [.98, 1.17, .46], 64, .23, -.09), at: .31 },
    { ...shot([3.15, 1.32, .88], [1.15, .93, -.43], 95, .5, -.11), at: .44 },
    { ...shot([1.77, -.28, -1.27], [.08, -.48, -.28], 39, .38, -.05), at: .54 },
    { ...shot([1.53, -.14, .16], [.28, -.18, 1.05], 31, .36, -.04), at: .575 },
    { ...shot([1.74, -.135, .92], [.63, .38, 1.5], 45, .4, .04), at: .61 },
    { ...shot([1.64, -.09, 1.5], [.63, .36, 1.5], 41, .42, .08), at: .687 },
    { ...shot([1.82, .82, 1.93], [.6, .41, .98], 43, .45, .06), at: .75 },
    { ...shot([4.78, 1.7, 2.76], [.42, .11, .29], 55, .21, .044), at: .835 },
    { ...hero, at: 1 },
  ];
  return { shots, opening, hero, inspection, macro, crank, pistons, timing, valves, wheels, jacket, intake, headers, lids };
}

/** Glossy charcoal cyc. An elliptical contact patch anchors the low saddle. */
export function floor() {
  const surface = new T.MeshStandardMaterial({
    color: "#161217", roughness: .51, metalness: .16, envMapIntensity: .12,
    transparent: true, depthWrite: false,
  });
  surface.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec2 uvFloor;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nuvFloor = position.xy;",
    );
    shader.fragmentShader = /* glsl */`
      varying vec2 uvFloor;
      float saddle(vec2 p) {
        vec2 q = abs(p) - vec2(1.206,2.022);
        return length(max(q,0.0)) + min(max(q.x,q.y),0.) - .252;
      }
      float grain(vec2 p) {
        vec3 seed = fract(vec3(p.xyx)*vec3(.1123,.1099,.1321));
        seed += dot(seed, seed.yzx + 29.83);
        return fract((seed.x+seed.y)*seed.z) - .5;
      }
    ` + shader.fragmentShader.replace(
      "#include <opaque_fragment>", /* glsl */`
      vec2 p = uvFloor;
      float d = saddle(p);
      float black = mix(.05, 1., smoothstep(-.15, .56, d));
      vec2 r = p * vec2(.27, .58);
      float red = exp(-dot(r - vec2(-.22, 1.37), r - vec2(-.22, 1.37)));
      float strip = p.x+2.4+.29*p.y;
      float white = exp(-strip*strip - .52*p.y*p.y);
      vec2 spot = (p-vec2(1.25,-2.55))*vec2(.34,.71);
      float wash = exp(-dot(spot,spot));
      float fleck = grain(floor(p*236.));
      // For each floor point reflect the eye ray toward the underside of the
      // plinth. Each layer has its own height and a progressively softer edge.
      vec2 ray = (p-vec2(cameraPosition.x,-cameraPosition.z))/max(.26,cameraPosition.y+2.);
      float edge = smoothstep(-.035,.037,saddle(p + ray*.021));
      float base = 1.-smoothstep(-.08,.09,saddle(p + ray*.196));
      float line = saddle(p + ray*(.102+.02*fleck));
      float reveal = edge*base;
      float brass = exp(-line*line*305.);
      outgoingLight *= .1;
      outgoingLight += vec3(.205, .0036, .009) * red * red + vec3(.082,.096,.127) * white;
      outgoingLight += vec3(.037,.034,.038)*wash;
      outgoingLight *= black;
      outgoingLight = mix(outgoingLight,vec3(.008,.008,.011)+brass*vec3(.034,.022,.012),reveal);
      outgoingLight *= exp(-dot(p,p) * .022) * (1.+.075*fleck);
      diffuseColor.a *= 1.-smoothstep(5.,14.,length(p));
      #include <opaque_fragment>
      `,
    );
  };
  const floor = new T.Mesh(new T.PlaneGeometry(110,110), surface);
  floor.position.y = -2;
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  return floor;
}
