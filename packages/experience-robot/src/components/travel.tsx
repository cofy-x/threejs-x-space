import { createRef } from "react";
import { Matrix4, Vector3, type Camera } from "three";
import type { Rig } from "../render/rig";
import type { Settings } from "../state/director";

// Draw in CSS pixels after the camera has been updated. The dashed leg
// starts at the deployed end so the dashes stay put on a fixed shot.
export function travelLayer() {
  const svg = createRef<SVGSVGElement>();
  const outline = createRef<SVGPathElement>();
  const past = createRef<SVGPathElement>();
  const future = createRef<SVGPathElement>();
  const start = createRef<SVGCircleElement>();
  const finish = createRef<SVGRectElement>();
  const pin = createRef<SVGGElement>();
  const matrix = new Matrix4();
  const point = new Vector3();
  const home = new Vector3();
  let source: Rig | null = null;
  let name: string | null = null;
  let samples: Vector3[] = [];

  return {
    element: (
      <svg
        className="h04-travel"
        aria-hidden="true"
        ref={svg}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path ref={outline} stroke="#06111b" strokeOpacity=".62" strokeWidth="3.8" />
        <path ref={future} stroke="#fff6e9" strokeWidth="1.8" strokeDasharray="4 5" />
        <path ref={past} stroke="#ff8d50" strokeWidth="1.9" />
        <circle ref={start} r="3.8" fill="#141b24" stroke="#ff8d50" strokeWidth="1.8" />
        <rect
          ref={finish}
          x="-3.4"
          y="-3.4"
          width="6.8"
          height="6.8"
          fill="#141b24"
          stroke="white"
          strokeWidth="1.6"
        />
        <g ref={pin}>
          <circle r="6" fill="#141b24" stroke="white" strokeWidth="1.5" />
          <circle r="3.4" fill="#ff7442" />
        </g>
      </svg>
    ),
    draw(rig: Rig, state: Settings, camera: Camera, width: number, height: number) {
      const { selection, explode, t } = state.sequence;
      if (!svg.current || !pin.current) return;
      if (!selection || !state.trace || state.drawer === "Photo") {
        if (source) {
          svg.current.style.display = "none";
          source = null;
          samples = [];
        }
        return;
      }
      if (rig !== source || selection !== name) {
        samples = rig.travelPath(selection);
        name = selection;
        source = rig;
      }
      svg.current.style.display = "block";
      // The pin is exact even between samples. When pulled apart, it
      // meets the existing guide at the part's assembled seat.
      rig.separationLine(selection, explode, home, point);
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      home.applyMatrix4(matrix);
      const x = (1 + home.x) * width * 0.5;
      const y = (1 - home.y) * height * 0.5;
      const visible = Math.abs(home.z) <= 1 && Number.isFinite(x + y);
      pin.current.style.display = visible ? "inline" : "none";
      if (visible) pin.current.setAttribute("transform", `translate(${x} ${y})`);
      matrix.multiply(rig.root.matrixWorld);
      function endpoint(mark: SVGGraphicsElement | null, sample: Vector3 | undefined) {
        if (!mark || !sample) return;
        point.copy(sample).applyMatrix4(matrix);
        mark.style.display = Math.abs(point.z) <= 1 ? "inline" : "none";
        const a = (1 + point.x) * width * 0.5;
        const b = (1 - point.y) * height * 0.5;
        if (Number.isFinite(a + b)) mark.setAttribute("transform", `translate(${a} ${b}) rotate(45)`);
      }
      endpoint(start.current, samples[0]);
      endpoint(finish.current, samples.at(-1));
      const end = t * (samples.length - 1);
      function leg(first: number, step: number) {
        let line = "";
        let join = false;
        let px = 0,
          py = 0;
        for (let i = first; (end - i) * step > 0; i += step) {
          const sample = samples[i];
          if (!sample) break;
          point.copy(sample).applyMatrix4(matrix);
          if (!(Math.abs(point.z) <= 1)) {
            join = false;
            continue;
          }
          const a = (1 + point.x) * width * 0.5;
          const b = (1 - point.y) * height * 0.5;
          if (join && Math.abs(a - px) + Math.abs(b - py) < 0.55) continue;
          line += (join ? "L" : "M") + a.toFixed(1) + " " + b.toFixed(1);
          px = a;
          py = b;
          join = true;
        }
        return visible && join ? line + "L" + x + " " + y : line;
      }
      const from = leg(0, 1);
      const to = leg(samples.length - 1, -1);
      outline.current?.setAttribute("d", from + to);
      past.current?.setAttribute("d", from);
      future.current?.setAttribute("d", to);
    },
  };
}
