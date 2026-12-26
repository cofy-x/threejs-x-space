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

export function ShanghaiExperience() {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const walk = useRef<ReturnType<typeof start> | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [walking, setWalking] = useState(false);
  const [exploring, setExploring] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [notice, setNotice] = useState("");
  const [audible, setAudible] = useState(false);
  const [pending, setPending] = useState(false);
  const [hidden, setHidden] = useState(false);

  const [menu, setMenu] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [action, setAction] = useState("");
  const [volume, setVolume] = useState(0.65);
  function pause(value: boolean) {
    walk.current?.pause(value);
    setPaused(value);
    setMenu(false);
  }

  async function toggleSound() {
    if (!walk.current) return;
    setPending(true);
    try {
      setAudible(await walk.current.toggleSound());
    } catch {
      setNotice("Sound could not start. Try again.");
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    if (!canvas.current || !stick.current) return;
    const session = start(canvas.current, stick.current, {
      ready: () => setReady(true),
      walking: setWalking,
      active: setExploring,
      error: setError,
      prompt: setAction,
    });
    walk.current = session;
    function changed() {
      setFullscreen(document.fullscreenElement === host.current);
    }
    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.code === "KeyE") session.interact();
      if (e.code === "KeyH") {
        setHidden((current) => !current);
        setMenu(false);
      }
      if (e.code === "Escape") setMenu(false);
      if (e.code === "KeyP") {
        pause(!session.options.paused);
        setHidden(false);
      }
      if (e.code === "KeyR") pause(false);
    }
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", changed);
    return () => {
      session.dispose();
      window.removeEventListener("keydown", key);
      walk.current = null;
      document.removeEventListener("fullscreenchange", changed);
    };
  }, []);

  useEffect(() => {
    const section = host.current;
    if (!fullscreen || !section) return;
    let timer: number;
    const wake = () => {
      section.removeAttribute("data-idle");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => section.setAttribute("data-idle", ""), 2800);
    };
    wake();
    section.addEventListener("pointermove", wake);
    section.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.clearTimeout(timer);
      section.removeAttribute("data-idle");
      section.removeEventListener("pointermove", wake);
      section.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [fullscreen]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (walk.current) Object.assign(walk.current.options, { reduced, volume });
  }, [reduced, volume]);

  const screenLabel = fullscreen ? "Exit fullscreen" : "Fullscreen";
  async function toggleScreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (host.current) await host.current.requestFullscreen();
    } catch {
      setNotice("Fullscreen is unavailable in this browser.");
    }
  }

  return (
    <section className="longtang" ref={host} aria-label="The Long Summer">
      <canvas
        ref={canvas}
        onPointerDown={() => setMenu(false)}
        tabIndex={error ? -1 : 0}
        aria-describedby="longtang-controls"
        aria-label="Walk through a Shanghai lane in summer 1996 and watch a father come home."
      />
      {error ? (
        <div className="longtang-load" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => location.reload()}>
            Reload walk
          </button>
        </div>
      ) : !ready ? (
        <div className="longtang-load" role="status">
          <span>The Long Summer</span>
          <p>Shanghai, summer 1996 · Preparing the lane…</p>
        </div>
      ) : null}
      <div className="longtang-hud" data-hidden={hidden} hidden={!ready || Boolean(error)}>
        {notice && (
          <div className="longtang-notice" role="status">
            {notice}
          </div>
        )}
        <div id="longtang-controls" className="longtang-guide" data-exploring={exploring || menu}>
          <span className="longtang-keys">
            <span>
              <kbd>W</kbd>
              <kbd>A</kbd>
              <kbd>S</kbd>
              <kbd>D</kbd>
            </span>{" "}
            Walk
          </span>
          <span className="longtang-keys">
            <Icon icon="mouse" /> Drag to look
          </span>
          <span className="longtang-touch">Use the stick to walk · Drag to look</span>
          <span className="longtang-reader">
            Use arrow keys to look, Shift to walk faster, Space for auto walk, P for pause, H for controls and
            R to reset.
          </span>
        </div>
        <div className="longtang-stick" ref={stick} aria-hidden="true">
          <i />
        </div>
        {action && !menu && !paused && !hidden && (
          <button type="button" className="longtang-interact" onClick={() => walk.current?.interact()}>
            <kbd>E</kbd> {action}
          </button>
        )}
        {menu && !hidden && (
          <div id="lane-options" className="longtang-options" role="group" aria-label="Walk settings">
            <label>
              Volume{" "}
              <input
                aria-label="Volume"
                type="range"
                min="0"
                max="1"
                step=".01"
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
              />
            </label>
            <label>
              Reduce motion{" "}
              <input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} />
            </label>
            <button type="button" onClick={() => pause(!paused)}>
              <Icon icon={paused ? "play" : "stop"} />
              {paused ? "Resume scene" : "Pause scene"}
            </button>
          </div>
        )}
        <div className="longtang-actions">
          <button
            type="button"
            onClick={(e) => {
              if (paused) pause(false);
              else walk.current?.toggle();
              e.currentTarget.blur();
            }}
            aria-pressed={walking && !paused}
            aria-label={paused ? "Resume scene" : "Automatic walk"}
            title={paused ? "Resume scene (P)" : "Automatic walk (Space)"}
          >
            <Icon icon={walking && !paused ? "stop" : "play"} />{" "}
            {paused ? "Resume" : walking ? "Stop walk" : "Auto walk"}
          </button>
          <button
            type="button"
            onClick={() => {
              walk.current?.reset();
              pause(false);
            }}
            aria-label="Reset view"
            title="Reset view (R)"
          >
            <Icon icon="reset" />
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => void toggleSound()}
            aria-pressed={audible}
            aria-label="Ambient sound"
            title={audible ? "Mute sound" : "Enable sound"}
          >
            <Icon icon={audible ? "on" : "off"} />
          </button>
          <button
            type="button"
            aria-label="Walk settings"
            title="Walk settings"
            aria-expanded={menu}
            aria-controls="lane-options"
            onClick={() => setMenu((v) => !v)}
          >
            <Icon icon="tune" />
          </button>
          {document.fullscreenEnabled && (
            <button
              type="button"
              onClick={() => void toggleScreen()}
              aria-label={screenLabel}
              title={screenLabel}
            >
              <Icon icon={fullscreen ? "shrink" : "expand"} />
            </button>
          )}
          <button
            type="button"
            className="longtang-hide"
            onClick={() => {
              setHidden((value) => !value);
              setMenu(false);
            }}
            aria-label={hidden ? "Show controls" : "Hide controls"}
            title={hidden ? "Show controls (H)" : "Hide controls (H)"}
          >
            <Icon icon={hidden ? "show" : "hide"} />
          </button>
        </div>
      </div>
    </section>
  );
}
