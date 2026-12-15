import * as T from "three";
import type { Workshop } from "../../contract";
import d from "./dimensions.json" with { type: "json" };
import { cards, cardPosition, fold, wrap, type Pose } from "./motion";
import type { PointPaper } from "./paper";

const tau = Math.PI * 2;
const ring = Array.from({ length: 8 }, (_, i) => {
  const x = Math.cos(tau * i / 8), y = Math.sin(tau * i / 8);
  const s = .5 / Math.max(Math.abs(x), Math.abs(y));
  return [d.needlePitch * x * s, d.filePitch * y * s, .0083 * x, .0083 * y] as const;
});

/** A card is a closed sheet with actual pierced bores. The rectangle around
 * each bore meets its neighbours on the same .025 by .04 needle grid. */
function punch(paper: PointPaper, pick: number) {
  const vertices: number[] = [], indices: number[] = [], colours: number[] = [];
  const cream = new T.Color("#d6b581"), rim = new T.Color("#8a5836"), binding = new T.Color("#992518");
  const h = .00161;
  function point(x: number, y: number, z: number, color = cream) {
    vertices.push(x, y, z);
    colours.push(Math.round(255 * color.r), Math.round(255 * color.g), Math.round(255 * color.b));
    return vertices.length / 3 - 1;
  }
  function quad(a: number, b: number, c: number, e: number) {
    indices.push(a, b, c, a, c, e);
  }
  function stock(y: number, z: number, dy: number, dz: number, color = cream) {
    if (dy < 0) { y += dy; dy = -dy; }
    if (dz < 0) { z += dz; dz = -dz; }
    for (const sign of [-1, 1]) {
      const a = point(sign * h, y, z, color);
      point(sign * h, y + dy, z, color);
      point(sign * h, y + dy, z + dz, color);
      point(sign * h, y, z + dz, color);
      if (sign === 1) quad(a, a + 1, a + 2, a + 3);
      else quad(a + 3, a + 2, a + 1, a);
    }
  }
  function hole(y: number, z: number) {
    const a = vertices.length / 3;
    for (const [v, u, cy, cz] of ring) {
      point(h, y + v, z + u);
      point(h, y + cy, z + cz);
      point(-h, y + v, z + u);
      point(-h, y + cy, z + cz);
      point(h, y + cy, z + cz, rim);
      point(-h, y + cy, z + cz, rim);
    }
    for (let i = 0; i < 8; i++) {
      const j = a + i * 6, k = a + ((i + 1) % 8) * 6;
      quad(j, k, k + 1, j + 1);
      quad(j + 2, j + 3, k + 3, k + 2);
      quad(j + 4, k + 4, k + 5, j + 5);
    }
  }
  const files = 24, breadth = files * d.filePitch, height = d.banks * d.needlePitch;
  for (let j = 0; j < d.banks; j++) {
    const y = j * d.needlePitch - height * .5;
    let left = 0;
    for (let i = 0; i <= files; i++) {
      if (i < files && !paper.lifted(pick, i * d.banks + j)) continue;
      if (i > left) stock(y, left * d.filePitch - breadth * .5, d.needlePitch, (i - left) * d.filePitch);
      if (i < files) hole(y + d.needlePitch * .5, (i + .5) * d.filePitch - breadth * .5);
      left = i + 1;
    }
  }
  const hy = .116, hz = d.cardWidth * .5;
  for (const sign of [-1, 1]) {
    stock(sign * hy, -breadth * .5, sign * (.5 * height - hy), breadth);
    stock(-hy, sign * hz, 2 * hy, sign * (.5 * breadth - hz));
    const y = sign * hy, z = sign * hz;
    quad(point(h, y, -z, rim), point(-h, y, -z, rim), point(-h, y, z, rim), point(h, y, z, rim));
    quad(point(h, y, z, rim), point(-h, y, z, rim), point(-h, -y, z, rim), point(h, -y, z, rim));
    for (const lane of [-.512, -.165, .165, .512]) {
      const a = vertices.length / 3;
      for (const end of [.093, .121]) for (let i = 0; i < 6; i++) {
        const t = tau * i / 6;
        point(.0042 * Math.cos(t), end * sign, lane + .0032 * Math.sin(t), binding);
      }
      for (let i = 0; i < 6; i++) {
        const j = a + i, k = a + (i + 1) % 6;
        quad(j, k, k + 6, j + 6);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Uint8BufferAttribute(colours, 3, true));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function chain(workshop: Workshop, paper: PointPaper) {
  const group = new T.Group();
  group.name = "LacedCards";
  const material = workshop.material("leather", {
    name: "Mulberry card", vertexColors: true, color: 0xffffff, side: T.DoubleSide,
    roughness: .739, sheen: .11, metalness: .01,
  });
  const returning = material.clone();
  returning.color.setHex(0x624231);
  const empty = new T.BufferGeometry();
  const panels = cards.map(offset => {
    const card = new T.Mesh(empty, offset < -1 ? returning : material);
    card.userData.noShadow = card.userData.uncapped = true;
    card.receiveShadow = true;
    group.add(card);
    return card;
  });
  const cache = new Map<number, T.BufferGeometry>();
  let version = -1, pick = -1;
  function dispose() {
    for (const value of cache.values()) value.dispose();
    cache.clear();
  }

  function update(p: Pose) {
    if (version !== paper.version || pick !== p.pick) {
      // Concert preparation can submit the empty carrier to WebGL before
      // the first lift assigns a punched mesh to each panel.
      if (version === -1) empty.dispose();
      else if (version !== paper.version) dispose();
      version = paper.version;
      pick = p.pick;
      const used = new Set<number>();
      panels.forEach((panel, i) => {
        const row = wrap(p.pick + (cards[i] ?? 0), paper.pattern === 3 ? 8 : 96);
        const punched = cache.get(row) ?? punch(paper, row);
        used.add(row);
        cache.set(row, punched);
        panel.geometry = punched;
      });
      for (const [id, geometry] of cache) if (!used.has(id)) {
        geometry.dispose();
        cache.delete(id);
      }
    }
    panels.forEach((panel, i) => {
      const pos = cardPosition(p, cards[i] ?? 0);
      const hidden = Math.max(0, fold - pos.y + pos.length * .5);
      panel.visible = hidden < pos.length - .001;
      panel.position.set(pos.x, pos.y + hidden * .5, d.head);
      panel.rotation.z = pos.angle;
      panel.scale.y = Math.max(.0001, (pos.length - hidden) / d.drum);
    });
  }
  return { group, update, dispose };
}
