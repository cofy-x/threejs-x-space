import * as T from "three";

// An 8 x 8 contact sheet represents consecutive slices along the R axis.
export function volume(texture: T.Texture, kind: "cloud" | "detail" | "probe") {
  const source = texture.image as HTMLImageElement;
  const width = source.width / 8, height = source.height / 8;
  const detail = kind === "detail";
  const sheet = document.createElement("canvas");
  sheet.width = source.width;
  sheet.height = source.height;
  const ctx = sheet.getContext("2d", { willReadFrequently: true });
  if (!ctx || !Number.isInteger(width) || !Number.isInteger(height))
    throw new Error("Could not unpack a volume texture.");
  ctx.drawImage(source, 0, 0);
  const length = width * height;
  const stride = detail ? 1 : 4;
  const pixels = new Uint8Array(length * 64 * stride);
  for (let slice = 0; slice < 64; slice++) {
    const { data } = ctx.getImageData((slice % 8) * width, Math.floor(slice / 8) * height, width, height);
    if (detail) {
      for (let j = 0; j < length; j++) pixels[length * slice + j] = data[4 * j] ?? 0;
    } else pixels.set(data, slice * length * 4);
  }
  const map = new T.Data3DTexture(pixels, width, height, 64);
  map.format = detail ? T.RedFormat : T.RGBAFormat;
  map.wrapS = map.wrapT = kind === "probe" ? T.ClampToEdgeWrapping : T.RepeatWrapping;
  map.wrapR = detail ? T.RepeatWrapping : T.ClampToEdgeWrapping;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
