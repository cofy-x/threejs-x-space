# Hong Kong — The Last Fare

## Experience brief

Leave a late-night café in a summer downpour in 1998 and take a red cab to Victoria Harbour. Find a quiet place inside a busy city. The street is alive before the first input. Walk under projecting signs or follow the guided route. The sheltering door cuts the sound of rain, and a passing tram reveals the harbour through the swept windshield. Frame the slope with warm shops on wide screens and center the street and taxi in portrait. Keep touch controls clear of the road, support keyboard play, offer reduced motion and opt-in sound, and adapt the render budget on slower devices.

## Taking the ride

From the repository root, install the workspace dependencies and start the portal.

```sh
pnpm install
pnpm --filter @threejs-x-space/portal dev
```

Visit [Hong Kong in development](http://localhost:5173/experiences/hong-kong). For a production check, run `pnpm build` followed by `pnpm --filter @threejs-x-space/portal preview`. Open `/threejs-x-space/experiences/hong-kong` on the preview server. The renderer needs WebGL 2 and `EXT_color_buffer_float`. A hardware-accelerated browser is recommended.

Select **Ambient sound** to enable audio. Select **Start journey** to take the long route from the café through the alley, down to the taxi and on to the harbour. The guide boards automatically. The driver waits at the destination until you choose **Step outside**. Start the guide again on the quay to walk to the railing. For a shorter trip, choose **Start at taxi stop** in Journey settings.

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk and take over from the guide | W A S D, hold Shift to hurry | Left stick |
| Look around, including from the back seat | Drag or use the arrow keys | Drag the scene |
| Start or stop the guide on foot | Space or the play button | Play button |
| Board manually or step outside | E near the open door or at the destination | Tap the action prompt |
| Pause and resume | P | Journey settings or the pause button in the cab |
| Return to the café | R | Reset button |
| Hide or restore the controls | H | Eye button in the lower right corner |

Journey settings include volume, radio, umbrella and reduced motion. Reduced motion defaults to the system preference. Fullscreen appears where supported. The taxi drives itself. The walkable area follows the pavement, the service alley and the promenade. The guide waits for you if you stop it before boarding.

The browser can speak the original short Cantonese lines using a local Cantonese voice. If none is available, only environmental and vehicle sounds play. Sound starts muted. No voice is saved and the scene makes no speech service requests.

## Project guide

- [Creative prompt in English](docs/original-prompt.md) covers all nine stages, the world and the production brief.
- [Rendering, rain, motion and audio](docs/rendering.md) explains the shared clock, HDR pipeline and approximations.
- [Street construction and lettering](docs/streets.md) covers the café, signs, pedestrians and the atlas generator.
- [The red taxi](docs/cab.md) describes the body, interior, driver, windows and wipers.
- [Traffic, tram and harbour](docs/harbour.md) covers the moving city, skyline, ferry and vehicle artwork.
- [Browser review and capture](docs/review.md) records before and after timings, 25 route stills, eight additional close views and reproduction commands.

The [React entry](src/index.tsx) owns the controls. The [runtime](src/runtime.ts) assembles the scene, manages WebGL and disposes resources on navigation. [Input](src/input.ts) feeds the [journey simulation](src/walk.ts). All scene geometry is built in TypeScript. The optimized lettering and rain loop ship with the package. No model editor, external scene asset server or generation step is required to run it.

## Checks and single-file export

Use Node 22.6 or newer for the TypeScript simulation tests. Run these commands from the workspace root. Keep the optional export outside the repository.

```sh
pnpm --filter @threejs-x-space/experience-hong-kong test
pnpm build
pnpm lint
pnpm typecheck
node packages/experience-hong-kong/scripts/standalone.mjs /tmp/Last-Fare.html
```

Open the HTML file directly in a browser. The [export script](scripts/standalone.mjs) bundles the React entry, CSS, Three.js, lettering and audio together with their applicable license notices. The portal uses a separate lightweight [preview image](../../apps/portal/public/hong-kong.webp) and loads the experience on demand.
