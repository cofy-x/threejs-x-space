import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { melody, pitchNames, wrap } from "../motion";
import type { Player } from "../player";
import { Icon, Scale, Tool } from "./primitives";

export function Matrix({ player }: { player: Player }) {
  const media = "(pointer: coarse), (max-width: 815px)";
  const [compact,setCompact] = useState(()=>matchMedia(media).matches);
  const [start,setStart] = useState(0);
  const [cell,setCell] = useState(0);
  const loom = player.piece === "loom";
  const grid = useRef<HTMLDivElement>(null);
  const width = loom || compact ? 8 : 16;
  const pattern = loom ? player.card : player.pins;
  const page = Math.floor(start/width);
  const pages = pattern.length/width;
  const skip = (direction: number) => setStart(wrap(page+direction,pages)*width);
  useEffect(()=>{
    const query = matchMedia(media);
    const update = ()=>setCompact(query.matches);
    query.addEventListener("change",update);
    return ()=>query.removeEventListener("change",update);
  },[]);
  function navigate(key: string, row: number, column: number) {
    const r = key==="ArrowUp" ? row+1 : key==="ArrowDown" ? row-1 : row;
    const c = key==="ArrowRight" ? column+1 : key==="ArrowLeft" ? column-1 : column;
    const index = (7-wrap(r,8))*width+wrap(c,width);
    grid.current?.querySelectorAll<HTMLButtonElement>("button")[index]?.focus();
  }
  const flip = (row: number,col: number) => {
    const index = page*width+col;
    const next = [...pattern];
    const value = (pattern[index] ?? 0) ^ (1<<row);
    next[index] = value;
    if (loom) { player.card = next; player.setOption("pattern",3); }
    else {
      player.setPins(next);
      if (player.sound.enabled && (value & (1<<row))) {
        player.sound.instruments?.burst("hummingbird",`tongue-${row}`,player.sound.stamp,.75,1);
      }
    }
  };
  useEffect(() => {
    const progress = () => {
      const row = Math.floor(wrap(player.transport.time*(loom?2:4), pattern.length)) - page*width;
      grid.current?.style.setProperty("--cursor",String(row<0 || row>=width ? -10 : row));
    };
    progress();
    return player.readout(progress);
  }, [player,loom,page,pattern.length,width]);
  return (
    <div className={`op-editor ${width===8?"is-compact":""}`}>
      <div className="op-line">
        <span>{loom ? "Punch card" : `Cylinder · ${page+1} / ${pages}`}</span>
        {!loom && <>
          <Tool name="prev" label="Previous phrase" onClick={()=>skip(-1)}/>
          <Tool name="next" label="Next phrase" onClick={()=>skip(1)}/>
        </>}
      </div>
      <div className="op-matrix" role="group" aria-label={loom ? "Punch card" : "Melody"} ref={grid}>
        {Array.from({length:8},(_,i)=>{
          const row = 7-i;
          return <div key={row}>
            <small>{loom ? row+1 : pitchNames[row]}</small>
            {Array.from({length:width},(_,col)=>
              <button key={col} type="button" aria-pressed={!!((pattern[page*width+col] ?? 0) & (1<<row))}
                title={`${loom ? "Hook "+(row+1) : pitchNames[row]} · ${page*width+col+1}`}
                aria-label={`${loom ? "Hook "+(row+1) : pitchNames[row]} at step ${page*width+col+1}`}
                tabIndex={i*width+col===cell%(width*8)?0:-1}
                onFocus={()=>setCell(i*width+col)}
                onKeyDown={e=>{
                  if (!e.key.startsWith("Arrow")) return;
                  e.stopPropagation(); e.preventDefault();
                  navigate(e.key,row,col);
                }}
                onClick={()=>flip(row,col)}/>
            )}
          </div>;
        })}
      </div>
      <div className="op-line">
        <button type="button" className="op-text" onClick={()=>{
          if (loom) { player.card = Array<number>(8).fill(0); player.setOption("pattern",3); }
          else player.setPins([...player.pins].fill(0,page*width,(page+1)*width));
        }}>Clear</button>
        <button className="op-text" type="button" onClick={()=>{
          if (loom) { player.card = [129,66,36,24,24,36,66,129]; player.setOption("pattern",0); }
          else player.setPins([...melody]);
        }}>Restore original</button>
      </div>
    </div>
  );
}

export function Winder({ player }: { player: Player }) {
  const previous = useRef<number | null>(null);
  const dragging = useRef(false);
  const reserve = useRef<HTMLOutputElement>(null);
  const t = player.transport;
  useEffect(()=>{
    const update = () => {
      if (reserve.current) reserve.current.textContent = Math.round(100*t.reserve)+"%";
    };
    update();
    return player.readout(update);
  },[player,t]);
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (previous.current === null) return;
    if (previous.current === e.clientX) return;
    dragging.current = true;
    player.jog(Math.abs(e.clientX-previous.current)/48,true);
    previous.current = e.clientX;
  }
  return (
    <div className="op-wind">
      <div className="op-line"><span>Power reserve</span><output ref={reserve}/></div>
      <button type="button" className="op-action" onPointerDown={e=>{
        e.currentTarget.setPointerCapture(e.pointerId);
        dragging.current = false;
        previous.current = e.clientX;
      }} onPointerMove={move} onLostPointerCapture={()=>{previous.current=null;}} onClick={e=>{if (!dragging.current || !e.detail) player.jog(1,true);}}>
        <Icon name="wind"/>Wind {t.barrel?.winder}
      </button>
    </div>
  );
}

export function WatchClock({ player }: { player: Player }) {
  const t = player.transport;
  const cursor = useSyncExternalStore(player.readout,()=>t.time);
  const time = wrap((player.options.clock ?? 36571)+cursor,86400);
  const digits = (v: number) => String(Math.floor(v)).padStart(2,"0");
  return (
    <>
      <label className="op-select">
        <span>Set time</span>
        <input type="time" value={`${digits(time/3600)}:${digits(time%3600/60)}`} onChange={e=>{
          const [h,m] = e.currentTarget.value.split(":").map(Number);
          if (h!==undefined && m!==undefined) player.setOption("clock",h*3600+m*60-t.time);
        }} />
      </label>
      <button type="button" className="op-text" onClick={()=>{
        const date = new Date();
        player.setOption("clock",date.getHours()*3600+date.getMinutes()*60+date.getSeconds()-t.time);
        player.rate(1);
      }}>Use local time</button>
      <Scale label="Train replay" value={wrap(cursor,60)} min={0} max={60} step={.005}
        display={`${wrap(cursor,60).toFixed(2)} s`} change={v=>player.seek(Math.floor(t.time/60)*60+v)} />
    </>
  );
}
