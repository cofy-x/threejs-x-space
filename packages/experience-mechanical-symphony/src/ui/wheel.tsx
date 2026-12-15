import { useEffect, useRef, type PointerEvent } from "react";
import type { Player } from "../player";
import { clamp, wrap } from "../motion";
import { timecode } from "../player";
import { Icon, Tool } from "./primitives";

export function Wheel({ player }: { player: Player }) {
  const rotor = useRef<SVGGElement>(null);
  const handle = useRef<SVGSVGElement>(null);
  const wheel = useRef<HTMLDivElement>(null);
  const last = useRef<{ angle: number; x: number; y: number } | null>(null);
  const t = player.transport;
  const label = t.playing ? "Pause" : player.finale && t.time>=120 ? "Play again" : "Play";
  useEffect(() => {
    const move = () => {
      const phase = wrap(t.time / player.entry.turn,1);
      if (rotor.current) {
        const degrees = t.time/player.entry.turn*360;
        rotor.current.style.transform = "rotate(" + degrees + "deg)";
      }
      handle.current?.setAttribute("aria-valuenow",String(Math.round(phase*360)));
    };
    move();
    return player.readout(move);
  },[player,t]);
  function turn(event: PointerEvent<SVGSVGElement>, first: boolean) {
    const el = wheel.current;
    if (!el) return;
    const { left, top, width, height } = el.getBoundingClientRect();
    const x = event.clientX-left-width*.5, y = event.clientY-top-height*.5;
    const angle = Math.atan2(y,x);
    const previous = last.current;
    if (first) {
      event.currentTarget.setPointerCapture(event.pointerId);
      player.seek(t.time);
    } else if (!previous) return;
    else {
      const d = angle-previous.angle;
      const radius = Math.hypot(x,y);
      const amount = radius>width*.82 || radius<11 ? (x-previous.x-y+previous.y)/200 : Math.atan2(Math.sin(d),Math.cos(d))/(Math.PI*2);
      player.jog(amount * (event.shiftKey ? .1 : 1));
    }
    last.current = { x,y,angle };
  }
  return (
    <div ref={wheel} className="op-wheel">
      <svg ref={handle} viewBox="0 0 108 108" role="slider" tabIndex={0} aria-label="Hand crank" aria-valuemin={0} aria-valuemax={360}
        onPointerDown={e=>turn(e,true)} onPointerMove={e=>turn(e,false)}
        onLostPointerCapture={()=>{last.current = null;}}
        onKeyDown={e=>{
          if (["ArrowUp","ArrowRight","ArrowDown","ArrowLeft"].includes(e.key)) {
            e.preventDefault(); e.stopPropagation();
            player.step(["ArrowRight","ArrowUp"].includes(e.key) ? 1 : -1);
          }
        }}>
        <circle cx="54" cy="54" r="52.5" fill="none" stroke="currentColor" opacity=".35" strokeWidth=".65" />
        <g ref={rotor}>
          {Array.from({length:72},(_,i)=><path key={i} d={i%6 ? "M54 6v4" : "M54 4.5v9"}
            stroke="currentColor" opacity={i%6?".54":"1"} strokeWidth={i%6?".9":"1.35"}
            transform={`rotate(${i*5} 54 54)`}/>)}
          <circle cx="54" cy="19" r="2.3" fill="currentColor"/>
        </g>
        <circle cx="54" cy="54" r="31.4" fill="none" stroke="currentColor" strokeWidth=".8" opacity=".72"/>
      </svg>
      <button type="button" title={label} aria-label={label} onClick={()=>player.play()}>
        <Icon name={t.playing ? "pause" : "play"} size={24}/>
      </button>
    </div>
  );
}

function Timeline({ player }: { player: Player }) {
  const t = player.transport;
  const track = useRef<HTMLInputElement>(null);
  const caption = useRef<HTMLOutputElement>(null);
  const start = useRef(0);
  const { period } = player.entry;
  useEffect(() => {
    const paint = () => {
      const phaseTime = wrap(t.time,period);
      const at = player.finale ? t.time : t.barrel && !t.reserve && phaseTime<1.e-6 ? period : phaseTime;
      if (track.current) {
        track.current.value = String(at);
        track.current.style.setProperty("--position", `${at/period*100}%`);
      }
      if (caption.current) {
        const phase = Math.floor(at/period*360);
        caption.current.textContent = player.finale ? `${timecode(at)} / 02:00`
          : player.piece==="v12" ? `${String(Math.floor(at*360)).padStart(3,"0")}° / 720°`
          : player.piece==="projector" ? `Frame ${String(Math.floor(at*24+1.e-8)+1).padStart(3,"0")}`
          : player.piece==="loom" ? `Pick ${String(Math.floor(at*2)+1).padStart(2,"0")}`
          : player.piece==="tourbillon" || player.piece==="hummingbird" ? `${timecode(at)} / ${timecode(period)}`
          : `${String(phase).padStart(3,"0")}° / 360°`;
      }
    };
    paint();
    return player.readout(paint);
  },[player,period,t]);
  const unit = player.chapter==="loom" ? "row" : player.chapter==="projector" ? "film frame" : "step";
  return (
    <div className="op-timeline">
      <div>
        <Tool name="rewind" label={`Previous ${unit}`} onClick={()=>player.step(-1)} />
        <Tool name="stop" label="Stop and rewind" onClick={()=>player.stop()} />
        <Tool name="step" label={`Next ${unit}`} onClick={()=>player.step(1)} />
        <output ref={caption} />
      </div>
      <input type="range" aria-label={player.finale?"Concert timeline":"Motion replay"} min={0} max={period} step="any"
        ref={track} onPointerDown={()=>{start.current=t.time-wrap(t.time,period);}}
        onKeyDown={()=>{start.current=t.time-wrap(t.time,period);}}
        onChange={e=>player.seek((player.finale ? 0 : start.current)+e.currentTarget.valueAsNumber)} />
    </div>
  );
}

export function TransportBar({ player }: { player: Player }) {
  const clock = player.transport;
  const min = player.finale ? .5 : .025;
  const max = player.entry.maxRate;
  const value = Math.log(clock.rate/min)/Math.log(max/min);
  const speed = player.finale ? `${Math.round(clock.rate*120)} bpm` :
    clock.rate.toFixed(clock.rate<.1 ? 3 : 2).replace(/0+$/,"").replace(/\.$/,"")+"×";
  return (
    <div className="op-transport" role="group" aria-label="Playback">
      <Timeline player={player}/>
      <Wheel player={player}/>
      <div className="op-speed">
        <button type="button" aria-label="Reset speed" onClick={()=>player.rate(1)}>
          <span>{player.finale ? "Tempo" : "Speed"}</span><output>{speed}</output>
        </button>
        <input type="range" min={0} max={1000} value={Math.round(value*1000)} aria-label={player.finale?"Tempo":"Speed"}
          aria-valuetext={speed} style={{ backgroundSize: `${value*100}% 100%` }}
          onChange={e=>{
            const rate = min*(max/min)**clamp(e.currentTarget.valueAsNumber/1000);
            player.rate(Math.abs(rate-1)<.035 ? 1 : rate);
          }}/>
      </div>
    </div>
  );
}
