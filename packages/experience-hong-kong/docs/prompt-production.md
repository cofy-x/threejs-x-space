# Original creative prompt · Production and delivery

*English translation of the requirements for camera, sound, controls, production, testing and delivery, and the final artistic goal.*

## First-person camera and the passenger's view

Use a first-person camera system that approximates a real action camera and equipment used for night photography.

On foot, give the camera a realistic eye height, natural momentum, a little head movement and the perspective of a wide-angle lens.

In the car, put the camera at the eye height of a passenger seated in the back.

Give the passenger camera these qualities.

- A slight shift backward under acceleration.
- A slight forward lean under braking.
- A natural lateral shift of weight in turns.
- Small suspension vibrations when passing over joints in the road.
- Natural pitch as the gradient changes.
- A very slight low-frequency vibration from the idling engine.
- Natural limits on the passenger's gaze and neck movement when turning freely.

Avoid rigidly fixing the camera to the car. Avoid excessive shake that could cause motion sickness.

Let players look freely around the cabin within a reasonable human range of movement.

Implement the following photographic effects in post-processing.

- Linear HDR rendering.
- Automatic exposure based on the actual brightness of the image.
- Natural exposure adaptation at night.
- Slight barrel distortion.
- Restrained chromatic aberration.
- Fine sensor noise characteristic of night photography.
- A slight film grain.
- Realistic vignetting.
- Natural bloom around bright light sources.
- A moderate amount of optical scattering in the lens.
- Natural motion blur.
- Cinematic tone mapping that preserves gradations of color.

You can introduce a subtle change in focus.

When the player deliberately looks closely at drops on the car window, nearby beads of water can come into sharper focus as the distant neon city falls into a natural bokeh.

When the player looks back at the road in the distance, restore clarity to the city and vehicles and soften the drops on the glass a little.

Avoid persistent shallow depth of field that interferes with free walking and views from the car.

Throughout, retain the real, coarse, wet, slightly grainy quality of nighttime cinematography in 1990s Hong Kong.

## Environmental and spatial sound

Sound is one of the most important contributors to immersion in this work.

Use the Web Audio API, Three.js positional audio or other high-quality real-time audio technology to model direction, distance, occlusion by buildings, changes of acoustic space and sound insulation between the interior and exterior of the car.

Wherever possible, use original recordings, originally generated sounds or resources licensed for public redistribution.

### 1. The city in a downpour

- Continuous heavy rain.
- Drops striking the metal awning.
- Water falling from the eaves.
- Water collecting and running through drains.
- Rain striking the umbrella.
- Tires rolling over wet roads.
- The spray as cars drive through standing water.
- The low, continuous sound of distant traffic.
- An occasional car horn.
- Engines and brakes on passing large buses.
- Low-frequency noise from outdoor air conditioners and restaurant exhaust equipment.

### 2. Street life in Hong Kong

- Conversation in Cantonese inside the cha chaan teng.
- Bowls, plates and cutlery clinking.
- Stir-frying in the kitchen.
- Indistinct voices on an old television and radio.
- A shopkeeper pulling down a rolling shutter.
- The footsteps of people with umbrellas walking through puddles.
- A night bus passing in the distance.
- The distinctive local sound of pedestrian crossing signals.

Use historical references to keep the sounds appropriate to the period.

Avoid unlicensed commercial songs, film soundtracks, real radio programs or dialogue from movies and television.

For radio content, consider an original Cantonese broadcast, weather forecast, late-night radio host or subtle original instrumental backing.

### 3. Inside the taxi

- The engine idling.
- Changing engine speed as the vehicle sets off and accelerates.
- Rain striking the metal roof.
- Drops hitting the windshield.
- The wiper motor and the movement of the rubber blades.
- Air conditioning and ventilation.
- Rhythmic mechanical ticks from the indicator.
- The door opening and closing.
- The change in insulation as the door closes.
- Small vibrations over joints in the road.
- Subtle mechanical sounds from seats and interior fittings.
- A quiet original late-night radio broadcast in Cantonese.

Pay particular attention to real-time changes between sounds inside and outside the car.

With the door open, the city outside should sound clear.

When the door closes, attenuate exterior sounds according to frequency, especially the higher frequencies in the rain and street noise.

Low engine tones, tire noise and vibrations from large vehicles passing should still come through into the cabin.

Make the ambient sound change naturally as the vehicle enters areas sheltered by buildings, open streets, intersections and the harbour district.

### 4. Hong Kong trams and the harbour

- The bell of a tram gradually approaching from a distance.
- The friction of steel wheels on the rails.
- The tram setting off, braking and operating mechanically.
- A moving stereo image as the tram passes sideways in front of the player.
- Wind over the harbour.
- Water lapping at the shore.
- Distant ferry engines and an occasional ship's horn.
- The more open propagation of sound at the waterfront.

Players should be able to close their eyes and tell whether they are at the café entrance, in the narrow back alley, inside the taxi or near Victoria Harbour.

By default, avoid continuous background music throughout the experience.

Keep the sounds of the city itself. Use sound to establish its time, weather and mood.

## Controls and interaction design

Support desktop and mobile browsers.

On foot, support WASD movement, mouse dragging or pointer lock to look around, arrow keys to change the view and appropriate control of walking speed.

On mobile, support a virtual joystick on the left for walking and touch dragging on the right to look around.

During the ride, allow players to control their view freely.

The traffic system or driver should control the journey automatically.

Vehicle movements need realistic changes of speed and steering and should follow traffic rules.

Implement complete transitions between walking and riding.

Suggested features include the following.

- Walking freely.
- An automatic walk.
- A natural interaction for getting into the taxi.
- Looking around freely as a passenger.
- Getting out at the destination.
- Staying in the car to listen to the rain.
- A standalone rainy-night ride mode.
- Returning to the starting point at the café.
- Replaying the taxi ride.
- Fullscreen mode.
- Ambient volume control.
- A radio switch.
- An option to show or hide the umbrella.
- Camera shake and reduced motion options.
- An option to hide the entire interface.

Provide a complete automatic route.

Leave the café, pass through the neon streets, the narrow alley and the steep Hong Kong slope, get into a red taxi, wait at a red light while a double-decker tram passes and finally arrive at Victoria Harbour.

Let players take over the view at any time.

At safe and sensible locations, allow them to leave the vehicle and resume free exploration.

Keep the interface minimal.

Integrate all control prompts as naturally as possible into the experience and let them hide automatically once the player settles in.

Avoid a large game HUD, map navigation, mission systems, achievement notifications and interface elements that break the cinematic quality.

## Development process and quality standards

Actively obtain the reference photographs and videos you need. Make full use of visual understanding tools to analyze them.

Focus on gathering and studying these real photographic, moving image and sound references.

- Hong Kong at night in the 1990s.
- Steep streets in Sai Ying Pun, Sheung Wan and Kennedy Town.
- Traditional neon signs in Mong Kok, Yau Ma Tei and Sham Shui Po.
- Traditional Hong Kong tong lau and older residential buildings.
- Real urban photography of Hong Kong in torrential rain.
- Cha chaan teng, convenience stores and older shops on rainy nights.
- Hong Kong back alleys, outdoor air conditioners and building services.
- Wet asphalt and reflections of colored neon.
- The exterior and interior structure of red Hong Kong taxis in the 1990s.
- Actual footage of nighttime drives from the back seat.
- Refraction and movement of raindrops on car windows at night.
- The actual process of windshield wipers clearing rain.
- The bodies, interiors and track structure of Hong Kong double-decker trams.
- Hong Kong double-decker buses and green minibuses.
- The historical skyline of Victoria Harbour in the 1990s.
- City lights reflected on the sea and ferries in motion.
- The ambient sounds of Hong Kong at night.

Use real references to analyze road scale, building proportions, the direction of traffic, vehicle construction, sign fabrication, light intensity, color relationships, rain physics, glass refraction and period details.

Make full use of subagents. Divide the work sensibly and carry out the following tasks in parallel.

1. Rendering foundations, HDR pipeline, nighttime global illumination and multiple light sources.
2. Hong Kong architecture, tong lau, steep streets, back alleys and waterfront layout.
3. Traditional neon signs, Traditional Chinese typography, tube structures and emissive materials.
4. Original textures for wet asphalt, paving, grime, tiles, metal and building facades.
5. High-quality real-time reflections, roughness response, dynamic puddles and road reflections.
6. Heavy rain particles, rain occlusion, awning drips, surface runoff and vehicle splashes.
7. Red taxi exterior, mechanical structures and car paint.
8. Detailed taxi interior, driver, seats and door animation.
9. Raindrops on vehicle glass, water film simulation, dynamic refraction and wiper clearing.
10. Urban traffic, vehicle paths, traffic signals, dynamic vehicle lighting and suspension motion.
11. Hong Kong double-decker trams, tracks, overhead lines and motion.
12. The cha chaan teng, shop interiors, street props and details of residents' lives.
13. Victoria Harbour, the historical skyline, seawater and ferries.
14. Volumetric rain mist, night sky, aerial perspective and optical scattering.
15. First-person walking, getting in and out of the taxi, passenger camera and environmental interaction.
16. Spatial audio, cabin insulation, heavy rain sounds and Cantonese ambience.
17. Performance optimization, browser testing, visual review and overall artistic consistency.

All subtasks must share world coordinates, real physical scale, traffic rules, time system, weather parameters, lighting units, material standards and art direction.

Integrate modules continuously and keep checking the result in an actual browser.

In particular, ensure that moving vehicles, road reflections, neon lighting, rain, wipers, glass refraction and spatial audio correspond correctly in time and space.

## Browser testing and iterative visual development

Keep going after writing the code.

Launch the scene in a browser and go through the entire experience. Walk, look around, enter the back alley, climb and descend slopes, approach the taxi, get in, ride, turn to look around, wait for the tram, reach the harbour and get out.

Take screenshots from several perspectives and use visual understanding tools to analyze each iteration.

Inspect at least these views.

1. The neon street in heavy rain from beneath the café awning.
2. A close look at the café window and interior.
3. The moment of stepping out from the awning into the downpour.
4. Looking up from the sidewalk at the dense neon signs and tall buildings.
5. Looking down at colorful neon reflections in standing water.
6. Moving reflections and splashes when a red taxi passes through a puddle.
7. The complex pipes and indirect light inside the narrow back alley.
8. The view down the whole Hong Kong street from the top of the slope.
9. A red taxi approaching from the distant curtain of rain.
10. The taxi pulling up in front of the player.
11. The rear door opening and the dome light coming on.
12. The first-person view after sitting down and closing the door.
13. A close look at drops and refracted neon on the side window.
14. The driver, instrument panel and road ahead from the back seat.
15. A comparison of the windshield before and after a wiper pass.
16. Interior lighting as the vehicle passes neon signs of different colors.
17. The vehicle stopping at the red light.
18. A double-decker tram passing across the windshield.
19. The tram leaving and the first full reveal of Victoria Harbour.
20. The instant the wipers clear the rain and the distant city comes sharply into view.
21. The passenger's view on the waterfront road.
22. Victoria Harbour and the lights of the city after getting out.
23. Looking back at the red taxi driving away.
24. Reflections on the water, the ferry and the distant skyline.

In particular, put views 9 through 20 in sequence for a complete visual and narrative review.

Record or continuously observe the entire taxi ride.

Pay particular attention to these questions.

- Are the car dimensions and human proportions correct?
- Is there any clipping or unnatural camera movement when getting in or out?
- Are drops actually attached to the windows?
- Do the wipers clear drops from the correct areas?
- Do city reflections change with the motion of the car and camera?
- Do different neon lights visibly affect the cabin materials?
- Does the car accelerate, decelerate and move on its suspension naturally?
- Do traffic signals, moving vehicles and the tram follow reasonable traffic rules?
- Does closing the door change the sound insulation realistically?
- Does the distant harbour have a convincing scale and spatial depth?
- Is the most important visual climax natural, complete and impressive?

Proactively identify and repeatedly correct these common problems.

- Buildings resembling repeated stacks of rectangular blocks.
- An excessively cyberpunk city lacking the character of real Hong Kong.
- Garbled text, errors in typography or a lack of period character in neon signs.
- Oversaturated lights or signs so overexposed that they are illegible.
- Rain mist so dense that it destroys clarity.
- Rain streaks that look like a layer of 2D noise over the screen.
- A wet street that looks like a continuous plastic mirror.
- Moving vehicles without reflections, shadows or contact with the road.
- Tires floating, turning incorrectly or clipping through the road.
- A taxi cabin that feels like an empty low-detail shell.
- Window droplets that resemble a fixed texture.
- Wiper motion out of sync with the cleared area.
- Stiff, misproportioned or intersecting characters.
- A tram leaving its rails or passing through vehicles.
- A distant city that looks like a static background image.
- Many objects loading, flashing or disappearing abruptly.
- Mechanical audio loops or unnatural volume.
- The characteristic unreality of computer graphics and conspicuous procedural repetition.

Keep comparing the developing work with real Hong Kong street photography, historical material, night ride footage and images of heavy rain.

Iterate on the look, materials, lighting, physical simulation, animation, sound and spatial composition.

Continue until the entire image has a highly convincing photographic quality.

## Performance and engineering requirements

Ensure the whole scene can run in real time in modern browsers.

Make full use of Three.js, WebGL 2, WebGPU or other suitable real-time graphics technology for modern browsers.

Use the following techniques where appropriate.

- Half-float HDR render targets.
- Linear color space and high dynamic range lighting.
- Offline path-traced lighting bakes.
- Irradiance and reflection probes.
- Clustered rendering of many light sources.
- Local dynamic lighting and shadows.
- Custom GLSL or WGSL shaders.
- Multi-region planar reflections.
- Screen-space reflections and dynamic roughness filtering.
- Droplet height fields and dynamic normals.
- Glass refraction and dynamic wiper masks.
- GPU particles and instanced rain.
- Road runoff, dynamic ripples and wheel spray.
- Volumetric rain mist and depth-aware atmospheric scattering.
- Geometry batching and instanced rendering.
- Levels of detail, frustum culling and occlusion culling.
- Dynamic weather and a common time system.
- Texture compression and spatial management of resources.
- Adaptive rendering resolution.
- High-quality antialiasing and temporal stability.
- Spatial audio with the Web Audio API.

Concentrate on the performance cost of dense Hong Kong buildings, many neon lights, dynamic vehicles, real-time reflections, heavy rain, drops on car glass and the distant city all appearing together.

Dynamically adjust rendering priorities depending on whether the player is walking or riding.

While walking, prioritize nearby street detail, architecture, signage and the ground.

While riding, prioritize cabin materials, glass, drops, wipers, dynamic lighting and movement of the city outside.

You may use layered rendering, adjustable reflection update rates, proxy geometry and asset preloading to reduce unnecessary computation.

Do not reduce the core experience to 2D textures, panoramic photographs or pre-rendered animation for performance reasons.

Measure and record frame rate, frame time, draw calls, triangle count, texture size, loading time and the main performance bottlenecks.

If the development environment only supports software WebGL, clearly distinguish software rendering validation from actual hardware performance and avoid unverified frame rate promises.

Use original procedural geometry, original materials, animation and sound wherever possible, along with assets that can legally be used in a public open-source project.

If you use Blender or other tools to make vehicles, buildings, characters, animations or complex assets, keep the editable sources, generation scripts, construction notes and optimized runtime resources.

Provide complete runnable project code, the project structure, instructions for launching and generating assets, and the necessary technical documentation.

When developing in the existing threejs-x-space project, follow its AGENTS.md, design rules, asset conventions, package structure and GitHub Pages deployment requirements.

First read and study the existing Japanese lane after rain, Chongqing hillside alley, Suzhou water lane in Jiangnan and Shanghai shikumen lane experiences.

Reuse proven techniques for HDR rendering, global illumination, wet materials, dynamic reflections, water and cloth simulation, character animation, first-person controls, auto-exposure, post-processing and spatial audio.

Concentrate this time on advancing complex night lighting, traditional neon, torrential rain, vehicle glass refraction, dynamic wipers, realistic vehicle interiors, traffic systems and the first-person passenger experience.

Keep this experience as a separate new scene and showcase it through the existing Portal.

Avoid affecting other completed experiences.

Keep the entire original creative prompt, implementation notes, key rendering parameters, asset generation methods, physical simulation parameters and reproduction steps in an appropriate project documentation directory.

On completion, run all project checks. Verify desktop, mobile, the production build and interactions in an actual browser.

Provide high-definition screenshots from multiple positions and a video preview of the actual render showing the complete progression from walking the neon streets to getting into a taxi, riding through the rainy night, watching a double-decker tram pass and arriving at Victoria Harbour.

## Final artistic goal

Always remember that the most important part of this work is the quiet and solitude of one person in a bustling city.

1998.

Hong Kong.

Half past eleven at night.

It has been raining for a long time.

A cha chaan teng is about to close.

A worker is wiping down the tables.

Water hangs on the window. The light inside looks especially warm.

The player stands alone under the awning.

Looking out at a city that still hasn't gone to sleep.

Red neon flickers on the wet road.

Rainwater runs down the steep hill along the curb.

In the distance, tires push through standing water.

A red taxi slowly emerges from the curtain of rain.

It stops in front of you.

The door opens.

You get in.

Thump.

The door shuts.

The rain outside suddenly sounds much quieter.

A dense, muffled patter comes from the roof.

A late-night Cantonese broadcast plays very softly on the radio.

The driver says little.

The car gently pulls away.

Street after street passes the window.

Red, blue and green neon keeps changing shape in the raindrops on the glass.

Outside, someone is running with an umbrella.

Someone has just pulled down a shop shutter.

Someone sits alone in a late-night café eating a bowl of noodles.

Behind every window in the city, a story seems to be unfolding.

The taxi rolls slowly down the steep hill.

A red light ahead.

The car stops.

The wipers sweep rhythmically across the windshield.

Two clear rings of a bell from a distance.

Ding ding.

A double-decker tram glowing with warm yellow light moves slowly across your view.

A few people sit by its windows. They haven't made it home yet.

The tram gradually leaves your field of vision.

The wipers cross the windshield again.

At that very instant.

The rain is swept away.

Suddenly Victoria Harbour appears clearly in the distance.

Countless city lights are reflected in the deep blue sea.

A ferry moves slowly through the rain.

A few seconds later fresh drops cover the glass again.

The whole city dissolves back into soft spots of colored light.

The red light turns green.

The car moves on.

Let the player feel something in this moment that is hard to put into words.

This city has millions of people.

Countless streets.

Countless windows lit up.

And right now, here you are in an ordinary taxi, quietly watching rain and light flow past.

Give this journey the texture of real photography, a sense of being present in the space and enough emotional force that even after arriving, you feel a little reluctant to open the door.
