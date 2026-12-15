import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  cameraModes,
  finishes,
  lighting,
  qualities,
  views,
  type Director,
  type Settings,
} from "../state/director";
import { layers, layerTravel } from "../render/rig";
import { macroStops } from "../render/shots";
import { FleetPanel } from "./fleet";
import { Icon, IconButton } from "./icon";

interface Props {
  director: Director;
  state: Settings;
}

interface RangeProps {
  label: string;
  min?: number;
  max: number;
  step?: number;
  value: number;
  text: string;
  change: (value: number) => void;
}
function Slider({ label, min = 0, max, step = 0.01, value, text, change }: RangeProps) {
  return (
    <label className="h04-slider">
      <span>
        {label}
        <b>{text}</b>
      </span>
      <input
        aria-label={label}
        aria-valuetext={text}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => change(e.currentTarget.valueAsNumber)}
      />
    </label>
  );
}

function Switch({ label, value, toggle }: { label: string; value: boolean; toggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={value} className="h04-toggle" onClick={toggle}>
      {label}
      <span />
    </button>
  );
}

function Options<T extends string>({
  title,
  items,
  value,
  choose,
}: {
  title: string;
  items: readonly T[];
  value: T;
  choose: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={title} className="h04-options">
      {items.map((item) => (
        <button key={item} type="button" aria-pressed={value === item} onClick={() => choose(item)}>
          {item}
        </button>
      ))}
    </div>
  );
}

function Camera({ director, state }: Props) {
  const { view, mode, macro, sequence: s } = state;
  const stops = macroStops[s.machine];
  function setMacro(index: number) {
    const shot = stops[index];
    if (!shot) return;
    director.send({ type: "select", name: null });
    director.send({ type: "explode", amount: 0 });
    director.send({ type: "seek", t: shot[1] });
    director.view("Macro", { macro: index });
  }
  return (
    <>
      <Options
        title="Camera mode"
        items={cameraModes}
        value={mode}
        choose={(item) => {
          if (item === "Macro") setMacro(0);
          else director.view(item);
        }}
      />
      {mode === "Engineering" && (
        <>
          <h3>Fixed view</h3>
          <Options
            title="Fixed views"
            items={views}
            value={view}
            choose={(v) => director.view("Engineering", { view: v })}
          />
          <p>The lens stays still throughout the sequence. Film effects are off.</p>
        </>
      )}
      {mode === "Cinematic" && (
        <p>Play the transformation to ride with the camera. Drag at any time to take over.</p>
      )}
      {mode === "Orbit" && (
        <>
          <p>Drag to orbit. Scroll or pinch to zoom. Use two fingers or the right mouse button to pan.</p>
          <button type="button" className="h04-plain" onClick={() => director.view("Orbit")}>
            <Icon name="restart" /> Recenter view
          </button>
        </>
      )}
      {mode === "Macro" && (
        <div className="h04-list">
          {stops.map(([title], i) => (
            <button type="button" aria-pressed={macro === i} key={title} onClick={() => setMacro(i)}>
              <Icon name="focus" />
              {title}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function Mechanics({ director, state }: Props) {
  const { sequence: s, parts } = state;
  const part = parts.find(({ name }) => name === s.selection);
  const detail = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    detail.current?.scrollIntoView({ block: "nearest" });
  }, [s.selection]);
  const separate = (amount: number) => director.send({ type: "explode", amount });
  return (
    <>
      <Slider
        label="Exploded view"
        text={Math.round(s.explode * 100) + "%"}
        value={s.explode}
        max={1}
        step={0.001}
        change={separate}
      />
      <div className="h04-stack">
        {layers.map((layer, i) => (
          <button
            type="button"
            key={layer}
            aria-pressed={layerTravel(s.explode, i) > 0.5}
            onClick={() => separate(0.34 + i * 0.165)}
          >
            <span>0{i + 1}</span>
            {layer}
          </button>
        ))}
      </div>
      {s.explode > 0 && (
        <button type="button" className="h04-plain" onClick={() => separate(0)}>
          <Icon name="restart" /> Reassemble
        </button>
      )}
      <h3>Part tracking</h3>
      <label className="h04-choose">
        <select
          aria-label="Track a part"
          value={s.selection ?? ""}
          onChange={(e) => director.send({ type: "select", name: e.currentTarget.value || null })}
        >
          <option value="">Pick a component</option>
          {parts.map((p) => (
            <option key={p.name} value={p.name}>
              {p.from} → {p.to}
            </option>
          ))}
        </select>
        <Icon name="down" />
      </label>
      {part ? (
        <div ref={detail} className="h04-part">
          <strong>
            {part.from} <Icon name="forward" /> {part.to}
          </strong>
          {s.explode > 0 && (
            <small className="h04-guide">
              <span>{layers[part.layer]}</span>
              <span>Assembled position</span>
            </small>
          )}
          <p>{part.detail}</p>
          <Switch
            label="Follow with camera"
            value={s.follow}
            toggle={() => director.send({ type: "follow", on: !s.follow })}
          />
          <Switch
            label="Show travel path"
            value={state.trace}
            toggle={() => director.set({ trace: !state.trace })}
          />
          <button
            type="button"
            className="h04-plain"
            onClick={() => director.send({ type: "select", name: null })}
          >
            <Icon name="close" /> Clear selection
          </button>
        </div>
      ) : (
        <p>Pick on the machine or use the list. Play in either direction to follow the highlighted part.</p>
      )}
    </>
  );
}

const swatches = [
  "linear-gradient(45deg,#202b34,#f96b37)",
  "#20252a",
  "linear-gradient(40deg,#535860,#d4d7da,#5f6976)",
  "#e3e1db",
  "linear-gradient(45deg,#c78021,#514536)",
];

function Studio({ director, state }: Props) {
  return (
    <>
      <h3>Surface finish</h3>
      <div className="h04-list">
        {finishes.map((finish, i) => (
          <button
            type="button"
            aria-pressed={state.finish === finish}
            key={finish}
            onClick={() => director.set({ finish })}
          >
            <i style={{ background: swatches[i] }} />
            {finish}
            {state.finish === finish && <Icon name="done" />}
          </button>
        ))}
      </div>
      <h3>Lighting</h3>
      <div className="h04-list">
        {lighting.map((light, i) => (
          <button
            type="button"
            key={light}
            aria-pressed={state.light === light}
            onClick={() => director.set({ light })}
          >
            <Icon name={i === 0 ? "layers" : i === 1 ? "focus" : "studio"} />
            {light}
          </button>
        ))}
      </div>
    </>
  );
}

function Photo({ director, state }: Props) {
  const { focal, aperture, exposure, focus } = state;
  return (
    <>
      <p>Drag to reframe. Tap a surface to focus. The 16∶9 image fills the crop.</p>
      <Slider
        label="Focal length"
        min={18}
        max={160}
        step={1}
        text={focal.toFixed(0) + " mm"}
        value={focal}
        change={(v) => director.set({ focal: v })}
      />
      <Slider
        label="Aperture"
        min={1.2}
        max={16}
        step={0.1}
        text={"ƒ / " + aperture.toFixed(1)}
        value={aperture}
        change={(v) => director.set({ aperture: v })}
      />
      <Slider
        label="Focus"
        min={0.12}
        max={50}
        step={0.02}
        text={focus === null ? "Auto" : focus.toFixed(2) + " m"}
        value={Math.min(focus ?? director.distance, 50)}
        change={(v) => director.set({ focus: v })}
      />
      <Slider
        label="Exposure"
        min={-2}
        max={2}
        step={0.05}
        text={exposure.toFixed(2) + " EV"}
        value={exposure}
        change={(v) => director.set({ exposure: v })}
      />
      <button
        type="button"
        className="h04-plain"
        onClick={() => director.set({ focus: null, exposure: 0, focal: 41, aperture: 4 })}
      >
        <Icon name="restart" /> Reset lens
      </button>
    </>
  );
}

function Preferences({ director, state }: Props) {
  const [metrics, setMetrics] = useState(director.telemetry);
  useEffect(() => {
    const timer = window.setInterval(() => setMetrics(director.telemetry), 750);
    return () => window.clearInterval(timer);
  }, [director]);
  return (
    <>
      <h3>Render quality</h3>
      <Options
        title="Render quality"
        items={qualities}
        value={state.quality}
        choose={(quality) => director.set({ quality })}
      />
      <Switch
        label="Film effects"
        value={state.effects}
        toggle={() => director.set({ effects: !state.effects })}
      />
      <Switch
        label="Reduce motion"
        value={state.reduced}
        toggle={() => {
          director.set({ reduced: !state.reduced });
          if (!state.reduced && state.mode === "Cinematic") director.view("Engineering");
        }}
      />
      <Slider
        label="Volume"
        value={state.volume}
        text={Math.round(state.volume * 100) + "%"}
        max={1}
        change={(volume) => director.set({ volume })}
      />
      <button type="button" className="h04-plain" onClick={() => director.set({ hidden: true })}>
        <Icon name="hide" />
        Hide interface
      </button>
      <h3>Shortcuts</h3>
      <p>
        Space to play or pause. Use ← and → to step, R to reverse, 1–4 to switch machines and H to hide the
        interface. Esc returns to the controls.
      </p>
      {metrics && (
        <small className="h04-metrics">
          {metrics.width} × {metrics.height} &ensp; {metrics.calls} draws &ensp;{" "}
          {metrics.fps ? metrics.fps.toFixed(1) + " fps" : "Still"}
        </small>
      )}
    </>
  );
}

const labels = {
  Camera: "Camera",
  Mechanics: "Mechanics",
  Studio: "Studio",
  Photo: "Photo mode",
  Settings: "Settings",
  Fleet: "Machines",
};
export function DrawerPanel({ director, state }: Props) {
  const name = state.drawer;
  if (!name) return null;
  const close = () => director.set({ drawer: null, focus: null, notice: "" });
  let content: ReactNode;
  switch (name) {
    case "Camera":
      content = <Camera state={state} director={director} />;
      break;
    case "Mechanics":
      content = <Mechanics state={state} director={director} />;
      break;
    case "Studio":
      content = <Studio state={state} director={director} />;
      break;
    case "Photo":
      content = <Photo state={state} director={director} />;
      break;
    case "Settings":
      content = <Preferences state={state} director={director} />;
      break;
    case "Fleet":
      content = <FleetPanel id={state.sequence.machine} director={director} />;
      break;
  }
  return (
    <aside className="h04-panel" key={name} aria-label={labels[name]}>
      <div className="h04-panel-top">
        <h2>{labels[name]}</h2>
        {name === "Photo" && (
          <IconButton icon="hide" label="Hide controls" onClick={() => director.set({ hidden: true })} />
        )}
        <IconButton icon="close" label="Close panel" onClick={close} />
      </div>
      <div className="h04-panel-content">{content}</div>
      {name === "Photo" && (
        <div className="h04-photo-save">
          {state.notice && <p role="status">{state.notice}</p>}
          <button
            type="button"
            disabled={state.saving}
            className="h04-action"
            onClick={() => {
              void director.savePhoto?.();
            }}
          >
            <Icon name="save" />
            {state.saving ? "Rendering…" : "Save 4K PNG"}
          </button>
        </div>
      )}
    </aside>
  );
}
