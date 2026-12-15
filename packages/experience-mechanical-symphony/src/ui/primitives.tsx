import type { ButtonHTMLAttributes, CSSProperties } from "react";

const icons = {
  back: "M20 12H4m7-7-7 7 7 7",
  forward: "M4 12h16m-7-7 7 7-7 7",
  prev: "m15 5-7 7 7 7",
  next: "m9 5 7 7-7 7",
  chapters: "M3 5.5h3m4 0h11M3 12h3m4 0h11M3 18.5h3m4 0h11",
  camera: "M3 7h4l2-3h6l2 3h4v13H3z M16.3 13a4.3 4.3 0 1 1-8.6 0 4.3 4.3 0 1 1 8.6 0M18.3 9.5h.5",
  settings: "M3 7h3m4 0h11M3 17h11m4 0h3M6 7a2 2 0 1 1 4 0 2 2 0 1 1-4 0M14 17a2 2 0 1 1 4 0 2 2 0 1 1-4 0",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6",
  shrink: "M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3",
  hide: "M3 7c4 10 14 10 18 0M5.7 11l-2.5 3m6.4.1-.8 3.4m5.6-3.4.8 3.4m3.1-6.5 2.5 3",
  close: "m5 5 14 14M19 5 5 19",
  reset: "M4 8a9 9 0 1 1 0 8M4 3v5h5",
  play: "M6.5 3.5 20 12 6.5 20.5Z",
  pause: "M6 4h4v16H6zM14 4h4v16h-4z",
  stop: "M5 5h14v14H5Z",
  step: "M5 5l10 7-10 7zM18 5v14",
  rewind: "M19 5 9 12l10 7zM6 5v14",
  run: "m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10",
  explode: "M2 7 12 2l10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  section: "M3.7 14.6A8.7 8.7 0 0 1 15 3.8M20.3 9.4A8.7 8.7 0 0 1 9.1 20M3 21 21 3M10.6 18.4l2.5 2m.6-5.5 3.7 3.4m-.7-6.5 3.4 3",
  macro: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6m-3-3v6",
  follow: "M8 5H6a3 3 0 0 0 0 6h12a3.5 3.5 0 0 1 0 7H8M12 14l-4 4 4 4M12 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  crank: "M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0M12 12l5-5m1.6-1.5 1.7-1.7M10 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  focus: "M12 1v6m0 10v6M1 12h6m10 0h6M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  skip: "m4 5 8 7-8 7m8-14 8 7-8 7",
  wind: "M10 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm0 0h12m-2 0v5m-4-5v3",
  check: "m4 12 5 5L20 6",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 10v6m0-9v.4",
} as const;
export type Glyph = keyof typeof icons;
export function Icon({ name, size = 20 }: { name: Glyph; size?: number }) {
  const filled = name === "play" || name === "pause" || name === "stop";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"} strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  );
}

export function Tool({ name, label, children, className = "", ...props }: {
  name: Glyph; label: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`op-tool ${className}`} aria-label={label} title={label} {...props}>
      <Icon name={name} />{children}
    </button>
  );
}

export function Scale({ label, min = 0, max = 1, step = .01, value, display, change }: {
  label: string; min?: number; max?: number; step?: number; value: number; display?: string; change: (next: number) => void;
}) {
  return (
    <label className="op-scale">
      <span>{label}<output>{display ?? value}</output></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => change(e.currentTarget.valueAsNumber)}
        aria-label={label} aria-valuetext={display} style={{ "--position": `${100*(value-min)/(max-min)}%` } as CSSProperties} />
    </label>
  );
}

export function Switch({ label, active, change }: { label: string; active: boolean; change: () => void }) {
  return <button type="button" className="op-switch" role="switch" aria-checked={active} onClick={change}>{label}<i /></button>;
}

export function Choice({ label, items, index, change }: {
  label: string; items: readonly string[]; index: number; change: (i: number) => void;
}) {
  if (items.length > 4 || items.join("").length > 30) {
    return (
      <label className="op-select">
        <span>{label}</span>
        <select aria-label={label} value={index} onChange={e=>change(Number(e.currentTarget.value))}>
          {items.map((item,i) => <option key={item} value={i}>{item}</option>)}
        </select>
      </label>
    );
  }
  return (
    <div className="op-choice" role="group" aria-label={label}>
      <span>{label}</span>
      <div>{items.map((item,i) =>
        <button key={item} type="button" aria-pressed={i===index} onClick={()=>change(i)}>{item}</button>)}</div>
    </div>
  );
}

export function Wave({ on }: { on: boolean }) {
  return <span className={`op-wave ${on ? "is-on" : ""}`} aria-hidden="true">{[4,10,18,8,14,5].map((height,i)=>
    <i key={height} style={{ height, animationDelay: `${-i*.14}s` }} />)}</span>;
}
