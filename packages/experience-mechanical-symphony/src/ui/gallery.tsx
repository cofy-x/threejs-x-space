import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { catalog } from "../catalog";
import { pieces, type Chapter, type Piece } from "../contract";
import { wrap } from "../motion";
import type { Player } from "../player";
import { Icon, Tool, Wave } from "./primitives";

export type Visit = (chapter: Chapter | null) => void;
export function linkTo(chapter: Chapter) { return `?piece=${chapter}`; }

export function changePiece(current: Piece, step: number) {
  return pieces[wrap(pieces.indexOf(current)+step, pieces.length)] ?? "turbofan";
}

export function preview(piece: Piece) {
  return new URL(`../assets/plates/${piece}.webp`,import.meta.url).href;
}

export function SoundButton({ player }: { player: Player }) {
  const { enabled } = player.sound;
  const toggle = async () => {
    try {
      await player.sound.toggle();
      player.rebase();
    } catch {
      player.message = "Sound is unavailable. Check your audio output and try again.";
    }
    player.notify();
  };
  return (
    <button type="button" className="op-audio op-label" aria-label={enabled ? "Mute sound" : "Enable sound"}
      aria-pressed={enabled} onClick={()=>void toggle()}>
      <Wave on={enabled}/><span>Sound {enabled ? "on" : "off"}</span>
    </button>
  );
}

export function ChaptersButton({ player }: { player: Player }) {
  return (
    <button type="button" className="op-label op-chapters" aria-label="Chapters" aria-expanded={player.panel==="index"}
      onClick={()=>player.open("index")}><Icon name="chapters" size={21}/><span>Chapters</span>
    </button>
  );
}

function Arrows({ step }: { step: (dir:number)=>void }) {
  return (
    <div className="op-arrows">
      <Tool name="back" label="Previous chapter" onClick={()=>step(-1)} />
      <Tool name="forward" label="Next chapter" onClick={()=>step(1)} />
    </div>
  );
}

export function Prologue({ player, browse }: { player: Player; browse: (piece: Piece) => void }) {
  const { entry, piece } = player;
  const step = (n: number) => browse(changePiece(piece,n));
  return (
    <div className="op-prologue">
      <header className="op-header">
        <Link to="/" className="op-back op-label"><Icon name="back" size={19}/><span>All experiments</span></Link>
        <div className="op-header-tools"><SoundButton player={player} /><i /><ChaptersButton player={player}/></div>
      </header>
      <div className="op-title">
        <h1>OPUS</h1>
        <h2>Mechanical Symphony</h2>
        <p><span/>Six studies in motion.</p>
        <Link to={linkTo(piece)} className="op-enter">
          <i><Icon name="play" size={17}/></i>
          <span>Enter exhibition</span>
        </Link>
      </div>
      <nav className="op-strip" aria-label="Preview a study">
        <div className="op-stops">
          {pieces.map(id => {
            const { numeral, title } = catalog[id];
            return (
              <button type="button" key={id} aria-label={`Preview ${title}`} aria-pressed={piece===id}
                onClick={()=>browse(id)}>
                <i/><span>{numeral}</span><strong>{title}</strong>
              </button>
            );
          })}
        </div>
        <div className="op-cover-caption" key={piece}>
          <span>{entry.numeral}</span>
          <div><strong>{entry.title}</strong><small>{entry.object}</small></div>
        </div>
        <Arrows step={step}/>
      </nav>
    </div>
  );
}

export function Index({ player }: { player: Player }) {
  const [active, setActive] = useState(player.piece);
  const close = useRef<HTMLButtonElement>(null);
  const start = useRef(0);
  const last = useRef(0);
  const entry = catalog[active];
  const step = (n: number) => setActive(current => changePiece(current,n));
  useEffect(() => {
    // Hiding the previous view can move focus to the document before
    // this effect runs. Keep the Chapters button as a return point.
    const previous = document.activeElement;
    const trigger = previous instanceof HTMLElement && previous.closest(".op-interface")
      ? previous : document.querySelector<HTMLElement>(".opus .op-chapters");
    close.current?.focus();
    const keys = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        step(e.key==="ArrowLeft" ? -1 : 1);
      }
    };
    document.addEventListener("keydown",keys);
    return () => {
      document.removeEventListener("keydown",keys);
      trigger?.focus({preventScroll:true});
    };
  },[]);
  return (
    <div className="op-index" role="dialog" aria-modal="true" aria-label="Chapter index"
      style={{ "--piece": entry.tint } as CSSProperties}
      onWheel={e=>{
        if (performance.now()-last.current<420 || Math.abs(e.deltaX)+Math.abs(e.deltaY)<9) return;
        last.current = performance.now();
        step(e.deltaX+e.deltaY>0 ? 1 : -1);
      }}
      onTouchStart={e=>{start.current=e.touches[0]?.clientX ?? 0;}}
      onTouchEnd={e=>{
        const delta = (e.changedTouches[0]?.clientX ?? start.current)-start.current;
        if (Math.abs(delta)>42) step(delta<0 ? 1 : -1);
      }}>
      <header className="op-header">
        <div className="op-index-title"><span>OPUS</span><i/>Chapters</div>
        <button type="button" className="op-tool" title="Close chapters" aria-label="Close chapters"
          onClick={()=>player.open(null)} ref={close}><Icon name="close" size={25}/></button>
      </header>
      <section className="op-plate" key={active}>
        <img src={preview(active)} alt={entry.object} />
        <div>
          <span className="op-label">Study {entry.numeral}</span>
          <h2>{entry.title}</h2>
          <h3>{entry.object}</h3>
          <p>{entry.sentence}</p>
          <Link className="op-inline-link" to={linkTo(active)} onClick={()=>player.open(null)}>Enter study<Icon name="forward" /></Link>
        </div>
      </section>
      <div className="op-index-nav">
        <div className="op-index-sequence">
          {pieces.map(piece => (
            <button type="button" key={piece} onClick={()=>setActive(piece)} aria-pressed={active === piece}
              aria-label={catalog[piece].title} style={{ "--thumb": catalog[piece].tint } as CSSProperties}>
              <img src={preview(piece)} alt=""/><span>{catalog[piece].numeral}</span>
            </button>
          ))}
        </div>
        <Arrows step={step} />
        <Link to={linkTo("finale")} className="op-concert-link" onClick={()=>player.open(null)}>
          <Wave on={false}/><span>Finale<small>Mechanical Symphony · 02:00</small></span><Icon name="forward"/>
        </Link>
      </div>
    </div>
  );
}
