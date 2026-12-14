import type { Frame, Point } from "./geometry";

const ends = [-1, 1];
const eave = 0.51;
const bronze = 0x645750;

function gutter(frame: Frame, w: number, detail: boolean) {
  frame.box("metal", bronze, 0, -0.068, 0.066, w, 0.08, 0.12);
  frame.box("metal", 0x83756a, 0, -0.024, 0.13, w, 0.015, 0.016);
  if (detail) {
    for (let x = 0.2 - w / 2; x < w / 2; x += 0.92) {
      frame.box("metal", 0x423c37, x, -0.084, 0.038, 0.024, 0.073, 0.2);
    }
  }
}

// Cross section of the low valley and raised overlap in one course of clay
// tiles. The fascia and the tops both follow it, including on porch roofs.
const profile: [number, number][] = [
  [0, 0],
  [0.33, -0.016],
  [0.65, -0.004],
  [0.79, 0.042],
  [0.93, 0.037],
  [1, 0],
];

function tiles(frame: Frame, w: number, run: number, shade: number) {
  const count = Math.max(1, Math.round(w / 0.283));
  const size = w / count;
  for (let k = 0; k < count; k++) {
    const x = k * size - w / 2;
    let last = x,
      h = 0;
    const tint = 0.88 + 0.1 * Math.sin(k * 61.73);
    for (const [u, height] of profile.slice(1)) {
      const next = x + size * u;
      frame.quad(
        "tile",
        shade,
        [
          [last, h, 0],
          [next, height, 0],
          [next, height, -run],
          [last, h, -run],
        ],
        [last, 0, next, run],
        tint
      );
      frame.quad(
        "tile",
        shade,
        [
          [last, -0.06, 0],
          [next, -0.06, 0],
          [next, height, 0],
          [last, h, 0],
        ],
        [last, 0, next, 0.09],
        [0.45, 0.45, tint, tint]
      );
      last = next;
      h = height;
    }
  }
}

export function overhang(frame: Frame, width: number, run: number, shade: number, detail: boolean) {
  frame.box("wood", 0x9b9791, 0, -0.103, -run / 2, width, 0.102, run);
  frame.box("tile", shade, 0, -0.051, -run / 2, width + 0.05, 0.035, run + 0.04);
  if (!detail) return;
  tiles(frame, width + 0.05, run, shade);
  for (const sign of ends) {
    frame.box("tile", shade, sign * (width / 2 + 0.01), -0.012, -run / 2, 0.084, 0.103, run + 0.04);
  }
  for (let x = 0.16 - width / 2; x < width / 2; x += 0.43) {
    frame.box("wood", 0xc9b5a7, x, -0.179, -0.42, 0.058, 0.073, 0.81);
  }
}

function gable(frame: Frame, width: number, pitch: number, plaster: number, detail: boolean) {
  const half = width / 2,
    rise = half * pitch;
  const peak: Point = [0, rise - 0.11, 0];
  frame.quad("plaster", plaster, [[-half, -0.21, 0], [half, -0.21, 0], peak, peak], [0, 3, width, 5.9], 0.84);
  frame.box("wood", 0xb4aba6, 0, -0.16, 0, width, 0.129, 0.15);
  if (!detail) return;
  frame.box("wood", 0x928781, 0, rise / 2 - 0.13, 0.025, 0.1, rise, 0.09);
  for (const sign of ends) {
    frame.beam("wood", 0xac9a8e, [0, rise - 0.14, 0.035], [sign * half, -0.14, 0.035], 0.1, 0.135);
    const x = sign * 0.47;
    frame.panel("metal", 0x211e1c, x, rise * 0.39, 0.004, 0.45, 0.21);
    for (let i = 0; i < 5; i++) {
      frame.box("metal", 0x62564f, x, rise * 0.39 + i * 0.044 - 0.084, 0.026, 0.456, 0.027, 0.05, 0, 0, true);
    }
  }
}

function hipped(frame: Frame, w: number, d: number, pitch: number, shade: number, detail: boolean) {
  const a = w / 2 + eave,
    b = d / 2 + eave;
  const inset = Math.min(a * 0.77, b * 0.77);
  const top = b * pitch;
  frame.box("wood", 0x847670, 0, -0.12, 0, a * 2, 0.14, b * 2);
  for (const sign of ends) {
    const side = frame.at(0, 0, 0, sign === 1 ? 0 : Math.PI);
    side.quad(
      "tile",
      shade,
      [
        [-a, 0, b],
        [a, 0, b],
        [a - inset, top, 0],
        [-a + inset, top, 0],
      ],
      [0, 0, 2 * a, b]
    );
    const tip: Point = [a - inset, top, 0];
    side.quad("tile", shade, [[a, 0, b], [a, 0, -b], tip, tip], [0, 0, 2 * b, inset]);
    side.beam("tile", shade, [-a, 0, b], [-a + inset, top, 0], 0.19, 0.13);
    side.beam("tile", shade, [a, 0, b], tip, 0.19, 0.13);
    side.box("tile", shade, 0, -0.008, b, a * 2, 0.115, 0.12);
    side.box("tile", shade, a, -0.008, 0, 0.12, 0.115, b * 2);
    if (detail) tiles(side.at(0, 0.047, b + 0.061, 0, Math.atan(pitch)), a * 2, 0.21, shade);
    gutter(side.at(0, 0, b), a * 2, detail);
  }
  frame.box("tile", shade, 0, top + 0.03, 0, (a - inset) * 2, 0.22, 0.24);
}

export function roof(house: Frame, width: number, depth: number, plaster: number, id: number, detail: boolean) {
  const pitch = 0.348 + (id % 5) * 0.026;
  const shade = id % 5 ? 0xece9e2 : 0xadbbcb;
  const frontGable = id % 3 === 1;
  const w = frontGable ? depth : width,
    d = frontGable ? width : depth;
  const frame = house.at(0, 0, -depth / 2, frontGable ? Math.PI / 2 : 0);
  if (id % 3 === 2) {
    hipped(frame.at(0, -0.015, 0), w, d, pitch, shade, detail);
  } else {
    const half = d / 2;
    const run = (half + eave) * Math.hypot(1, pitch);
    for (const sign of ends) {
      gable(frame.at((sign * w) / 2, 0, 0, (sign * Math.PI) / 2), d, pitch, plaster, detail);
      const edge = frame.at(0, -eave * pitch, sign * (half + eave), sign === 1 ? 0 : Math.PI);
      overhang(edge.at(0, 0, 0, 0, Math.atan(pitch)), w + eave * 2, run, shade, detail);
      gutter(edge, w + eave * 2, detail);
    }
    const length = w + 2 * eave + 0.18;
    frame.box("tile", shade, 0, half * pitch + 0.023, 0, length, 0.19, 0.207);
    frame.box("tile", shade, 0, half * pitch + 0.136, 0, length + 0.08, 0.061, 0.257);
    for (const sign of ends) {
      frame.box("tile", shade, sign * (length / 2 - 0.064), half * pitch + 0.1, 0, 0.16, 0.25, 0.27);
    }
  }

  if (id % 4 === 1 || id % 6 === 0) {
    const aerial = frame.at(0.63, (d * pitch) / 2, 0, id * 1.65);
    aerial.pipe(0x736e6a, [0, -0.3, 0], [0, 1.86, 0], 0.026, 5);
    aerial.box("metal", 0x9c9997, 0.32, 1.74, 0, 1.42, 0.021, 0.02);
    for (let k = 0; k < 8; k++) {
      aerial.box("metal", 0xa39d92, (k - 2) * 0.19, 1.75, 0, 0.012, 0.014, 0.92 - k * 0.055);
    }
  }

  if (!detail) return;
  // Offset elbows meet the gutter around the corner on a street-facing gable.
  const h = id % 3 === 2 ? -0.099 : -eave * pitch - 0.086;
  const x = width / 2;
  for (const sign of ends) {
    const a: Point = [sign * (x - 0.093), h - 0.36, 0.133];
    const b: Point = frontGable ? [sign * (x + eave + 0.06), h, 0.133] : [a[0], h, eave + 0.064];
    house.pipe(bronze, a, b, 0.045);
    house.pipe(bronze, [a[0], a[1] - 0.04, a[2]], [a[0], a[1] + 0.022, a[2]], 0.056);
  }
}
