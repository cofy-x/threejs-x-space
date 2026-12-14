import { useEffect, useRef, type ReactNode } from "react";
import frauncesLicense from "./assets/type/fraunces-OFL.txt?url";
import dmSansLicense from "./assets/type/dm-sans-OFL.txt?url";
import { STAMP_ART } from "./art/postage";
import type { Game, Point } from "./game";
import type { Journey } from "./journey";

export type IconName =
  | "arrow"
  | "parcel"
  | "stamp"
  | "sound"
  | "mute"
  | "pause"
  | "play"
  | "map"
  | "focus"
  | "reset"
  | "help"
  | "camera"
  | "expand"
  | "shrink"
  | "flag"
  | "close"
  | "chevron"
  | "sun"
  | "check";
export function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
    parcel: (
      <>
        <path d="m3 7 9-4 9 4-9 4-9-4Zm0 0v10l9 4 9-4V7M12 11v10M7 5l10 4v5" />
      </>
    ),
    stamp: (
      <>
        <path d="M5 3h14v2l2 1v3l-2 1v4l2 1v3l-2 1v2H5v-2l-2-1v-3l2-1v-4L3 9V6l2-1V3Z" />
        <path d="m12 7 1.5 3 3.5.5-2.5 2.5.5 3.5-3-1.7-3 1.7.5-3.5L7 10.5l3.5-.5L12 7Z" />
      </>
    ),
    sound: (
      <>
        <path d="m11 4-6 5H2v6h3l6 5V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />
      </>
    ),
    mute: (
      <>
        <path d="m11 4-6 5H2v6h3l6 5V4Zm5 5 6 6m0-6-6 6" />
      </>
    ),
    pause: <path d="M8 5v14M16 5v14" />,
    play: <path d="m8 4 12 8-12 8V4Z" />,
    map: <path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2V5Zm6-2v15m6-12v15" />,
    focus: (
      <>
        <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />
        <circle cx="12" cy="12" r="4" />
      </>
    ),
    reset: <path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" />,
    help: <><path d="M7 8a5 5 0 0 1 10 0c0 4-5 4-5 7"/><circle cx="12" cy="19.5" r=".7" fill="currentColor" /></>,
    camera: <><path d="M2 7h5l2-3h6l2 3h5v13H2Z"/><circle cx="12" cy="13" r="4" /></>,
    expand: <path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>,
    shrink: <path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>,
    close: <path d="M5 5l14 14M5 19 19 5" />,
    flag: <path d="M5 21V4c6-4 9 4 15 0v10c-6 4-9-4-15 0" />,
    chevron: <path d="M12 19V5m-6 6 6-6 6 6" strokeWidth="2.5"/>,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
export const formatTime = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

// The same winged letter appears on Pip's uniform and the airship.
export function Badge() {
  return (
    <svg className="cc-wings" viewBox="0 0 126 44" fill="currentColor" aria-hidden="true">
      <path id="cc-feathers" d="M2 10h36v6H15c-6 0-10-2-13-6Zm11 9h25v5H24c-5 0-8-2-11-5Zm12 8h13v5h-3c-4 0-7-2-10-5Z" />
      <use href="#cc-feathers" transform="translate(126) scale(-1 1)" />
      <path d="M45 8h36l-18 14ZM41 10l15 12-15 12Zm44 0v24L70 22ZM58 24l5 4 5-4 15 12H43Z" />
      <path d="m63 0 3 3-3 3-3-3Zm0 38 3 3-3 3-3-3Z" />
    </svg>
  );
}

interface ToolProps {
  icon: IconName;
  label: string;
  action: () => void;
  pressed?: boolean;
  children?: ReactNode;
}

export function Tool({ icon, label, pressed, action, children }: ToolProps) {
  return (
    <button type="button" className="cc-tool" aria-label={label} title={label}
      aria-pressed={pressed} onClick={action}>
      <Icon name={icon} />{children}
    </button>
  );
}

const keys: [string, Point][] = [
  ["North", [0,-1]], ["East", [1,0]], ["South", [0,1]], ["West", [-1,0]],
];
export function DirectionPad({ journey }: { journey: Journey }) {
  const held = useRef<number | null>(null);
  return (
    <div className="cc-dpad" role="group" aria-label="Move Pip">
      {keys.map(([name,dir]) => (
        <button key={name} type="button" aria-label={name}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            held.current = event.pointerId;
            journey.move(dir);
          }}
          onLostPointerCapture={(event) => {
            if (held.current === event.pointerId) {
              held.current = null;
              journey.release();
            }
          }}
          onClick={(event) => {
            if (event.detail === 0) { journey.move(dir); journey.release(); }
          }}>
          <Icon name="chevron" />
        </button>
      ))}
    </div>
  );
}

export interface RecordSlip { seconds: number; stamps: number }
function StampBook({ game }: { game: Game }) {
  return (
    <div className="cc-book">
      {STAMP_ART.map((stamp,i) => {
        const found = game.stamps.includes(i);
        return (
          <figure key={stamp.name}>
            {found ? <img src={stamp.url} alt={stamp.name} /> :
              <span className="cc-missing" aria-label="Missing stamp"><Icon name="stamp" /></span>}
            <figcaption>{stamp.place}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}

export function StampToast({ index }: { index: number }) {
  const stamp = STAMP_ART[index];
  if (!stamp) return null;
  return (
    <div className="cc-toast" role="status">
      <img src={stamp.url} alt="" />
      <span><small>Stamp collected</small>{stamp.name}</span>
    </div>
  );
}

function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  return (
    <dialog className="cc-dialog" ref={dialog} aria-label={title}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div className="cc-sheet">
        <Tool icon="close" label="Close" action={close} />
        <small>Cloudline Air Post</small>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

export function Album({ game, close }: { game: Game; close: () => void }) {
  return (
    <Sheet title="Stamp album" close={close}>
      <p>Take the scenic route. Walk up to each stamp to add it to your collection.</p>
      <StampBook game={game} />
      <p>{game.stamps.length} of 3 collected</p>
    </Sheet>
  );
}

export function Manual({ close }: { close: () => void }) {
  return (
    <Sheet title="Courier’s handbook" close={close}>
      <p>Pip has one core for the whole journey. Lock each crossing before you take it back. Board the lift to ride it.</p>
      <dl className="cc-manual">
        <div><dt>Walk</dt><dd>Tap a path, use WASD or the arrow keys.</dd></div>
        <div><dt>Use</dt><dd>Tap a nearby machine or press E. Press Q for its second action.</dd></div>
        <div><dt>Map</dt><dd>Press M. Drag to orbit, scroll or pinch to zoom.</dd></div>
        <div><dt>Photo</dt><dd>Press P or choose Photo mode in the pause menu. Use the camera during the ending. Tap to return.</dd></div>
        <div><dt>Pause</dt><dd>Press Esc for settings and checkpoints.</dd></div>
      </dl>
      <p>Three souvenir stamps are tucked away along the route. There’s no time limit.</p>
      <p className="cc-credit">
        Typeface licenses &nbsp;
        <a href={frauncesLicense} target="_blank" rel="noreferrer">Fraunces</a>
        {" · "}
        <a href={dmSansLicense} target="_blank" rel="noreferrer">DM Sans</a>
      </p>
    </Sheet>
  );
}

function Cancellation() {
  return (
    <svg className="cc-seal" viewBox="0 0 162 100" fill="none" stroke="currentColor" aria-hidden="true">
      <defs>
        <path id="cc-arc" d="M15 50a35 35 0 0 1 70 0" />
        <filter id="cc-ink">
          <feTurbulence type="fractalNoise" baseFrequency=".34" numOctaves="3" result="grain" />
          <feColorMatrix in="grain" type="saturate" values="0"/>
          <feComponentTransfer><feFuncA type="linear" slope="3.3" intercept="-1.03" /></feComponentTransfer>
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <g filter="url(#cc-ink)">
        <circle cx="50" cy="50" r="46" strokeWidth="3" /><circle cx="50" cy="50" r="42" />
        <circle cx="50" cy="50" r="30" strokeWidth="2" />
        <path d="M6 40h88M6 60h88M98 34c18-13 37 15 61 0M98 46c18-13 37 15 61 0M98 58c18-13 37 15 61 0M98 70c18-13 37 15 61 0" strokeWidth="2" />
        <g fill="currentColor" stroke="none" textAnchor="middle" fontWeight="900">
          <text fontSize="9" letterSpacing="2"><textPath href="#cc-arc" startOffset="50%">CLOUDLINE</textPath></text>
          <text fontSize="13" x="50" y="55" letterSpacing="1">DELIVERED</text>
          <text fontSize="11" x="50" y="74">★</text>
        </g>
      </g>
    </svg>
  );
}

export function Receipt({ game, best, replay, restart }: {
  game: Game; best: RecordSlip | null; replay: () => void; restart: () => void;
}) {
  return (
    <section className="cc-outer cc-receipt" aria-label="Delivery receipt">
      <div className="cc-letter">
        <Cancellation />
        <small>Air mail &nbsp; / &nbsp; No. 05</small>
        <h2>Delivery complete</h2>
        <p>The mailship found its way home. Thank you, Pip.</p>
        <dl className="cc-stats">
          <div><dt>Time</dt><dd>{formatTime(game.seconds)}</dd></div>
          <div><dt>Steps</dt><dd>{game.steps}</dd></div>
          <div><dt>Stamps</dt><dd>{game.stamps.length} / 3</dd></div>
        </dl>
        <StampBook game={game} />
        {best && <p className="cc-record">Best delivery &nbsp;·&nbsp; {best.stamps}/3 stamps &nbsp;·&nbsp; {formatTime(best.seconds)}</p>}
        <div className="cc-line">
          <button type="button" className="cc-simple" onClick={replay}><Icon name="play" />Replay ending</button>
          <button type="button" className="cc-cta" onClick={restart}>Start again<Icon name="reset" /></button>
        </div>
      </div>
    </section>
  );
}
