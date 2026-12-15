/** Bake a single Geneva cycle of the same strip used by the live renderer. */
import { writeFileSync } from "node:fs";
import { gateHome, locate, transport, wheels } from "../../src/pieces/projector/transport.ts";
import { ribbon } from "../../src/pieces/projector/ribbon.ts";

const [, , destination] = process.argv;
if (!destination) throw new Error("Provide an output prefix for the temporary geometry.");
const rest = transport(0);
const strip = ribbon(gateHome, locate, rest);
const keys = [];
for (let step=0; step<=16; step++) {
  const phase = step/16;
  const pose = transport(phase);
  strip.deform(pose,phase);
  writeFileSync(destination+"."+step, strip.position);
  keys.push(pose.rotations);
}
writeFileSync(destination+".uv",strip.uv);
writeFileSync(destination+".faces",strip.index);
writeFileSync(destination+".json",JSON.stringify({wheels,keys}));
