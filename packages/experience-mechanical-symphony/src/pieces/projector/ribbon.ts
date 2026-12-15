import d from "./dimensions.json" with { type: "json" };
import type { locate, Path } from "./transport";

const pitch = d.pitch;
const rows = [
  // Arc distance, half-width of the punched opening.
  [-pitch/2,1.095],[-1.69,1.095],[-.99,1.095],[-.9,1.307],[-.69,1.397],
  [0,1.397],[.69,1.397],[.9,1.307],[.99,1.095],[1.69,1.095],
] as const;
const width = 6;
const stride = 2*width;
const pattern = rows.length;

/** A continuous sheet with front, back, edges and rounded perforation walls.
 * One moving row table deforms both sides of the acetate without skinning. */
export function ribbon(home: number, sample: typeof locate, rest?: Path) {
  const first = rest ? Math.ceil((rest.start-home)/pitch) : -110;
  const last = rest ? Math.floor((rest.end-home)/pitch) : 116;
  const count = (last-first)*pattern + 1;
  const vertices = count*stride;
  const index: number[] = [];
  const position = new Float32Array(vertices*3);
  const normal = new Float32Array(vertices*3);
  const uv = new Float32Array(vertices*2);
  const across = new Float32Array(pattern*width);
  const stations = new Float64Array(count);
  for (const [i,[,b]] of rows.entries()) {
    const x = d.perforationX;
    across.set([-d.halfWidth,-x-b,-x+b,x-b,x+b,d.halfWidth],width*i);
  }
  function quad(a: number,b: number,c: number,e: number) {
    index.push(a,b,c,c,e,a);
  }
  function bridge(a: number,b: number) {
    quad(b,a,a+width,b+width);
  }
  function sides(a: number) {
    quad(a,a+1,a+stride+1,a+stride);
    const b = a+width;
    quad(b,b+stride,b+stride+1,b+1);
  }
  for (let i=0; i<count; i++) {
    const row = i%pattern, a = stride*i;
    const span = first+Math.floor(i/pattern);
    const s = (span+.5)*pitch+(rows[row]?.[0] ?? 0);
    stations[i] = home+s;
    for (let j=0; j<stride; j++) {
      const z = across[row*width+j%width] ?? 0;
      uv[(a+j)*2] = z;
      uv[(a+j)*2+1] = s/(4*pitch);
      position[(a+j)*3+2] = z*d.scale;
    }
    if (i === count-1) break;
    for (let j=0; j<width-1; j++) {
      if (j===1 || j===3) {
        if (row===2) bridge(a+j+1,a+j);
        if (row===8) bridge(a+j,a+j+1);
        if (row>=2 && row<8) {
          bridge(a+j,a+j+stride);
          bridge(a+j+stride+1,a+j+1);
          continue;
        }
      }
      sides(a+j);
    }
    bridge(a+stride,a);
    bridge(a+width-1,a+width-1+stride);
  }
  for (let j=0; j<width-1; j++) {
    const a = (count-1)*stride+j;
    bridge(j,j+1);
    bridge(a+1,a);
  }

  const point = { x:0, y:0, dx:0, dy:0 };
  function deform(path: Path, phase = path.drive.phase) {
    const advance = phase*4*pitch;
    for (let i=0; i<count; i++) {
      const start = stations[i] ?? 0;
      let s = start+advance;
      if (rest) {
        // Keep the Blender shape-key ends inside the reel flanges. In the
        // browser the row table is longer and trimmed exactly at both wraps.
        const taper = Math.min(1,(start-rest.start)/52,(rest.end-start)/52);
        s = start + advance*taper;
        if (i===0) s = path.start;
        if (i===count-1) s = path.end;
      }
      const { x,y,dx,dy } = sample(path,s,point);
      for (let side=0; side<2; side++) {
        const sign = side===0 ? 1 : -1;
        const thickness = sign*d.thickness/2;
        const localX = (x-dy*thickness)*d.scale;
        const localY = (y+dx*thickness)*d.scale;
        let j = 3*(stride*i+side*width);
        for (let k=0; k<width; k++, j+=3) {
          position[j] = localX;
          position[j+1] = localY;
          normal[j] = -sign*dy;
          normal[j+1] = sign*dx;
        }
      }
    }
  }
  return { index: new Uint16Array(index), position, normal, uv, stations, deform };
}
