# Clockwork Courier remaster brief

Please remake Clockwork Courier, experience 05 in the current `threejs-x-space` project, from the ground up and substantially raise its artistic quality.

Use Three.js, React Three Fiber, Blender and HDR global illumination, including indirect and bounced light. Provide the complete code for a real-time, browser-based 3D puzzle adventure with the cinematic quality of a miniature set, finely engineered mechanisms, a spectacular sea of clouds and rich interactive detail.

You may extensively rework the existing character model, environment, buildings, mechanisms, animation system, materials, lighting, sky, cameras and UI.

Preserve the game’s proven core puzzle mechanics. Give the highest priority to visual quality, the experience of playing and the artistic integrity of the finished work.

## I. The world and its artistic direction

The game takes place in an ancient archipelago of sky post stations floating above an endless sea of clouds.

This world once had a busy air transport network. Enormous brass machines, old windmills, overhead cables, wooden drawbridges, precision lifts and towering lighthouses kept the islands connected.

A storm has just passed. The clouds are parting and the setting sun lights up the sky again. The lighthouse that guides the mailships has gone dark, and many of the machines that keep the islands running lie dormant.

Players control Pip, a small clockwork postal robot carrying the only energy core. They cross several floating islands, restarting and locking mechanisms along the way. At last they deliver the core to the lighthouse so the lost postal airship can find its way home.

Bring these influences together in the art direction.

- Exquisite handcrafted miniature dioramas
- The physical sets and materials of stop-motion films
- Vintage mechanical engineering and precision clockwork
- The architecture and atmosphere of an old European mountain town
- A light touch of steampunk and the industrial design of an imagined age of aviation
- A spectacular golden-hour sea of clouds after rain
- A warm, peaceful fairy-tale adventure with a hint of loneliness

Create original designs for all characters, buildings, machines and environments.

Aim for a level of finish that would let any still frame from the game stand on its own as a high-quality promotional poster.

Avoid a generic low-poly template look, stacks of basic primitives, overly flat cartoon materials, cheap plastic toy surfaces and solid-color backgrounds with no sense of depth.

## II. The floating islands and the space between them

Completely redesign the current floating islands with their regular square platforms.

Build four floating islands, each with a distinct silhouette, terrain, architectural style and memorable visual landmarks.

Give the islands real three-dimensional volume and a convincing structure.

Across their tops, combine grass, flagstone paths, wooden walkways, building foundations, walls and mechanical installations. Break up the edges with irregular fractured rock strata, exposed earth, dangling roots, moss and vines.

Underneath, taper each island into a massive suspended rock formation. Integrate old mechanical support frames, brass gears, hanging counterweights, pipes, slowly rotating rings and energy devices hidden in the rock.

A few smaller floating rocks, fragments of machinery and plants can hover near the main islands to suggest weightlessness and enrich the world.

Vary the islands’ elevations and the distances between them. Create enough depth that players crossing a bridge can feel the vast sea of clouds churning beneath their feet.

Preserve the navigation grid and reachability rules in the existing game logic.

You can conceal the grid with irregular terrain, decorative buildings, extended edges, natural paving and variations in materials. Give players the feeling of exploring a real world in miniature.

Make sure the roads, platforms and mechanical connections that players see agree with the areas they can actually traverse.

## III. Individual designs for the four islands

### 01 — The Sky Post Office

This is where players start and get their first glimpse of the world.

Build a small sky post station that feels warm and lived in.

The main building is an old post office with an orange-red tiled roof, cream-colored rendered walls, dark timber beams, copper downpipes, round attic windows and a little clock tower.

Give particular care to these details.

- Overlapping clay tiles with slight color variations and weathering
- Wooden shutters, window frames and warm interior lighting
- Brass door handles, hinges, a doorbell and a post office sign
- A vintage red postbox, mailbags, envelopes, wooden crates, parcels and hemp rope
- A mail sorting table, postmarking stamps, postage stamps and paper labels
- Flowerpots, climbing plants, weeds and wildflowers by the door
- Wooden fences, flagstone paths and paving still damp from the rain
- A weather vane, flags, vintage streetlamps and a small mechanical clock
- An airship mooring pier stretching out to the edge of the sea of clouds

Place the energy core in a carefully designed mechanical cradle near the post office, protected by a glass cover and brass framework.

Frame the scene so players can see Pip, the energy core, the first drawbridge and the distant lighthouse waiting to be lit, all at a glance.

### 02 — The Wind Garden

This garden island is covered in vegetation and uses wind power to keep its machinery running.

Give the island a large vintage windmill with a working mechanical drive. Its wooden sails turn slowly, connected to the island’s machinery by visible gears, drive shafts and belts.

Include all of the following.

- A round stone windmill tower
- Canvas sails with small tears and visible repairs
- A small glass greenhouse with metal window frames
- Swathes of grass and wildflowers swaying in the wind
- Lavender, daisies, ferns, shrubs and trees of varied shapes
- Wooden benches, watering cans, a flower cart and gardening tools
- A reservoir, small streams and a waterfall spilling over the island’s edge into the clouds
- A mechanical lift with brass guide rails, steel cables and counterweights

Give this island a lighter, softer feel to distinguish it from its more mechanical neighbors.

### 03 — The Clockwork Observatory

This island sits at a higher elevation and houses intricate machinery and astronomical instruments.

Its main building is a vintage observatory with a patinated copper dome, an observation slit that opens, a huge telescope and brass mechanisms.

Show the beauty of precision engineering in these features.

- Large and small gear trains with accurately shaped teeth
- Transmissions that mesh correctly and turn at plausible gear ratios
- Copper pipes, flanges, rivets, bearings, pressure gauges and valves
- Precision clock faces, graduations, hands and an orrery
- Weathered cast-iron frames, wooden maintenance platforms and metal stairs
- Star charts, technical drawings, toolboxes and a repair bench
- A circular track, drive gears and a locking mechanism for the large swing bridge

Make this feel like a real mechanical workshop.

Give each important component a plausible structural or mechanical purpose. Avoid sticking gears randomly onto buildings for decoration.

### 04 — The Lighthouse

This is the adventure’s final destination and its most important distant landmark.

Build a tall lighthouse with an unmistakable silhouette and a strong sense of history.

Give it a weathered pale stone tower, faded red paint, narrow windows, exterior maintenance platforms, spiral stairs, metal railings and a finely detailed glass lantern room under a copper roof.

Inside the lantern room, build a Fresnel lens with distinct physical layers, a rotating base, brass reflectors and an energy transmission system.

While the lighthouse is dark, it should feel quiet and a little lonely, overgrown with plants and lit only by a few maintenance lights.

Once the energy core arrives, give the whole lighthouse a ceremonial mechanical startup sequence.

Light returns one level at a time from the base upward. The machinery begins to turn, bright golden light gathers inside the lens and at last an enormous beam sweeps slowly across the sea of clouds.

## IV. Rebuilding Pip in Blender to a high standard

Blender is installed on this machine.

Make full use of the Blender CLI, Python scripts and any available Blender MCP tools. Redesign and build a small postal robot with a distinctive personality, believable mechanisms and details that hold up in close-up.

The project’s existing `tools/build_courier.py` and `courier.glb` may serve as references.

Pip is a vintage clockwork postal robot with many years of service and a history of careful repair and maintenance.

Pip should feel warm, dependable, slightly clumsy and deeply earnest.

Consider these design elements.

- A rounded cream-white enameled metal shell with a clear industrial design rationale
- Distinctive orange-red postal livery
- Brass rivets, screws, panel seams and exposed mechanical joints
- A dark, curved glass faceplate and lively, expressive glowing eyes
- A short springy antenna or a small rotating winding key on the head
- Clearly articulated shoulders, elbows, wrists, mechanical fingers and knees
- Small mechanical boots with rubber soles and protective metal plates
- A convincingly textured leather mail satchel with a shoulder strap, buckles and stitching
- A dedicated mechanical mount for securing the energy core on Pip’s back
- Tiny postal identification numbers, an embossed nameplate and maintenance marks

Give Pip’s surfaces authentic signs of use.

Examples include small chips along enamel edges exposing dark metal, fine scratches, oxidation on brass, oil at joints, natural creases in leather and mud on the soles.

Keep the wear subtle. Pip should still look well loved and have an endearing personality.

Use Blender for high-quality bevels, sound topology, distinct material regions, joint pivots, any necessary skeletal rigging, UVs and texture creation.

You may bake normal, ambient occlusion, curvature and roughness maps from a high-resolution model to preserve visual quality while reducing real-time rendering costs.

Inspect the model from the front, side, rear and actual in-game camera angle.

Pay particular attention to Pip’s size and legibility in the default game view. Even on a phone, players should be able to see Pip’s eyes, satchel, actions and the energy core being carried.

## V. Character animation and personality

Thoroughly improve the current simple movement interpolation and swinging limbs.

Build a nuanced motion system that conveys Pip’s mechanical weight.

Include at least the following actions.

- Natural standing idle poses and shifts of gaze
- Blinking, tilting the head and looking around
- Subtle spring in the antenna and rotation of the winding key
- Setting off, walking, turning, slowing and stopping
- Alternating footfalls and weight transfer
- The satchel swinging with the inertia of each step
- Bending down to pick up the energy core
- Lifting the core with both hands and securing it on the back
- Removing the core from the back and inserting it into a mechanical socket
- Gripping and pulling a mechanical lever
- Keeping balance while riding the lift
- Looking down at the sea of clouds from an island’s edge
- Relaxation and joy on completing the mission

Use skeletal animation, procedural motion, inverse kinematics, animation blending or other suitable techniques.

Pay attention to contact between the feet and the ground. Avoid visible sliding, hovering and clipping.

When Pip carries the energy core, adjust the center of gravity, walking rhythm and posture to reflect its weight.

The core must physically settle into the back mount and follow the body’s motion. Keep it clear of Pip’s head and eyes and prevent it from passing through the body.

Animate contact and the entire handoff during pickup, insertion, removal and final delivery. The core must never teleport or suddenly disappear.

## VI. The energy core and mechanical puzzles

The energy core is the most important object in the game and one of the scene’s most recognizable visual elements.

Redesign it as a precision energy device containing something that glows like a miniature sun.

Give it a thick transparent glass shell, a protective brass cage, ceramic insulators, mechanical catches and a slowly rotating golden light source inside.

Within the core, show gentle currents of energy, tiny floating points of light and subtle changes in brightness.

Use HDR emission, controlled bloom, dynamic local lighting, glass refraction and environmental reflections so the core convincingly lights Pip’s body, the surrounding ground and the mechanical sockets.

Keep the original puzzle of overcoming three mechanical obstacles with one energy core.

### First challenge — The mechanical drawbridge

The player inserts the core into the power unit on the post office island.

Mechanical catches close, energy flows through pipes, the pressure gauge needle rises, the gears engage, the winch turns and the steel cables gradually slacken. The wooden drawbridge slowly lowers on its actual hinges.

The bridge shudders slightly as it lands on its supports on the opposite bank.

The player must cross the bridge, operate the mechanical locking lever at the far end and return to retrieve the energy core.

If the player cuts the power before locking the bridge, it should rise again.

### Second challenge — The garden lift

Once the energy core is installed, the player must physically step onto the lift platform before activating it.

Show how the guide rails, pulleys, steel cables, hydraulics and counterweights work together.

As the platform rises, give it plausible acceleration and deceleration. The counterweight descends in sync and Pip makes subtle adjustments to stay balanced.

At the upper landing, a mechanical pawl locks the platform in place. The platform holds its height when the core is removed. Restoring power should allow a return trip.

### Third challenge — The mechanical swing bridge

The player must activate the large swing bridge near the observatory so it rotates around a real mechanical pivot at its fixed end.

For each turn, give clear feedback as the gears drive the bridge, it rotates, decelerates, settles into position and locks.

When the bridge lines up correctly with the lighthouse island, show a visible response from the locating pin and indicator at the bridgehead.

The player must reach the far end and lock the bridge, then return for the core before heading to the lighthouse.

The mechanical state, visual presentation, navigable areas and interaction rules for every mechanism must always agree.

Prevent Pip from stepping into open air before a bridge has finished moving. Players must never be able to click past a mechanism or duplicate the energy core.

## VII. HDR global illumination and a cinematic sea of clouds

Make the sky, sea of clouds and lighting one of the highest rendering priorities of this remaster.

Begin at golden hour just after a storm. As the adventure progresses, let the sky gradually move through sunset into blue hour.

The sun hangs low. Warm golden light streams through the clouds from behind and to one side, catching the edges of the floating islands, treetops, windmill sails, rooftops and Pip’s metal shell.

Towering cumulus clouds fill the sky. Their colors shift from gold and peach near the sun to pale violet, cool blue and deep blue in the distance.

Below the floating islands lies a slowly flowing sea of clouds with convincing volume and depth.

Some clouds drift between islands, occasionally hiding distant peaks and machinery. Shafts of sunlight pour through gaps in the clouds with visible volume.

Implement the following effects.

- Linear HDR rendering and appropriate tone mapping
- Skylight and indirect bounce lighting
- Strongly directional sunset light
- Soft, well-defined dynamic shadows
- Contact shadows between buildings, machines and the character
- Ambient occlusion and local color bounce
- Light transmitted through backlit vegetation
- Metallic reflections with realistic variations in roughness
- Local specular reflections on puddles and wet flagstones
- Aerial perspective, atmospheric scattering and distant haze
- Volumetric clouds with lighting and self-shadowing
- Slowly moving cloud shadows across the islands
- Restrained lens bloom, auto-exposure and film grain

You may combine Blender baking, precomputed global illumination, light probes, lightmaps, dynamic shadow maps, real-time local lights and custom GLSL shaders.

Indirect lighting may be precomputed for static environments. The character, mechanisms, core and lighthouse must respond correctly to changes in dynamic lighting.

I suggest tying the passage of time to puzzle progress so players can explore at their own pace. Do not add a countdown.

Begin on a warm golden afternoon after rain.

After the drawbridge puzzle, let the clouds gradually take on orange and pink hues.

By the time players reach the observatory, the sun approaches the horizon and lights begin to come on in the windows.

When players reach the lighthouse, warm and cool tones mingle in the blue hour sky. Once the lighthouse starts up, its enormous warm beam pierces the deep blue sea of clouds in the game’s most spectacular image.

## VIII. Realistic materials and a handcrafted miniature finish

Give the whole game the precision and tactile quality of a miniature scene handmade by a professional model maker.

Create original textures for the major materials with realistic scale and rich detail. Avoid relying primarily on flat colors.

Pay particular attention to these details.

- Oxidation, wear and locally polished areas on brass
- Grain, rust and oil stains on cast iron
- Blue-green verdigris on copper roofs
- Grain, knots, cracks, nail holes and edge wear on wooden planks
- Weathering, mortar joints and moss on flagstones and brick walls
- Differences in roughness between wet and dry surfaces after rain
- Overlap, thickness, color variation and rain streaks on roof tiles
- Reflections, light transmission and warm interior light in glass windows
- Natural color variation in grasses, flowers, vines and leaves
- Fibers in canvas, rope, leather and mailbags
- Paper envelopes, stamped impressions and faded postal markings

Use high-quality PBR maps, procedural textures, normals, roughness, ambient occlusion, vertex colors and localized detail decals.

Maintain a consistent physical scale and a clear visual distinction between materials.

In particular, avoid giving everything the same smoothness, color saturation and edge sharpness.

## IX. Camera design and composition

Draw on the compositions used in real miniature photography, tilt-shift photography and high-quality isometric adventure games.

Design three coordinated camera modes.

### 1. Cinematic

Use this for the opening, major story moments and final delivery.

The opening shot could slowly push through a sunlit sea of clouds, skim past the windmill and island edges, pass rooftops, flags and mailbags hung out to dry and arrive beside Pip waiting in front of the post office.

Help players quickly grasp the scale of the world, who the main character is and the final goal.

Make the opening camera move skippable. Players must be able to start playing immediately.

### 2. Follow Pip

This is the main camera during normal play.

Use a high-angle three-quarter view with mild perspective or a carefully adjusted orthographic composition.

Keep Pip large enough on screen while showing the next important mechanism and the nearby paths.

Follow smoothly, look slightly ahead in the direction of movement and handle obstructions sensibly.

Keep tall buildings, trees and large machines from hiding Pip. Where necessary, fade the obstructing area or adjust the camera.

Maintain a stable sense of direction. Avoid frequent changes to the control axes during movement.

### 3. Island Map

Offer a beautiful panoramic view that reveals the entire archipelago and the puzzle route.

Arrange the four islands in a composition with a sense of rhythm and depth. Make the distant lighthouse a clear visual destination.

In a separate inspection mode, allow players to rotate and zoom the camera within reasonable limits to admire the miniatures. Give them a single control to restore the gameplay view.

Use physical depth of field and tilt-shift effects thoughtfully. The opening, close-ups and panoramic mode can emphasize the miniature photography look. During normal play, keep Pip, walkable paths and target mechanisms clearly legible.

## X. A living environment

Keep the scene alive even when the player stands still.

Possible details include the following.

- Windmill sails driven by the wind
- Gears turning at plausible speeds
- Flags, windsocks, ropes and fabric hung out to dry moving in the wind high above the ground
- Leaves, grasses and flowers responding to the same wind field
- White smoke slowly dispersing from chimneys
- Occasional small puffs of steam from pipes
- Drops of rainwater still falling from the eaves
- Small waterfalls spilling from the island edges into the clouds
- A few birds flying past in the distance
- Slowly drifting clouds that reveal and conceal faraway islands
- Windows, streetlamps and mechanical indicators lighting up in succession as dusk falls
- Very fine dust and moisture in the air caught by the setting sun

Use consistent weather and wind direction for these motions. Control their frequency and intensity.

Avoid making every object move at once on the same cycle.

## XI. An emotionally memorable ending

Redesign the ending so players can immediately feel why their delivery mattered.

Stage the sequence around the player inserting the only energy core into the lighthouse.

Pip pushes the core into the mechanical socket with both hands.

Brass catches close and gears start turning inside.

Golden energy travels upward through the tower, level by level.

Dark windows light up one by one.

The enormous Fresnel lens slowly turns and a brilliant warm light bursts from the top of the tower.

The camera smoothly pulls back from Pip to reveal the entire lighthouse and the vast blue sea of clouds.

The lighthouse beam sweeps across the sky. In the distance, the silhouette of a large vintage postal airship gradually emerges from the clouds.

Give the airship a vast fabric envelope, a gondola, wooden decks, turning propellers, ropes, warmly lit portholes and postal flags.

The airship answers the lighthouse with a flashing signal light and a long, low whistle.

Pip looks up at the airship. The glowing eyes curve into a slight smile and a small mechanical hand rises to wave.

Finally, the airship follows the newly illuminated route toward the islands.

Make the ending quiet, warm and comforting. Let it be the most memorable visual moment of the entire experience.

Allow players to skip the ending, watch it again and restart the game. Respect the system preference for reduced motion.

## XII. UI and interaction design

Completely rethink the current large areas of pale background, sidebar and dashboard layout.

Design for an immersive, full-screen experience first. Give the real 3D world the largest share of the page.

Draw the UI’s visual language from vintage airmail systems, old travel tickets, printed envelopes, postmarks, leather and brass plaques.

Keep the typography and interactions refined, restrained and modern.

### Opening screen

- Use a spectacular real-time view of the archipelago as the main image
- Keep the Clockwork Courier title
- Offer a short, warm introduction to the story
- Provide a clear **Begin Delivery** button
- Avoid long blocks of text and white panels that cover the scene

### In play

- Show a compact current objective and postal assignment in the upper left
- Place the stamp count, sound, map and pause controls in the upper right
- Show a discreet contextual action prompt near interactive objects
- Show keyboard movement hints only when necessary
- Convey the core’s state through Pip, the mechanisms and the environment wherever possible
- Expand help, detailed instructions and settings on demand
- Add a full-screen mode and a photography mode with no UI

### Existing features to preserve and improve

- Movement with WASD and the arrow keys
- Automatic pathfinding when the player clicks or taps a reachable path
- The E key and a contextual action button
- Retrieving the energy core and performing secondary actions
- Touch-based directional controls on mobile
- Switching between the map and follow views
- Pausing, resuming and restarting
- Returning to a checkpoint
- Three optional collectible stamps
- Completion time, step count and personal bests
- A postal proof of delivery upon completion

Design the three collectibles as beautiful commemorative stamps, each with a unique illustration and name capturing the character of the post office, windmill garden or observatory.

The completion screen could take the form of an airmail letter with an authentic-looking postmark, recording the adventure and the stamps collected.

Design a dedicated portrait composition and touch layout for mobile.

In particular, address the current phone layout’s tiny character, limited space for the environment and excessive space taken up by text and fixed controls.

Also remake the preview for experience 05 on the Portal homepage. Use a high-quality browser screenshot of the final real-time scene as its cover and keep the preview lightweight to load.

## XIII. Sound design

If feasible, create original ambient and mechanical sounds or use sounds licensed for redistribution.

Include the following sounds.

- Gentle wind at high altitude
- Distant wind chimes and birdsong
- Mechanical footsteps on wooden walkways
- Distinct footstep feedback on metal and flagstones
- A winding spring, brass gears, ratchets and chains
- A locking catch and low-frequency resonance when the core is inserted
- Distinct mechanical sounds for the lift, drawbridge and swing bridge
- The turning windmill and distant running water
- The lighthouse lighting up and the airship’s reply in the finale

Use spatial audio with distance attenuation.

Players must actively enable sound and be able to mute it. All gameplay and feedback must remain complete with sound off.

## XIV. Development process and quality standards

### 1. Read the project first

Read `AGENTS.md`, `.x/README.md`, `.x/design.md` and `.x/assets.md`, along with the existing `experience-courier` README, game rules, tests, character generation script and reconstruction documentation.

### 2. Play the existing game before making changes

Launch the old game and complete the entire puzzle sequence in a browser. Capture desktop and mobile views, character close-ups and screenshots of each mechanism. Analyze the visual problems.

### 3. Gather and analyze visual references

Seek out real, high-quality reference images and analyze them with visual understanding tools.

Focus on these subjects.

- Professional miniature photography and handmade scenic models
- European mountain towns, old post offices and mechanical windmills
- Real seas of clouds, mountain sunsets and sunlight breaking through clouds
- Brass clockwork and historic industrial equipment
- Vintage airmail, postal airships and airway beacons
- Real enamel-coated metal, leather, wood and copper patina
- Original mechanical character designs and stop-motion sets

Use the references to study composition, materials, mechanical structures and lighting. Use original designs and legally redistributable assets in the finished work.

### 4. Establish a common art direction and scale before starting development

I recommend first completing a representative high-quality scene with Pip, the post office building, the energy core, the drawbridge, vegetation and the sea of clouds. Validate the materials, lighting and overall look, then extend the same standard to the remaining islands.

### 5. Make full use of Blender on this machine

Use separate Blender processes for character modeling, mechanical construction, architectural assets, material baking and render checks from several angles.

I recommend making a high-quality target image in Blender Cycles and continually refining the actual browser rendering to approach that standard.

Keep optimized editable Blender sources, procedural generation scripts, construction notes, textures and runtime GLB exports.

### 6. Organize parallel development

If the new session supports and permits subagents, make full use of parallel development and distribute the following work sensibly.

- Pip’s high-quality Blender model, materials, rig and motion system
- The four floating islands, architecture, terrain, vegetation and environmental details
- Mechanical assets and animations for the drawbridge, lift, swing bridge, lighthouse and airship
- HDR global illumination, sky, volumetric clouds, weather system and post-processing
- Gameplay interactions, cameras, UI, sound and automated end-to-end validation

The lead agent should establish a shared world coordinate system, model scale, art direction, scene interfaces and game rules, and oversee final visual acceptance.

### 7. Continue beyond writing the code

You must run the game in a browser, solve the puzzles and complete the delivery. Capture screenshots from multiple views and at different stages of the game. Use visual understanding tools to evaluate the results repeatedly and make improvements.

Look specifically for these problems.

- Islands that still look like simple checkerboards or square platforms
- A character too small to see during play or obscured by props
- Insufficient detail in buildings and the environment
- Implausible machinery or a lack of functional connections between moving parts
- Overly smooth or uniform materials or textures with no sense of scale
- Flat lighting with insufficient indirect light and contact shadows
- Clouds that look like simple white spheres or flat textures
- Floating feet, hands clipping through objects or items teleporting
- UI that occupies too much of the view
- Visible paths that disagree with the actual walkable routes
- Awkward mobile controls or important parts of the scene cropped out

Go through several rounds of visual development and complete playthroughs until the imagery reaches an impressive artistic standard and the game feels smooth, natural and reliable.

### 8. Build all major scenes in real-time 3D

Baked lighting, precomputed scattering and optimized techniques for distant scenery are acceptable. Do not substitute prerendered video, a single static background illustration or simple 2D warping for the main 3D world or character motion.

### 9. Pay close attention to real-time performance

Use `InstancedMesh`, static geometry merging, levels of detail, texture compression, on-demand loading, baked lighting, frustum culling, adaptive resolution and shader optimization where appropriate.

Adjust shadows, cloud sampling, post-processing and distant scenery density to the device’s capabilities.

Preserve the visual quality of the main character, key mechanisms and foreground assets when optimizing performance.

## XV. Engineering constraints and final deliverables

- Complete the remaster within the existing `packages/experience-courier` package.
- Keep its identity as experience 05, the name Clockwork Courier and the `/experiences/courier` route.
- Preserve the proven core rules, state machine, pathfinding and checkpoints in the existing `src/game.ts`. Extend them sensibly if needed.
- Guarantee that only one energy core exists.
- Keep the entire drawbridge, lift and swing bridge puzzle sequence solvable through to the end.
- Retain the three optional stamps, score records and penalty-free exploration.
- Do not add a countdown, combat or unnecessary penalties for failure.
- Preserve and expand automated tests for the game rules.
- Use English for all code, public documentation, comments and UI copy.
- All assets must be legally redistributable in an MIT-licensed public repository.
- For original Blender assets, keep editable source files, generation scripts, construction notes and optimized runtime assets.
- Support the `/threejs-x-space/` GitHub Pages deployment base path.
- Update the Portal homepage preview, experience README, Blender authoring guide and asset documentation.
- Preserve the historical value of the old reconstruction documents. Save a faithful English translation of this complete remaster request to `packages/experience-courier/docs/remaster-prompt.md` and link it from the README.
- Test on desktop and at 390 × 844 on mobile.
- Complete at least one full playthrough in a real browser, collecting all three stamps.
- Verify pause, resume, restart, recovery at every checkpoint, unexpected inputs, asset loading failures and reduced motion mode.
- Run `pnpm --filter @threejs-x-space/experience-courier test`.
- Run `pnpm build`, `pnpm lint` and `pnpm typecheck`.
- Deliver a visual comparison of the old and new versions, at least eight high-resolution screenshots of different scenes taken in the actual browser and a gameplay recording showing the entire adventure and ending.
- Do not commit, push or deploy without the user’s explicit authorization.

## Final acceptance criteria

I want the finished work to be a miniature world in the sky that players can truly explore, with a sense of story, the beauty of precision machinery and emotional warmth.

Even when the player leaves Pip standing still, it should be a pleasure simply to watch the clouds flow, the windmill turn, the light change, the machinery run and Pip idle.

After operating a mechanism, players should understand how it works from the physical structure and motion they can see.

When they finally light the lighthouse and watch the beam pierce the clouds as the distant postal airship slowly emerges, they should feel why this little journey mattered.

Polish this experience to a standard worthy of an indie game trailer, a centerpiece of a personal portfolio and a showcase of high-quality interactive art made with Three.js.
