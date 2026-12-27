import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { VIEWS, type View } from "./camera";
import { CubeNet } from "./cube-net";
import { cubeAtMove, isSolved } from "./cube-state";
import { Icon, type IconName } from "./icons";
import { createPlayback, type PlaybackSnapshot } from "./playback";
import { mountScene, type SceneControls } from "./scene";
import { cueAt, MOVE_SECONDS } from "./timeline";
import "./styles.css";

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

function Tool({
  name,
  title,
  action,
  label,
  disabled,
  expanded,
  className = "",
}: {
  name: IconName;
  title: string;
  action: () => void;
  label?: string;
  disabled?: boolean;
  expanded?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={title}
      aria-expanded={expanded}
      title={title}
      onClick={action}
      disabled={disabled}
      className={`octo-tool ${className}`}
    >
      <Icon name={name} />
      {label && <span>{label}</span>}
    </button>
  );
}

function Solution({
  player,
  seek,
  close,
}: {
  player: PlaybackSnapshot;
  seek: (time: number) => void;
  close: () => void;
}) {
  const { scramble, solution, time } = player;
  const { completed, index } = cueAt(time, solution.length);
  const cubies = useMemo(
    () => cubeAtMove(scramble, solution, completed),
    [scramble, solution, completed],
  );
  const solved = completed === solution.length && isSolved(cubies);
  return (
    <aside className="octo-solution" aria-label="Solution details">
      <div className="octo-row">
        <h2>Solution</h2>
        <Tool name="close" title="Close solution" action={close} />
      </div>
      <CubeNet cubies={cubies} />
      <div className="octo-row octo-step">
        <span>{solved ? "Cube solved" : `Move ${index + 1} of ${solution.length}`}</span>
        {solved ? <Icon name="check" /> : <b>{solution[index]?.notation}</b>}
      </div>
      <div className="octo-moves">
        {solution.map((move, i) => (
          <button
            type="button"
            key={i}
            onClick={() => seek(i * MOVE_SECONDS)}
            aria-label={`Go to move ${i + 1}, ${move.notation}`}
            aria-current={index === i ? "step" : undefined}
            className={i < completed ? "is-done" : ""}
          >
            {move.notation}
          </button>
        ))}
      </div>
      <p>
        Each scramble uses a seed. Octo undoes the turns in reverse order. The diagram updates after
        each turn.
      </p>
      <details>
        <summary>Reading the moves</summary>
        <p>
          U and D turn the top and bottom faces. L and R turn left and right. F and B turn front and
          back. Look straight at the named face to read the direction.
        </p>
        <p>
          R turns clockwise, R′ turns counterclockwise and R2 makes a half turn. Choose a move to
          inspect its starting position.
        </p>
      </details>
    </aside>
  );
}

const motionQuery = "(prefers-reduced-motion: reduce)";

export function CubeExperience() {
  const [player] = useState(() => createPlayback(matchMedia(motionQuery).matches));
  const [snapshot, setSnapshot] = useState(player.snapshot);
  const { time, playing, speed, solution, total } = snapshot;
  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<SceneControls | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("Habitat");
  const [free, setFree] = useState(false);
  const [panel, setPanel] = useState<"speed" | "moves" | null>(null);
  const [full, setFull] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [shuffleCount, setShuffleCount] = useState(0);
  const panelButton = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(0);
  const activePointers = useRef(new Set<number>());

  const wake = useCallback(() => {
    // Restore hit testing during pointermove itself. A busy GPU can delay
    // a React render until after the next pointerdown has hit the canvas.
    const element = stage.current;
    if (!element) return;
    if (element.dataset.visible !== "true") element.dataset.visible = "true";
    clearTimeout(timer.current);
    if (!activePointers.current.size) {
      timer.current = window.setTimeout(() => {
        element.dataset.visible = "false";
      }, 4200);
    }
  }, []);
  const sync = useCallback(() => {
    setSnapshot(player.snapshot());
  }, [player]);

  useEffect(() => {
    const media = matchMedia(motionQuery);
    // A press can last longer than the idle timeout, especially when
    // scrubbing slowly. Keep the target alive until release outside it too.
    const held = activePointers.current;
    const release = (event: PointerEvent) => {
      if (held.delete(event.pointerId)) wake();
    };
    const blur = () => {
      held.clear();
      wake();
    };
    const motion = () => {
      player.reduced = media.matches;
    };
    const hidden = () => {
      if (document.hidden) {
        player.pause();
        sync();
      }
    };
    const resize = () => setFull(document.fullscreenElement === stage.current);
    media.addEventListener("change", motion);
    document.addEventListener("visibilitychange", hidden);
    document.addEventListener("fullscreenchange", resize);
    document.addEventListener("focusin", wake);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", blur);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("blur", blur);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("pointerup", release);
      document.removeEventListener("focusin", wake);
      document.removeEventListener("fullscreenchange", resize);
      document.removeEventListener("visibilitychange", hidden);
      media.removeEventListener("change", motion);
    };
  }, [player, sync, wake]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const unmount = mountScene(element, player, {
      progress: sync,
      ready(controls) {
        api.current = controls;
        setReady(true);
        wake();
      },
      free() {
        setFree(true);
      },
      failure(message) {
        setError(message);
        setReady(false);
        api.current = null;
        setPanel(null);
        sync();
      },
    });
    return () => {
      api.current = null;
      unmount();
    };
  }, [player, sync, wake, attempt]);

  useEffect(() => {
    if (!status) return;
    wake();
    const id = window.setTimeout(() => setStatus(""), 2300);
    return () => clearTimeout(id);
  }, [status, shuffleCount, wake]);

  const seek = useCallback(
    (value: number) => {
      player.seek(value);
      sync();
    },
    [player, sync],
  );
  const toggle = useCallback(() => {
    player.toggle();
    sync();
  }, [player, sync]);
  const step = useCallback(
    (direction: 1 | -1) => {
      player.step(direction);
      sync();
    },
    [player, sync],
  );
  function replay() {
    player.replay();
    sync();
  }
  function shuffle() {
    player.shuffle();
    sync();
    setShuffleCount((count) => count + 1);
    setStatus("New scramble");
  }
  const choose = useCallback((next: View) => {
    setView(next);
    setFree(false);
    api.current?.setView(next);
  }, []);
  async function capture() {
    const controls = api.current;
    if (!controls || saving) return;
    setSaving(true);
    try {
      const blob = await controls.capture();
      if (api.current !== controls) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `octos-cube-${free ? "orbit" : view.toLowerCase()}-4k.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      setStatus("4K image saved");
    } catch {
      if (api.current === controls) setStatus("Could not export the 4K image.");
    } finally {
      setSaving(false);
    }
  }
  const fullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.fullscreenEnabled) await stage.current?.requestFullscreen();
      else setFull((value) => !value);
    } catch {
      setStatus("Full screen is unavailable.");
    }
  }, []);
  const closePanel = useCallback(() => {
    setPanel(null);
    panelButton.current
      ?.querySelector<HTMLElement>('[aria-expanded="true"]')
      ?.focus({ preventScroll: true });
    wake();
  }, [wake]);

  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      wake();
      if (event.key === "Escape") {
        if (panel) closePanel();
        else if (full && !document.fullscreenElement) setFull(false);
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
      const key = event.key.toLowerCase();
      if (!ready && !(full && key === "f")) return;
      // Scrubbing leaves focus on the range. Keep native stepping and
      // endpoint keys while allowing playback and camera shortcuts.
      if (
        event.target instanceof HTMLInputElement &&
        ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
      )
        return;
      if (event.repeat && (key === " " || key === "f")) {
        event.preventDefault();
        return;
      }
      if (
        event.key === " " &&
        event.target instanceof HTMLElement &&
        event.target.closest("button,summary")
      )
        return;
      switch (key) {
        case " ":
          toggle();
          break;
        case "arrowleft":
          step(-1);
          break;
        case "arrowright":
          step(1);
          break;
        case "home":
          seek(0);
          break;
        case "end":
          seek(total);
          break;
        case "f":
          void fullscreen();
          break;
        case "r":
        case "1":
          choose("Habitat");
          break;
        case "2":
          choose("Macro");
          break;
        case "3":
          choose("Cinematic");
          break;
        case "a":
          api.current?.orbit(-0.09, 0);
          break;
        case "d":
          api.current?.orbit(0.09, 0);
          break;
        case "w":
          api.current?.orbit(0, 0.05);
          break;
        case "s":
          api.current?.orbit(0, -0.05);
          break;
        case "+":
        case "=":
          api.current?.orbit(0, 0, 0.9);
          break;
        case "-":
          api.current?.orbit(0, 0, 1.1);
          break;
        default:
          return;
      }
      event.preventDefault();
    }
    document.addEventListener("keydown", keyboard);
    return () => document.removeEventListener("keydown", keyboard);
  }, [choose, closePanel, full, fullscreen, panel, ready, seek, step, toggle, total, wake]);

  const screenButton = (
    <Tool
      name={full ? "exit" : "fullscreen"}
      title={full ? "Exit full screen" : "Full screen"}
      action={() => void fullscreen()}
    />
  );

  return (
    <section
      className="octo"
      ref={stage}
      aria-label="Octo's Cube"
      data-full={full}
      data-pinned={panel || !ready || saving ? "" : undefined}
      onPointerMove={wake}
      onPointerDown={(event) => {
        activePointers.current.add(event.pointerId);
        wake();
      }}
      onWheel={wake}
    >
      <canvas
        className="octo-canvas"
        key={attempt}
        ref={canvas}
        aria-label="Octo, a young octopus, studies a colorful puzzle cube and turns it one layer at a time. Drag to orbit and scroll or pinch to zoom."
        onPointerDown={() => setPanel(null)}
      />
      {!ready && (
        <div className="octo-loading" role={error ? "alert" : "status"}>
          {error ? (
            <>
              <p>{error}</p>
              <button
                onClick={() => {
                  setError("");
                  choose("Habitat");
                  setAttempt((value) => value + 1);
                }}
              >
                Try again
              </button>
            </>
          ) : (
            <>
              <i aria-hidden="true" />
              Loading the reef
            </>
          )}
        </div>
      )}
      <header className="octo-header octo-chrome">
        <h1>Octo’s Cube</h1>
        {!ready && full && screenButton}
        {ready && (
          <div className="octo-lenses">
            <div className="octo-switch" role="group" aria-label="Camera view">
              {VIEWS.map((name) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={!free && view === name}
                  onClick={() => choose(name)}
                >
                  <Icon name={name} />
                  {name}
                </button>
              ))}
            </div>
            <Tool
              name="reset"
              title="Reset camera"
              action={() => choose("Habitat")}
              className="octo-reset"
            />
          </div>
        )}
      </header>
      {ready && (
        <>
          <footer className="octo-player octo-chrome">
            <div className="octo-scrubber">
              <time>{clock(time)}</time>
              <div className="octo-rail">
                <div aria-hidden="true" className="octo-ticks">
                  {solution.map((_, i) => (
                    <i key={i} style={{ left: `${(((i + 1) * MOVE_SECONDS) / total) * 100}%` }} />
                  ))}
                </div>
                <input
                  type="range"
                  aria-label="Solution timeline"
                  min="0"
                  max={total}
                  step="0.01"
                  value={time}
                  style={{ "--progress": `${(time / total) * 100}%` } as CSSProperties}
                  aria-valuetext={`${clock(time)} of ${clock(total)}`}
                  onChange={(e) => seek(Number(e.target.value))}
                />
              </div>
              <time>{clock(total)}</time>
            </div>
            <div className="octo-bar">
              <Tool name="replay" title="Replay" action={replay} className="octo-replay" />
              <Tool
                name="previous"
                title="Previous move"
                action={() => step(-1)}
                disabled={time === 0}
                className="octo-prev"
              />
              <Tool
                name={playing ? "pause" : "play"}
                title={playing ? "Pause sequence" : "Play sequence"}
                action={toggle}
                className="octo-play"
              />
              <Tool
                name="next"
                title="Next move"
                action={() => step(1)}
                disabled={time >= solution.length * MOVE_SECONDS}
                className="octo-next"
              />
              <Tool
                name="shuffle"
                title="New scramble"
                action={shuffle}
                className="octo-shuffle"
                label="Shuffle"
              />
              <div className="octo-extra" ref={panelButton}>
                <div className="octo-speeds">
                  <button
                    className="octo-tool"
                    type="button"
                    title="Playback speed"
                    aria-label="Playback speed"
                    onClick={() => setPanel(panel === "speed" ? null : "speed")}
                    aria-expanded={panel === "speed"}
                  >
                    {speed}×
                  </button>
                  {panel === "speed" && (
                    <div className="octo-speed-options" role="group" aria-label="Choose speed">
                      {[0.25, 0.5, 1, 1.5, 2].map((value) => (
                        <button
                          type="button"
                          key={value}
                          aria-pressed={speed === value}
                          onClick={() => {
                            player.speed = value;
                            sync();
                            closePanel();
                          }}
                        >
                          {value}× {speed === value && <Icon name="check" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <Tool
                  name="moves"
                  title="Solution details"
                  action={() => setPanel(panel === "moves" ? null : "moves")}
                  expanded={panel === "moves"}
                  label="Moves"
                />
                {panel === "moves" && <Solution player={snapshot} seek={seek} close={closePanel} />}
              </div>
              <div className="octo-screen">
                <Tool
                  name="capture"
                  title="Save 4K image"
                  action={() => void capture()}
                  disabled={saving}
                  label="4K"
                />
                {screenButton}
              </div>
            </div>
          </footer>
          <div className="octo-live" role="status" aria-live="polite">
            {saving ? "Saving 4K image…" : status || (time === total ? "Cube solved" : "")}
          </div>
        </>
      )}
    </section>
  );
}
