import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useReducer, useRef, useState } from "react";
import * as THREE from "three";
import "./styles.css";
import { Archive, Ending } from "./archive";
import { Radio } from "./audio";
import { Director, names, subjects } from "./director";
import { type Subject, type CameraMode, duration } from "./mission";
import { OrbitalScene } from "./orbital-scene";
import { BODIES, LAUNCH_POWER } from "./space-config";
import { clamp, sun } from "./sky";

const paths = {
  view: "M3 6h12v12H3z M15 10l6-4v12l-6-4",
  photo: "M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  audio: "M3 10v4m4-8v12m5-15v18m5-13v8m4-6v4",
  off: "M2 9h4l5-5v16l-5-5H2z M16 9l6 6m0-6l-6 6",
  reset: "M4 4v6h6 M4 10a8.5 8.5 0 1 1 .8 6",
  full: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  cross: "M5 5l14 14M5 19L19 5",
  target: "M12 1v6m0 10v6M1 12h6m10 0h6M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  launch: "M4 12h16m-7-7 7 7-7 7",
  play: "M6 4l13 8-13 8z",
  pause: "M8 4v16M16 4v16",
  hide: "M2 12Q12-3 22 12Q12 27 2 12M3 3l18 18",
  chevron: "M6 9l6 6 6-6",
};
function Icon({ id }: { id: keyof typeof paths }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[id]} />
    </svg>
  );
}
function Tool({
  label,
  icon,
  action,
  active,
}: {
  label: string;
  icon: keyof typeof paths;
  action: () => void;
  active?: boolean;
}) {
  return (
    <button title={label} aria-label={label} aria-pressed={active} onClick={action}>
      <Icon id={icon} />
    </button>
  );
}
interface Props {
  d: Director;
}
function Range({
  label,
  value,
  min,
  max,
  step = 0.01,
  change,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  change: (value: number) => void;
}) {
  return (
    <label>
      {label}
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onInput={(e) => change(e.currentTarget.valueAsNumber)}
        readOnly
      />
    </label>
  );
}
function Photo({ d }: Props) {
  const p = d.photo;
  return (
    <>
      {p.grid && <div className="gt-grid" />}
      <aside className="gt-panel gt-photo">
        <h2>Photo Mode</h2>
        <small>Drag to {p.pan ? "pan" : "orbit"} · Scroll to move</small>
        <Range
          label={`Lens · ${Math.round(18 / Math.tan((p.fov * Math.PI) / 360))} mm`}
          min={11}
          max={85}
          step={1}
          value={p.fov}
          change={(v) => (p.fov = v)}
        />
        <Range label="Roll" min={-180} max={180} step={1} value={p.roll} change={(v) => (p.roll = v)} />
        <Range label={`EV ${p.ev.toFixed(1)}`} min={-3} max={3} step={0.1} value={p.ev} change={(v) => (p.ev = v)} />
        <Range label="Bloom" min={0} max={1} value={p.bloom} change={(v) => (p.bloom = v)} />
        <Range label="Stars" min={0} max={3} value={p.stars} change={(v) => (p.stars = v)} />
        <div className="gt-toggles">
          {(["pan", "flare", "grid", "track", "labels"] as const).map((k) => (
            <button
              key={k}
              aria-pressed={p[k]}
              onClick={() => {
                p[k] = !p[k];
                d.redraw();
              }}
            >
              {k}
            </button>
          ))}
        </div>
        <button
          className="gt-primary"
          onClick={() => {
            d.notice = "Rendering…";
            d.download = true;
            d.redraw();
          }}
        >
          Export PNG · 4K
        </button>
        <small role="status">{d.notice || "Maximum resolution depends on device"}</small>
      </aside>
    </>
  );
}
const info: Record<string, string> = {
  Arrays: "Photovoltaic wings · Twin hinges and tracking spars feed the instrument bus.",
  Engine: "Ion engine · A short launch pulse gives way to unpowered flight.",
  Antenna: "High-gain antenna · Transmits the encounter images home.",
  Optics: "Optical assembly · Tracks nearby worlds during each encounter.",
};
function Observatory({ d }: Props) {
  const probe = d.subject === "astra";
  return (
    <aside className="gt-panel gt-observe">
      <small>Observatory</small>
      <h2>{d.sunrise ? "First light" : names[d.subject]}</h2>
      {probe ? (
        <>
          <p>{info[d.part] || "Select a panel, antenna, engine or camera. Drag to orbit."}</p>
          <Range label="Sun angle" min={-3.14} max={3.14} value={d.lighting} change={(v) => (d.lighting = v)} />
          <button onClick={() => (d.deployed = !d.deployed)}>{d.deployed ? "Fold" : "Deploy"} arrays</button>
        </>
      ) : d.sunrise ? (
        <>
          <Range
            label="Sunrise"
            min={0}
            max={1}
            value={d.dawn}
            change={(v) => {
              d.dawn = v;
              d.sunrisePlaying = false;
            }}
          />
          <button
            onClick={() => {
              if (d.dawn >= 1) d.dawn = 0;
              d.sunrisePlaying = !d.sunrisePlaying;
            }}
          >
            {d.sunrisePlaying ? "Pause sunrise" : "Play sunrise"}
          </button>
          <button onClick={() => d.change("Observatory", "pelagos")}>Planet view</button>
        </>
      ) : (
        <>
          <Range
            label="Rotation"
            min={-3.15}
            max={3.15}
            value={Math.atan2(Math.sin(d.rotation), Math.cos(d.rotation))}
            change={(v) => (d.rotation = v)}
          />
          <button aria-pressed={d.rotate} onClick={() => (d.rotate = !d.rotate)}>
            Spin
          </button>
          <button onClick={() => (d.orbit.zoom = d.orbit.zoom < 1 ? 1 : 0.44)}>Close-up</button>
          <button onClick={() => (d.orbit.yaw += Math.PI)}>Far side</button>
          {d.subject === "helios" && (
            <button aria-pressed={d.activity} onClick={() => (d.activity = !d.activity)}>
              {d.activity ? "Activity map" : "Visible light"}
            </button>
          )}
          {d.subject === "pelagos" && (
            <>
              <button aria-pressed={d.clouds} onClick={() => (d.clouds = !d.clouds)}>
                Clouds
              </button>
              <button onClick={() => d.change("Observatory", "pelagos", true)}>Sunrise</button>
            </>
          )}
        </>
      )}
    </aside>
  );
}
function Worlds({ d }: Props) {
  const m = d.mission;
  return (
    <nav className="gt-worlds" aria-label="Explore destinations">
      {subjects.map((id, i) => {
        const replay = m.replay;
        const done = replay
          ? m.observations.some(
              (e) =>
                e.id === id && (e.attempt < replay.attempt || (e.attempt === replay.attempt && e.index <= m.index)),
            )
          : m.flight.visitedBodies.has(id);
        return (
          <button
            key={id}
            title={"Inspect " + names[id]}
            aria-label={"Inspect " + names[id]}
            onClick={() => d.change("Observatory", id)}
            aria-pressed={m.inspecting && id === d.subject}
          >
            {id === "astra" ? <Icon id="target" /> : <i className={id} />}
            <span>
              {i === 3 ? "" : done ? "✓  " : "0" + (i + 1) + "  "}
              {names[id]}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
function Labels({ d }: Props) {
  return (
    <>
      {BODIES.map((b) => {
        const v = b.position.clone().project(d.camera);
        const top = (1 - v.y) * 50;
        const left = (1 + v.x) * 50;
        return v.z < 1 && top > 6 && top < 86 && left > 6 && left < 94 ? (
          <button
            key={b.id}
            className="gt-marker"
            style={{ left: left + "%", top: top + "%" }}
            onClick={() => {
              if (!d.mission.photographing) d.change("Observatory", b.id);
            }}
          >
            {names[b.id]}
          </button>
        ) : null;
      })}
    </>
  );
}
function Replay({ d }: Props) {
  const m = d.mission,
    r = m.replay;
  const a = m.attempt;
  if (!r || !a) return null;
  return (
    <div className="gt-replay">
      <div className="gt-row">
        <Tool
          label={r.playing ? "Pause replay" : "Play replay"}
          icon={r.playing ? "pause" : "play"}
          action={() => m.pause()}
        />
        <strong>
          Replay · {r.attempt + 1}/{m.attempts.length}
        </strong>
        <span>
          {d.time.toFixed(2)} / {duration(a).toFixed(2)} s
        </span>
        <select aria-label="Playback speed" value={r.speed} onChange={(e) => (r.speed = Number(e.target.value))}>
          {[0.1, 0.25, 0.5, 1, 2, 4].map((s) => (
            <option value={s} key={s}>
              {s}×
            </option>
          ))}
        </select>
        <button onClick={() => d.leave()}>Exit replay</button>
      </div>
      <input
        aria-label="Replay timeline"
        type="range"
        min={0}
        max={a.samples.length - 1}
        value={m.index}
        onChange={(e) => {
          r.playing = false;
          m.seek(e.target.valueAsNumber);
          d.redraw();
        }}
      />
      <div className="gt-row">
        {m.attempts.length > 1 && (
          <select
            aria-label="Flight"
            value={r.attempt}
            onChange={(e) => m.replayAttempt(Number(e.target.value), 0, false)}
          >
            {m.attempts.map((_, i) => (
              <option key={i} value={i}>
                Flight {i + 1}
              </option>
            ))}
          </select>
        )}
        {m.observations.map((e) => (
          <button key={e.id} onClick={() => m.replayAttempt(e.attempt, e.index, false)}>
            {names[e.id as Subject]}
          </button>
        ))}
      </div>
    </div>
  );
}
function Flight({ d }: Props) {
  const m = d.mission;
  const { phase } = m.flight;
  const event = d.lastEvent;
  const a = d.plot.prediction;
  const ready = phase === "ready";
  const aiming = phase === "aiming" && a;
  const failed = phase === "crashed" || phase === "escaped";
  const paused = phase === "paused";
  const approaching = event && d.time - event.time < 0.52;
  return (
    <div className="gt-flight">
      <div role="status">
        {aiming ? (
          <>
            <strong>
              {(d.pull.length() * LAUNCH_POWER).toFixed(2)} u/s ·{" "}
              {a.flybys.length ? `Flyby · ${a.flybys.join(" → ")} · ` : ""}
              {a.outcome === "escaped"
                ? "Escape"
                : a.outcome === "crashed"
                  ? "Impact"
                  : a.outcome === "complete"
                    ? "Complete"
                    : "Clear for 16 s"}
            </strong>
            <span>
              Nearest · {a.nearest} · {a.clearance.toFixed(3)} u margin
            </span>
          </>
        ) : (
          <>
            <strong>
              {ready
                ? "Free flight"
                : failed
                  ? phase === "crashed"
                    ? "Impact · Signal lost"
                    : "Escaped the system"
                  : paused
                    ? "Flight paused"
                    : approaching
                      ? names[event.id as Subject] + " · +" + event.points.toLocaleString("en-US")
                      : "ASTRA-02"}
            </strong>
            <span>
              {ready
                ? "Pull the marked probe back and release"
                : failed
                  ? "Retry keeps your data and points"
                  : approaching
                    ? "Observation recorded"
                    : m.current?.guided
                      ? "Guided expedition"
                      : "Free flight"}
            </span>
          </>
        )}
      </div>
      {!aiming && (
        <div className="gt-row">
          {failed ? (
            <>
              <button onClick={() => d.replay(m.attempts.length - 1)}>Replay</button>
              <button className="gt-primary" onClick={() => d.reset(true)}>
                Try again
              </button>
            </>
          ) : ready ? (
            <button className="gt-primary" onClick={() => d.launch()}>
              Launch
            </button>
          ) : (
            <>
              {m.current?.guided && (
                <button
                  onClick={() => {
                    m.skipping = true;
                    if (m.flight.phase === "paused") m.pause();
                  }}
                >
                  Skip flight
                </button>
              )}
              <button
                className="gt-primary"
                onClick={() => {
                  m.pause();
                  d.redraw();
                }}
              >
                <Icon id={paused ? "play" : "pause"} />
                {paused ? "Resume" : "Pause"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Instruments({ d, radio, fullscreen }: { d: Director; radio: Radio; fullscreen: () => void }) {
  const [menu, setMenu] = useState(false);
  const m = d.mission;
  const observing = m.inspecting;
  const photo = m.photographing;
  const map = d.mode === "System map";
  const options: CameraMode[] = ["System map", "Chase", "Cinematic", "Observatory"];
  const target = d.screen.position.clone().project(d.camera);
  const toggle = () => {
    d.hidden = !d.hidden;
    d.redraw();
  };
  if (m.archive) return <Archive director={d} />;
  if (d.hidden)
    return (
      <button className="gt-reveal" onClick={toggle}>
        Show controls
      </button>
    );
  if (d.ending && !photo) return <Ending director={d} />;
  return (
    <>
      <div className="gt-top">
        {observing || photo ? (
          <button className="gt-exit" onClick={() => d.leave()}>
            <Icon id="cross" />
            Exit {photo ? "photo" : "observatory"}
          </button>
        ) : (
          <div className="gt-modes">
            <button aria-label="Camera" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <Icon id="view" />
              {d.mode}
              <Icon id="chevron" />
            </button>
            {menu && (
              <div>
                {options.map((mode) => (
                  <button
                    key={mode}
                    disabled={mode === "Chase" && !d.live}
                    aria-pressed={mode === d.mode}
                    onClick={() => {
                      d.change(mode);
                      setMenu(false);
                    }}
                  >
                    {mode}
                  </button>
                ))}
                <button
                  onClick={() => {
                    d.change(d.mode);
                    setMenu(false);
                  }}
                >
                  Recenter
                </button>
              </div>
            )}
          </div>
        )}
        <div className="gt-tools">
          {!photo && !observing && (
            <Tool
              label="Reset"
              icon="reset"
              action={() => {
                d.reset();
                setMenu(false);
              }}
            />
          )}
          {!photo && (
            <Tool
              label="Photo Mode"
              icon="photo"
              action={() => {
                setMenu(false);
                d.enterPhoto();
              }}
            />
          )}
          <Tool
            label={radio.enabled ? "Mute" : "Enable sound"}
            icon={radio.enabled ? "audio" : "off"}
            action={() => {
              radio.toggle();
              d.redraw();
            }}
            active={radio.enabled}
          />
          <Tool label="Fullscreen" icon="full" action={fullscreen} />
          <Tool label="Hide controls" icon="hide" action={toggle} />
        </div>
      </div>
      {photo ? (
        <Photo d={d} />
      ) : observing ? (
        <Observatory d={d} />
      ) : m.replay ? (
        <Replay d={d} />
      ) : d.cover ? (
        <div className="gt-intro">
          <div className="gt-kicker">
            <span /> ASTRA-02 &nbsp; / &nbsp; DEEP SPACE PROBE
          </div>
          <h1>
            ORBITAL<em>The Grand Tour</em>
          </h1>
          <p>
            Three worlds. One launch.
            <br />
            Let gravity chart your course.
          </p>
          <div className="gt-buttons">
            <button className="gt-primary" title="Guided expedition" onClick={() => d.launch()}>
              Launch expedition <Icon id="launch" />
            </button>
            <button onClick={() => d.change("System map")}>
              <Icon id="target" />
              Aim manually
            </button>
          </div>
        </div>
      ) : (
        <Flight d={d} />
      )}
      {((photo && d.photo.labels) || (!photo && map)) && <Labels d={d} />}
      {map && !photo && m.flight.phase === "ready" && (
        <span className="gt-reticle" style={{ left: (1 + target.x) * 50 + "%", top: (1 - target.y) * 50 + "%" }} />
      )}
      {!photo && !m.replay && (
        <div className="gt-bottom">
          {!observing && (
            <div className="gt-data">
              {map ? (
                <button
                  aria-pressed={d.lens}
                  onClick={() => {
                    d.lens = !d.lens;
                    d.redraw();
                  }}
                >
                  <Icon id="target" />
                  Gravity Lens
                </button>
              ) : null}
              <span>
                Speed
                <b>
                  {(m.flight.phase === "aiming" ? d.pull.length() * LAUNCH_POWER : d.screen.velocity.length()).toFixed(
                    2,
                  )}{" "}
                  u/s
                </b>
              </span>
              <span>
                Time<b>{d.time.toFixed(2)} s</b>
              </span>
              <span>
                Score<b>{d.screen.score.toLocaleString("en-US")}</b>
              </span>
            </div>
          )}
          <Worlds d={d} />
        </div>
      )}
      {!photo && map && d.lens && (
        <aside className="gt-legend">
          Blue · velocity &nbsp; Gold · gravity &nbsp; Dashed · no gravity
          <br />
          Rings · flyby zones. Schematic vectors. Fixed sources, simplified gravity and game scoring.
        </aside>
      )}
    </>
  );
}
export function OrbitalExperience() {
  const [d] = useState(() => new Director());
  const [radio] = useState(() => new Radio());
  const [, redraw] = useReducer((n) => n + 1, 0);
  const shell = useRef<HTMLElement>(null);
  const m = d.mission;
  useEffect(() => {
    d.redraw = redraw;
    d.cue = (name) => radio.cue(name);
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => {
      d.reduced = query.matches;
      redraw();
    };
    preference();
    const el = shell.current;
    if (!el) return;
    let timer: number;
    const wake = () => {
      el.classList.remove("idle");
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (m.flight.phase === "flying" && !m.frozen && !m.replay) el.classList.add("idle");
      }, 4300);
    };
    const key = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement || m.archive) return;
      if (event.key === "Escape") {
        if (d.hidden) d.hidden = false;
        else if (m.photographing || m.inspecting || m.replay) d.leave();
        else d.cancelGesture();
      }
      if (event.key === " " && event.target === document.body && d.live) {
        event.preventDefault();
        m.pause();
      }
      if (event.key === "h") d.hidden = !d.hidden;
      wake();
      redraw();
    };
    window.addEventListener("keydown", key);
    el.addEventListener("pointermove", wake);
    el.addEventListener("pointerdown", wake);
    query.addEventListener("change", preference);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", key);
      el.removeEventListener("pointermove", wake);
      el.removeEventListener("pointerdown", wake);
      query.removeEventListener("change", preference);
      radio.dispose();
    };
  }, [d, m, radio]);
  useEffect(() => {
    radio.approach(clamp(1 - (d.screen.position.distanceTo(sun.position) - 2) / 5));
  });
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await shell.current?.requestFullscreen();
    } catch {
      shell.current?.classList.toggle("gt-expanded");
    }
  };
  return (
    <section
      ref={shell}
      className={
        "gt" +
        (d.cover ? " home" : "") +
        (d.hidden ? " clean" : "") +
        (m.flight.phase === "flying" && !m.frozen ? " flying" : "")
      }
      aria-label="Orbital — The Grand Tour"
    >
      <Canvas
        camera={d.camera}
        dpr={d.pixelRatio}
        shadows="soft"
        frameloop={m.archive ? "never" : "always"}
        gl={{ powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, antialias: false }}
        fallback={<p role="alert">WebGL 2 is unavailable. Enable hardware acceleration and reload.</p>}
      >
        <Suspense fallback={null}>
          <OrbitalScene director={d} />
        </Suspense>
      </Canvas>
      {d.loaded && !d.error ? (
        <Instruments d={d} radio={radio} fullscreen={fullscreen} />
      ) : (
        <div role="status" className="gt-loading">
          {d.error || "Preparing ASTRA-02…"}
        </div>
      )}
    </section>
  );
}
