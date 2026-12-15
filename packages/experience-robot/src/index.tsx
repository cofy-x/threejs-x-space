import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Arrival, Designation, Fleet } from "./components/fleet";
import { DrawerPanel } from "./components/drawer";
import { Icon, IconButton, type Glyph } from "./components/icon";
import { Transport } from "./components/transport";
import { Viewport } from "./components/viewport";
import { Director, type Drawer } from "./state/director";
import { machines, rack } from "./state/sequence";
import "./styles.css";

const tools: [Glyph, "Mechanics" | "Studio" | "Photo", string][] = [
  ["layers", "Mechanics", "Parts"],
  ["studio", "Studio", "Studio"],
  ["photo", "Photo", "Photo"],
];

function createDirector() {
  return new Director(
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    window.matchMedia("(max-width: 900px), (pointer: coarse)").matches,
  );
}

export function RobotExperience() {
  const [director, setDirector] = useState(createDirector);
  const state = useSyncExternalStore(director.subscribe, director.read);
  const { sequence: s, loading, error, sound, mode, drawer, hidden } = state;
  const [full, setFull] = useState(false);
  const [idle, setIdle] = useState(false);
  const root = useRef<HTMLElement>(null);
  const reel = s.reel !== null;
  const preparing = loading && !reel;
  const photo = drawer === "Photo";
  const send = director.send;
  const entry = machines[s.machine];

  function open(section: Drawer) {
    const next = section === drawer ? null : section;
    if (next === "Photo") {
      send({ type: "pause" });
      director.set({
        drawer: next,
        focus: null,
        notice: "",
        focal: Math.min(160, Math.max(18, director.focal)),
      });
    } else director.set({ drawer: next, focus: null, notice: "" });
  }
  async function audio() {
    if (!director.audio) return;
    director.set({ sound: !sound, notice: "" });
    try {
      await director.audio.setEnabled(!sound);
    } catch {
      director.set({ sound: false, notice: "Sound unavailable. Check the browser’s audio settings." });
    }
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (full) setFull(false);
      else if (root.current?.requestFullscreen) await root.current.requestFullscreen();
      else setFull(true);
    } catch {
      setFull(!full);
    }
  }

  useEffect(() => {
    let timer = 0;
    const wake = () => {
      window.clearTimeout(timer);
      setIdle(false);
      if (!preparing) timer = window.setTimeout(() => setIdle(true), 5100);
    };
    const changed = () => setFull(!!document.fullscreenElement);
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const { drawer, hidden, sequence, saving, loading, error } = director.current;
      if (saving || error) return;
      if (e.key === "Escape") {
        if (hidden) director.set({ hidden: false });
        else if (sequence.reel !== null) director.send({ type: "pause" });
        else if (drawer) director.set({ drawer: null, focus: null, notice: "" });
        else if (!document.fullscreenElement) setFull(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const key = e.key.toLowerCase();
      const rangeShortcut =
        target instanceof HTMLInputElement &&
        target.type === "range" &&
        ["r", "h", " ", "1", "2", "3", "4"].includes(key);
      const speedShortcut =
        tag === "SELECT" && target?.closest(".h04-speed") && (key === "r" || key === "h");
      if (
        loading ||
        (tag === "INPUT" && !rangeShortcut) ||
        (tag === "SELECT" && !speedShortcut) ||
        tag === "TEXTAREA"
      )
        return;
      if (e.repeat && (key === "h" || key === "r" || e.code === "Space")) return;
      if (key === "h") {
        director.set({ hidden: !hidden });
        return;
      }
      if (drawer === "Photo") return;
      if (e.code === "Space" && tag !== "BUTTON") {
        e.preventDefault();
        director.send({ type: sequence.playing ? "pause" : "play" });
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        director.send({ type: "step", by: e.key === "ArrowRight" ? 1 : -1 });
      } else if (key === "r") director.send({ type: "reverse" });
      else {
        const machine = rack[Number(e.key) - 1];
        if (machine) director.send({ type: "load", machine });
      }
    };
    wake();
    document.addEventListener("fullscreenchange", changed);
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", wake);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", changed);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [director, preparing]);

  const dimmed = idle && !drawer && !state.reduced;
  return (
    <section
      ref={root}
      aria-label="Aster Hangar 04. Transform four machines and inspect their moving parts."
      onClick={(event) => {
        // The letterbox around a hidden photo crop is also a touch target.
        if (hidden && event.target === event.currentTarget) director.set({ hidden: false });
      }}
      className={[
        "h04",
        full ? "h04-full" : "",
        dimmed ? "h04-idle" : "",
        photo ? "h04-photo" : "",
        drawer ? "h04-open" : "",
        hidden ? "h04-hidden" : "",
        reel ? "h04-show" : "",
        state.reduced ? "h04-reduced" : "",
      ].join(" ")}
    >
      <div className="h04-view">{!error && <Viewport director={director} />}</div>
      {error ? (
        <div className="h04-loading" role="alert">
          <b>Graphics unavailable</b>
          <p>{error}</p>
          <button type="button" className="h04-action" onClick={() => setDirector(director.recover())}>
            Reload hangar
          </button>
          {s.machine !== "vortex" && (
            <button type="button" className="h04-plain" onClick={() => setDirector(createDirector())}>
              Return to Vortex
            </button>
          )}
        </div>
      ) : preparing ? (
        <Arrival id={s.machine} />
      ) : hidden ? (
        <button
          type="button"
          className="h04-reveal"
          aria-label="Show controls"
          onClick={() => director.set({ hidden: false })}
        >
          <Icon name="expand" />
        </button>
      ) : reel ? (
        <>
          {loading && (
            <div role="status" className="h04-standby">
              Preparing {entry.name}
            </div>
          )}
          <div className="h04-reel">
            <span>
              {entry.code} &nbsp; {entry.name}
            </span>
            <button type="button" onClick={() => send({ type: "pause" })}>
              Exit showreel <Icon name="close" />
            </button>
          </div>
        </>
      ) : (
        <>
          {!photo && (
            <>
              <div className="h04-shade" />
              <Designation director={director} id={s.machine} />
              <div className="h04-utility">
                <IconButton
                  icon={sound ? "sound" : "mute"}
                  label={sound ? "Mute sound" : "Enable sound"}
                  aria-pressed={sound}
                  onClick={() => {
                    void audio();
                  }}
                />
                <button
                  type="button"
                  className="h04-camera"
                  aria-expanded={drawer === "Camera"}
                  aria-label={"Camera · " + mode}
                  onClick={() => open("Camera")}
                >
                  <Icon name="camera" />
                  <span>{mode}</span>
                  <Icon name="down" />
                </button>
                <IconButton
                  icon={full ? "collapse" : "expand"}
                  label={full ? "Exit fullscreen" : "Fullscreen"}
                  onClick={() => {
                    void fullscreen();
                  }}
                />
                <IconButton
                  icon="settings"
                  label="Settings"
                  aria-expanded={drawer === "Settings"}
                  onClick={() => open("Settings")}
                />
              </div>
              <div className="h04-tools">
                {tools.map(([icon, name, label]) => (
                  <IconButton
                    key={name}
                    icon={icon}
                    aria-expanded={drawer === name}
                    label={
                      name === "Mechanics"
                        ? "Exploded view and part tracking"
                        : name === "Photo"
                          ? "Photo mode"
                          : "Studio"
                    }
                    onClick={() => open(name)}
                  >
                    <span>{label}</span>
                  </IconButton>
                ))}
              </div>
              <Fleet id={s.machine} director={director} />
              <Transport director={director} value={s} />
              <button type="button" className="h04-watch" onClick={() => send({ type: "showreel" })}>
                <Icon name="reel" />
                <span>Showreel</span>
                <small>00:54</small>
              </button>
              {s.selection && !drawer && (
                <button type="button" className="h04-tracked" onClick={() => open("Mechanics")}>
                  <Icon name="focus" />
                  {state.parts.find((p) => p.name === s.selection)?.from}
                </button>
              )}
              {state.notice && (
                <div className="h04-notice" role="status">
                  {state.notice}
                </div>
              )}
            </>
          )}
          <DrawerPanel director={director} state={state} />
        </>
      )}
    </section>
  );
}
