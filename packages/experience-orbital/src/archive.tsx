import { useEffect, useRef, useState } from "react";
import type { Vector3 } from "three";
import type { Director } from "./director";
import { duration, type Mission, type Observation } from "./mission";
import { BODIES } from "./space-config";
import "./archive.css";

const pad = (i: number) => String(i + 1).padStart(2, "0");
const world = (o: Observation) => o.id.charAt(0).toUpperCase() + o.id.slice(1);
const number = (n: number) => n.toLocaleString("en-US");
const elapsed = (m: Mission) => m.attempts.reduce((sum, a) => sum + duration(a), 0).toFixed(3);
const attempt = (o: Observation) => `Flight ${pad(o.attempt)}  /  T+${o.time.toFixed(3)} s`;
const colors = { pelagos: "#8dcaff", nyx: "#e68a66", helios: "#ffca77" };
type Context = CanvasRenderingContext2D;

// Orthographic projection onto a plane tilted toward the orbital pole.
// Keep the same projection for the screen, printed report and every attempt.
function pathPlot(ctx: Context, mission: Mission, width: number, height: number) {
  const projectX = (p: Vector3) => 0.84 * p.x + 0.543 * p.z;
  const projectY = (p: Vector3) => -(0.51 * p.x + 0.34 * p.y - 0.79 * p.z);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  function bounds(p: Vector3) {
    const x = projectX(p), y = projectY(p);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  BODIES.forEach(b => bounds(b.position));
  mission.attempts.forEach(a => a.path.forEach(bounds));
  const scale = Math.min((width - 28) / (x1 - x0), (height - 24) / (y1 - y0));
  const x = (p: Vector3) => width / 2 + scale * (projectX(p) - (x0 + x1) / 2);
  const y = (p: Vector3) => height / 2 + scale * (projectY(p) - (y0 + y1) / 2);
  function dot(p: Vector3, r: number, color: string) {
    ctx.beginPath();
    ctx.arc(x(p), y(p), r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.save();
  for (const body of BODIES) {
    const color = colors[body.id];
    dot(body.position, body.radius * 9, color + "23");
    dot(body.position, body.radius * 4, color);
  }
  for (const a of mission.attempts) {
    // A launch after recovery always starts a new stroke.
    ctx.beginPath();
    ctx.strokeStyle = a === mission.current ? "#95d7ff" : "#7894a5";
    ctx.lineWidth = 1.5;
    ctx.setLineDash(a === mission.current ? [] : [3, 3]);
    for (const p of a.path) ctx.lineTo(x(p), y(p));
    ctx.stroke();
    for (const o of a.events) dot(o.position, 3, "#f5f0e5");
  }
  ctx.restore();
}

function Path({ mission }: { mission: Mission }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) {
      ctx.setTransform(3, 0, 0, 3, 0, 0);
      ctx.clearRect(0, 0, 330, 118);
      pathPlot(ctx, mission, 330, 118);
    }
  }, [mission]);
  return <canvas ref={canvas} width={990} height={354} role="img" aria-label="Projected trajectories with flyby locations" />;
}

async function downloadReport(m: Mission) {
  const photos = await Promise.all(m.observations.map(async event => {
    const image = new Image();
    image.src = event.photo ?? "";
    await image.decode();
    return image;
  }));

  const canvas = document.createElement("canvas");
  canvas.width = 3360;
  canvas.height = 2100;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.scale(3, 3);
  const paper = "#f5f0e5", amber = "#ffca77", muted = "#a5b3bf";
  ctx.fillStyle = "#070c12";
  ctx.fillRect(0, 0, 1120, 700);

  function text(copy: string, x: number, y: number, font: string, color = paper, align: CanvasTextAlign = "left") {
    if (!ctx) return;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(copy, x, y);
  }
  function rule(y: number) {
    if (!ctx) return;
    ctx.fillStyle = "#37414a";
    ctx.fillRect(44, y, 1032, 0.7);
  }
  const mono = "12px monospace";
  text("ORBITAL    /    ASTRA-02                                 DEEP SPACE PHOTOGRAPHIC RECORD", 44, 43, mono, amber);
  text("03    /    03", 1076, 43, mono, amber, "right");
  rule(60);
  text("The Grand Tour", 44, 125, "50px Georgia, serif");
  text("MISSION TIME", 789, 92, mono, muted);
  text(elapsed(m) + " s", 789, 124, "21px monospace");
  text("SCORE", 980, 92, mono, muted);
  text(number(m.flight.score), 980, 124, "21px monospace");
  photos.forEach((photo, i) => {
    const o = m.observations[i];
    if (!o) return;
    const x = 44 + i * 350;
    ctx.drawImage(photo, x, 157, 332, 207.5);
    text(pad(i), x, 403, "14px monospace", amber);
    text(world(o), x + 30, 403, "28px Georgia, serif");
    text("+" + number(o.points), x + 331, 403, "16px monospace", amber, "right");
    text(attempt(o).toUpperCase(), x, 436, mono, muted);
    text(`Closest approach  ${o.closest.toFixed(3)} u`, x, 459, mono);
    text(`Flyby speed       ${o.velocity.length().toFixed(3)} u/s`, x, 480, mono);
  });
  rule(507);
  text("RECORDED FLIGHTS    /    " + m.attempts.length, 44, 543, mono, muted);
  text("Projection  ·  simulation units", 44, 570, mono);
  text("Completion bonus  +3,000", 44, 594, mono);
  ctx.save();
  ctx.translate(330, 521);
  pathPlot(ctx, m, 372, 118);
  ctx.restore();
  ["Three worlds.", "One small traveller.", "A signal sent home."].forEach((line, i) =>
    text(line, 1076, 550 + i * 30, "italic 24px Georgia, serif", paper, "right"));
  rule(644);
  text("THREE.JS X SPACE    /    02", 44, 664, mono, amber);
  text("Pelagos · NASA/GSFC   /   Nyx · NASA/JPL-Caltech/USGS, NASA/MGS/MOLA", 1076, 664, mono, muted, "right");
  text("Helios · Courtesy of NASA/SDO and the AIA, EVE, and HMI science teams.",
    1076, 684, "11px monospace", muted, "right");
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG unavailable");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "ASTRA-02-grand-tour.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function Archive({ director: d }: { director: Director }) {
  const m = d.mission;
  const [status, setStatus] = useState<"ready" | "exporting" | "error">("ready");
  const count = m.attempts.length;

  async function save() {
    setStatus("exporting");
    try {
      await downloadReport(m);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="gt-archive" aria-label="Mission Archive">
      <div className="gt-album">
        <header>
          <div>
            <small>ASTRA-02 &nbsp; / &nbsp; Mission complete</small>
            <h1>Mission Archive</h1>
          </div>
          <dl>
            <div><dt>Total time</dt><dd>{elapsed(m)} s</dd></div>
            <div><dt>Score</dt><dd>{number(m.flight.score)}</dd></div>
          </dl>
        </header>
        <div className="gt-plates">
          {m.observations.map((o, i) => (
            <article key={o.id}>
              <button type="button" aria-label={`Replay ${world(o)} flyby`} onClick={() => d.replay(o.attempt, o.index, false)}>
                {o.photo && <img src={o.photo} alt={`${world(o)} observed by ASTRA-02`} />}
                <span>▷ &nbsp; Replay flyby</span>
              </button>
              <div>
                <h2><small>{pad(i)}</small>{world(o)}<b>+{number(o.points)}</b></h2>
                <p>{attempt(o)}</p>
                <p>Closest approach &nbsp;{o.closest.toFixed(3)} u</p>
              </div>
            </article>
          ))}
        </div>
        <footer>
          <div className="gt-path">
            <Path mission={m} />
            <div>
              <small>{count} flight{count === 1 ? " path" : " paths"}</small>
              <p>Completion +3,000</p>
            </div>
          </div>
          <nav aria-label="Mission actions">
            <button type="button" className="gt-save" onClick={save} disabled={status === "exporting" || m.observations.some(o => !o.photo)}>
              <svg width="16" height="16" fill="none" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.4" aria-hidden>
                <path d="M8 1v9M4 6l4 4 4-4M2 10v4h12v-4" />
              </svg>
              {status === "exporting" ? "Preparing PNG…" : "Download Mission Report"}
            </button>
            <button type="button" onClick={() => d.replay()}>Replay Mission</button>
            <button type="button" onClick={() => d.reset()}>Fly Again</button>
            <a href={import.meta.env.BASE_URL}>Portal ↗</a>
          </nav>
        </footer>
        {status === "error" && <p role="alert">Could not prepare the PNG. Try downloading again.</p>}
      </div>
    </section>
  );
}

export function Ending({ director: d }: { director: Director }) {
  const m = d.mission;
  const finale = m.ending >= 6;
  return (
    <section className="gt-ending" aria-label="Mission complete">
      {finale ? (
        <div className="gt-downlink">
          <div>
            {m.observations.map(o => <img key={o.id} alt={world(o)} src={o.photo} />)}
          </div>
          <p>Three worlds.<br />One small traveller.<br /><em>A signal sent home.</em></p>
        </div>
      ) : <small role="status">ASTRA-02 &nbsp; / &nbsp; Transmitting observations</small>}
      <button type="button" onClick={() => { m.archive = true; d.redraw(); }}>Skip ending &nbsp; ›</button>
    </section>
  );
}
