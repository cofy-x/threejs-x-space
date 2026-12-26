# Chongqing — River Steps · Original prompt

This is a full English translation of the original Chinese prompt. The [experience notes](../README.md) describe the design and implementation choices that followed.

```text
Please use Three.js and HDR-capable global illumination (indirect and
bounced light) to build an impressive 3D scene that runs in real time in the
browser. Make it as photorealistic as possible and provide the full code.

Push the visual quality as close as possible to the limits of real-time
browser rendering. Aim for the expressive power of real photography,
cinematic environment art and photorealistic AAA game environments.

Fill the scene with the texture of everyday life, local character, the
marks of passing time and a strong sense of depth. Make the player feel as
though they are really there.

Scene and theme

Set the scene in Chongqing, China, at dusk just after a heavy summer
rainstorm.

Study the actual cityscape of Shancheng Lane, Shibati (the Eighteen
Stairs), Baixiangju, the old residential neighborhoods of Yuzhong District
and the banks of the Yangtze. Design a winding old alley built into the
hillside, with dramatic changes in elevation.

The player starts deep inside a narrow, damp alley in an old residential
neighborhood. They descend a long series of mottled stone steps, passing
staggered apartment blocks, aging retaining walls and lush huangge trees,
and squeezing through narrow gaps between buildings.

At last, as the player emerges from the final narrow passage enclosed by
buildings and walls, the view suddenly opens all the way up.

The broad Yangtze stretches across the view.

In the distance, an immense bridge spans the river. High-rises line the
banks in layers. Thousands of homes glow with light. Mountains appear and
disappear in the mist. The afterglow of sunset and the lights of the city
color the sky together.

At the player's feet, the rooftops of the old city tumble down the hillside
in tiers.

Boats move slowly along the river. The rolling water draws the city lights
into long, broken streaks of color.

Create the breathtaking experience of stepping out of a tight, oppressive
space full of everyday life into a vast, magnificent cityscape with
extraordinary depth.

This is the most important visual climax of the entire scene.

Design the spatial structure, building layout, walking route, lighting,
atmosphere and visual composition of the whole scene around this moment.

Core experience and spatial storytelling

Design the entire scene as one continuous, complete first-person walk that
the player can explore freely.

Aim for a main route about 50–80 meters long with a vertical drop of about
8–15 meters. Adjust these dimensions according to the visual results.

The walk can unfold in the following stages.

Stage one — Deep in the old residential neighborhood

The player starts in a narrow old alley about 1.5–2.5 meters wide.

Tall, aging apartment buildings and retaining walls rise on both sides. The
buildings stand so close together that looking up reveals only a sliver of
the evening sky.

Outdoor air-conditioning units, awnings, clothes poles, wires, tree
branches and balconies overlap overhead.

It has just rained hard. The ground is wet, water seeps through the walls
and rainwater drips continuously from the eaves.

An old street lamp casts a dim yellow glow in the distance. Warm light
spills out of a small noodle shop.

At this point the player cannot see any part of the Yangtze or the distant
skyline.

Use the way buildings block the view, the restricted field of vision and
rich close-up detail to draw the player in and make the space feel
constricted.

Stage two — Down the hillside steps

The alley begins to break into successive flights of stone steps, turns and
landings at different heights.

The path keeps descending along the hillside. It passes down several
staircases of different widths, across a resting place under an old tree,
through open spaces beneath raised apartment buildings and into narrow
passages between buildings.

The player can examine the details of daily life in the neighborhood up
close.

As the player descends, the cool light from the sky grows a little
stronger.

Occasionally they might catch a hazy glimmer of distant lights or a patch
of sky through a gap between buildings, or hear a ship's horn from very far
away.

Use these clues sparingly. Give a hint of the wider world ahead while
keeping the full river view a mystery.

Stage three — The last narrow passage

Give particular attention to the design of this space.

As the player approaches the way out to the river view, they must pass
through an even narrower passage.

On one side is a massive stone retaining wall covered in moss and streaked
with rain. On the other are the outside wall of an old apartment building,
damp concrete columns and rust-stained iron railings.

An awning or an overhanging section of the apartment building presses down
on the view from above.

There is a natural turn at the end of the passage.

Use actual architectural geometry, offset walls and corners to block
sightlines. Keep the full river and skyline out of sight until the player
reaches the last few steps.

Near the corner, blue-violet skylight filters in from outside. Reflections
of city lights grow increasingly visible on the wet ground.

Make the player naturally want to keep walking and see what lies around the
corner.

Stage four — Out of the old alley, with all of Chongqing suddenly in view

This is the most important moment in the work. Put the greatest artistic
and technical effort into refining it.

As the player walks down the last few steps, rounds the last wall blocking
their view and steps out of the narrow passage, the view that the buildings
had completely hidden should open rapidly over just a few paces.

Compose each visual change in this sequence carefully.

First comes a glimpse of the distant sky, tinted blue-violet by the
afterglow of sunset.

Then the bridge across the Yangtze appears, along with the dense lights of
the high-rises on the opposite bank.

One or two steps farther on, everything comes into view at once. The full
expanse of the Yangtze, the buildings along the waterfront, the distant
mountains, the overlapping roofs of the old city below and the entire
three-dimensional nightscape of Chongqing.

In that instant, the player's visual world expands from the walls of an old
alley less than two meters apart to a cityscape stretching for kilometers.

Give this enormous change in scale such visual impact that the player
instinctively stops walking.

The entire sequence must happen in a continuous, real three-dimensional
space as the geometry naturally blocks and reveals the view.

Keep the first-person viewpoint continuous. Avoid blackouts, scene changes,
forced camera movements, sudden teleportation, prerendered video and
scripted camera cuts.

The player should be able to move forward, back up, stop and turn their
head at will, experiencing the gradual opening of the view as many times as
they like.

Pay particular attention to what the player sees when walking sideways,
turning early or standing in different places. Avoid revealing the whole
river view too soon or letting buildings or distant scenery suddenly pop
into view as they load.

Stage five — A neighborhood overlook above the river

After leaving the passage, the player reaches a small public terrace built
into the hillside.

This could be a very ordinary patch of open concrete in an old Chongqing
neighborhood, with worn stone parapets, rusting iron railings, a few
benches, a huge huangge tree and a warmly glowing street lamp.

Leave enough room to move freely. The player should be able to walk to the
railing and look down over the old city, gaze across the river toward the
skyline or turn around and study the narrow alley they just came out of.

Avoid making the overlook feel too modern or commercial.

Make it feel like an everyday gathering place where neighbors come each
evening to cool off, chat and watch the river.

The contrast between this ordinary foreground and the magnificent view
beyond is one of the most important sources of emotion in the work.

Architecture and everyday life in old Chongqing

Study the architecture of Chongqing's old neighborhoods in depth,
particularly the complex, staggered layers of space built into the
mountainside.

Convey the distinctive feel of Chongqing as a mountain city.

The ground floor of one building might be level with the rooftops on
another street. An alley might pass through the middle of an apartment
block. Stairs, landings, roads, roofs and entrances to homes all sit at
completely different elevations.

Avoid simply lining up all the buildings on a single level plane.

Favor older apartment buildings built in the 1980s and 1990s,
brick-and-concrete housing, gray concrete buildings, some red brick
buildings and traditional hillside homes.

Polish each of the following details thoroughly.

- Mottled cement render with cracks and areas where it has fallen away.
- Exposed red brick, patched walls and building materials of different
  ages.
- Massive stone retaining walls thick with moss.
- Dark streaks on exterior walls where rain has run down for years.
- Irregular stone steps, worn stair edges and damaged concrete landings.
- Old green, blue or dark red window security grilles.
- Rusty iron gates, railings and stair handrails.
- Enclosed balconies projecting from the buildings.
- Old aluminum window frames, frosted glass and translucent curtains.
- Outdoor air-conditioning units, support brackets, copper pipes,
  condensate drains and condenser fans.
- Tangled networks of downpipes, gas pipes, electricity meter boxes, water
  meters and cables.
- Power lines, telecommunications wires, service drops across the alley and
  old utility poles.
- Plastic rain shelters, sheet-metal awnings and sunshades installed in
  different eras.
- Clothes poles, drying laundry, bedsheets, towels and hangers.
- Plastic washbasins, ceramic flowerpots, old buckets, bamboo chairs and
  small stools at doorways.
- Bicycles, motorcycles and electric scooters parked on landings.
- Old house number plates, community noticeboards, faded small ads and
  everyday signs on walls.
- Roadside gutters, drain grates, manhole covers, standing water and
  scattered leaves.
- Dim lighting inside stairwells, turns in the stairs and glimpses of
  interiors.
- Furniture, pendant lights and household objects faintly visible through
  apartment windows.

The alley could include a small shop serving Chongqing xiaomian noodles, an
old-fashioned grocery or a little corner store.

Outside the noodle shop are a few folding tables, plastic stools, condiment
jars and insulated containers. Warm light fills the interior and wisps of
white steam rise from a pot.

Give these details realistic dimensions, mounting hardware and a practical
reason to be where they are. Avoid floating objects, repeated arrangements,
intersecting models and obvious signs of procedural duplication.

Give the entire neighborhood the complexity and history that come from
decades of residents living there, repairing things, making alterations and
using the space.

Vegetation and Chongqing's humid climate

Emphasize the wet, rainy subtropical climate and lush vegetation of this
mountain city.

Plant tall, leafy huangge trees, banyans and other evergreen broadleaf
trees between the alley and the apartment buildings.

Take particular care with the huangge trees so characteristic of Chongqing.

Show thick, twisting, intertwined trunks, enormous exposed root systems,
roots emerging from gaps in the stone retaining walls, hanging aerial roots
and huge crowns reaching over the buildings and the alley.

Place moss, ferns, weeds, vines and small shrubs in corners, on stone
steps, in drainage channels, in cracks in retaining walls and in places that
stay in the shade.

Common plants such as pothos, monstera, Chinese evergreens, spider plants
and banana plants can stand outside doorways.

Give the leaves wet highlights after the rain, a natural translucency and a
rich range of light and dark greens.

Some leaves may still hold beads of water. Let rainwater occasionally drip
from the leaves.

Interweave the trees and the buildings so the vegetation feels like an
integral part of the city.

A light breeze could move branches, leaves, hanging laundry and the edges
of awnings in subtle, natural ways.

The Yangtze and Chongqing at night

Make the distant Yangtze and the cityscape of Chongqing one of the main
visual goals of the scene.

Study real photographs of the Yuzhong Peninsula, Nan'an District, Nanbin
Road, the Dongshuimen Yangtze River Bridge, the skylines along both banks of
the Yangtze and the mountain city of Chongqing.

You may combine elements artistically while keeping the geography, building
scale, bridge structures and arrangement of urban space believable.

Build a cityscape with multiple layers and a convincing sense of depth.

Foreground, approximately 0–30 meters

- The old overlook and its railings.
- Rain-soaked concrete.
- Nearby trees and branches.
- Wires and architectural elements reaching in from the edges of the frame.
- Roofs, tiles, water tanks, air-conditioning equipment and solar water
  heaters.
- Warmly lit apartment windows.

Near middle distance, approximately 30–300 meters

- Clusters of old buildings continuing down the hillside.
- Staggered rooftops and tightly packed apartment buildings.
- Roads, stairways and elevated roads weaving among buildings.
- Car lights moving slowly along the roads.
- Dense apartment windows with randomized patterns of illumination.
- Roads along the river partially hidden by trees and buildings.

Middle distance, approximately 300–1,500 meters

- The broad surface of the Yangtze.
- A large bridge spanning the Yangtze with credible piers, towers, steel
  girders, stay cables or trusses.
- A continuous line of street lamps along the bridge deck.
- White headlights and red taillights moving in both directions.
- Slow-moving cargo ships, passenger ferries or small sightseeing boats.
- Wakes and ripples left behind by passing vessels.
- Wharves, waterfront buildings and riverside roads.
- Long, moving reflections of the bridge and city lights on the water.

Distance, approximately 1–5 kilometers

- Dense clusters of high-rise housing.
- A recognizable modern skyline.
- Tall office towers and skyscrapers.
- The last reflections of sunset on glass curtain walls.
- Outline lighting on some buildings and aircraft warning lights.
- Large numbers of windows varying in brightness, color, size and whether
  their lights are on or off.
- City lights tracing the hillsides.
- Increasing atmospheric perspective and humid haze between parts of the
  city.

Far distance, approximately 5–20 kilometers

- Layer after layer of mountain silhouettes.
- Distant buildings fading into the blue-violet air.
- Low clouds and moisture hanging between the mountains.
- A faint diffuse glow from the city lights on low clouds.
- A soft, natural transition in color between mountains and sky.

Avoid relying on a single panoramic city image for the distance.

Wherever possible, use actual layers of 3D geometry, procedural building
clusters, instanced buildings, levels of detail (LOD), distant proxy models
and techniques that show changing parallax in the distance.

The distant city should show credible parallax as the player moves.

Establish a clear sense of which objects are in front of others and how
they occlude each other, from the nearby trees, railings and rooftops
through the buildings, bridge and river to the distant skyline.

Avoid buildings of nearly identical heights, repetitive shapes, overly
regular window patterns or a city that looks like a stack of simple glowing
blocks.

Pay particular attention to the realism of the density and colors of the
city lights.

Chongqing at night should feel magnificent, complex, warm, humid and full
of genuine urban life.

Avoid excessive neon, a cyberpunk look and unrealistically saturated
commercial lighting.

Wet materials and water after the storm

Make wet surfaces after the rain one of the most important visual features
of the scene.

Give the stone steps, concrete paving, bluestone slabs, rendered walls, red
brick, timber, metal railings and roofs of Chongqing's old alleys their own
distinct water absorption, roughness and reflectivity.

Pay particular attention to the following effects.

- Stone steps that have yet to dry completely after the storm.
- Stone slabs worn smooth by years of foot traffic.
- Rounded edges and chips worn into the steps.
- Small puddles forming in depressions in the treads.
- Water trickling along the edges of stairs, into corners and through
  drains.
- Rainwater dripping from eaves, outdoor air-conditioning units and leaves.
- Concentric ripples as drops hit puddles.
- Variations in the color of concrete walls as they absorb water.
- Moss, mildew and water stains from prolonged dampness.
- Rust, peeling paint and wet highlights on metal railings.
- Relatively dry patches of ground sheltered from the rain by the eaves.
- Specular reflections on wet leaves and plastic awnings.

Put particular emphasis on the strong, natural differences in roughness
among wet surfaces, shallow puddles and dry, coarse surfaces.

Use high-quality physically based materials, normal maps, roughness maps,
ambient occlusion, microsurface detail, procedural noise and geometric
subdivision where necessary. Keep the physical texture of each material
convincing even at close range.

Avoid a uniform plastic sheen across the scene or making every surface
underfoot as smooth as a mirror.

Develop a dedicated, high-quality water shader for the Yangtze.

Show waves at multiple scales across the wide river, the direction of its
slow current, the fine ripples caused by wind, wakes from passing boats and
the broken, moving reflections of distant city lights on the undulating
surface.

Retain the deep, slightly turbid color of the Yangtze itself, influenced by
the blue-violet sky, sunset afterglow and artificial lighting along the
banks.

Pay particular attention to the way the lights on the bridge, buildings and
boats form vertically elongated, shimmering, broken highlights on the water.

These reflections should have a strong sense of photographic realism.

Lighting and atmosphere

Set the scene at dusk after a heavy summer rainstorm in Chongqing. It is
the magic hour as golden hour gives way to blue hour and the city lights
gradually come on.

The last glow of the setting sun still lingers in the sky.

Create immense, richly layered volumetric cumulonimbus clouds, low cloud
fragments and distant walls of cloud.

Near the horizon, soft orange, apricot, pink and pale purple gradually give
way to deep blue-violet and dark blue overhead.

Heavy rain clouds still hang over parts of the city. Sunlight breaks
through the gaps and lights the edges of the clouds.

Capture Chongqing's distinctive humid air after a storm, vapor over the
river, mist between mountains and atmospheric perspective over long
distances.

Patches of low-lying haze can settle among the buildings and create natural
layers of depth along the river and mountainsides.

Gradually reduce contrast, saturation and the clarity of detail in
buildings as their distance increases.

Avoid covering the whole city in a uniform blanket of thick fog that hides
the detail.

Use HDR-capable global illumination to bring out all of the following
lighting effects.

- Cool ambient light from the blue-violet sky.
- Warm sunset light on facades, glass curtain walls and clouds.
- Indirect light and multiple bounces in the narrow alley.
- The warm yellow light of old street lamps on damp walls and stone steps.
- Warm light spilling from the noodle shop and the interiors of old
  apartments.
- Complex shadows cast as light passes through awnings, leaves and iron
  railings.
- Realistic reflections on wet ground, puddles and the river.
- Extensive artificial lighting from the bridge, roads and distant
  buildings.
- Scattering and subtle halos around city lights in the humid air.
- Natural contact shadows and ambient occlusion where objects meet.

You can combine offline path-traced light baking, irradiance probes,
lightmaps, reflection probes, real-time shadows, screen-space reflections,
planar reflections, volumetric lighting and custom shaders.

Choose a practical hybrid rendering approach according to the demands of
real-time performance.

Make the balance of light energy, shifts in color temperature and responses
of different materials feel physically convincing.

In particular, make the moment of leaving the old alley emotionally
powerful through changes in the balance of warm and cool light, ambient
brightness, spatial scale and the clarity of the air.

Camera and first-person experience

Let the player walk freely from a realistic first-person point of view.

Aim for the feeling of walking alone through an old Chongqing neighborhood
wearing an action camera just after a summer downpour.

Implement the following camera and walking characteristics.

- A realistic human eye height of about 1.55–1.70 meters.
- Natural walking speed, acceleration and deceleration.
- Credible shifts in the body's center of gravity when climbing or
  descending stairs.
- Smooth changes in camera height on the steps in both directions.
- Subtle vertical head bob and lateral sway while walking.
- A natural return to stillness when the player stops.
- The distinctive perspective of a wide-angle action camera.
- Slight barrel distortion.
- Automatic exposure calculated from the actual luminance of the HDR image.
- Natural exposure adaptation.
- Slight vignetting, chromatic aberration, film grain and sensor noise.
- Subtle, realistic bloom and optical scattering around bright lights.
- Natural highlight compression and cinematic tone mapping.

Take special care with the automatic exposure change as the player walks
from the dim alley into the bright river view.

As the player rounds the last corner, the camera will have adapted to a
relatively dark space. The sky and city lights outside can look a little
bright and soft for a moment before the exposure adjusts naturally over
about 0.5–1.5 seconds.

As the exposure settles, the details of the distant buildings, cloud
textures, bridge structure and reflections on the river should gradually
become clear.

This should resemble the way a real action camera adapts when moving from a
relatively dark space into the open.

Avoid sudden overexposure across large portions of the frame, forced
whiteouts, exaggerated lens flare or conspicuous visual effects.

When the player turns around and walks back into the old alley, exposure
should adapt naturally in the opposite direction.

Reproduce as closely as possible the slightly rough, unretouched quality of
footage from a real camera.

Environmental motion and sound design

Give the entire scene a continuous sense of life.

You could include the following subtle movements.

- Rainwater dripping continuously from the eaves.
- Occasional ripples in puddles.
- Standing water trickling slowly down the steps.
- Leaves and laundry moving in a breeze.
- Slowly turning outdoor air-conditioning fans.
- Steam rising continuously in the noodle shop.
- Apartment lights occasionally switching on or off.
- Vehicles moving along the distant riverside roads and bridge.
- Boats traveling slowly along the river.
- Aircraft warning lights blinking slowly on distant rooftops.
- Clouds and river mist drifting extremely slowly.

If possible, go further and build an ambient audio system with a realistic
sense of space.

In the narrow old alley, the player might hear dripping rainwater, water
running through drains, footsteps on wet stone steps, the low hum of outdoor
air conditioners, distant conversations among residents, bowls and
chopsticks clinking and a faint wash of city noise.

As the player approaches the exit, the distant sounds of ships' horns, wind
off the river and traffic become clearer.

When the player finally steps out of the old alley, let the reverberation
and the way sound travels change naturally too.

Nearby echoes from the narrow alley gradually diminish. Wind over the open
river, distant cars and the long call of a ship's horn enter the soundscape.

Shortly after the view opens up, one of the boats moving slowly along the
river could sound a long, low horn.

Make sound part of the spatial storytelling.

Keep the overall sound quiet, restrained and natural, giving preference to
real environmental recordings.

Controls and interaction

Support both desktop and mobile browsers.

On desktop, use WASD to walk, mouse dragging or pointer lock to look
around, the arrow keys to adjust the view and Shift to walk faster.

On mobile, use a virtual joystick on the left to move and touch dragging on
the right to look around.

Provide an automatic walk so the user can experience the full journey from
the alley to the river without operating the controls.

On the automatic walk, move the camera along a carefully designed route at
a natural human walking speed. It can glance at nearby buildings, trees and
details of everyday life along the way.

Slow down a little on the approach to the final turn if appropriate.

As the full view of the Yangtze and Chongqing at night opens up, the
automatic walk should slow naturally to a stop near the railing on the
terrace. Leave plenty of time to take in the cityscape.

Let the user take over the view and movement at any point.

Support returning to the starting point, going full screen and hiding the
control hints.

Keep the interface minimal so it obscures as little of the scene as
possible.

Implement appropriate collision detection, stair traversal, ground height
following and boundaries. Prevent the player from passing through walls,
floating, falling or getting the camera stuck inside a building.

Development process and quality standards

Gather the reference images you need proactively and make full use of
visual understanding tools to analyze them.

Collect and study real photographic references with particular attention to
the following subjects.

- Shancheng Lane, Shibati and old residential neighborhoods in Chongqing's
  Yuzhong District.
- Hillside steps, retaining walls and complex architectural structures in
  Chongqing.
- Old streets after rain, wet stone steps and apartment facades in
  Chongqing.
- Huangge trees and banyans intertwined with Chongqing's hillside
  architecture.
- The sky and clouds at dusk after a heavy summer rainstorm in Chongqing.
- Real city photographs looking down on the Yangtze and Nan'an District
  from high ground in Yuzhong.
- The structures of the Chongqing Yangtze River Bridge, the Dongshuimen
  Yangtze River Bridge and similar bridges.
- Chongqing's nightscape at blue hour.
- Reflected lights, boats and vapor on the Yangtze.
- First-person urban walking photography and actual action camera footage.

Analyze real object sizes, architectural proportions, spatial layouts,
material properties, light direction, exposure range, color temperature
relationships, atmospheric perspective, layers of focus and details of daily
life in the references.

Avoid relying solely on a subjective impression of Chongqing to build the
scene.

Make full use of subagents. Divide the work sensibly and carry out the
following tasks in parallel.

1. Rendering foundations, the HDR pipeline, global illumination, indirect
   light and bounced light.
2. Chongqing's mountain terrain, old apartment blocks, steps, retaining
   walls and street layout.
3. Close-up everyday props, outdoor air-conditioning units, pipes, wires,
   awnings, the noodle shop and neighborhood details.
4. Huangge trees, banyans, vegetation, moss and rain-wet plant materials.
5. Original texture, normal map and roughness map generation for wet stone
   steps, concrete, red brick, rusted metal and weathered walls.
6. The Yangtze water shader, moving waves, boats, wakes and reflections of
   city lights.
7. Chongqing's distant buildings, bridge, roads, traffic, thousands of lit
   windows and distant LOD.
8. The evening sky, volumetric clouds, mountains, river vapor and
   atmospheric scattering.
9. First-person walking, stair collisions, automatic exposure, action
   camera behavior and post-processing.
10. Spatial audio, environmental motion and overall performance
    optimization.

Use the same world coordinates, real physical scale, lighting parameters,
material standards and overall art direction for every part of the work.

Ensure that the result is a complete, cohesive and believable
three-dimensional world.

Browser testing and iterative look development

Keep working after the code is written.

Actually launch the scene in a browser. Walk, turn, climb and descend the
stairs and look around freely from a true first-person viewpoint. Take
screenshots from multiple angles and use visual understanding tools to
assess the results of every iteration.

At a minimum, pay close attention to these camera positions.

1. The first-person view at the beginning of the alley.
2. A close look at wet walls, tree roots, pipes and wiring, and residential
   doorways.
3. A view down the hillside steps from the top of a staircase.
4. The view while passing the noodle shop and the warm street lamp.
5. About five meters before the last corner.
6. About one meter before the last corner.
7. The instant the player steps out of the alley and the first part of the
   river view appears.
8. The moment two or three steps farther on when the full cityscape opens
   up.
9. The full view of the Yangtze and Chongqing at night from the terrace.
10. Looking down over the layers of the old city from close to the railing.
11. Looking up at the dusk clouds, bridge and skyline.
12. Looking back from the terrace toward the alley the player just left.

In particular, arrange the screenshots from positions 5 through 9 together
in sequence. Judge whether the view opens naturally, reveals enough layers
of depth and has a genuinely breathtaking visual impact.

Record or watch the entire sequence of the player leaving the alley
continuously. Check the exposure adaptation, changing sightlines, loading of
distant scenery, geometric occlusion, frame rate and camera movement for a
natural result.

Actively look for and repeatedly correct the following problems.

- Distorted architectural scale.
- Stair slopes, riser heights or walking proportions that feel wrong for a
  human being.
- Buildings that look like simple stacks of boxes.
- A distant city that is too regular, repetitive or lacking in genuine
  depth.
- A river surface that looks like a flat mirror or a sheet of plastic.
- City lights that are too bright, uniform or saturated.
- Floating or intersecting objects and missing contact shadows.
- Overexposure, underexposure, light leaks or insufficient indirect light.
- Materials that are too clean, even or smooth and show too little age.
- Implausible atmospheric perspective that makes distant buildings look
  pasted onto the sky.
- Fog so thick that it obscures the details of the city.
- Too little impact when the view opens up outside the old alley.
- Distant scenery visible too early, weakening the final contrast in scale.
- Objects popping into view, flickering LOD changes and jumping
  reflections.
- An unnatural computer-generated look and obvious signs of procedural
  generation.

Compare the work repeatedly against real reference photography. Continue
refining the look, materials, lighting and spatial composition until the
entire image has a highly convincing photographic quality.

Performance and engineering requirements

Ensure that the entire scene runs in real time in modern browsers.

Make full use of Three.js, WebGL 2 or other suitable modern browser
graphics technologies.

Apply instanced rendering, geometry batching, frustum culling, occlusion
culling, LOD, texture compression, light baking, reflection caching,
adaptive resolution and layered rendering of distant scenery where
appropriate.

Give particular attention to performance when the enormous distant
cityscape coexists with highly detailed everyday objects close to the
player.

Prepare the necessary distant assets before the player reaches the river
view if helpful. Ensure that leaving the alley brings no visible stalls,
loading waits or buildings popping into view.

Prioritize a high-quality desktop experience and provide suitable
performance adjustments for mobile devices.

Use original procedural geometry, original materials and resources that can
legally be used in a public open-source project wherever possible.

If you use Blender or other external tools to make complex models, keep the
editable source files, generation scripts, construction notes and optimized
runtime assets.

Supply the complete runnable project code, project structure, startup
instructions, asset generation instructions and necessary technical
documentation.

If developing in the existing threejs-x-space project, follow its
AGENTS.md, design guidelines, package structure and GitHub Pages deployment
requirements.

You may reuse the HDR rendering, global illumination, materials,
reflections, first-person controls, automatic exposure and post-processing
techniques that proved effective in After Rain, the earlier Japanese alley
after rain. Refine them to suit the Chongqing setting.

Keep this experience as a separate new scene and avoid affecting the
existing experiences.

Also save the original creative prompt, technical implementation notes, key
rendering parameters and reproduction instructions in an appropriate project
documentation directory.

Final artistic goal

Always remember that the most important part of this work is the moment
when the player experiences the change in space for themselves.

The player walks alone through a damp, dim, narrow old alley in Chongqing.

Underfoot are stone steps wet with rain.

They hear water dripping from the eaves, their own footsteps and the
distant sounds of neighbors going about their lives.

Warm yellow streetlight falls on mottled walls.

Overhead, wires and branches cut the sky into fragments.

The player keeps walking downhill.

Through the last narrow passage.

Around the last damp stone wall.

Suddenly the whole world opens up before them.

Below are the layered rooftops of the mountain city.

Ahead, the Yangtze flows slowly by.

A vast bridge spans the river. Car lights move steadily along its deck.

Thousands upon thousands of windows have lit up in the distance.

Heavy clouds left by the storm still hang in the blue-violet sky, along
with the last streak of orange-red sunset.

A damp evening breeze blows in from the river.

A long ship's horn sounds in the distance.

The player comes to a stop beside the dim yellow glow of an old street
lamp.

Quietly, they look out at this immense, complex, warm and very real city.

Give that moment a powerful visual impact, photographic realism and
emotional resonance.

Even when they reach the end of the experience, make them want to stay
there and watch quietly for a little longer.
```
