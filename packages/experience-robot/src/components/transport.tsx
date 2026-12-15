import { useRef, type CSSProperties } from "react";
import { frameRate, machines, speeds, stageAt, type Sequence, type Speed } from "../state/sequence";
import type { Director } from "../state/director";
import { Icon, IconButton } from "./icon";

export function timecode(s: Sequence) {
  const frame = Math.round(s.t * machines[s.machine].seconds * frameRate);
  const pad = (v: number) => v.toString().padStart(2, "0");
  return pad(Math.floor(frame / frameRate)) + ":" + pad(frame % frameRate);
}

export function Transport({ director, value: s }: { director: Director; value: Sequence }) {
  const { playing, direction, loop, t, speed } = s;
  const { seconds, stages } = machines[s.machine];
  const send = director.send;
  const tap = useRef<number | null>(null);
  const current = stageAt(s);
  const step = 1 / (seconds * frameRate);
  const action = playing
    ? "Pause"
    : t === 0
      ? "Transform"
      : t === 1
        ? "Revert"
        : direction === 1
          ? "Resume"
          : "Reverse";
  return (
    <section className="h04-transport" aria-label="Transformation playback">
      <div className="h04-playback">
        <IconButton
          icon="reverse"
          label={direction === 1 ? "Reverse playback" : "Play forward"}
          aria-pressed={direction < 0}
          onClick={() => send({ type: "reverse" })}
        />
        <IconButton
          icon="previous"
          label="Previous frame"
          disabled={t === 0}
          onClick={() => send({ type: "step", by: -1 })}
        />
        <button
          type="button"
          className="h04-trigger"
          onClick={() => send({ type: playing ? "pause" : "play" })}
        >
          <Icon name={playing ? "pause" : t === 0 || t === 1 ? "switch" : "play"} />
          {action}
        </button>
        <IconButton
          icon="next"
          label="Next frame"
          disabled={t === 1}
          onClick={() => send({ type: "step", by: 1 })}
        />
        <IconButton
          icon="loop"
          label="Loop both ways"
          aria-pressed={loop}
          onClick={() => send({ type: "loop" })}
        />
        <label className="h04-speed">
          {speed}×<Icon name="down" />
          <select
            aria-label="Playback speed"
            value={speed}
            onChange={(e) => send({ type: "speed", speed: Number(e.currentTarget.value) as Speed })}
          >
            {speeds.map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="h04-track" style={{ "--playhead": t * 100 + "%" } as CSSProperties}>
        <div className="h04-current">
          <span>{current}</span>
          <time title="Seconds and frames">{timecode(s)}</time>
        </div>
        <div className="h04-rail">
          <input
            type="range"
            aria-label="Transformation timeline"
            min="0"
            max="1"
            step="any"
            value={t}
            aria-valuetext={`${Math.round(100 * t)}% · ${current} · ${timecode(s)}`}
            onPointerDown={(e) => {
              tap.current = e.clientX;
              send({ type: "pause" });
            }}
            onPointerMove={(e) => {
              if (tap.current !== null && Math.abs(e.clientX - tap.current) > 4) tap.current = null;
            }}
            onPointerUp={(e) => {
              // The slider covers the tick marks. Snap a tap, never a drag.
              const rail = e.currentTarget.parentElement?.getBoundingClientRect();
              if (tap.current === null || !rail) return;
              tap.current = null;
              const x = e.clientX - rail.left;
              const stop = stages.reduce((a, b) =>
                Math.abs(rail.width * a[0] - x) < Math.abs(rail.width * b[0] - x) ? a : b,
              );
              if (Math.abs(rail.width * stop[0] - x) <= (e.pointerType === "touch" ? 8 : 4))
                send({ type: "seek", t: stop[0] });
            }}
            onChange={(e) => send({ type: "seek", t: Number(e.currentTarget.value) })}
            onKeyDown={(event) => {
              const { key } = event;
              if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown"].includes(key))
                return;
              event.preventDefault();
              const sign = ["ArrowLeft", "ArrowDown", "PageDown"].includes(key) ? -1 : 1;
              send({ type: "seek", t: t + step * sign * (key.startsWith("Page") ? frameRate : 1) });
            }}
          />
          <div className="h04-marks">
            {stages.map(([at, name]) => (
              <button
                key={at}
                type="button"
                className={at <= t ? "passed" : ""}
                title={name}
                aria-label={"Jump to " + name}
                aria-current={current === name ? "step" : undefined}
                onClick={() => send({ type: "seek", t: at })}
                style={{ left: at * 100 + "%" }}
              >
                <span>{name}</span>
              </button>
            ))}
          </div>
        </div>
        <output aria-label="Deployment" className="h04-percent">
          {String(Math.round(t * 100)).padStart(2, "0")}
          <small>%</small>
        </output>
      </div>
    </section>
  );
}
