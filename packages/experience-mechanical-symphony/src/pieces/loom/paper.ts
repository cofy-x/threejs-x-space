import design from "./design.json" with { type: "json" };
import d from "./dimensions.json" with { type: "json" };

export const motifs = ["Hummingbird", "Damask", "Twill", "Custom"];
export const palettes = Object.keys(design.palettes);
const { ends, picks } = design;
const size = ends * picks;
const swatches = Object.values(design.palettes).map(values => values.map(hex => Number.parseInt(hex.slice(1), 16)));
const selvedge = [6, 4, 2, 5, 4, 6, 5, 2, 3, 6];
const custom = [3, 4, 5, 4, 10, 9, 13, 14];

/** The same byte decides whether to cut a card, catch a knife and lift a warp. */
export class PointPaper {
  readonly plate = new Uint8Array(size);
  readonly pixels = new Uint8Array(4 * size);
  readonly source: Uint8Array;
  version = 0;
  pattern = -1;
  palette = -1;
  private signature = "";

  constructor(source: Uint8Array) {
    if (source.length !== size * (motifs.length - 1)) throw new Error("WEAVE needs three complete point papers");
    this.source = source;
    this.select(0, 0, []);
  }

  select(pattern: number, palette: number, rows: readonly number[]) {
    const signature = pattern === 3 ? rows.join("-") : "";
    if (pattern === this.pattern && this.palette === palette && this.signature === signature) return;
    const dyes = swatches[palette];
    if (!dyes) throw new RangeError("Unknown dye palette");
    if (pattern !== this.pattern || this.signature !== signature) this.version++;
    this.pattern = pattern;
    this.palette = palette;
    this.signature = signature;
    for (let y = 0; y < picks; y++) {
      const bits = rows[(d.bias - y + picks) % 8] ?? 0;
      for (let i = 0; i < ends; i++) {
        const k = y * ends + i;
        const edge = Math.min(i, ends - 1 - i);
        const dye = selvedge[edge] ?? custom[Math.floor(i / 6) % 8] ?? 4;
        const cell = pattern === 3 ? dye | (((bits >>> (i % 8)) & 1) << 7) : this.source[pattern * size + k] ?? 0;
        this.plate[k] = cell;
        const rgb = dyes[cell & 15] ?? 0;
        this.pixels[4 * k] = rgb >>> 16;
        this.pixels[4 * k + 1] = rgb >>> 8;
        this.pixels[4 * k + 2] = rgb;
        this.pixels[4 * k + 3] = cell & 128 ? 255 : 0;
      }
    }
  }

  get ground() {
    return swatches[this.palette]?.[0] ?? 0;
  }

  lifted(pick: number, end: number) {
    return (this.plate[((d.bias - pick + picks * 2) % picks) * ends + end] ?? 0) >= 128;
  }
}

/** Rasterize a complete finished repeat, preserving the over/under binding.
 * One pigment comes from the raised end, the other from the ground weft. */
export function raster(paper: PointPaper, width: number) {
  const height = Math.round(width * design.repeat / design.width);
  const data = new Uint8ClampedArray(width * height * 4);
  const ground = paper.ground;
  const bands = new Float32Array(512);
  for (let i = 0; i < bands.length; i++) {
    const t = i / bands.length;
    const body = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
    bands[i] = .42 + .56 * body + .14 * Math.exp(-((t - .341) ** 2) * 98) + .056 * Math.sin(49 * t);
  }
  for (let y = 0; y < height; y++) {
    const fy = picks * (y + .5) / height, row = Math.floor(fy);
    const v = Math.floor((fy - row) * 512);
    for (let x = 0; x < width; x++) {
      const fx = ends * (x + .5) / width;
      const cell = 4 * (row * ends + Math.floor(fx));
      const warp = paper.pixels[cell + 3] !== 0;
      const across = warp ? Math.floor((fx % 1) * 512) : v;
      const light = (bands[across] ?? 0) * (.986 + .04 * ((x * 139 + y * 257) % 131) / 131);
      const sheen = (warp ? 33 : 22) * Math.max(0, light - .72);
      const j = 4 * (y * width + x);
      data[j] = light * (warp ? paper.pixels[cell] ?? 0 : ground >>> 16) + sheen;
      data[j + 1] = light * (warp ? paper.pixels[cell + 1] ?? 0 : (ground >>> 8) & 255) + sheen;
      data[j + 2] = light * (warp ? paper.pixels[cell + 2] ?? 0 : ground & 255) + sheen;
      data[j + 3] = 255;
    }
  }
  return { data, width, height };
}

export function print(paper: PointPaper) {
  const { data, width, height } = raster(paper, 3840);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.putImageData(new ImageData(data, width, height), 0, 0);
  const file = `weave-${motifs[paper.pattern]}-${palettes[paper.palette]}.png`.toLowerCase();
  canvas.toBlob(blob => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  });
}
