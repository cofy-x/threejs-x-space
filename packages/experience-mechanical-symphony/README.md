# OPUS — Mechanical Symphony

*From the breath of a turbine to the wings of a hummingbird.*

## Exhibition brief

Six machines turn a single gesture into six kinds of motion. Drag the crank, or take hold of a moving part, to feel how a small change travels through the mechanism. The first image is a sweep of titanium in a dawn hangar. At rest each object should stand up to close inspection. In motion, the visitor can follow power through a cut or separated assembly, then hear the six voices in concert.

On a wide screen, the entry typography occupies the shadow beside the fan. During a study the machine takes the full frame between a small header and a handwheel. Portrait screens get a closer, vertically composed opening and a thumb-operated transport below the object. Keep the moving image independent of sound, preserve a still view with reduced motion, and stream one study at a time with bounded look-ahead for the concert.

## Visit

From the repository root, run `pnpm install` and `pnpm --filter @threejs-x-space/portal dev`. Open `/experiences/mechanical-symphony` on the Vite server. The production build adds `/threejs-x-space/` before `experiences`. The collection still lists this work as 01. Both `/experiences/turbofan` and `/experiences/turbofan.html` resolve to the first study.

Use the strip, arrow keys, wheel or a sideways swipe to browse in the prologue. **Chapters** opens a photographic index with a separate entrance to the finale. Each of the following query strings can be appended directly to the exhibition address.

| Study | Direct entry | A detail worth trying |
| --- | --- | --- |
| [I · Breath](docs/turbofan.md) | `?piece=turbofan` | Enable both air paths. Follow the compressor, then isolate one blade. |
| [II · Pulse](docs/v12.md) | `?piece=v12` | Open the block, select one cylinder and turn through all four strokes. |
| [III · Time](docs/tourbillon.md) | `?piece=tourbillon` | Wind the crown. Compare the balance, open escapement and case back at slow speed. |
| [IV · Light](docs/projector.md) | `?piece=projector` | Advance one frame at the gate. Switch prints, then rack focus at the screen. |
| [V · Weave](docs/loom.md) | `?piece=loom` | Change one hole in a repeating card and inspect the interlacing. Save the fabric as a PNG. |
| [VI · Life](docs/hummingbird.md) | `?piece=hummingbird` | Wind the key, move a pin, inspect the comb and watch the bill meet the flower. |
| [VII · Finale](docs/performance.md) | `?piece=finale` | Enable sound, change tempo, solo the shuttle and take the camera away from the conductor. |

### Single-file edition

To carry the interactive work to a computer without a server, run the following command from this package after installing the workspace dependencies. Choose a new file outside the checkout.

```sh
node scripts/standalone.mjs "$HOME/OPUS.html"
```

Open the resulting file in a WebGL 2 browser. The entire exhibition travels inside it, including the sound synthesis, fonts and licensing information. The file opens on the prologue. Append `#/?piece=finale` to the local file URL to start at the concert. The [single-file build](scripts/standalone.mjs) uses the same player as the Portal, with hash navigation and a local asset reader. It keeps compressed model bytes in the document until each study is requested. The Portal continues to stream its assets separately.

## At the handwheel

Drag the graduated ring around the play button. Hold Shift while turning for a tenth of the displacement. The dot on the rim reads the local crank angle. The timeline below the step controls moves through the current cycle. Reverse motion samples the mechanism at an earlier time. It never unwinds cloth, reverses combustion or winds a spring.

- **Mechanism** reveals Run, Hand crank, Explode, Section, Follow and Macro. Drag a driven part to turn the assembly. The watch crown and music-box key charge their springs. Isolation works independently of the amount of separation. Follow advances along the drive path until a part is held.
- **Camera** opens Photo mode. Orbit by dragging, pan with Shift and drag or two fingers, and zoom with the wheel or a pinch. Tap a surface in Macro or Photo to focus. The finder marks the centered composition of the exported image. Save a 3840 × 2160 or 2160 × 3840 PNG without the interface. Hide the controls and tap to recover them.
- **Sound** is opt-in. A user gesture starts the Web Audio context. Settings includes the sound mixer, the motion preference, lens effects, playback quality, a replay command, keyboard help and local license notices.
- **Finale** runs for two minutes at the default 120 bpm. Orbiting takes control of the current machine while the score advances. Resume camera returns to the current cut. Each voice follows its own entrance and rests, including while soloed.

| Key | Action |
| --- | --- |
| Enter in the prologue, 1–6 | Enter the current or numbered study |
| Left / Right | Browse, or turn a focused handwheel by one small step |
| Space, comma, period | Play or pause, step backward, step forward |
| I, M, P, H, F | Chapters, mute, photography, hide controls, full screen |
| Home, Escape | Restore full view, close or return |
| Arrows inside a pattern, Space | Move across holes or pins, toggle the focused one |

The reduced motion preference starts the experience still, skips openings, avoids automatic tracing, and removes interface transitions. Playback remains available on request. Speed settings describe the exhibition model. They are unsuitable for engineering calculations.

## How it is made

- [Original commission in English](docs/original-prompt.md) and [reconstruction prompt](docs/reproduction-prompt.md)
- [Visual and mechanical references](docs/references.md), [asset provenance and licenses](ASSETS.md) and [Blender authoring guide](docs/blender/README.md), [procedural rebuild](docs/blender/README.md#construct-and-compare-all-six-models) and [55 editable camera scenes](docs/blender/README.md#rebuild-the-camera-scenes)
- [Direction, kinetics and audio](docs/performance.md), [six uninterrupted openings](docs/performance.md#film-all-six-openings), [fixed cameras and assembly studies](docs/performance.md#the-working-parts), [solo WAVs, score data and the cylinder MIDI](docs/performance.md#listen-to-individual-voices) and [measured browser results and limitations](docs/verification.md)
- [Earlier turbofan recipe](docs/legacy-turbofan.md), [reference airfoil](src/airfoil-geometry.ts) and [isolated Blender blade study](scripts/build-blade-study.py)

The [package entry](src/index.tsx) mounts one React Three Fiber canvas. [Player](src/player.ts) coordinates chapter state, controls and the clock. The [stage](src/stage/projection.ts) loads each [study](src/contract.ts) on demand, handles inspection, draws in linear color and develops the final image. Each chapter owns its Blender recipe in `scripts/<piece>`, its runtime in `src/pieces/<piece>` and its deployed resources in `src/assets/<piece>`. The browser needs WebGL 2. It needs no Blender installation, film download service or third-party asset host.

## Checks

From the repository root run the following commands. The Blender check uses a disposable process.

```sh
pnpm build
pnpm lint
pnpm typecheck
pnpm --filter @threejs-x-space/experience-mechanical-symphony test
pnpm --filter @threejs-x-space/experience-mechanical-symphony check:geometry
blender -b --factory-startup --python-exit-code 1 -P packages/experience-mechanical-symphony/scripts/check-blade-study.py
```

For the repeatable browser review, raw measurements, image capture and score recording, see the [verification procedure](docs/verification.md) and [performance notes](docs/performance.md). Write captures and comparison exports to an external scratch directory.
