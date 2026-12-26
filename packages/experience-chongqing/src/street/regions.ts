type Rect = [number, number, number, number];

export const side = 2048;
export const regions: Record<string, Rect> = {
  fascia: [0, 1024, 1270, 232],
  menu: [1280, 1024, 470, 496],
  blade: [1760, 1024, 280, 768],
  tiles: [0, 1264, 512, 362],
  street: [0, 1636, 512, 168],
  fan: [520, 1264, 504, 504],
  slats: [1032, 1264, 240, 432],
  paper: [1280, 1528, 275, 388],
  advert: [1568, 1528, 180, 260],
  label: [1032, 1704, 236, 112],
  seal: [1568, 1800, 180, 180],
  dial: [1760, 1800, 252, 196],
  spring: [1344, 1924, 200, 120],
};
for (let i = 0; i < 8; i++) {
  regions[`room${i}`] = [(i % 4) * 512, i < 4 ? 0 : 512, 512, 512];
}
export const numbers = [47, 43, 39, 32, 21, 18];
numbers.forEach((n, i) => {
  regions[`no${n}`] = [i * 216, 1824, 216, 168];
});
