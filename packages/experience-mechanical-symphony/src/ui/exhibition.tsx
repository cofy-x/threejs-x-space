import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { catalog } from "../catalog";
import { pieces } from "../contract";
import type { Player } from "../player";
import { ChaptersButton, changePiece, linkTo, SoundButton } from "./gallery";
import { Drawer } from "./panels";
import { Icon, Tool, Wave } from "./primitives";
import { Viewfinder } from "./viewfinder";
import { TransportBar } from "./wheel";

export function toggleFullScreen(player: Player) {
  const shell = document.querySelector(".opus");
  const reject = () => { player.message = "Full screen is unavailable in this browser."; player.notify(); };
  if (document.fullscreenElement) void document.exitFullscreen().catch(reject);
  else if (shell?.requestFullscreen) void shell.requestFullscreen().catch(reject);
  else reject();
}

export function toggleCamera(player: Player) {
  if (player.mode === "photo" && player.panel === "camera") player.endPhoto();
  else player.selectMode("photo");
}

function Header({ player }: { player: Player }) {
  const [full,setFull] = useState(Boolean(document.fullscreenElement));
  const { entry } = player;
  useEffect(() => {
    const update = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange",update);
    return () => document.removeEventListener("fullscreenchange",update);
  },[]);
  return (
    <header className="op-header">
      <div className="op-brand">
        <Link to={{ search: "" }} title="Return to prologue">OPUS</Link>
        <i/>
        <h1 key={player.chapter}><span>{entry.numeral}</span> {entry.title}</h1>
      </div>
      <div className="op-header-tools">
        <ChaptersButton player={player}/>
        <i/>
        <SoundButton player={player}/>
        <Tool name="camera" label="Photo mode" aria-pressed={player.mode==="photo"} onClick={()=>toggleCamera(player)}/>
        {document.fullscreenEnabled && <Tool name={full?"shrink":"expand"} label={full?"Exit full screen":"Full screen"}
          onClick={()=>toggleFullScreen(player)}/>}
        <Tool name="settings" label="Settings" aria-expanded={player.panel==="settings"} onClick={()=>player.open("settings")}/>
      </div>
    </header>
  );
}

function Mechanism({ player }: { player: Player }) {
  const { mode, finale, panel } = player;
  if (mode==="photo") return (
    <button type="button" className="op-label op-inspect" onClick={()=>player.endPhoto()}>
      <Icon name="back"/>Exit photo
    </button>
  );
  if (finale) return (
    <button type="button" className="op-inspect op-label" aria-expanded={panel==="sound"} onClick={()=>player.open("sound")}>
      <Wave on={player.transport.playing && player.sound.enabled}/>Mixer
    </button>
  );
  return (
    <div className="op-mechanism">
      <button type="button" className="op-inspect op-label" aria-expanded={panel==="study"}
        onClick={()=>{player.skip();player.open("study");}}><Icon name={mode} size={22}/>Mechanism</button>
      {mode!=="run" && <Tool name="reset" label="Restore full view" onClick={()=>player.restore()}/>}
    </div>
  );
}

function Next({ player }: { player: Player }) {
  const next = player.piece === "hummingbird" ? "finale" : changePiece(player.piece,1);
  const { numeral, title } = catalog[next];
  if (player.mode === "photo") return (
    <div className="op-photo-mini">
      <Tool name="hide" label="Hide controls" onClick={()=>{player.hidden=true;player.notify();}}/>
      <Tool name="download" label="Save 4K PNG" onClick={()=>{player.photograph=true;player.notify();}}/>
    </div>
  );
  if (player.finale) return (
    <button type="button" className="op-next op-label" onClick={()=>{
      if (player.handoff) player.direct(false);
      else player.replay();
    }}><span>{player.handoff?"Resume camera":"Replay"}</span><Icon name="reset" /></button>
  );
  return (
    <Link className="op-next op-label" to={linkTo(next)} aria-label={"Next chapter · "+title}>
      <strong>{numeral}</strong><span>{title}</span><Icon name="forward"/>
    </Link>
  );
}

function Prompt({ player }: { player: Player }) {
  if (player.panel || player.loading || player.mode==="photo") return null;
  if (player.intro < 1) return (
    <button type="button" className="op-prompt" onClick={()=>{player.skip();player.notify();}}>
      Skip opening <Icon name="skip" size={15}/>
    </button>
  );
  if (player.tour) return (
    <button type="button" className="op-prompt" onClick={()=>player.restore()}>Reassemble<Icon name="reset" size={15}/></button>
  );
  if (!player.transport.reserve && player.transport.barrel) return (
    <button type="button" className="op-prompt" onClick={()=>player.jog(1,true)}><Icon name="wind" size={17}/>Wind {player.transport.barrel.winder}</button>
  );
  if (!player.finale && player.rewound && !player.transport.playing && player.mode !== "follow") {
    return <span className="op-prompt">Motion replay</span>;
  }
  if (player.mode==="follow" && player.part) return (
    <button type="button" className="op-prompt" onClick={()=>player.nextPart(1)}>{player.part.name}<Icon name="next" size={16}/></button>
  );
  if (!player.finale && player.seen.size===pieces.length && player.piece!=="hummingbird") return (
    <Link to={linkTo("finale")} className="op-prompt"><Wave on={false}/>All six voices · Finale</Link>
  );
  if (player.finale && !player.sound.enabled) return <div className="op-prompt"><SoundButton player={player}/></div>;
  return null;
}

export function Exhibition({ player }: { player: Player }) {
  return (
    <div className="op-exhibition">
      <Viewfinder player={player}/>
      <Header player={player}/>
      <Prompt player={player}/>
      <footer className="op-footer">
        <Mechanism player={player}/>
        <TransportBar player={player}/>
        <Next player={player}/>
      </footer>
      <Drawer player={player}/>
    </div>
  );
}
