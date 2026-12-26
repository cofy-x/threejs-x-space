import { useEffect, useRef, useState } from "react";
import { start } from "./runtime";
import "./styles.css";

const icons = {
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

export function ChongqingExperience() {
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
    });
    walk.current = session;
    function changed() {
      setFullscreen(document.fullscreenElement === host.current);
    }
    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (e.code === "KeyH") setHidden((current) => !current);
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
    <section className="yuzhong" ref={host} aria-label="River Steps">
      <canvas
        ref={canvas}
        tabIndex={error ? -1 : 0}
        aria-describedby="yuzhong-controls"
        aria-label="Descend a hillside alley in Chongqing after a storm. The last turn opens onto the Yangtze at dusk."
      />
      {error ? (
        <div className="yuzhong-load" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => location.reload()}>
            Reload walk
          </button>
        </div>
      ) : !ready ? (
        <div className="yuzhong-load" role="status">
          <span>River Steps</span>
          <p>Lighting the hillside…</p>
        </div>
      ) : null}
      <div className="yuzhong-hud" data-hidden={hidden} hidden={!ready || Boolean(error)}>
        {notice && (
          <div className="yuzhong-notice" role="status">
            {notice}
          </div>
        )}
        <div id="yuzhong-controls" className="yuzhong-guide" data-exploring={exploring}>
          <span className="yuzhong-keys">
            <span>
              <kbd>W</kbd>
              <kbd>A</kbd>
              <kbd>S</kbd>
              <kbd>D</kbd>
            </span>{" "}
            Walk
          </span>
          <span className="yuzhong-keys">
            <Icon icon="mouse" /> Drag to look
          </span>
          <span className="yuzhong-touch">Use the stick to walk · Drag to look</span>
          <span className="yuzhong-reader">
            Use arrow keys to look, Shift to walk faster, Space for auto walk, H for controls and R to reset.
          </span>
        </div>
        <div className="yuzhong-stick" ref={stick} aria-hidden="true">
          <i />
        </div>
        <div className="yuzhong-actions">
          <button
            type="button"
            onClick={(e) => {
              walk.current?.toggle();
              e.currentTarget.blur();
            }}
            aria-pressed={walking}
            aria-label="Automatic walk"
            title="Automatic walk (Space)"
          >
            <Icon icon={walking ? "stop" : "play"} /> {walking ? "Pause" : "Auto walk"}
          </button>
          <button
            type="button"
            onClick={() => walk.current?.reset()}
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
          {document.fullscreenEnabled && (
            <button type="button" onClick={() => void toggleScreen()} aria-label={screenLabel} title={screenLabel}>
              <Icon icon={fullscreen ? "shrink" : "expand"} />
            </button>
          )}
          <button
            type="button"
            className="yuzhong-hide"
            onClick={() => setHidden((value) => !value)}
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
