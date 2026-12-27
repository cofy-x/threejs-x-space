import { useEffect, useRef, useState } from "react";
import { start } from "./runtime";
import "./styles.css";

const icons = {
  tune: "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  play: "M7 4.8a.8.8 0 0 1 1.2-.7l11.3 7.2a.83.83 0 0 1 0 1.4L8.2 19.9a.8.8 0 0 1-1.2-.7Z",
  stop: "M6 5h4v14H6zM14 5h4v14h-4z",
  reset: "M4 10a8.3 8.3 0 1 1 1.3 7.1M4 4v6h6",
  expand: "M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5",
  shrink: "M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5",
  off: "M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5",
  on: "M3 9h4l5-4v14l-5-4H3zM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14",
  hide: "M2 12Q12 -2 22 12Q12 26 2 12Zm7 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M4 20 20 4",
  show: "M2 12Q12 -2 22 12Q12 26 2 12Zm7 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
  mouse: "M5.4 9.1a6.6 6.6 0 0 1 13.2 0v5.8a6.6 6.6 0 0 1-13.2 0ZM12 7v3",
};

function Icon({ icon }: { icon: keyof typeof icons }) {
  const solid = icon === "play" || icon === "stop";
  return (
    <svg
      viewBox="0 0 24 24"
      fill={solid ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={solid ? 0 : 1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[icon]} />
    </svg>
  );
}

export function DaliExperience() {
  const host = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    stick = useRef<HTMLDivElement>(null);
  const session = useRef<ReturnType<typeof start> | null>(null);
  const [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [active, setActive] = useState(false),
    [fullscreen, setScreen] = useState(false);
  const [menu, setMenu] = useState(false),
    [paused, setPaused] = useState(false),
    [hidden, setHidden] = useState(false);
  const [sound, setSound] = useState(false),
    [pending, setPending] = useState(false),
    [volume, setVolume] = useState(0.65);
  const [reduced, setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [{ auto, riding, prompt }, setState] = useState({ auto: false, riding: false, prompt: "" });

  function pause(value: boolean) {
    session.current?.pause(value);
    setPaused(value);
    setMenu(false);
  }
  function place(where: Parameters<ReturnType<typeof start>["place"]>[0]) {
    session.current?.place(where);
    pause(false);
  }
  useEffect(() => {
    if (!canvas.current || !stick.current) return;
    let state = "";
    const ride = start(canvas.current, stick.current, {
      ready: () => setReady(true),
      active: setActive,
      error: setError,
      status: (auto, riding, prompt) => {
        const key = [auto, riding, prompt].join();
        if (key !== state) {
          setState({ auto, riding, prompt });
          state = key;
        }
      },
    });
    session.current = ride;
    const screen = () => setScreen(document.fullscreenElement === host.current);
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (e.code === "KeyH") {
        setHidden((v) => !v);
        setMenu(false);
      }
      if (e.code === "KeyR") place("court");
      if (e.code === "KeyP") {
        pause(!ride.options.paused);
        setHidden(false);
      }
      if (e.code === "Escape") {
        setMenu(false);
        setHidden(false);
      }
    }
    document.addEventListener("fullscreenchange", screen);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", screen);
      ride.dispose();
      session.current = null;
    };
  }, []);
  useEffect(() => {
    if (session.current) Object.assign(session.current.options, { volume, reduced });
  }, [volume, reduced]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (menu || hidden) session.current?.press("");
  }, [menu, hidden]);
  async function toggleAudio() {
    if (!session.current) return;
    setPending(true);
    try {
      setSound(await session.current.toggleSound());
    } catch {
      setNotice("Could not enable sound. Try again.");
    } finally {
      setPending(false);
    }
  }
  async function screen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await host.current?.requestFullscreen();
    } catch {
      setNotice("Fullscreen is unavailable here.");
    }
  }
  return (
    <section className="dali" ref={host} aria-label="Dali — The Lake Wind">
      <canvas
        ref={canvas}
        tabIndex={error ? -1 : 0}
        aria-label="Walk through a Bai village, cycle along Erhai and rest at a wooden pier."
        aria-describedby="dali-guide"
        onPointerDown={() => setMenu(false)}
        onDoubleClick={() => setHidden(false)}
      />
      {error ? (
        <div className="dali-load" role="alert">
          <p>{error}</p>
          <button onClick={() => location.reload()}>Reload ride</button>
        </div>
      ) : !ready ? (
        <div className="dali-load" role="status">
          <span>The Lake Wind</span>
          <p>Preparing the courtyard and lakeshore…</p>
        </div>
      ) : null}
      <div
        className="dali-hud"
        data-hidden={hidden}
        hidden={!ready || !!error}
        onClick={(e) => {
          if (e.detail > 0 && (e.target as Element).closest("button"))
            canvas.current?.focus({ preventScroll: true });
        }}
      >
        {notice && (
          <div className="dali-notice" role="status">
            {notice}
          </div>
        )}
        <div className="dali-guide" id="dali-guide" data-exploring={active || menu || riding}>
          <span className="dali-keys">
            <span>
              {[..."WASD"].map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </span>{" "}
            Walk
          </span>
          <span className="dali-keys">
            <Icon icon="mouse" />
            Drag to look
          </span>
          <span className="dali-touch">Use the stick to walk · Drag to look</span>
          <span className="dali-reader">
            Arrow keys look around. Shift walks faster. T toggles the tour, E interacts, B rings the bell, P
            pauses, R resets and H hides controls. When riding, W pedals, A and D steer, S or Space brakes.
          </span>
        </div>
        <div className="dali-stick" ref={stick} aria-hidden="true">
          <i />
        </div>
        {prompt && !paused && !hidden && !menu && (
          <button className="dali-interact" onClick={() => session.current?.interact()}>
            <kbd>E</kbd>
            {prompt}
          </button>
        )}
        {riding && !hidden && !menu && !paused && (
          <div className="dali-pedals">
            <button onClick={() => session.current?.bell()}>Bell</button>
            {["Brake", "Pedal"].map((label, i) => (
              <button
                key={label}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  session.current?.press(i ? "KeyW" : "Space");
                }}
                onLostPointerCapture={() => session.current?.press("")}
                onContextMenu={(e) => e.preventDefault()}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {menu && !hidden && (
          <div id="dali-options" role="group" className="dali-options" aria-label="Ride settings">
            <label>
              Volume{" "}
              <input
                type="range"
                min="0"
                max="1"
                step=".01"
                value={volume}
                onChange={(e) => setVolume(+e.target.value)}
              />
            </label>
            <label>
              Reduce motion{" "}
              <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} />
            </label>
            <button onClick={() => place("court")}>Return to courtyard</button>
            <button onClick={() => place("square")}>Find the bicycle</button>
            <button onClick={() => place("coast")}>Ride the lakeshore</button>
            <button onClick={() => place("jetty")}>Sit on the pier</button>
            <button onClick={() => pause(!paused)}>
              <Icon icon={paused ? "play" : "stop"} />
              {paused ? "Resume" : "Pause"}
            </button>
            <p className="dali-key-help">
              W to pedal · A / D to steer
              <br />S to brake · B for bell
            </p>
            <p className="dali-touch">Steer with the stick. Hold Pedal to ride.</p>
          </div>
        )}
        <div className="dali-actions">
          <button
            title="Automatic tour (T)"
            aria-pressed={auto && !paused}
            onClick={(e) => {
              if (paused) pause(false);
              else session.current?.toggle();
              setMenu(false);
              e.currentTarget.blur();
            }}
          >
            <Icon icon={auto && !paused ? "stop" : "play"} />
            {paused ? "Resume" : auto ? "Take over" : "Auto tour"}
          </button>
          <button
            aria-label="Return to courtyard"
            title="Return to courtyard (R)"
            onClick={() => place("court")}
          >
            <Icon icon="reset" />
          </button>
          <button
            aria-label="Ambient sound"
            title={sound ? "Mute sound" : "Enable sound"}
            disabled={pending}
            aria-pressed={sound}
            onClick={() => void toggleAudio()}
          >
            <Icon icon={sound ? "on" : "off"} />
          </button>
          <button
            aria-label="Ride settings"
            aria-expanded={menu}
            aria-controls="dali-options"
            title="Ride settings"
            onClick={() => setMenu((v) => !v)}
          >
            <Icon icon="tune" />
          </button>
          {document.fullscreenEnabled && (
            <button
              aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
              title="Fullscreen"
              onClick={() => void screen()}
            >
              <Icon icon={fullscreen ? "shrink" : "expand"} />
            </button>
          )}
          <button
            className="dali-hide"
            title="Toggle controls (H)"
            aria-label={hidden ? "Show controls" : "Hide controls"}
            onClick={() => {
              setHidden(!hidden);
              setMenu(false);
            }}
          >
            <Icon icon={hidden ? "show" : "hide"} />
          </button>
        </div>
      </div>
    </section>
  );
}
