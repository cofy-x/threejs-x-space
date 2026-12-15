import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { catalog } from "../catalog";
import { pieces, type Mode, type Quality } from "../contract";
import { clamp } from "../motion";
import { automaticQuality, type Player } from "../player";
import { defaultView } from "../stage/projection";
import { Matrix, WatchClock, Winder } from "./editors";
import { SoundButton } from "./gallery";
import { Choice, Icon, Scale, Switch, Tool, type Glyph } from "./primitives";

const labels: Record<Mode, string> = {
  run: "Run", crank: "Hand crank", explode: "Explode", section: "Section",
  follow: "Follow", macro: "Macro", photo: "Photo",
};
const modes = ["run", "crank", "explode", "section", "follow", "macro"] as const;
const degrees = 180 / Math.PI;
function percent(v: number) { return Math.round(v*100) + "%"; }
function title(key: string) {
  return key==="hero" ? "Full view" : key.replace(/([a-z])([A-Z])/g,"$1 $2").replace(/[-_]/g," ").replace(/^./,c=>c.toUpperCase());
}

function Reading({ player }: { player: Player }) {
  const output = useRef<HTMLOutputElement>(null);
  useEffect(() => {
    const update = () => {
      const { study, displayFrame } = player;
      if (!output.current || !study?.reading || !displayFrame) return;
      output.current.textContent = study.reading(displayFrame);
    };
    update();
    return player.readout(update);
  },[player]);
  return <output ref={output} className="op-reading" aria-live="off"/>;
}

function Presets({ player }: { player: Player }) {
  const shots = Object.keys(player.study?.shots ?? {}).filter(id => !["cover","section","explode","cylinder"].includes(id));
  return (
    <div className="op-views" role="group" aria-label="Camera views">
      {shots.map(id =>
        <button type="button" key={id} aria-pressed={player.shot === id && !player.selected} onClick={() => player.preset(id)}>
          {title(id)}
        </button>)}
    </div>
  );
}

function Selection({ player }: { player: Player }) {
  const parts = player.study?.parts ?? [];
  const current = player.part;
  const trace = player.mode === "follow";
  const ids = parts.map(part => part.id);
  const names = parts.map(part => part.name);
  return (
    <div className="op-group">
      <label className="op-select">
        <span>{trace ? "Drive path" : "Part"}</span>
        <select aria-label="Part" value={player.selected} onChange={e=>{
          if (!e.currentTarget.value) player.view.isolate = false;
          player.choose(e.currentTarget.value);
        }}>
          {!trace && <option value="">All parts</option>}
          {ids.map((id,i)=><option key={id} value={id}>{names[i]}</option>)}
        </select>
      </label>
      {current && <>
        <p>{current.detail}</p>
        {trace ?
          <div className="op-line op-track">
            <Tool name="prev" label="Previous part" onClick={()=>player.nextPart(-1)} />
            <button type="button" className="op-text" onClick={()=>{player.tracing = !player.tracing; player.notify();}}>
              <Icon name={player.tracing?"pause":"play"} size={14}/>{player.tracing?"Hold here":"Follow motion"}
            </button>
            <Tool name="next" label="Next part" onClick={()=>player.nextPart(1)} />
          </div> :
          <button type="button" className="op-text" onClick={()=>{
            player.selectMode("macro"); player.choose(current.id);
          }}><Icon name="focus" size={16}/>Focus on part</button>
        }
        <Switch label="Isolate part" active={player.view.isolate} change={()=>{
          player.view.isolate = !player.view.isolate; player.sequence++; player.notify();
        }} />
      </>}
    </div>
  );
}

function Optics({ player }: { player: Player }) {
  const { view } = player;
  const optical = useSyncExternalStore(player.readout,()=>player.optical);
  const focal = view.lens || optical.lens;
  const focus = view.focus || optical.focus;
  const strength = view.iris < 0 ? optical.aperture : view.iris;
  return (
    <div className="op-group">
      <p>Tap a surface to focus. Drag to orbit. Pinch to zoom or drag with two fingers to pan.</p>
      <Scale label="Focal length" min={14} max={160} step={1} value={focal}
        display={Math.round(focal)+" mm"} change={v=>{view.lens=v;player.notify();}}/>
      <Scale label="Focus distance" min={-2} max={1.7} step={.0005} value={Math.log10(clamp(focus,.01,50))}
        display={focus.toFixed(3)+" u"} change={v=>{view.focus=10**v;player.notify();}}/>
      <Scale label="Lens blur" max={1.75} value={strength} display={strength.toFixed(2)+"×"} change={v=>{view.iris=v;player.notify();}}/>
      <Scale label="Exposure" min={-2.5} max={2.5} step={.05} value={view.ev} display={view.ev.toFixed(2)+" EV"}
        change={v=>{view.ev=v;player.notify();}}/>
      <Switch label="Auto exposure" active={view.auto} change={()=>{view.auto = !view.auto;player.notify();}} />
    </div>
  );
}

function Camera({ player }: { player: Player }) {
  const { view } = player;
  return (
    <>
      <div className="op-group">
        <button type="button" className="op-action" disabled={player.loading} onClick={()=>{
          player.photograph = true; player.notify();
        }}><Icon name="download" size={18}/>Save 4K PNG</button>
        <button type="button" className="op-text" onClick={()=>{player.hidden=true;player.notify();}}>
          <Icon name="hide" size={17}/>Hide controls · tap to return
        </button>
      </div>
      <Optics player={player}/>
      <div className="op-group">
        <Scale label="Light angle" min={-180} max={180} step={1} value={view.yaw * degrees}
          display={Math.round(view.yaw*degrees)+"°"} change={v=>{view.yaw=v/degrees;player.notify();}}/>
        <Choice label="Studio" items={["On location","Slate","Amber"]} index={view.background}
          change={i=>{view.background=i;player.notify();}}/>
        <button type="button" className="op-text" onClick={()=>{
          const { offset, angle, isolate } = view;
          player.view = { ...defaultView(), offset, angle, isolate };
          player.sequence++; player.notify();
        }}><Icon name="reset" size={16}/>Reset camera</button>
      </div>
      <Presets player={player} />
    </>
  );
}

function Adjust({ player }: { player: Player }) {
  const { mode, view, entry } = player;
  if (mode === "explode") return (
    <div className="op-group">
      <Scale label="Separation" value={player.separation} display={percent(player.separation)}
        change={v=>{player.separation=v;player.tour=false;player.notify();}}/>
      <button type="button" className="op-text" onClick={()=>player.performExplosion()}>
        <Icon name="play" size={14}/>Watch disassembly and return
      </button>
    </div>
  );
  if (mode === "section") return (
    <div className="op-group">
      <Scale label="Cut position" min={-1} value={view.offset} display={percent(view.offset)}
        change={v=>{view.offset=v;player.notify();}}/>
      <Scale label="Cut angle" min={-180} max={180} step={1} value={view.angle*degrees} display={Math.round(view.angle*degrees)+"°"}
        change={v=>{view.angle=v/degrees;player.notify();}}/>
      <button type="button" className="op-text" onClick={()=>{view.angle=view.offset=0;player.notify();}}>
        <Icon name="reset" size={15}/>Center cut
      </button>
    </div>
  );
  if (mode === "macro") return <Optics player={player}/>;
  if (mode === "crank") return (
    <div className="op-group">
      <p>Turn the rim of the handwheel or drag the mechanism. One turn advances {entry.turn===1/24?"one film frame":
        player.piece==="loom"?"one row":entry.turn===1?"one second":entry.turn+" seconds"}.</p>
      <p>Dragging backward replays earlier positions. It does not wind a spring or undo a weave.</p>
    </div>
  );
  return null;
}

function Machine({ player }: { player: Player }) {
  const { mode, study, piece } = player;
  return (
    <>
      <div className="op-modes">
        {modes.map(id => (
          <button type="button" key={id} aria-pressed={mode===id} onClick={()=>{
            if (id==="run") { player.restore(); player.panel="study"; player.notify(); }
            else player.selectMode(id);
          }}><Icon name={id} size={18}/>{labels[id]}</button>
        ))}
      </div>
      <Adjust player={player}/>
      {mode!=="run" && <Selection player={player}/>}
      <div className="op-group">
        {player.transport.barrel && <Winder player={player}/>}
        {study?.options?.filter(option=>option.id!=="clock").map(option => {
          const value = player.options[option.id] ?? option.initial;
          const change = (v: number) => player.setOption(option.id,v);
          return option.choices ?
            <Choice key={option.id} label={option.label} items={option.choices} index={value} change={change}/> :
            <Scale key={option.id} label={option.label} min={option.min} max={option.max} value={value}
              step={option.step} display={option.unit ? value+" "+option.unit : undefined} change={change}/>;
        })}
        {piece==="tourbillon" && <WatchClock player={player}/>}
        {study?.reading && <Reading player={player}/>}
      </div>
      {mode==="run" && <Selection player={player}/>}
      {(piece==="loom" || piece==="hummingbird") &&
        <div className="op-group">
          <Matrix player={player} key={piece}/>
          {study?.exportFabric && <button type="button" className="op-action" onClick={study.exportFabric}>
            <Icon name="download" size={17}/>Save fabric
          </button>}
        </div>}
      <Presets player={player}/>
      <div className="op-group">
        <button type="button" className="op-text" onClick={()=>player.restore()}><Icon name="reset" size={16}/>Restore full view</button>
        <button type="button" className="op-text" onClick={()=>player.replay()}><Icon name="play" size={15}/>Replay opening</button>
      </div>
    </>
  );
}

function Mixer({ player }: { player: Player }) {
  const { sound } = player;
  return (
    <>
      <div className="op-group">
        <SoundButton player={player}/>
        <Scale label="Master volume" value={sound.volume} display={percent(sound.volume)}
          change={v=>{sound.volume=v;sound.level();player.notify();}}/>
        {player.finale && <Switch label="Direct the camera" active={player.handoff} change={()=>player.direct(!player.handoff)}/>}
      </div>
      <div className="op-group">
        {pieces.map((piece,i) => {
          const level = sound.levels[i] ?? 1;
          const label = catalog[piece].title;
          return (
            <div className="op-voice" key={piece}>
              <Scale label={label} value={level} display={percent(level)} change={v=>{sound.levels[i]=v;player.notify();}}/>
              <button type="button" title={"Mute "+label} aria-label={"Mute "+label} aria-pressed={sound.muted[i]}
                onClick={()=>{sound.muted[i]=!sound.muted[i];player.notify();}}>M</button>
              <button type="button" title={"Solo "+label} aria-label={"Solo "+label} aria-pressed={sound.solo===i}
                onClick={()=>{sound.solo=sound.solo===i?-1:i;player.notify();}}>S</button>
            </div>
          );
        })}
      </div>
      <div className="op-group"><p>M mutes a voice. S plays it alone. Each instrument enters in its own time.</p></div>
    </>
  );
}

const notices = [
  ["OPUS and libraries",new URL("../assets/NOTICES.txt",import.meta.url).href],
  ["Cormorant Garamond",new URL("../assets/type/cormorant-garamond-OFL.txt",import.meta.url).href],
  ["DM Sans",new URL("../assets/type/variable-dm-sans-OFL.txt",import.meta.url).href],
  ["IBM Plex Mono",new URL("../assets/type/ibm-plex-mono-OFL.txt",import.meta.url).href],
] as const;

function Settings({ player }: { player: Player }) {
  const choices: Quality[] = ["high","balanced","performance"];
  return (
    <>
      <div className="op-group">
        <Choice label="Quality" items={["Auto","High","Balanced","Performance"]}
          index={player.automatic ? 0 : 1+choices.indexOf(player.quality)}
          change={i=>player.changeQuality(choices[i-1] ?? automaticQuality(),i===0)} />
        <Switch label="Reduce motion" active={player.reduced} change={()=>player.motionPreference(!player.reduced)}/>
        <Switch label="Lens effects and atmosphere" active={player.effects} change={()=>{player.effects=!player.effects;player.notify();}}/>
      </div>
      <div className="op-group">
        <button type="button" className="op-text" onClick={()=>player.open("sound")}>Sound mixer<Icon name="forward" size={16}/></button>
        <button type="button" className="op-text" onClick={()=>player.replay()}><Icon name="play" size={14}/>Replay {player.finale?"concert":"opening"}</button>
        <button type="button" className="op-text" onClick={()=>{player.panel=null;player.hidden=true;player.notify();}}>
          <Icon name="hide" size={16}/>Hide controls · tap to return
        </button>
      </div>
      <div className="op-group">
        <p>Drag to orbit. Use Shift and drag to pan. Scroll to zoom. Turn the wheel to move the mechanism by hand.</p>
        <dl className="op-keys">
          {[["Space","Play or pause"],[",  .","Previous or next step"],["←  →","Change chapter"],["Home","Restore view"],["P","Photo mode"],["H","Hide controls"],["M","Sound"],["F","Full screen"],["Esc","Close or return"]].map(([key,text])=>
            <div key={key}><dt>{key}</dt><dd>{text}</dd></div>)}
        </dl>
      </div>
      <div className="op-group">
        <p>From the breath of a turbine to the wings of a hummingbird.</p>
        <details className="op-credits">
          <summary>Licenses</summary>
          {notices.map(([title,url])=><a key={title} className="op-text" href={url} target="_blank" rel="noreferrer">{title}</a>)}
        </details>
        <Link to="/" className="op-text"><Icon name="back" size={16}/>All experiments</Link>
      </div>
    </>
  );
}

export function Drawer({ player }: { player: Player }) {
  const { panel } = player;
  if (!panel || panel === "index") return null;
  const pages: Record<typeof panel,[string,Glyph,ReactNode]> = {
    study: [player.entry.object, "run", <Machine player={player}/>],
    camera: ["Photography", "camera", <Camera player={player}/>],
    settings: ["Settings", "settings", <Settings player={player}/>],
    sound: [player.finale ? "Conduct the ensemble" : "Sound mixer", "settings", <Mixer player={player}/>],
  };
  const [name,icon,content] = pages[panel];
  return (
    <aside aria-label={name} className="op-drawer" key={panel}>
      <header><Icon name={icon} size={17}/><h2>{name}</h2>
        <Tool name="close" label="Close panel" onClick={()=>player.open(null)}/></header>
      <div className="op-scroll">{content}</div>
    </aside>
  );
}
