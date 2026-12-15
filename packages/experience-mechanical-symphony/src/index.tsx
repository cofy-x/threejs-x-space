import {
  useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import { resolveChapter } from "./catalog";
import { pieces, type Chapter, type Piece } from "./contract";
import { Player } from "./player";
import { Stage } from "./stage/canvas";
import { Exhibition, toggleCamera, toggleFullScreen } from "./ui/exhibition";
import { changePiece, Index, Prologue } from "./ui/gallery";
import "./styles.css";

function usePlayback(player: Player) {
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const preference = () => player.motionPreference(motion.matches);
    const visibility = () => {
      if (document.hidden) player.sound.stop();
      player.rebase();
    };
    // Keep scheduling contacts independently from GPU frame delivery.
    const timer = setInterval(() => {
      if (player.sound.enabled && !document.hidden) player.tick(false);
    },25);
    motion.addEventListener("change",preference);
    document.addEventListener("visibilitychange",visibility);
    return () => {
      clearInterval(timer);
      motion.removeEventListener("change",preference);
      document.removeEventListener("visibilitychange",visibility);
      player.sound.dispose();
    };
  },[player]);
}

function useControls(player: Player, visit: (piece: Chapter | null) => void) {
  const [idle,setIdle] = useState(false);
  useEffect(() => {
    let timer = 0;
    let press = false;
    const wake = () => {
      clearTimeout(timer);
      setIdle(false);
      timer = window.setTimeout(()=>{
        if (!press && !document.querySelector(".opus :focus-visible")) setIdle(true);
      },5200);
    };
    const keys = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
      wake();
      const target = event.target instanceof Element ? event.target : null;
      const key = event.key.toLowerCase();
      const act = (change: () => void) => { event.preventDefault(); change(); };
      if (key==="escape") {
        if (player.panel==="index") player.open(null);
        else if (player.hidden) { player.hidden=false;player.notify(); }
        else if (player.panel) player.open(null);
        else if (player.mode==="photo") player.endPhoto();
        else if (player.mode!=="run" || player.selected) player.restore();
        else if (!player.cover) visit(null);
        return;
      }
      if (player.panel==="index" || target?.closest("input, select, [role=slider]")) return;
      if (key==="m") act(()=>document.querySelector<HTMLButtonElement>(".op-audio")?.click());
      else if (key==="f") act(()=>toggleFullScreen(player));
      else if (key==="i") act(()=>player.open("index"));
      else if (key==="arrowleft" || key==="arrowright") {
        const next = changePiece(player.piece,key==="arrowleft"?-1:1);
        act(()=>player.cover?player.enter(next,true):visit(next));
      } else if (/^[1-6]$/.test(key)) {
        const id = pieces[Number(key)-1];
        if (id) act(()=>visit(id));
      } else if (player.cover) {
        if (key==="enter" && !target?.closest("button,a")) act(()=>visit(player.piece));
      } else if (key===" " && !target?.closest("button,a")) act(()=>player.play());
      else if (key==="home") act(()=>player.restore());
      else if (key==="p") act(()=>toggleCamera(player));
      else if (key==="h") act(()=>{player.hidden=!player.hidden;player.notify();});
      else if (key==="." || key===",") act(()=>player.step(key==="."?1:-1));
    };
    const signal = new AbortController();
    const options = { signal: signal.signal };
    window.addEventListener("keydown",keys,options);
    window.addEventListener("pointerdown",()=>{press=true;wake();},options);
    window.addEventListener("pointerup",()=>{press=false;wake();},options);
    window.addEventListener("pointercancel",()=>{press=false;wake();},options);
    window.addEventListener("pointermove",wake,options);
    window.addEventListener("wheel",wake,options);
    window.addEventListener("focusin",wake,options);
    wake();
    return () => { signal.abort();clearTimeout(timer); };
  },[player,visit,player.chapter,player.cover,player.loading]);
  return idle && player.mode!=="photo" && !player.panel && !player.reduced && player.transport.playing && !player.error && !player.loading;
}

export function MechanicalSymphonyExperience() {
  const [params,setParams] = useSearchParams();
  const chapter = resolveChapter(params.get("piece"));
  const [player] = useState(()=>{
    const result = new Player();
    result.enter(chapter ?? "turbofan",!chapter);
    return result;
  });
  useSyncExternalStore(player.subscribe,player.snapshot);
  useLayoutEffect(()=>{
    if (chapter ? player.chapter!==chapter || player.cover : !player.cover) {
      player.enter(chapter ?? player.piece,!chapter);
    }
  },[chapter,player]);
  const visit = useCallback((piece: Chapter | null) => {
    setParams(piece ? { piece } : {});
  },[setParams]);
  const browse = (piece: Piece) => {
    if (piece!==player.piece) player.enter(piece,true);
  };
  const [session,setSession] = useState(0);
  const retry = useCallback(()=>{
    player.error = undefined;
    player.loading = true;
    player.study = undefined;
    player.notify();
    setSession(n=>n+1);
  },[player]);
  usePlayback(player);
  const idle = useControls(player,visit);
  const start = useRef(0);
  const last = useRef(0);
  const index = player.panel==="index";
  const { message, cover, error, hidden, loading, reduced } = player;
  useEffect(()=>{
    if (!message) return;
    const timer = window.setTimeout(()=>{player.message = "";player.notify();},3800);
    return ()=>clearTimeout(timer);
  },[player,message]);
  useEffect(()=>{
    const original = document.title;
    document.title = (cover ? "" : player.entry.title+" · ") + "OPUS — Mechanical Symphony";
    return ()=>{document.title = original;};
  },[player,cover,player.entry.title]);
  const classes = ["opus",cover?"is-cover":"is-active", hidden?"is-hidden":idle?"is-idle":"",
    loading?"is-loading":"",reduced?"is-reduced":"",player.panel&&!index?"has-panel":""].join(" ");
  return (
    <section className={classes} aria-label="OPUS — Mechanical Symphony"
      style={{ "--piece": player.entry.tint } as CSSProperties}
      onWheel={e=>{
        if (!cover || index || performance.now()-last.current<470 || Math.abs(e.deltaX)+Math.abs(e.deltaY)<10) return;
        last.current=performance.now();
        browse(changePiece(player.piece,e.deltaX+e.deltaY>0?1:-1));
      }}
      onTouchStart={e=>{start.current=e.touches[0]?.clientX ?? 0;}}
      onTouchEnd={e=>{
        if (!cover || index) return;
        const delta = (e.changedTouches[0]?.clientX ?? start.current)-start.current;
        if (Math.abs(delta)>50) browse(changePiece(player.piece,delta<0?1:-1));
      }}>
      {cover && player.piece==="turbofan" && <picture className="op-first-negative" aria-hidden="true">
        <source media="(max-aspect-ratio: 4/5)" srcSet={new URL("./assets/plates/dawn-portrait.webp",import.meta.url).href}/>
        <img src={new URL("./assets/plates/dawn.webp",import.meta.url).href} alt="" fetchPriority="high"/>
      </picture>}
      <Stage player={player} key={session} retry={retry}/>
      <div className="op-interface" hidden={index} inert={hidden}>
        {cover ? <Prologue player={player} browse={browse}/> : <Exhibition player={player}/>}
      </div>
      {loading && !error && <div className="op-loading" role="status" aria-label={"Loading "+player.entry.title}/>}
      {error && !index && <div className="op-failure" role="alert">
        <h2>{player.entry.title}</h2><p>{error.message}</p>
        <div>
          {error.recovery !== "reload" &&
            <button type="button" className="op-action" onClick={retry}>Try again</button>}
          {error.recovery === "retry" ?
            <button type="button" className="op-text" onClick={()=>{player.changeQuality("performance");retry();}}>Use Performance</button> :
            <button type="button" className="op-text" onClick={()=>window.location.reload()}>
              {cover ? "Reload exhibition" : "Reload chapter"}
            </button>}
          <Link to="/" className="op-text">All experiments</Link>
        </div>
      </div>}
      {message && !hidden && !index && <div className="op-toast" role="status">{message}</div>}
      {index && <Index player={player}/>}
    </section>
  );
}
