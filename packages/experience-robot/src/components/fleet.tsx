import type { Director } from "../state/director";
import { machines, rack, type Machine } from "../state/sequence";
import { Icon, IconButton } from "./icon";

function side(id: Machine) {
  return new URL(`../assets/cards/${id}-side.webp`, import.meta.url).href;
}
function upright(id: Machine) {
  return new URL(`../assets/cards/${id}.webp`, import.meta.url).href;
}

interface Props {
  director: Director;
  id: Machine;
}

export function Fleet({ director, id }: Props) {
  return (
    <nav className="h04-fleet" aria-label="Machine selector">
      {rack.map((machine) => {
        const entry = machines[machine];
        return (
          <button
            key={machine}
            type="button"
            className="h04-model"
            title={entry.name + " · " + entry.vehicle}
            aria-label={"Select " + entry.name}
            aria-pressed={id === machine}
            onClick={() => {
              if (id === machine) director.set({ drawer: "Fleet" });
              else director.send({ type: "load", machine });
            }}
          >
            <img src={side(machine)} alt="" draggable="false" />
            <span>{entry.name}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function FleetPanel({ director, id }: Props) {
  return (
    <div className="h04-catalog">
      {rack.map((machine) => {
        const entry = machines[machine];
        return (
          <button
            key={machine}
            type="button"
            aria-pressed={id === machine}
            onClick={() => {
              if (id !== machine) director.send({ type: "load", machine });
              director.set({ drawer: null });
            }}
          >
            <span className="h04-pair">
              <img src={upright(machine)} alt={entry.form} draggable="false" />
              <img src={side(machine)} alt={entry.vehicle} draggable="false" />
            </span>
            <span>
              <strong>{entry.name}</strong>
              <small>
                {entry.code} &ensp; {entry.height} m
              </small>
              <em>{entry.vehicle}</em>
              <em>{entry.form}</em>
            </span>
            <Icon name={machine === id ? "done" : "right"} />
          </button>
        );
      })}
      <p>{machines[id].profile}</p>
    </div>
  );
}

function Wordmark() {
  return (
    <div className="h04-mark">
      <svg width="30" height="20" viewBox="0 0 36 20" fill="currentColor" aria-hidden="true">
        <path d="M0 1h6.3L16.8 12v7L0 1Zm36 0h-6.3L19.2 12v7L36 1Z" />
        <path fill="var(--flame)" d="M13 1h10l-5 5.5Z" />
      </svg>
      <b>Aster</b>
      <i />
      <span>Hangar 04</span>
    </div>
  );
}

export function Arrival({ id }: { id: Machine }) {
  const entry = machines[id];
  const portrait = new URL(`../assets/portraits/${id}.webp`, import.meta.url).href;
  return (
    <div className="h04-arrival" role="status" aria-label={`Preparing ${entry.name}`}>
      <img
        key={id}
        src={portrait}
        alt=""
        fetchPriority="high"
        draggable="false"
        onError={(event) => {
          event.currentTarget.hidden = true;
        }}
      />
      <div className="h04-brand">
        <Wordmark />
      </div>
      <div className="h04-arrival-copy">
        <div className="h04-caption">
          <b>{entry.code}</b>
          <i />
          {entry.vehicle}
        </div>
        <strong>{entry.name}</strong>
        <span>Preparing hangar</span>
      </div>
    </div>
  );
}

export function Designation({ director, id }: Props) {
  const entry = machines[id];
  return (
    <header className="h04-brand">
      <Wordmark />
      <div className="h04-name">
        <h1>{entry.name}</h1>
        <IconButton
          icon="info"
          label="Machine profiles"
          aria-expanded={director.current.drawer === "Fleet"}
          onClick={() => director.set({ drawer: director.current.drawer === "Fleet" ? null : "Fleet" })}
        />
      </div>
      <div className="h04-caption">
        <b>{entry.code}</b>
        <i />
        {entry.vehicle}
      </div>
    </header>
  );
}
