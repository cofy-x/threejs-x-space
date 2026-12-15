# Hangar sound

The machines, rain and room reflections are original Web Audio synthesis. All of the sound lives in [the sound module](../src/sound/). It uses no recordings, sample packs, external impulse responses or audio downloads.

## From pose to sound

The [shared cue sheet](../src/state/cues.ts) gives every discrete operation a position in the normalized transformation, a sound and an energy. An optional vent and socket list also drive the visible spray, steam and rotor wash. Keep the cue on the mechanical contact frame when editing a rig.

[The event voices](../src/sound/events.ts) excite several inharmonic plate modes with brief bands of noise. A slide adds a traveling friction band and an end stop. Pistons move a second pressure band above the pump. A gear accelerates through a short train of individual teeth. Foot strikes add a low body resonance and a second rattle as the load settles. Reverse travel exchanges latch and release, reverses motor and pressure sweeps, and softens a foot leaving the floor. A seed derived from each cue fixes its timbre.

[The motor layers](../src/sound/drive.ts) follow the current pose on every playback tick.

| Machine | Character |
| --- | --- |
| VORTEX | Short titanium clicks, two bright drive harmonics and a fast rise through the deployment. |
| TITAN | A low pump under load, a long steel decay, heavy shoe strikes and an extra settling clank. |
| SERAPH | Twin air streams pulse at the blade passage rate of [17 blades](../scripts/seraph_flight.py) per hub. The spool and coast follow [the Blender rotation curves](../scripts/seraph.py), including the delayed starboard rotor. |
| ONYX | Short, damped contacts. The drive unloads around each of the four planted pads during the walk. |

[The room](../src/sound/stage.ts) combines stereo rain, isolated drops, eight early reflections per side and a diffuse tail whose high frequencies decay first. A compressor precedes the user's volume control. Each take owns its room return so a cut also silences its reflections.

## Live playback

[HangarSound](../src/sound/index.ts) creates its audio context on a user gesture through `setEnabled(true)`. Volume is independent and ranges from 0 to 1. Disabling closes the context. Disposing also prevents later reactivation.

Pass the new [sequence](../src/state/sequence.ts) to `sample(sequence, false)` on play, pause, seek, frame step, load, manual reversal, speed change, visibility loss or interruption. This records a baseline and fades the previous take over 10 ms. Pass `true` only for a continuous playback tick, including its final frame. A natural finish releases the bed and lets the final metal ring decay.

[The transport adapter](../src/sound/timeline.ts) excludes the old position and includes the new one in both directions. A reflected loop crosses two ordered intervals. Repeated samples during a reel hold trigger no new events. Frame cadence and device audio latency affect the exact live onset.

## Video capture

[The capture entry point](../src/sound/bounce.ts) runs the same synthesis in an `OfflineAudioContext`. From a browser capture module in `src/`, the complete reel can be generated with the following code.

```ts
import { bounceSound, waveFile } from "./sound/bounce";
import { hold, leadIn, rack } from "./state/sequence";

const shots = rack.map(machine => ({ machine, lead: leadIn, hold }));
const soundtrack = waveFile(await bounceSound(shots, 1, 48000));
```

`waveFile` returns a stereo PCM16 WAV Blob. Each shot accepts normalized `from` and `to`, defaulting to 0 and 1. Use `from: 1, to: 0` for reverse. Optional `seconds` sets the moving span, excluding `lead` and `hold`. Omit it for the authored speed. Include a hold to preserve the decay at a cut. The default volume is 0.65 and the default rate is 48 kHz.

Capture schedules cues at exact shot times and rounds cut positions on the complete sample timeline. Two-input sums fix the order of floating-point additions. Repeat renders matched byte for byte in the same Chromium build. Other browser engines can differ in filter and compressor implementation.

## Verification

Run `pnpm --filter @threejs-x-space/experience-robot test` from the repository root. [The sound tests](../tests/sound.test.mjs) cover all machines, both directions, all five speeds, irregular frame intervals, loop seams, repeated poses and rotor coast.

Chromium playback checks covered the desktop viewer and a 390 × 844 touch viewport. An analyser on the master output measured audio during forward and reverse motion and silence after pause, frame step, seek, machine change and volume zero. Muting closed the audio context. Separate checks exercised the final cue and disposal.

The 54-second full-volume capture contained 2,592,000 stereo frames at 48 kHz, with −19.7 LUFS integrated loudness and a true peak of −1.9 dBTP. The standard and double-speed renders contained no clipped samples.
