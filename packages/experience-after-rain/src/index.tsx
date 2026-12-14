import { useEffect, useRef, useState } from "react";
import { start } from "./runtime";
import "./styles.css";

const icons = {
  play: "M7 4.8a.8.8 0 0 1 1.2-.7l11.3 7.2a.83.83 0 0 1 0 1.4L8.2 19.9a.8.8 0 0 1-1.2-.7Z",
  stop: "M6 5h4v14H6zM14 5h4v14h-4z",
  reset: "M4 10a8.3 8.3 0 1 1 1.3 7.1M4 4v6h6",
  expand: "M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5",
  shrink: "M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5",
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

export function AfterRainExperience() {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const walk = useRef<ReturnType<typeof start> | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [walking, setWalking] = useState(false);
  const [exploring, setExploring] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [screenError, setScreenError] = useState(false);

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
    document.addEventListener("fullscreenchange", changed);
    return () => {
      session.dispose();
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
    if (!screenError) return;
    const timer = window.setTimeout(() => setScreenError(false), 4200);
    return () => window.clearTimeout(timer);
  }, [screenError]);

  const screenLabel = fullscreen ? "Exit fullscreen" : "Fullscreen";
  async function toggleScreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (host.current) await host.current.requestFullscreen();
    } catch {
      setScreenError(true);
    }
  }

  return (
    <section className="rain" ref={host} aria-label="After Rain">
      <canvas
        ref={canvas}
        tabIndex={error ? -1 : 0}
        aria-describedby="rain-controls"
        aria-label="Walk down a Japanese residential lane at dusk. Warm lanterns and the sunset reflect in wet asphalt."
      />
      {error ? (
        <div className="rain-load" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => location.reload()}>
            Reload walk
          </button>
        </div>
      ) : !ready ? (
        <div className="rain-load" role="status">
          <span>After Rain</span>
          <p>Preparing the street…</p>
        </div>
      ) : null}
      <div className="rain-hud" hidden={!ready || Boolean(error)}>
        {screenError && (
          <div className="rain-notice" role="status">
            Fullscreen is unavailable in this browser.
          </div>
        )}
        <div id="rain-controls" className="rain-guide" data-exploring={exploring}>
          <span className="rain-keys">
            <span>
              <kbd>W</kbd>
              <kbd>A</kbd>
              <kbd>S</kbd>
              <kbd>D</kbd>
            </span>{" "}
            Walk
          </span>
          <span className="rain-keys">
            <Icon icon="mouse" /> Drag to look
          </span>
          <span className="rain-touch">Use the stick to walk · Drag to look</span>
          <span className="rain-reader">Use arrow keys to look, Space to walk automatically and R to reset.</span>
        </div>
        <div className="rain-stick" ref={stick} aria-hidden="true">
          <i />
        </div>
        <div className="rain-actions">
          <button
            type="button"
            onClick={() => walk.current?.toggle()}
            aria-pressed={walking}
            aria-label="Automatic walk"
            title="Automatic walk (Space)"
          >
            <Icon icon={walking ? "stop" : "play"} /> {walking ? "Pause" : "Auto walk"}
          </button>
          <button type="button" onClick={() => walk.current?.reset()} aria-label="Reset view" title="Reset view (R)">
            <Icon icon="reset" />
          </button>
          {document.fullscreenEnabled && (
            <button type="button" onClick={() => void toggleScreen()} aria-label={screenLabel} title={screenLabel}>
              <Icon icon={fullscreen ? "shrink" : "expand"} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
