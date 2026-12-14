import {
  useCallback, useEffect, useRef, useState, useSyncExternalStore,
} from "react";
import { CourierScene } from "./scene";
import { commands, objective, type Point } from "./game";
import { Journey, atDestination, goalPoint } from "./journey";
import { View, type Quality } from "./render/camera";
import { Soundscape } from "./sound";
import {
  Album, Badge, DirectionPad, Icon, Manual, Receipt, StampToast,
  Tool, formatTime, type RecordSlip,
} from "./interface";
import "./styles.css";

const DIRECTIONS: Record<string, Point> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};
function readBest(): RecordSlip | null {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem("clockwork-courier.best.v1") ?? "null",
    );
    if (
      value &&
      typeof value === "object" &&
      "seconds" in value &&
      "stamps" in value &&
      typeof value.seconds === "number" &&
      typeof value.stamps === "number" &&
      Number.isSafeInteger(value.seconds) && Number.isInteger(value.stamps) &&
      value.seconds >= 0 &&
      value.stamps >= 0 &&
      value.stamps <= 3
    )
      return { seconds: value.seconds, stamps: value.stamps };
  } catch {
    /* Storage is optional, including in private browsing. */
  }
  return null;
}

const BACKGROUNDS = ["Sky Post Office", "Wind Garden", "Observatory", "Lighthouse"];
const motionQuery = "(prefers-reduced-motion: reduce)";
const needsWebGL = "This journey needs WebGL 2. Enable hardware acceleration or open it in a browser with 3D support.";

function graphicsAvailable() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!context;
  } catch { return false; }
}

export function CourierExperience() {
  const [journey] = useState(() => {
    const j = new Journey();
    j.reduced = matchMedia(motionQuery).matches;
    return j;
  });
  const [view] = useState(() => new View());
  const { game, walking, using, filming, notice } = useSyncExternalStore(journey.subscribe, journey.read);
  const guide = useRef<HTMLButtonElement>(null);
  const audio = useRef<Soundscape | null>(null);
  const [error, setError] = useState(() => graphicsAvailable() ? "" : needsWebGL);
  const [loaded, setLoaded] = useState(false);
  const [progress, setProgress] = useState(0);
  const [sound, setSound] = useState(false);
  const [fullscreen, setFullscreen] = useState(() => !!document.fullscreenElement);
  const [map, setMap] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [sheet, setSheet] = useState<"help" | "album" | null>(null);
  const [quality, setQuality] = useState<Quality>(view.quality);
  const [reduced, setReduced] = useState(journey.reduced);
  const [best, setBest] = useState(readBest);
  const [warning, setWarning] = useState("");
  const ready = useCallback(() => setLoaded(true), []);
  const fail = useCallback((message: string) => {
    setLoaded(false);
    setError(message);
    if (journey.active) journey.pause();
  }, [journey]);
  const leavePhoto = useCallback(() => {
    view.photo = false;
    view.reset();
    setPhoto(false);
  }, [view]);

  const paused = game.phase === "paused";
  const playing = game.phase === "playing";
  const opening = game.phase === "ready";
  const arrived = game.phase === "won";
  const options = commands(game);
  const [title, hint, chapter] = objective(game);
  const destination = goalPoint(game);
  const reached = atDestination(game);

  const openMap = useCallback(() => {
    view.map = !view.map;
    view.reset();
    journey.release();
    setMap(view.map);
  }, [journey,view]);
  const takePhoto = useCallback(() => {
    if (journey.game.phase === "paused") journey.pause();
    journey.release();
    view.photo = true;
    view.reset();
    setPhoto(true);
  }, [journey,view]);

  const restart = () => {
    audio.current?.clearCues();
    leavePhoto();
    if (view.map) openMap();
    journey.restart();
  };
  const skip = useCallback(() => {
    audio.current?.clearCues();
    journey.skip();
  }, [journey]);
  const replay = () => {
    audio.current?.clearCues();
    journey.replay();
  };
  const fullscreenToggle = useCallback(() => {
    if (!document.fullscreenEnabled) return;
    void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
      .catch(() => setWarning("Full screen is unavailable in this window."));
  }, []);
  const changeMotion = useCallback((value: boolean) => {
    journey.reduced = value;
    setReduced(value);
  }, [journey]);

  useEffect(() => {
    const media = matchMedia(motionQuery);
    const motion = () => changeMotion(media.matches);
    const resize = () => setFullscreen(!!document.fullscreenElement);
    const background = () => {
      journey.release();
      if (journey.active) {
        leavePhoto();
        journey.pause();
      }
      audio.current?.freeze(true);
    };
    const visible = () => {
      if (document.hidden) background();
      else if (journey.game.phase !== "paused" && !view.photo && !error) audio.current?.freeze(false);
    };
    media.addEventListener("change", motion);
    document.addEventListener("fullscreenchange", resize);
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("blur", background);
    window.addEventListener("focus", visible);
    return () => {
      media.removeEventListener("change", motion);
      document.removeEventListener("fullscreenchange", resize);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("blur", background);
      window.removeEventListener("focus", visible);
    };
  }, [journey, changeMotion, leavePhoto, view, error]);

  useEffect(() => {
    return () => {
      audio.current?.dispose();
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    audio.current?.freeze(paused || photo || !!error || document.hidden);
  }, [paused, photo, sound, error]);

  useEffect(() => {
    if (!warning) return;
    const timer = setTimeout(() => setWarning(""), 3400);
    return () => clearTimeout(timer);
  }, [warning]);

  useEffect(() => {
    if (!arrived) return;
    const candidate = { seconds: game.seconds, stamps: game.stamps.length };
    const old = readBest() ?? best;
    if (old && (old.stamps > candidate.stamps ||
      (old.stamps === candidate.stamps && old.seconds <= candidate.seconds))) return;
    setBest(candidate);
    try {
      localStorage.setItem("clockwork-courier.best.v1", JSON.stringify(candidate));
    } catch { /* A private window can still show this session's result. */ }
  }, [arrived, game.seconds, game.stamps.length, best]);

  useEffect(() => {
    if (!loaded || sheet) return;
    let held = "";
    const down = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.ctrlKey ||
        event.target instanceof HTMLSelectElement) return;
      const key = event.code;
      const dir = DIRECTIONS[key];
      if (key === "KeyF" && !event.repeat) { fullscreenToggle(); return; }
      if (view.photo) {
        if (event.repeat) return;
        if (key === "Escape" || key === "KeyP") leavePhoto();
        if (key === "Digit0") view.reset();
        return;
      }
      if (key === "KeyP" && !event.repeat && (journey.active || journey.game.phase === "won")) {
        takePhoto();
        return;
      }
      if (journey.read().filming && (key === "Escape" || key === "Space")) {
        event.preventDefault(); skip(); return;
      }
      if (key === "Escape" && !event.repeat) {
        if (view.map && journey.active) openMap();
        else journey.pause();
        return;
      }
      if (!journey.active) {
        if (key === "Enter" && journey.game.phase === "ready" &&
          !(event.target instanceof HTMLButtonElement || event.target instanceof HTMLAnchorElement)) journey.start();
        return;
      }
      if (dir) {
        event.preventDefault();
        if (!event.repeat) {
          if (view.map) openMap();
          held = key;
          journey.move(dir);
        }
        return;
      }
      if (event.repeat) return;
      if (key === "KeyM") openMap();
      if (key !== "KeyE" && key !== "KeyQ") return;
      if (view.map) openMap();
      if (journey.busy || journey.walking) return;
      const option = commands(journey.game)[key === "KeyQ" ? 1 : 0];
      if (option) journey.interact(option.id);
      else journey.hint(key === "KeyQ" ? "No second action here." : "Walk closer to the marked stop.");
    };
    const up = (event: KeyboardEvent) => {
      if (event.code === held) {
        journey.release();
        held = "";
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      journey.release();
    };
  }, [loaded, sheet, view, journey, fullscreenToggle, leavePhoto, takePhoto, openMap, skip]);

  const toggleSound = async () => {
    if (audio.current) {
      audio.current.dispose();
      audio.current = null;
      setSound(false);
      return;
    }
    let next: Soundscape | undefined;
    try {
      next = new Soundscape(journey);
      audio.current = next;
      await next.start();
      if (audio.current === next) setSound(true);
    } catch {
      next?.dispose();
      if (audio.current && audio.current !== next) return;
      audio.current = null;
      setWarning("Sound is unavailable. You can still play in silence.");
    }
  };
  const soundTool = <Tool label={sound ? "Mute sound" : "Enable sound"} pressed={sound}
    icon={sound ? "sound" : "mute"} action={() => { void toggleSound(); }} />;
  const fullTool = document.fullscreenEnabled &&
    <Tool label={fullscreen ? "Exit full screen" : "Full screen (F)"} action={fullscreenToggle}
      icon={fullscreen ? "shrink" : "expand"} />;
  const help = <Tool icon="help" label="How to play" action={() => setSheet("help")} />;
  const retry = () => {
    if (!graphicsAvailable()) { setError(needsWebGL); return; }
    setProgress(0);
    leavePhoto();
    setSheet(null);
    setError("");
  };

  const scene = error ? "error" : !loaded ? "loading" : photo ? "photo" : filming ? "film" : game.phase;
  const stamp = game.stamps.at(-1);
  return (
    <section className={`courier courier--${scene}${reduced ? " courier--reduced" : ""}`}
      aria-label="Clockwork Courier" data-phase={game.phase} data-position={game.player.join(",")}
      data-moving={walking} data-using={using ?? ""} data-core={game.core} data-steps={game.steps}
      data-stamps={game.stamps.length} data-checkpoint={game.checkpoint} data-turn={game.turn}
      data-lift={game.liftHigh ? "upper" : "lower"} data-view={photo ? "photo" : map ? "map" : "follow"}>
      <div className="cc-stage" role="img" aria-label="Pip’s postal route across four clockwork islands above the clouds">
        {!error && <CourierScene journey={journey} view={view} guide={guide} onReady={ready} onFail={fail}
          onProgress={setProgress} leavePhoto={leavePhoto} />}
      </div>
      {!loaded && (
        <div className="cc-loading">
          <Badge />
          <h2>Clockwork Courier</h2>
          {error ? (
            <><p role="alert">{error}</p>
              <button className="cc-cta" type="button" onClick={retry}>Try again<Icon name="reset" /></button></>
          ) : (
            <><progress value={progress} max={1} aria-label="Loading scenery" />
              <p role="status">{progress < 1 ? "Loading the islands" : "Winding the clockwork"}</p></>
          )}
        </div>
      )}
      {loaded && opening && <>
        <div className="cc-shade" />
        <div className="cc-tools">{soundTool}{help}{fullTool}</div>
        <div className="cc-cover">
          <div className="cc-logotype">
            <div className="cc-insignia"><Badge /></div>
            <h1>Clockwork <em>Courier</em></h1>
          </div>
          <div className="cc-invite">
            <p>The lighthouse has gone dark. Help Pip bring the last spark home.</p>
            <button className="cc-cta" type="button" onClick={() => journey.start()}>
              Begin Delivery<Icon name="arrow" />
            </button>
            {best && <span className="cc-best">Best &nbsp; {best.stamps}/3 stamps &nbsp;·&nbsp; {formatTime(best.seconds)}</span>}
          </div>
        </div>
      </>}
      {loaded && playing && !photo && <>
        <div className="cc-tools">
          <Tool icon="stamp" label={`Stamp album, ${game.stamps.length} of 3 collected`} action={() => {
            journey.pause();
            setSheet("album");
          }}>{game.stamps.length}<span>/3</span></Tool>
          {soundTool}
          <Tool icon={map ? "focus" : "map"} label={map ? "Follow Pip (M)" : "Island map (M)"}
            pressed={map} action={openMap} />
          <Tool icon="pause" label="Pause (Esc)" action={() => journey.pause()} />
        </div>
        <div className="cc-objective" aria-live="polite" aria-atomic="true">
          <small><span>Route </span>0{chapter + 1} &nbsp; / &nbsp; {BACKGROUNDS[chapter]}</small>
          <h2>{title}</h2>
          <p>{hint}</p>
        </div>
        {!walking && !using && !reached &&
          <button className="cc-guide" ref={guide} type="button" title={`Walk to stop · ${title}`}
            aria-label={`Walk to stop · ${title}`} onClick={() => journey.walkTo(destination)}>
            <span /><i />
          </button>}
        {notice && <div className="cc-message" role="status">{notice}</div>}
        {map ? (
          <div className="cc-map-bar">
            <span>Drag to orbit &nbsp;·&nbsp; Pinch or scroll to zoom</span>
            <button className="cc-cta" type="button" onClick={openMap}><Icon name="focus" />Follow Pip</button>
          </div>
        ) : <>
          <DirectionPad journey={journey} />
          {!walking && !using && (
            <div className="cc-actions">
              {options.map((choice,i) => (
                <button key={choice.id} type="button" className={i === 0 && reached ? "cc-cta" : "cc-simple"}
                  onClick={() => journey.interact(choice.id)}>
                  <kbd>{i === 0 ? "E" : "Q"}</kbd>{choice.label}
                </button>
              ))}
              {game.steps === 0 && !options.length && <span className="cc-tutorial">
                <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to move &nbsp;·&nbsp; </span>Tap a path to walk
              </span>}
            </div>
          )}
        </>}
      </>}
      {loaded && !arrived && stamp !== undefined && <StampToast key={stamp} index={stamp} />}
      {loaded && paused && sheet !== "album" && (
        <section className="cc-outer" aria-label="Pause menu">
          <div className="cc-pause">
            <div className="cc-line">{soundTool}{help}{fullTool}</div>
            <small>Delivery on hold</small>
            <h2>Paused</h2>
            <p>{formatTime(game.seconds)} &nbsp;·&nbsp; {game.steps} steps &nbsp;·&nbsp; {game.stamps.length}/3 stamps</p>
            <button className="cc-cta" type="button" onClick={() => journey.pause()}><Icon name="play" />Resume</button>
            <div className="cc-line">
              <button type="button" className="cc-simple" onClick={takePhoto}><Icon name="camera" />Photo mode</button>
              <button type="button" className="cc-simple" onClick={() => {
                audio.current?.clearCues();
                if (view.map) openMap();
                journey.recover();
              }}>
                <Icon name="flag" />Return to checkpoint
              </button>
            </div>
            <p className="cc-footnote">In photo mode, drag to orbit and tap to return.</p>
            <div className="cc-settings">
              <label>Graphics
                <select value={quality} onChange={(event) => {
                  const value = event.target.value as Quality;
                  view.quality = value;
                  setQuality(value);
                }}>
                  <option value="auto">Adaptive</option>
                  <option value="fine">High detail</option>
                  <option value="light">Performance</option>
                </select>
              </label>
              <label>Reduce motion<input type="checkbox" checked={reduced}
                onChange={(e) => changeMotion(e.target.checked)} /></label>
            </div>
            <button className="cc-simple cc-restart" type="button" onClick={restart}><Icon name="reset" />Restart delivery</button>
          </div>
        </section>
      )}
      {loaded && arrived && !photo && <>
        {filming ?
          <button type="button" className="cc-skip" onClick={skip}>Skip<Icon name="arrow" /></button> :
          <Receipt game={game} best={best} replay={replay} restart={restart} />}
        <div className="cc-tools">
          {soundTool}
          <Tool icon="camera" label="Photo mode (P)" action={takePhoto} />
          {!filming && fullTool}
        </div>
      </>}
      {loaded && sheet === "help" && <Manual close={() => setSheet(null)} />}
      {loaded && sheet === "album" && <Album game={game} close={() => { setSheet(null); journey.pause(); }} />}
      {warning && <p className="cc-message" role="alert">{warning}</p>}
    </section>
  );
}
