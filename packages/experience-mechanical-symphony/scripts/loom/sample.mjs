/** A single shuttle crossing for editing in Blender. Browser evaluates the full repeat. */
import process from "node:process";
import { cardPosition, cards, pose, tie } from "../../src/pieces/loom/motion.ts";
const frames = Array.from({ length: 31 }, (_, i) => {
  const p = pose(10 + i / 60);
  return { ...p, cards: cards.map(offset => cardPosition(p, offset)) };
});
process.stdout.write(JSON.stringify({ frames, cards, tie }));
