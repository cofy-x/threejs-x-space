import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { type Camera, Color, type InterleavedBufferAttribute, Vector3 } from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { BODIES, gravityAt, LAUNCH_POINT, type OrbitPrediction } from "./space-config";

export interface Plot {
  position: Vector3;
  velocity: Vector3;
  prediction: OrbitPrediction | null;
  trails: Vector3[][];
  lens: boolean;
  visible: boolean;
  aiming: boolean;
}

const safe = new Color("#55c6ff");
const flyby = new Color("#65ffbe");
const collision = new Color("#ff6052");
const amber = new Color("#ffb94c");
const flown = new Color("#c2e5ff");
const neutral = new Color("#95a8ba");
const guide = new Color("#51819a");
const zone = new Color("#46796e");

// Keep the screen-space extrusion and near-plane clipping of LineSegments2.
// Feather both long edges, including on render targets without MSAA.
const ink = /* glsl */ `
  #include <color_pars_fragment>
  varying vec2 vUv;
  void main() {
    vec2 edge = vec2(vUv.x, 2. * max(0., abs(vUv.y) - 1.));
    float opacity = 1. - smoothstep(.14, 1., length(edge));
    gl_FragColor = vec4(vColor, opacity);
  }
`;

// One instanced draw for all segments. Each attempt starts a fresh polyline,
// including during the final pullback. No line joins unrelated launches.
class Paths {
  readonly line = new LineSegments2(
    new LineSegmentsGeometry(),
    new LineMaterial({ vertexColors: true, linewidth: 2.8, transparent: true, depthWrite: false }),
  );
  private positions = new Float32Array(0);
  private colors = new Float32Array(0);
  private offset = 0;
  private right = new Vector3();
  private up = new Vector3();
  private front = new Vector3();
  private a = new Vector3();
  private b = new Vector3();
  private anchor = new Vector3();
  private end = new Vector3();
  private temp = new Vector3();
  private direction = new Vector3();
  private eye = new Vector3();
  private pixelScale = 0;

  constructor() {
    this.line.material.fragmentShader = ink;
    this.line.frustumCulled = false;
    this.line.raycast = () => undefined;
    this.line.renderOrder = 4;
  }

  dispose() {
    this.line.material.dispose();
    this.line.geometry.dispose();
  }

  private segment(from: Vector3, to: Vector3, color: Color) {
    if (from.equals(to)) return;
    from.toArray(this.positions, this.offset);
    to.toArray(this.positions, this.offset + 3);
    color.toArray(this.colors, this.offset);
    color.toArray(this.colors, this.offset + 3);
    this.offset += 6;
  }

  private pixel(point: Vector3) {
    return Math.abs(this.temp.subVectors(point, this.eye).dot(this.front)) * this.pixelScale;
  }

  private ring(center: Vector3, radius: number, color: Color, steps: number) {
    this.a.copy(center).addScaledVector(this.right, radius);
    for (let i = 1; i <= steps; i++) {
      const angle = (2 * Math.PI * i) / steps;
      this.b.copy(center).addScaledVector(this.right, radius * Math.cos(angle))
        .addScaledVector(this.up, radius * Math.sin(angle));
      this.segment(this.a, this.b, color);
      this.a.copy(this.b);
    }
  }

  private arrowHead(tip: Vector3, vector: Vector3, color: Color) {
    const length = this.pixel(tip) * 9;
    this.a.copy(vector).projectOnPlane(this.front).setLength(length);
    this.b.crossVectors(this.front, this.a);
    this.a.subVectors(tip, this.a).addScaledVector(this.b, .5);
    this.segment(tip, this.a, color);
    this.segment(tip, this.a.sub(this.b), color);
  }

  private arrow(origin: Vector3, vector: Vector3, color: Color) {
    if (!vector.lengthSq()) return;
    // Compress the magnitude range while preserving the physical direction.
    const length = (.65 + .54 * Math.log1p(vector.length())) * this.pixel(origin) * 76;
    this.end.copy(vector).setLength(length).add(origin);
    this.segment(origin, this.end, color);
    this.arrowHead(this.end, vector, color);
  }

  private preview(prediction: OrbitPrediction, aiming: boolean, camera: Camera) {
    const { points, marker, outcome, flybys } = prediction;
    const crash = outcome === "crashed";
    const escape = outcome === "escaped";
    let lastVisible = 0;
    if (!points[0]) return;
    this.a.fromArray(points[0]);
    for (let i = 1; i < points.length; i++) {
      const point = points[i];
      if (!point) continue;
      this.b.fromArray(point);
      const scoring = BODIES.some((body) => flybys.includes(body.id) &&
        this.b.distanceToSquared(body.position) < body.assistRange ** 2);
      let color = scoring ? flyby : safe;
      if (escape) color = scoring ? flyby : amber;
      if (crash && i >= points.length - 6) color = collision;
      this.segment(this.a, this.b, aiming ? color : guide);
      if (escape) {
        const ndc = this.temp.copy(this.b).project(camera);
        if (Math.abs(ndc.x) < .94 && Math.abs(ndc.y) < .76 && Math.abs(ndc.z) <= 1) lastVisible = i;
      }
      this.a.copy(this.b);
    }
    if (!aiming) return;
    for (const crossing of prediction.crossings) {
      this.anchor.fromArray(crossing);
      this.ring(this.anchor, 6 * this.pixel(this.anchor), flyby, 4);
    }
    if (marker && !crash) this.ring(marker, this.pixel(marker) * 4, flown, 16);
    const endpoint = points.at(-1);
    if (crash && endpoint) {
      this.anchor.fromArray(endpoint);
      const r = this.pixel(this.anchor) * 6;
      for (const sign of [-1, 1]) {
        this.a.copy(this.anchor).addScaledVector(this.right, r).addScaledVector(this.up, r * sign);
        this.b.copy(this.anchor).addScaledVector(this.right, -r).addScaledVector(this.up, -r * sign);
        this.segment(this.a, this.b, collision);
      }
    } else if (escape && lastVisible) {
      const tip = points[lastVisible];
      const tail = points[lastVisible - 1];
      if (!tip || !tail) return;
      this.anchor.fromArray(tip);
      this.direction.fromArray(tail).sub(this.anchor).negate();
      this.arrowHead(this.anchor, this.direction, amber);
    }
  }

  private gravity({ position, velocity }: Plot) {
    for (const body of BODIES) {
      // Tangent circle of the assist sphere as seen by this camera.
      const distance = this.direction.subVectors(this.eye, body.position).length();
      const ratio = body.assistRange / distance;
      if (ratio >= 1) continue;
      this.anchor.copy(body.position).addScaledVector(this.direction, ratio * ratio);
      this.ring(this.anchor, body.assistRange * Math.sqrt(1 - ratio * ratio), zone, 96);
    }
    const step = Math.max(.06, this.pixel(position) * 11);
    const length = Math.min(velocity.length() * 16, 24);
    this.direction.copy(velocity).normalize();
    for (let t = 0; t < length; t += step) {
      this.a.copy(position).addScaledVector(this.direction, t);
      this.b.copy(position).addScaledVector(this.direction, Math.min(length, t + step * .57));
      this.segment(this.a, this.b, neutral);
    }
    this.arrow(position, gravityAt(position, this.direction), amber);
  }

  draw(plot: Plot, camera: Camera, height: number) {
    this.line.visible = plot.visible;
    if (!plot.visible) return;
    this.right.setFromMatrixColumn(camera.matrixWorld, 0);
    this.up.setFromMatrixColumn(camera.matrixWorld, 1);
    this.front.setFromMatrixColumn(camera.matrixWorld, 2);
    this.eye.copy(camera.position);
    this.pixelScale = 2 / (height * camera.projectionMatrix.elements[5]);
    this.offset = 0;
    // Reserve for the optional vector annotations, zone circles and dashes.
    const count = plot.trails.reduce((sum, trail) => sum + trail.length, 0)
      + (plot.prediction?.points.length ?? 0) + 832;
    if (this.positions.length < count * 6) {
      const capacity = 6 * 2 ** Math.ceil(Math.log2(count));
      this.positions = new Float32Array(capacity);
      this.colors = new Float32Array(capacity);
      this.line.geometry.dispose();
      this.line.geometry = new LineSegmentsGeometry().setPositions(this.positions).setColors(this.colors);
    }
    for (const trail of plot.trails) {
      let previous: Vector3 | undefined;
      for (const point of trail) {
        if (previous) this.segment(previous, point, flown);
        previous = point;
      }
    }
    if (plot.prediction) this.preview(plot.prediction, plot.aiming || plot.lens, camera);
    if (plot.aiming) this.segment(LAUNCH_POINT, plot.position, amber);
    if (plot.lens) this.gravity(plot);
    if (plot.aiming || plot.lens) this.arrow(plot.position, plot.velocity, safe);
    this.line.geometry.instanceCount = this.offset / 6;
    if (this.offset === 0) {
      this.line.visible = false;
      return;
    }
    for (const name of ["instanceStart", "instanceColorStart"]) {
      const attribute = this.line.geometry.getAttribute(name) as InterleavedBufferAttribute;
      attribute.data.clearUpdateRanges();
      attribute.data.addUpdateRange(0, this.offset);
      attribute.needsUpdate = true;
    }
  }
}

export function Trajectories({ plot }: { plot: Plot }) {
  const paths = useMemo(() => new Paths(), []);
  useEffect(() => () => paths.dispose(), [paths]);
  useFrame(({ camera, size }) => paths.draw(plot, camera, size.height));
  return <primitive object={paths.line} />;
}
