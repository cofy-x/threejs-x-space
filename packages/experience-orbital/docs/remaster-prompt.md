# ORBITAL — The Grand Tour

*English translation of the original remaster request*

Please give experiment 02, Orbital Playground, in the current `threejs-x-space` project a comprehensive visual remaster, an interaction upgrade and a redesign of the game experience.

The [current live experience](https://cofy-x.github.io/threejs-x-space/experiences/orbital) lives in `packages/experience-orbital` in the project. The suggested title for the remaster is **ORBITAL — The Grand Tour**. The Chinese concept translates as *A Voyage into Deep Space*.

Use Three.js, React Three Fiber, Blender, custom GLSL shaders, HDR rendering, physically based materials and high-quality real-time graphics to create a 3D space exploration experience in the browser. Give it the photographic quality of a cinematic deep-space film, magnificent cosmic environments, convincing spacecraft construction, real-time gravitational trajectory calculations and rich interaction.

You may substantially rework the rendering architecture, models, scenes, cameras, materials, UI and interaction design. Preserve the existing, verified core gravity simulation, trajectory prediction, flyby scoring and mission recovery mechanisms.

Actually complete the implementation and assets, run the experience in a browser, assess the visuals, fix problems, test the result and deliver it. Strictly observe the scope, completion conditions and closing protocol at the end of this request.

## 1. Core art direction

I want the visual quality of a first-rate space documentary, scientific visualization, deep-space photography and cinematic cosmic effects.

Study the following in particular.

- Real space photography published by NASA, ESA and JPL
- Earth's curvature and atmosphere photographed from crewed spacecraft
- Images from close planetary flybys by deep-space probes
- High-quality planetarium dome films
- The industrial design of real aerospace vehicles
- Lighting, shadow and exposure at cosmic scales
- Vast differences in scale and the visual sense of isolation in space

The mood should be peaceful, majestic, mysterious and solitary, full of curiosity about exploring unknown worlds. Make players feel that a tiny human-made probe is crossing a realm of celestial bodies vastly larger than itself.

Avoid the look of an ordinary classroom solar system model. Avoid similar-sized spheres floating against a star field, cheap purple neon nebulae, dense particles and excessive bloom.

I want users to be able to turn off the entire UI and take a frame from any major shot that stands on its own as high-quality space photography.

## 2. Core mission and gameplay

Keep the core mission of Orbital Playground. Players control a deep-space probe called ASTRA-02. They set the launch direction and initial speed and let gravity from several bodies bend the trajectory.

A complete guided voyage visits the following destinations in order.

1. **Pelagos** is an azure ocean planet.
2. **Nyx** is a red rocky planet with enormous impact craters and mountain canyons.
3. **Helios** is a star with a blazing surface and spectacular prominences.

Give each target its own art direction, lighting, flyby sequence and reasons to explore it. Offer two primary ways to play.

### Guided Expedition

Start the complete, previously verified voyage with a clear primary button. Keep the existing guided trajectory that successfully completes all three flybys.

Add cinematic camera choreography, slow motion at flybys, key event cues and a photographic mission record. Adjust playback speed so the whole film takes about 45 to 75 seconds to watch while preserving the original simulation time, orbital calculations and scoring results.

Let users skip, pause or resume the guided sequence and take over the camera.

### Free Flight

Let players drag the probe directly to design their own launch direction and speed. Show how gravity affects the forecast in real time. Start the actual simulation immediately on release.

Allow experimentation with routes, flyby orders and launch strategies. Retain collisions, escape, successful flybys, consecutive flybys, retry and full reset. Never force players to watch an introduction before playing.

## 3. Redesign space and the sense of scale

One of the main problems with the current version is that the bodies and the probe look like miniature models arranged together. Rethink the visual scale, camera distances, composition and depth.

Preserve the verified logical coordinates and flight physics. You may decouple presentation from physics using independent camera strategies, render coordinate transformations, display scales and layered rendering to convey extreme differences in size.

Keep every change of visual scale consistent with the trajectory preview, flight position, picking and collision presentation. The probe must never appear to have entered a planet while the physics model still considers it safe.

Create three clear planes of depth.

### Foreground

- Precision spacecraft structures
- Solar panels and metallic casing
- Scientific instruments
- Restrained thruster glow
- A few nearby passing space rocks

### Middle distance

- Immense planetary silhouettes
- Day-night boundaries
- Atmospheric arcs of light
- A moon
- Rocky fragments and an asteroid belt
- Flight paths with three-dimensional depth

### Background

- Stars with varied brightness, color and spatial distribution
- Extremely subtle galactic dust with convincing layers
- Faint outlines of distant galaxies
- Deep, dark space
- Faint scattered light associated with the primary light source

Avoid an evenly lit blue-purple universe. Large areas of deep black are essential to the sense of solitude and distance and the silhouettes of enormous bodies.

Give the sky a rich tonal range with a natural distribution of bright and faint stars. Avoid visibly tiled star maps, evenly scattered dots and decorative colored particles.

As the camera approaches intense sunlight, exposure changes should naturally dim the stars. In planetary shadow, distant stars should gradually become visible again as the camera adapts.

## 4. Pelagos — The Ocean World

Make Pelagos, the first planet, the most visually compelling ocean world in the experience. Give it vast deep-blue oceans, complex continents, coastlines, snowy mountains, deserts, polar ice and immense white cyclonic cloud systems.

Make full use of the existing NASA Blue Marble, cloud and night-light textures. Where needed, acquire higher-resolution real reference data and textures from reliable sources that permit redistribution in this project.

Use a layered planetary rendering system.

### Layer 1 — Surface

- Distinct material responses for land, desert, snow, ice and water
- Subtle color and terrain variations along coastlines and across continents
- Realistic specular reflections of the sun on water, or sun glint
- Spatial variation in surface normals and roughness
- Distinctive reflectance for polar ice caps compared with ordinary land
- Night lights visible mainly on the unlit side

### Layer 2 — Clouds

- Three-dimensional clouds separate from the surface
- Large cloud masses with a sense of varying thickness and altitude
- Recognizable tropical cyclones and weather systems
- Fine cirrus, stratus and cloud bands
- Slow, independent cloud movement
- Shadows cast onto the surface in the correct direction
- A sense of thickness and light transmission near the horizon

You may use multiple cloud shells, procedural noise, precomputed data, local volumetric sampling or other techniques suited to real-time rendering in a browser.

### Layer 3 — Atmospheric scattering

Pay special attention to a realistically layered atmosphere. Study Rayleigh scattering, Mie scattering and precomputed atmospheric scattering techniques.

Show the following effects.

- An extremely thin blue atmospheric arc as seen from space
- A crisp blue Earth-like limb
- Gold to orange-red transitions at sunrise and sunset
- Multiple layers of optical change near the terminator
- Soft transmission where sunlight grazes the atmosphere
- A faint atmospheric silhouette on the unlit side

Avoid a thick, evenly glowing blue outline around the planet.

### Layer 4 — Aurora and night phenomena

Add very subtle animated auroras at appropriate high latitudes on the night side. Give them three-dimensional curtains, slowly shifting bands and delicate green or cyan brightness gradients. At night, clouds should visibly obscure city lights on the continents.

### Signature flyby shot

The probe enters the shadow of Pelagos. The surroundings briefly darken and distant stars gradually appear. The camera moves slowly behind and to one side of the probe as the great curve of the planet fills the frame.

Then the star gradually emerges over the limb. A shaft of gold first lights the atmosphere, then sweeps across the clouds, the sea, the probe's gold insulation and its solar panels.

This is one of the most important signature shots in the whole experience. If the existing physical trajectory cannot produce a full sunrise from occultation, achieve this composition in an independent planetary observation view or the mission replay camera. Never secretly alter the core flight path for the sake of the sequence.

## 5. Nyx — The Rust World

Nyx, the second planet, is a more desolate, silent rocky world with spectacular terrain. Study real photographs of Mars, the Moon and rocky bodies in deep space.

Build a palette of reddish brown, rust, dark ocher and pale sand with patches of gray-black rock.

Focus on these features.

- Vast impact craters
- Canyons and mountain ranges
- Ancient, dry riverbeds
- Volcanoes and rocky plateaus
- Weathered landforms
- Rock and surface roughness at multiple scales
- Faint dust and a thin atmosphere
- Orange-red transmitted light near the horizon
- Fine mountain shadows along the terminator

Use height maps, normal maps and terrain details grounded in actual topography wherever possible. Do not simply use the color texture as the only height map.

For close views, you may use local subdivision, terrain levels of detail, parallax mapping or separate regional terrain rendering. Preserve the full planetary silhouette at a distance and believable surface relief up close.

### Signature flyby shot

The probe races toward Nyx as the planet gradually fills the view. The camera looks along a tangent close to the horizon. Enormous craters and canyons sweep by below, with golden sunlight drawing out long, slender mountain shadows. The solar panels and antenna form clear silhouettes in the foreground.

As gravity gradually turns the probe, the horizon slides from the bottom of the frame to the side. Finally, the probe reenters deep space.

This chapter should convey desolation, speed, danger and immense scale.

## 6. Helios — The Living Star

Helios, the third body, is the final destination and the visual climax of the journey. Completely upgrade the existing stellar shader.

The goal is a star with continuously changing surface activity, complex magnetic structures and a sense of immense energy. Study actual solar observations from NASA's Solar Dynamics Observatory.

Focus on the following.

- Solar granulation at multiple scales
- A slowly evolving photosphere
- Sunspots with layered structure
- Bright active regions
- Luminous structures at the edge
- Solar limb darkening
- A chromosphere with spatial thickness
- A corona extending beyond the star
- Local prominences and magnetic loops
- Enormous arches of plasma
- HDR emission and adaptive exposure

You may use multiscale noise, procedural flow fields, three-dimensional curves, volumetric ray marching, precomputed animation data and custom GLSL shaders.

Avoid applying simple orange noise to a sphere. Clearly differentiate the scale, motion speeds and depth of the various structures. Prominences should have realistic arcs and continuously flowing filaments. Avoid random particles of flame spraying outward.

Control brightness carefully. Even as the brightest object in the scene, the star should show photospheric and sunspot detail under suitable exposure. Clearly distinguish visible-light rendering from an artistic interpretation of solar observations.

### Signature flyby shot

The camera sits behind the probe with the enormous star filling the distant view. As the probe approaches, the prominences at the edge come into focus and brightness increases.

In a specially composed side view, show the dark silhouette of the probe skimming the star's bright edge. The metal edges of the spacecraft catch extremely bright warm highlights. Huge arches of plasma flow slowly in the background.

Finally the camera pulls away to reveal the immense difference in scale between the star and the probe. Make this the most breathtaking shot in the experience.

## 7. Remaster the ASTRA-02 deep-space probe

Blender is already installed on this machine. Make full use of the Blender CLI, Python scripts and any available Blender MCP tools to inspect and upgrade the existing ASTRA-02 model.

The existing files are `docs/blender/astra-probe.blend`, `scripts/build-spacecraft.py` and `src/assets/astra-probe.glb`.

You may substantially rework the geometry, materials, textures and animation hierarchy. Study real deep-space probes, artificial satellites, planetary exploration missions and spacecraft manufacturing.

Design an original, distinctive deep-space probe. Focus on these elements.

- A central instrument bay with a physically plausible structure
- Layered aluminum alloy and ceramic composite construction
- Gold multilayer insulation (MLI)
- Wrinkles, joins, seams and surface sheen on the insulation
- Finely detailed deep-blue photovoltaic arrays
- Individually discernible cells, conductive grid lines and supporting frames
- A high-gain communications antenna with realistic curvature
- An antenna feed and fine supporting struts
- A separate optical camera and sensors
- Radiators and thermal control equipment
- Small attitude control nozzles
- Precisely constructed ion propulsion
- Cable harnesses, connectors, bolts and mounting clips
- Antennas, scientific instruments and maintenance markings
- Original ASTRA-02 identification and mission insignia

Avoid overly smooth, uniform white plastic. Give the probe a genuine aerospace industrial finish. Study gold foil reflections at different angles of incidence, the intricate structure of deep-blue solar panels, metallic edge highlights and how the instruments occlude one another.

Add animations grounded in the actual mechanisms.

- Solar panels deploy and fold
- Solar arrays slowly adjust their orientation
- The communications antenna redirects
- The optical camera turns toward its target
- Science instruments activate as the probe enters a flyby region
- The ion thruster briefly fires and shuts down
- Data transmission follows mission completion

Keep the thruster effects consistent with the flight model. Free flight relies mainly on initial velocity and gravity. Avoid sustained large flames that would imply continuous acceleration absent from the model. Reduce or turn off the main thruster glow during coasting.

### Independent spacecraft observation

Let users pause their mission and inspect the probe under realistic space lighting.

- Rotate freely through 360 degrees
- Zoom in for macro inspection
- Click the solar panels, antenna, camera and thruster
- Demonstrate solar array deployment independently
- Adjust the direction of sunlight
- Hide the interface to photograph the probe
- Resume the current mission

Entering and leaving inspection must preserve the actual flight state, score and mission progress.

## 8. HDR lighting and realistic space photography

Build a unified linear HDR rendering pipeline. Draw on techniques already verified in the project to redesign lighting for outer space.

Focus on these effects.

- The star as the main directional light source
- Consistent illumination directions on the craft and celestial bodies
- Colored light reflected onto the probe from planetary surfaces, or planetshine
- Occlusion and eclipse shadows from planets and moons
- Self-shadowing across detailed spacecraft structures
- High-quality reflections on metal and glass
- Planetary atmospheric transmission
- Automatic exposure under intense light
- Smooth brightness adaptation between backlighting and direct illumination
- Restrained HDR bloom
- Moderate lens flare and diffraction
- Slight lens distortion and film grain
- High-quality antialiasing

Respect the characteristics of light in real space. Avoid widespread terrestrial volumetric fog and ordinary shafts of light through air in near-vacuum.

Rim light, scattering and soft halos must have identifiable sources such as an atmosphere, the stellar corona, thin dust, lens optics or local reflection.

When a planet obscures the star, attenuate lens flare and direct lighting appropriately. A fully occulted star must never produce flare shining through a planet. Avoid excessive ambient light that illuminates every surface of the probe equally. Preserve photographic dynamic range and detail in the shadows.

## 9. Gravity simulation and trajectory visualization

The existing gravity simulation and automated verification are important assets. Preserve the fixed-step core integrator and the shared computation model for forecasts and actual flights.

See `src/space-config.ts` and `scripts/verify-flight.ts`. The verified baseline is as follows.

- Simulation step of 1/120 second
- Prediction horizon of 16 seconds
- Default guided expedition lasting about 9.625 simulated seconds
- Default order of Pelagos → Nyx → Helios
- Complete mission score of 8,400
- Minimum guided collision safety margin of approximately 0.244 simulation units

Do not change these underlying rules or verification results unless you identify a clear defect.

Substantially improve orbital interaction. Show the following while the player holds and pulls back the probe.

- Launch direction
- Initial speed
- Predicted trajectory
- Point of closest approach to a body
- Expected flyby targets
- Predicted collision point
- Possible direction of escape

Render the path as a smooth, antialiased continuous curve with convincing spatial depth. Avoid a main trail built from large numbers of visibly separate small spheres.

When the path passes behind a body, use appropriate depth occlusion or clearly indicate the hidden portion with dashes.

Use simple colors and line styles to distinguish safe paths, valid flybys, collision risks, escape risks and paths already flown.

Communicate predicted flybys and the ultimate outcome correctly. A trajectory can earn a flyby and then escape. The interface should communicate both. Never let aesthetic adjustments move the displayed path away from the simulated orbit.

### Gravity Lens

Add a switchable visualization that lets users observe how gravity affects speed and direction. Possible techniques include the following.

- Local gravity direction arrows
- A gravity field formed from three-dimensional curves
- A clearly labeled illustrative gravitational potential grid
- The probe's velocity vector
- The net acceleration vector
- Predictions with and without gravity
- Closest approaches and flyby zones

Keep complex teaching aids off by default. Show them only after users explicitly enable the observation mode. Clearly explain that these visual aids are schematic.

Keep it clear that the model uses fixed bodies, simplified gravity and game scoring. Avoid describing it as a precise orbital calculator for the real solar system. Do not misrepresent deflection by stationary gravity sources as the net speed gain of a gravity assist from a real moving planet.

## 10. Camera system

Redesign the existing Overview and Chase Probe cameras. In the current version the probe and a planet can overlap in a visually implausible way, and the subject can be obscured in mobile tracking shots.

Provide four complete camera modes.

### 01 — System Map

Show the entire planetary system. Support free rotation, panning, zoom and restoration of the initial composition.

Make the spatial relationships between the probe and all three targets clear. Keep trajectories, targets and interactive areas legible. Calculate framing independently for different aspect ratios. Avoid simply shrinking the whole universe on mobile.

### 02 — Chase

Follow the probe in flight. Place the camera behind and slightly to the side of the spacecraft, with a reasonable shoulder offset and room to see ahead.

Use the velocity direction, trajectory curvature and a stable rotational frame of reference to track smoothly. Avoid sudden flips, 180-degree turns or severe shaking when the probe turns at high speed. Check for camera collisions with planets, occlusion of the subject and near-plane clipping.

The probe can sit in the lower third of the frame, leaving ample room for the bodies ahead.

### 03 — Cinematic

Choreograph distinct cinematic shots for each of the three targets. Drive shot changes from actual simulation events, distance and flight progress.

- Reveal the probe in close-up
- Skim a planetary horizon
- Silhouette backlit solar panels
- Watch a sunrise over a planet's limb
- Frame a distant telephoto shot
- Fly by at close range and high speed
- Silhouette the probe against the stellar limb
- Look back at the final trajectory

Allow users to return to a manual camera at any time.

### 04 — Observatory

Provide independent inspection of the celestial bodies and the spacecraft. Let users click a target and move smoothly to a suitable observation point.

Offer planetary rotation, day and night views, cloud observation, surface close-ups, stellar activity and probe inspection. Pause the original mission and restore it precisely on exit.

## 11. Deep-space photography

Create a genuinely useful Photo Mode. Let users enter it during flight, replay or observation. Pause the simulation and hide unnecessary interface elements on entry.

Provide these controls and capabilities.

- Free camera
- Orbit around a target
- Focal length adjustment
- Camera roll
- Exposure compensation
- Bloom intensity
- Lens flare toggle
- Star visibility
- Trajectory and annotation toggles
- Composition guides
- 4K PNG export

An important goal of Photo Mode is to let users make their own space art.

Respect each device's maximum texture size and graphics memory limits during export. Restore the original render resolution, camera and flight state afterward.

## 12. Mission photography archive and replay

This is the most distinctive addition in the remaster. Every successful flyby of Pelagos, Nyx or Helios should produce a scientific observation with actual mission data.

At each flyby, record the true simulated position, velocity, probe attitude, mission time, target and necessary camera information. Use these recorded states to render an independently composed flyby photograph from the Three.js scene.

The three photographs should depict the following subjects.

- Pelagos and its ocean, atmosphere and terminator
- The red rocky terrain and immense canyons of Nyx
- The blazing surface of Helios with the probe in silhouette

Do not substitute prebuilt promotional stills unrelated to the mission for real flyby records.

If a player completes the mission across several attempts, correctly retain the observation photographs earned on each attempt. Never connect separate flights to invent a continuous route that was never flown.

### Mission Replay

Save the complete trajectory and key events. Provide an interactive mission replay with the following features.

- Replay the flight
- Pause
- Scrub the timeline
- Slow playback
- Fast playback
- Jump directly to a particular flyby
- Switch cameras
- Open Photo Mode during replay

Use recorded flight data or data that can be reproduced deterministically. Replay must never change the official score or mission progress.

### Mission Archive

Once all three objectives are complete, enter a collectible deep-space mission archive page. Include the following.

- The probe name ASTRA-02
- The three completed bodies
- The actual order of the flybys
- Three mission observation photographs
- Flight time
- Flyby scores
- Closest approach distances
- The full flight path or separate tracks for each attempt
- Replay Mission
- Fly Again
- Download Mission Report

Give the archive the visual character of a fine scientific expedition handbook, a space mission photography book and a souvenir postcard.

You may combine the three photographs, mission data and trajectories into a high-resolution commemorative PNG poster. Users should be able to take home a genuine keepsake from their own voyage.

## 13. A clear ending

The current experience communicates the end of a mission primarily through status text and a score after three flybys. Design a complete, unmistakable and emotionally memorable ending for this remaster.

When the player completes a flyby of the third distinct body, follow this sequence.

1. Immediately mark the mission complete and freeze its official score.
2. Save the flyby records and a mission snapshot.
3. Have the probe adjust its attitude and the communications antenna turn slowly.
4. Use restrained lighting and signal feedback to convey the transmission of the final observations.
5. Pull the camera slowly away from the probe, revealing the star behind it and the vast space it has traversed.
6. Gradually reveal the actual flight paths and the three recorded bodies.
7. Fade in the three observation photographs earned on the journey.
8. Display the final words.

   > Three worlds.<br>
   > One small traveller.<br>
   > A signal sent home.

9. Enter a stable Mission Archive completion page.

The ending should last approximately 8 to 15 seconds and be skippable. Trigger it only once. Never repeat scoring, duplicate mission records or loop indefinitely.

The ending belongs to the presentation layer. It must leave the completed official flight state unchanged. Stop unnecessary high-cost dynamic calculations once the completion page opens.

Give players clear choices to fly again, view the replay, download their mission archive or return to the Portal.

Collisions and escapes also need clear failure feedback and recovery actions. Never leave players stranded in deep space without controls.

## 14. Redesign the UI and interactions

Redesign the current layout, which resembles a showcase webpage with information panels. Aim for immersive space exploration. Retain appropriate scientific observation information while giving most of the visual space to the universe.

Suggested design elements include the following.

- A nearly black deep-space background
- Warm ivory lettering
- Restrained amber-gold accents for actions
- Cool blue trajectories
- Clear, precise numerical typography
- Very few translucent backgrounds
- Simple space mission icons

Avoid conventional SaaS dashboards, excessive glass cards, large headings obscuring celestial bodies, irrelevant technical data and cyberpunk decoration.

Compose the entire opening view so the probe, the main planet and a clear departure action are visible. Keep these functions easy to discover.

- Launch
- Aim manually
- Camera
- Pause
- Reset
- Sound
- Fullscreen
- Photo Mode

Collapse large introductory passages during flight. Mission progress can be condensed into three compact symbols for the celestial bodies. Keep speed, time and score as concise readouts.

Automatically fade unnecessary UI after inactivity. Prioritize unobstructed views of the probe, planetary horizon, direction of flight and photographic subject.

### Mobile

Design a separate camera composition and control layout for portrait phones. On narrow screens such as 390 × 844, ensure the following.

- The probe is large enough to see clearly.
- The UI keeps the solar panels, main body and thruster visible.
- Planets do not hide the probe in normal tracking shots.
- Primary buttons are within one-handed reach.
- Dragging the probe and rotating the camera are clearly distinct.
- Pinch zooming never accidentally triggers a launch.
- Scrolling the page and manipulating the 3D scene do not seriously interfere.
- There is no horizontal overflow or clipping of important content.

Update the preview image for experiment 02 on the Portal home page. Use a high-quality frame rendered in a real browser from the final experience. Avoid loading the entire universe scene on the Portal home page.

## 15. Sound and emotional design

You may use original procedural audio and legally redistributable audio assets. Create a quiet soundscape with a sense of space.

- Subtle mission control cues
- The operation of equipment inside the probe
- Low-frequency changes at launch
- Scientific instrument cues on entering a flyby region
- Communications link and data return sounds
- Original ambient music that gradually builds as the probe approaches the star
- A short melody on final mission completion

Respect the logic of a real space environment. Avoid loud external mechanical sounds traveling through vacuum as if through air on Earth.

Use sound conducted through the interior, scientific data sonification or nonliteral scoring to convey emotion while keeping a consistent artistic approach.

Music and sound must require active opt-in. Support global mute and ensure every mission can be completed in silence.

## 16. Development process and division of work

Read these files first.

- `AGENTS.md`
- `.x/README.md`
- `.x/design.md`
- `.x/assets.md`
- `packages/experience-orbital/README.md`
- `packages/experience-orbital/ASSET_CREDITS.md`
- `packages/experience-orbital/docs/rebuild-prompt.md`
- `packages/experience-orbital/docs/spacecraft-prompt.md`
- `packages/experience-orbital/docs/blender/README.md`

Check the current branch and working tree. Preserve other uncommitted changes.

Before making changes, start the original experience, interact with it and take screenshots on desktop and mobile. Capture at least these original states.

- Opening view
- Manual aiming
- Guided launch
- Planetary flyby
- Tracking view
- Mission completion

Proactively obtain the necessary real reference images. Use visual understanding tools to study planetary photography, solar activity, spacecraft materials, space photography composition and exposure relationships.

Use resources from NASA, ESA, JPL and other reliable sources that permit the intended uses. Verify licenses and attribution requirements for all new third-party resources.

Before developing features at scale, prioritize a cover-quality composition showing Pelagos, the probe and backlighting from the star. Use this shot to set the project's standards for color, exposure, model detail, lighting and postprocessing.

If the execution environment supports subagents, divide the following work sensibly in parallel.

1. Pelagos, its ocean, atmospheric scattering, clouds and night lights
2. Helios, its stellar surface, corona and prominences, plus the terrain of Nyx
3. Blender probe model, materials, mechanical animation and asset export
4. Trajectory preview, gravity visualization and regression tests for the flight simulation
5. Cameras, flyby sequences, mission replay, observation photos and ending
6. UI, responsive layout, sound and Portal integration

Work in batches according to the number of parallel slots available.

The primary agent is responsible for consistent art direction, interfaces, model scale, rendering architecture, final integration and acceptance. Never treat a subagent's completion statement as final acceptance. The primary agent must personally verify the integrated experience in operation.

## 17. Performance and engineering quality

Retain the following engineering constraints.

- Keep experiment number 02.
- Keep the `/experiences/orbital` route.
- Keep `packages/experience-orbital` as the owning package.
- Preserve the other experiments.
- Support the `/threejs-x-space/` GitHub Pages base path.
- Use English for code, public documentation, comments and interface copy.
- Keep primary runtime assets local.
- Ensure new assets may legally be distributed publicly.
- Preserve the editable Blender source, generator scripts and optimized GLB.
- Update model authoring documentation, the README and `ASSET_CREDITS.md`.
- Save a faithful English translation of this original remaster request in `docs/remaster-prompt.md`.
- Do not commit build outputs, dependency directories, temporary screenshots, caches or large unoptimized assets.

Use appropriate real-time optimizations, including the following.

- Adaptive pixel ratio
- Planetary material quality levels
- Sensible texture resolutions
- On-demand loading of high-quality resources
- GPU instancing
- Shader optimization
- Dynamic postprocessing quality
- Reuse of trajectory data
- Resource lifecycle management
- Offscreen rendering optimizations
- Recovery from WebGL context loss

Target smooth desktop performance. Mobile may reduce expensive volumetric effects, texture resolution and postprocessing quality while retaining the core gameplay and primary visual effects.

Do not claim real-time performance using invented frame rates, fixed recording frame rates or static scenes alone. Clearly record the browser, WebGL rendering environment, resolution and actual performance results.

## 18. Mandatory tests and acceptance

Once all development is complete, run these commands.

```sh
pnpm --filter @threejs-x-space/experience-orbital verify:flight
pnpm build
pnpm lint
pnpm typecheck
```

Retain the important assertions from the original flight verification script. Never remove or skip them or weaken correctness requirements to pass checks.

Add the automated tests needed to cover replay, mission completion, photographic records and state transitions.

### A. Flight rules

- The default guided expedition succeeds.
- The default flyby order is Pelagos → Nyx → Helios.
- The complete mission earns 8,400 points.
- Simulation time is approximately 9.625 seconds.
- The smallest collision safety margin exceeds 0.2 simulation units.
- All five original prediction-versus-flight fixtures pass.
- Grouping fixed steps at 24, 30, 60, 120 and 144 FPS produces identical results.
- Pause freezes position, velocity, time, score and flyby progress.
- Resuming produces the same final outcome as an uninterrupted flight.
- Retry preserves earned mission progress and score.
- Reset completely clears the current mission.
- Completion never awards points again.
- Replay leaves the official mission state intact.
- Photo Mode preserves the flight result.

### B. Browser interactions

Actually test at least these viewports.

- Desktop at 1440 × 900 or a similar size
- Portrait phone at 390 × 844
- Landscape phone at 844 × 390

Actually complete the following checks.

- One full guided expedition
- One manual drag launch
- A retry after a collision or escape
- A pause and resume
- Switching between Overview and Chase
- Independent observation of all three bodies
- Independent probe inspection
- Mission replay and timeline scrubbing
- A screenshot export from Photo Mode
- Generation of a complete mission archive
- A fresh start
- Returning to the Portal and reentering the experience
- Reduced motion mode
- Access and primary asset loading under the production base path

Check the browser console for exceptions, shader compilation failures, asset 404s, WebGL errors and unhandled promise rejections.

### C. Visual acceptance

Save and inspect at least the following twelve actual browser views.

1. Full opening screen
2. Probe close-up
3. Pelagos oceans and cloud systems
4. Sunrise through the atmosphere of Pelagos
5. Close-up of Nyx terrain
6. Stellar activity on Helios
7. Backlit probe silhouette
8. Manual trajectory preview
9. Planetary flyby tracking shot
10. Complete mission archive
11. Portrait phone
12. Landscape phone

Use visual understanding to look at the actual screenshots. Code review, automated assertions, screenshot file existence and successful model generation are insufficient evidence of visual quality on their own.

Perform at least two explicit visual reviews.

1. Inspect the fully integrated version and record specific problems.
2. Fix the issues identified in the first round, then capture the same viewpoints again and verify the results.

Pay particular attention to these questions.

- Do the planets still look like simple textured spheres?
- Are the probe's metals and aerospace materials convincing?
- Do the clouds convey real depth and light and shadow?
- Is there an excessively thick blue outline around the atmosphere?
- Is the star overexposed or missing surface structure?
- Are there obvious object intersections or camera clipping?
- Is the tracking shot stable?
- Are the trajectories visibly jagged or made of beads?
- Are stars distributed unnaturally evenly?
- Does the mobile interface obscure the subject?
- Does the UI dominate the frame?
- Are there cheap-looking effects inconsistent with the space environment?

## 19. Explicit scope and priorities

The scope of this development round is finite and clearly defined. Complete the following core deliverables.

### P0 — Required

1. Remaster Pelagos, Nyx and Helios.
2. Upgrade the ASTRA-02 probe asset and materials.
3. Remaster the space environment, HDR lighting and postprocessing.
4. Maintain genuinely interactive gravitational trajectory prediction and flight gameplay.
5. Complete all four camera modes.
6. Complete the flyby experiences for all three targets.
7. Implement photographic records, mission replay and a clear ending.
8. Complete the mission archive and image exports.
9. Remaster the desktop and mobile UI.
10. Update the Portal and related documentation and complete automated and browser verification.

### P1 — After the core features

- More complex local volumetric clouds
- Finer aurora and prominence simulation
- High-quality individual sound effects and original ambient music
- Additional lens presets and photography parameters
- More advanced local surface detail

P1 features must never compromise complete delivery of P0.

### Explicit exclusions

- Do not add a fourth mission body.
- Do not expand the project into a full solar system simulator.
- Do not add planetary landings.
- Do not develop multiplayer.
- Do not add user accounts or backend services.
- Do not develop VR or AR modes.
- Do not refactor other independent experiences.
- Do not keep adding gameplay on your own after completion.

Keep the existing decorative moon and asteroid belt. They need no new mission objectives.

Unless the user requests otherwise, end this round when the scope above is complete.

## 20. Codex execution boundaries and stopping conditions

Carry out the development task directly. A design proposal, technical recommendations, a to-do list or pseudocode alone will not suffice.

Resolve routine technical issues proactively during development. Ordinary implementation details do not need the user's step-by-step confirmation.

Follow these rules.

1. Start with a finite task list defining this remaster's scope, deliverables and verification items.
2. Proceed through research, prototyping, visual development, feature implementation, integration, verification and delivery in that order.
3. Whenever you can proceed, keep working without stopping to ask the user whether to continue.
4. If an approach fails, pursue reasonable alternatives within scope before giving up.
5. Every visual correction must address a specific, observable problem. Avoid aimless repeated changes to materials, colors, dimensions or animation parameters that already meet the requirements.
6. Perform at least two visual reviews. After those two rounds, continue fixing only specific outstanding acceptance issues.
7. Move immediately to final delivery once all P0 features are complete, required checks have passed and browser interactions and visual acceptance are complete.
8. Do not extend the task indefinitely just because optional visual improvements remain possible.
9. After satisfying the completion conditions, do not expand scope, change the overall art direction or restart the project.
10. Any separate time limit from the user or deadline from the system is an upper bound. There is no need to use up the time remaining. Finish early when all completion conditions are met.
11. If a genuine blocker cannot be resolved with the current permissions, tools and reasonable alternatives, complete all independent work first. Then clearly report the cause, attempted solutions and unfinished items.
12. Never claim completion for tests you have not run, shots you have not actually seen or features you have not verified.
13. Do not create automations, scheduled jobs, long-running background monitoring or work unrelated to this remaster.
14. Without the user's explicit authorization, do not commit, push, deploy remotely or publish.
15. Before finishing, confirm that every build, export, test, screenshot and recording job started for this task has completed or explicitly failed. Clean up unnecessary temporary processes and intermediate artifacts you created. Leave the user's preexisting processes and files undisturbed.

## 21. Definition of Done

Mark the task COMPLETE only when every condition below is met.

- [ ] All three main celestial bodies have been visually remastered.
- [ ] The ASTRA-02 asset and materials have been upgraded.
- [ ] The full guided expedition completes successfully.
- [ ] Manual launch, trajectory prediction and failure recovery work.
- [ ] Each of the three targets has a distinct flyby presentation.
- [ ] All four camera modes work.
- [ ] Photo Mode and image export work.
- [ ] Mission Replay supports playback, pause and scrubbing.
- [ ] The final archive shows actual flyby records and photographs.
- [ ] The game has an explicit completion state triggered just once.
- [ ] Desktop, portrait phone and landscape phone layouts have actually been checked.
- [ ] The twelve required browser screenshots and two rounds of visual review are complete.
- [ ] `verify:flight` passes.
- [ ] `pnpm build` passes.
- [ ] `pnpm lint` passes.
- [ ] `pnpm typecheck` passes.
- [ ] Verification of the production base path and Portal navigation passes.
- [ ] The README, asset credits and authoring documentation are synchronized.
- [ ] There are no known blocking runtime errors.
- [ ] The final Git diff and deliverable files have been reviewed.

Missing optional P1 features do not prevent COMPLETE status. Report any such omissions honestly in the final response.

Never silently ignore a failed P0 acceptance item.

## 22. Final delivery and explicit closing protocol

Once the task is complete, proactively send the user one clear final response and end the current task.

Write the final response in Chinese. Include all of the following.

1. **Task result.** Explicitly state which status applies out of COMPLETE, PARTIAL and BLOCKED.
2. **Completed improvements.** Briefly list the visual, animation, interaction and engineering work completed.
3. **How to run.** Provide a working local startup command and access path. If there has been no deployment, state clearly that this is a local version. Do not claim that the live website has been updated.
4. **Visual results.** Provide accessible screenshots, a before-and-after comparison and a voyage demonstration video recorded from a real browser scene. If the environment cannot generate video, explain the specific reason and provide actual screenshots and interaction verification as alternative evidence.
5. **Verification results.** List checks and their actual outcomes in a table. At minimum include `verify:flight`, build, lint, typecheck, desktop browser, mobile browser, guided expedition, manual launch, mission archive, replay and image export, and the production base path.
6. **Performance and limitations.** Describe the actual test environment, known issues, unfinished optional features and any device performance you could not verify.
7. **Workspace state.** Identify the main modified directories and files, whether uncommitted changes remain and whether a commit, push or deployment occurred.

Use only one of the three final statuses below.

### COMPLETE

All P0 features and mandatory acceptance items are complete. The experience runs correctly and is ready to deliver.

### PARTIAL

There is a runnable version suitable for delivery, but some P0 features or mandatory acceptance items remain incomplete and an explicit execution limit or an objective condition preventing further resolution has been reached.

List the unfinished items and the reasons.

### BLOCKED

An unresolved critical dependency, permission issue, runtime constraint or other technical blocker prevents delivery of a runnable core experience.

Explain the cause and the specific conditions required to resume.

### Closing marker

The very last line of the final response must contain exactly one of the following markers on its own.

- `[ORBITAL_REMASTER_COMPLETE]`
- `[ORBITAL_REMASTER_PARTIAL]`
- `[ORBITAL_REMASTER_BLOCKED]`

Do not output multiple closing markers. Never include a closing marker in an intermediate progress update.

The task formally ends when you output the final marker. After that, do not call tools, modify files, create tasks, add optional features or wait for further user instructions.

Do not end with “I can keep optimizing,” “Would you like me to continue?” or similar offers or questions. When all stated completion conditions have been met, deliver the result directly and stop.

## Final artistic goal

I want the first sunrise I see through the atmosphere of Pelagos to take my breath away.

As the probe skims the immense canyons of Nyx, let me feel the speed and the danger.

When a tiny human-made probe becomes a silhouette against a vast star, let me feel the grandeur of the universe and the smallness of human exploration.

Finally, when three deep-space photographs from this very voyage are transmitted home, make me feel that the journey really happened.

Make this an interactive deep-space film I can pilot, pause, explore, photograph and relive, with a definite ending.
