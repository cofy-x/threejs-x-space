import { rotateNormal, type Coordinate, type Cubie } from "./cube-state";
import { STICKERS } from "./puzzle";

const FACES = [
  {
    name: "U",
    normal: [0, 1, 0],
    right: [1, 0, 0],
    down: [0, 0, 1],
    x: 3,
    y: 0,
  },
  {
    name: "L",
    normal: [-1, 0, 0],
    right: [0, 0, 1],
    down: [0, -1, 0],
    x: 0,
    y: 3,
  },
  {
    name: "F",
    normal: [0, 0, 1],
    right: [1, 0, 0],
    down: [0, -1, 0],
    x: 3,
    y: 3,
  },
  {
    name: "R",
    normal: [1, 0, 0],
    right: [0, 0, -1],
    down: [0, -1, 0],
    x: 6,
    y: 3,
  },
  {
    name: "B",
    normal: [0, 0, -1],
    right: [-1, 0, 0],
    down: [0, -1, 0],
    x: 9,
    y: 3,
  },
  {
    name: "D",
    normal: [0, -1, 0],
    right: [1, 0, 0],
    down: [0, 0, -1],
    x: 3,
    y: 6,
  },
];

const dot = (a: number[], b: number[]) => a.reduce((sum, value, i) => sum + value * (b[i] ?? 0), 0);
export function CubeNet({ cubies }: { cubies: Cubie[] }) {
  const squares = cubies.flatMap((c) =>
    c.home.flatMap((value, axis) => {
      if (!value) return [];
      const normal: Coordinate = [0, 0, 0];
      normal[axis] = value;
      const world = rotateNormal(normal, c.orientation);
      const face = FACES.find((f) => dot(world, f.normal) === 1);
      if (!face) return [];
      const x = face.x + Math.round(dot(c.position, face.right)) + 1;
      const y = face.y + Math.round(dot(c.position, face.down)) + 1;
      return [
        <rect
          key={`${c.id}-${axis}`}
          x={x * 10 + Math.floor(face.x / 3) * 3}
          y={y * 10 + Math.floor(face.y / 3) * 3}
          width="8"
          height="8"
          rx="1.5"
          fill={STICKERS[axis * 2 + (value < 0 ? 1 : 0)]}
        />,
      ];
    }),
  );
  return (
    <svg
      className="octo-net"
      viewBox="-2 -2 133 99"
      role="img"
      aria-label="Unfolded cube colors at the last completed turn"
    >
      {squares}
      {FACES.map((face) => (
        <text
          key={face.name}
          x={(face.x + 1) * 10 + Math.floor(face.x / 3) * 3 + 4}
          y={(face.y + 1) * 10 + Math.floor(face.y / 3) * 3 + 6.5}
          textAnchor="middle"
          fontSize="5"
          fontWeight="700"
          fill="#151617"
        >
          {face.name}
        </text>
      ))}
    </svg>
  );
}
