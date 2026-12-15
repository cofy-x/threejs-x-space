import { rack, type Machine, type Sequence } from "../state/sequence.ts";
import type { Rig } from "./rig";

interface Standby {
  id: Machine;
  controller: AbortController;
  model: Promise<Rig | null>;
}

// Keep at most the next CPU rig ready. Only the machine on screen owns GPU
// batches. An interrupted load can finish decoding after the request was aborted.
export function reelQueue(
  load: (id: Machine, signal: AbortSignal) => Promise<Rig>,
  discard: (rig: Rig) => void,
) {
  let next: Standby | null = null;
  function clear() {
    if (!next) return;
    next.controller.abort();
    void next.model.then((rig) => {
      if (rig) discard(rig);
    });
    next = null;
  }

  return {
    clear,
    cue(sequence: Sequence) {
      const id = sequence.reel === null ? undefined : rack[rack.indexOf(sequence.machine) + 1];
      if (id === next?.id) return;
      clear();
      if (!id) return;
      const controller = new AbortController();
      // A speculative failure must not interrupt the current machine. The
      // normal on-demand request will retry and report a persistent error.
      next = { id, controller, model: load(id, controller.signal).catch(() => null) };
    },
    async take(id: Machine, signal: AbortSignal) {
      if (next?.id === id) {
        const waiting = next;
        next = null;
        const cancel = () => waiting.controller.abort();
        signal.addEventListener("abort", cancel);
        const rig = await waiting.model;
        signal.removeEventListener("abort", cancel);
        if (rig) return rig;
        signal.throwIfAborted();
      }
      clear();
      return load(id, signal);
    },
  };
}
