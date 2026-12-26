import * as T from "three";
const tea = new URL("./tea.webp", import.meta.url).href;
const taxi = new URL("./taxi.webp", import.meta.url).href;
const door = new URL("./door.webp", import.meta.url).href;
const plate = new URL("./plate.webp", import.meta.url).href;
const route = new URL("./route.webp", import.meta.url).href;

export function labelMaker() {
  const urls = { tea, taxi, door, plate, route };
  const textures = new Map<string, T.Texture>();
  const loader = new T.TextureLoader();
  return (
    parent: T.Object3D,
    name: keyof typeof urls,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    intensity: number,
    yaw = 0,
  ) => {
    let tex = textures.get(name);
    if (!tex) {
      tex = loader.load(urls[name]);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      textures.set(name, tex);
    }
    const label = new T.Mesh(
      new T.PlaneGeometry(width, height),
      new T.MeshBasicMaterial({ map: tex, color: new T.Color(intensity, intensity, intensity) }),
    );
    label.position.set(x, y, z);
    label.rotation.y = yaw;
    parent.add(label);
    return label;
  };
}
export type Label = ReturnType<typeof labelMaker>;
