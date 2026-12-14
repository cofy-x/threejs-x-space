# Original request in English

Please give **Octo's Cube**, experiment 06 in the current `threejs-x-space` project, a complete remake and a substantial upgrade in artistic quality.

Use Three.js, Blender and global illumination with HDR support, including indirect and bounced light. Implement the entire interactive 3D scene in code in the browser. Make it as impressive and as close to the image quality of a real marine nature documentary as possible, with real-time interaction.

You may extensively restructure the existing models, scene, materials, animation system, lighting system, camera and UI. Give the final visual quality the highest priority. Feel free to work beyond the constraints of the existing implementation.

## Core idea and art direction

Among the rocks of a clear, shallow reef, a diving photographer happens upon an exceptionally curious wild octopus. Hiding at the mouth of its den, the octopus is using its eight supple arms to study and try to solve a colorful 3×3×3 puzzle cube that someone lost on the seabed.

Give the whole scene the visual credibility of a high-quality ocean nature documentary, underwater macro photography and cinematic creature effects.

Convey the tranquility, mystery and vitality of the real ocean. Let the slightly surreal sight of an octopus concentrating on a cube bring a smile to the viewer's face.

Remove the existing metal display stand, artificial studio backdrop and overly regular exhibition composition. Let the octopus really live in an underwater environment rich in spatial layers, natural light and ecological detail.

## Octopus modeling and living tissue

Make the octopus the most important visual asset in the entire experience. Invest ample time in high-quality creature modeling and look development.

Blender is already installed on this machine. You can use the Blender CLI, Python scripts and any available Blender MCP tools for modeling, sculpting, material creation, rendering and visual inspection.

Inspect the project's existing Blender source files and generation scripts. Rebuild an original octopus model from scratch if needed.

Study real common octopuses, giant Pacific octopuses and high-quality underwater macro photography. Pay particular attention to the following details.

- Give the mantle a naturally soft, slightly asymmetric silhouette. Show the volume and weight of the tissue beneath the skin and its deformation as the animal breathes.
- Build up the tissue around the eyes, with soft skin folds, horizontal pupils, radially textured amber irises, corneal refraction and reflections of the surroundings.
- Reproduce chromatophores, mottled reddish-brown and coral-orange patterns, tiny papillae, coarse granules, fine pores and local variations in color.
- Create continuous, natural webbing between the body and the arms. Avoid obvious seams, intersections and abrupt changes in thickness.
- Give the eight soft arms different poses, curvatures and lengths. Avoid perfect bilateral symmetry and mechanical, evenly spaced arrangements.
- Put two rows of genuinely three-dimensional suckers on the inner surface of each arm. Give them slightly raised rims, soft inner walls, recessed centers and varied sizes. The suckers should become progressively smaller as the arm tapers.
- Differentiate the dorsal and ventral surfaces in color, roughness and translucency. Use soft flesh pink, milky white and pale lavender underneath.

Use PBR materials, high-quality normal and roughness maps, microgeometry, vertex colors and real-time approximations to subsurface scattering and light transmission through thin tissue.

Take particular care to avoid the look of plastic, rubber, wax figures and overly smooth cartoon materials.

Make the skin convincing enough to feel alive even when someone pauses the animation and moves the camera close for inspection.

## Seabed and ecology

Set the scene on a shallow rocky reef, about four to seven meters below the surface, in clear water on a sunny day when sunlight reaches the seabed.

The octopus lives at the edge of a small, naturally formed reef cave. Part of its body is hidden in shadow, while sunlight passing through the surface illuminates the rest.

Construct the foreground, middle ground and background carefully.

In the foreground, place fine marine sand, gravel, shell fragments, small sea snails, barnacles attached to rocks, tiny marine organisms and seaweed swaying gently with the current. Use selective defocus and occlusion to create the feeling of a camera diving down to the seabed.

The middle ground contains the entrance to the octopus's den. Show realistic erosion, fissures, holes, strata, calcareous deposits, algal cover and changes in color from long immersion. Scatter some shells and crab remains from earlier meals near the entrance to suggest a long history of occupation.

In the distance, let silhouettes of reefs fade into blue-green water, with seagrass, a few small swimming fish and soft patches of light from the surface.

Avoid spreading decorations uniformly. Build a believable ecology through natural clustering and open space, differences in scale, distribution of color and partial occlusion.

Keep the environment rich in information while leaving enough visual space for the octopus's silhouette, eyes and cube.

## Underwater light and atmosphere

This is one of the most important parts of the rendering.

Implement convincing underwater optics.

- Use HDR-capable linear lighting and high dynamic range rendering.
- Refract and focus skylight and sunlight through a moving water surface to produce underwater caustics.
- Show soft shafts of sunlight traveling through water, with realistic occlusion and variations in brightness.
- Model absorption, scattering and color attenuation with distance through the water. Pay particular attention to the gradual loss of red wavelengths and the way distant objects dissolve into cyan-blue water.
- Reflect warm indirect light from the sandy seabed onto the underside of the octopus and its arms.
- Provide soft ambient occlusion, indirect illumination and bounced light from nearby rocks inside the den.
- Create subtle, convincing contact shadows where the cube meets the arms, suckers touch objects and the octopus meets the seabed.

Give special attention to the realism of dynamic caustics.

Small ripples on the surface should produce irregular, soft, continually changing patches of light. Project them naturally onto the actual three-dimensional surfaces of sand, rocks, skin, suckers and cube. Account for surface orientation, depth, occlusion of the light and attenuation over distance.

You may combine original modeling, Blender baking, precomputed irradiance, light probes, dynamic shadow maps, custom GLSL shaders and similar techniques to balance visual quality and real-time performance.

Include sparse plankton, organic debris and extremely fine suspended particles. They should become conspicuous only as they cross a beam of light or approach the lens.

Base the palette on deep ocean blue, peacock teal and light turquoise. Contrast them cinematically with sun-warmed sand, the reddish-brown octopus and the cube's six restrained but distinct colors.

Avoid a heavy blue filter over the entire picture, excessive bloom, cheap neon effects and conspicuous particle effects.

## Cube modeling and materials

Preserve a genuine, computable three-layer cube structure and solution logic.

Make the cube look like a real manufactured object. Use an ordinary handheld 3×3×3 cube as a scale reference so it feels right alongside the body and suckers.

Show the following details.

- A dark injection-molded plastic base.
- Separate cubies, rounded bevels and real gaps between layers.
- Slightly worn colored surfaces.
- Tiny scratches, edge wear and localized differences in roughness.
- A little sand caught in the seams and subtle traces of immersion in seawater.
- Physically based highlights and environmental reflections that respond to light and viewing angle.

The cube should remain one of the most easily recognized colorful objects in the image while fitting naturally into underwater lighting.

Control color attenuation so red and orange remain legible at close range. Avoid making the cube appear to emit its own light.

## Octopus behavior and animation

Treat animation quality as equally important to character modeling.

The octopus's behavior should convey curiosity, observation, judgment, tentative exploration, exertion and satisfaction. Minimize human-like expressions and exaggerated cartoon gestures.

While idle, show the following behaviors.

- The mantle contracts and expands very slightly with each breath.
- Different arms make independent, subtle movements at low frequencies.
- Some arms stay attached to the rocks or seabed to stabilize the body.
- The eyes occasionally shift their gaze between different parts of the cube.
- The skin undergoes very restrained local pigment changes.
- The ends of the arms trail naturally in the current with drag and delay.

While solving, make each turn a complete action with an unmistakable physical cause and effect.

First observe the target layer. Then extend an arm, adjust the orientation of the suckers, gradually conform to the cube's surface and establish a grip. Brace with another arm in opposition, apply torque and complete the rotation. Finally release the suckers in succession and search for the next contact position.

Give different arms clear jobs. Some support the body, some stabilize the cube and some push or rotate the target layer. Roles may change dynamically with the direction of rotation.

Use procedural animation suited to soft animals, curve deformation, inverse kinematics, contact constraints, collision detection or other appropriate methods.

Address these issues in particular.

- Arms must avoid visibly passing through the cube, rocks or one another.
- Suckers should face the actual contact surface and flatten and deform slightly as they make contact.
- Once the cube is gripped, points of contact should rotate with the corresponding layer to avoid visible sliding.
- Preserve natural volume and a continuous skin surface when an arm bends. Avoid breaks, sudden narrowing and unnatural twisting.
- Forces may cause the whole cube to shift or tilt subtly before the other arms steady it again.
- Faster movement should disturb nearby microscopic particles and a little sand to suggest water resistance and environmental feedback.

After the final move, the octopus may pause briefly, slowly turn the solved cube to inspect it, gently touch its surface with one arm and then ease back into its natural idle state.

Keep the cube state and arm movements consistent through play, pause, timeline scrubbing, stepping forward and backward, reshuffling and replay.

## Camera and viewing experience

Design the shots with professional underwater nature documentaries in mind.

The default composition should be a striking underwater close shot. Place the camera near the seabed at a slight side angle, with natural foreground occlusion, spatial depth and a defocused background.

Make the eye, suckers and cube the visual center of the frame.

Provide at least three carefully designed camera views.

1. **Habitat** shows the entire octopus, the reef cave and the surrounding seabed. Sunlight falls diagonally from above. The octopus extends its arms out of the shadow of its den, embracing the cube.
2. **Macro** simulates an underwater macro lens. Focus on the eye, skin texture and the points where the suckers meet the cube. Use shallow depth of field and precise focus to emphasize microscopic detail.
3. **Cinematic** provides automatic camera movement with a documentary narrative. Approach the octopus slowly, emerge from behind foreground rocks, observe the grip and the turning process, and linger on key actions.

Let users drag to orbit freely, zoom in and out and restore the default composition. Use reasonable limits on camera movement and collisions to avoid entering rocks, the animal's body or the seabed.

Support slight, low-frequency underwater camera drift, smooth focusing, automatic exposure, lens vignetting, subtle chromatic dispersion and film grain.

Keep all post-processing restrained. Avoid strong camera shake, excessive depth-of-field effects and frequent automatic camera movement.

## UI and interaction design

Completely redesign the interface of experiment 06.

Create an immersive, full-screen-first interactive experience with the character of a high-quality nature documentary player.

The 3D scene should occupy the vast majority of the viewport. The very first sight on opening the page should be a complete, compelling underwater image.

Remove the current prominent introductory copy, large right-hand panel, repeated titles, complex dashboard layout and unnecessary decorations.

Use restrained warm-white typography, low-saturation teal accents, refined line icons and lightweight translucent backgrounds.

Retain and improve all of the following functions.

- Play and pause.
- Progress display and timeline scrubbing.
- Previous and next step.
- Playback speed adjustment.
- Reshuffle the cube.
- Replay.
- Switch camera views.
- Free observation and camera reset.
- Full-screen mode.
- 4K image export.

Supporting information such as the unfolded cube, current step, complete solution sequence and explanation of the algorithm may live in a panel that opens on demand.

After the user stops interacting, fade nonessential controls so the scene can be appreciated in full.

Design a separate portrait composition, touch interaction and control layout for mobile. Keep the eyes, arms and cube the primary visual focus at all times.

Also redesign the preview of experiment 06 on the Portal home page to match the final real-time scene. Prefer a high-quality actual screenshot from the final browser scene as the cover.

## Development process and quality standards

The heart of this task is the final visual quality. Invest ample time in art direction, modeling, material development, animation and repeated visual assessment.

1. First read `AGENTS.md`, `.x/README.md`, `.x/design.md` and `.x/assets.md`. Inspect the existing `experience-cube` project, Blender source files, animation system and interaction logic.
2. Actually launch the current version in a browser. Capture desktop, mobile, close-up and playing states. Analyze the visual problems of the existing version and keep these as a baseline for comparison.
3. Actively obtain real reference images and analyze them with visual understanding tools. Concentrate on macro photographs of real octopus skin and eyes, sucker structure, object manipulation, shallow reef caves, seabed caustics, underwater beams and professional marine documentary cinematography.
4. Establish a clear art direction before production, covering composition, subject proportions, environmental scale, color relationships, key light direction and target shots. Prioritize a default view worthy of a cover image.
5. Make full use of the local Blender installation. Use separate processes for model creation, procedural modeling, sculpting, material baking, rendering and inspection from multiple angles. Retain editable Blender sources, generation scripts, production notes and optimized GLB runtime assets.
6. If the runtime environment permits subagents, divide the following work sensibly for parallel development.
   - Octopus anatomy, Blender sculpting, skin materials and eyes.
   - Procedural arm deformation, suckers, gripping contacts and cube animation.
   - The seabed, rocks, marine sand, algae and ecological detail.
   - HDR global illumination, underwater optics, dynamic caustics, volumetric light and post-processing.

   The primary agent should be responsible for unified art direction, scene scale, lighting coordinates, character interfaces, camera composition, final integration and visual acceptance.
7. Continue beyond writing the code. Run and operate the experience in a real browser. Capture different views and moments of animation, inspect them with visual tools and iterate.

   Look especially for plastic-looking skin, lifeless eyes, intersecting arms, floating suckers, weak grips, overly regular rocks, empty environments, distorted lighting, cheap underwater filters, incorrect scale and obvious traces of computer graphics. Correct these problems.
8. Assess still image quality and continuous motion separately. Inspect slow playback, individual frames and actual interaction to make sure the scene remains convincing in motion.
9. Ensure the scene is genuine real-time Three.js 3D rendering with a changeable viewing angle. Never substitute prerendered video, static background photography or simple 2D image deformation for the main three-dimensional scene.
10. Optimize performance while preserving visual quality. Use instancing, LOD, texture compression, baked lighting, shader optimization and dynamic resolution judiciously. Aim for smooth desktop playback on common machines with discrete graphics and provide suitable quality scaling on mobile.
11. All models, textures and resources must be legally redistributable in an MIT-licensed public project. Prefer original and procedurally generated assets. Record necessary third-party licenses and sources.

## Engineering and delivery requirements

- Complete the remake within the existing `packages/experience-cube` package. Preserve its identity as experiment 06 and its `/experiences/cube` route.
- Preserve the verified cube-state calculations, legal rotations, deterministic scrambles and reverse-order inverse solution. Rendering and motion may be refactored.
- Support the `/threejs-x-space/` GitHub Pages base path.
- Update the Portal preview, experience README, asset notes, Blender production documentation and relevant tests.
- Save a faithful English translation of this complete original request in `packages/experience-cube/docs/original-prompt.md` and link to it from the README.
- Keep project code, comments, public documentation and interface text in English.
- Perform browser visual checks on desktop and at 390 × 844 on mobile.
- Run `pnpm build`, `pnpm lint`, `pnpm typecheck` and this experience's dedicated tests.
- Finally, provide a before-and-after visual comparison, high-resolution screenshots of multiple views from the actual renderer and a live browser recording showing the octopus manipulating the cube.
- Do not commit or push until explicitly authorized by the user.

## Final acceptance standard

When viewers first open the page, even a screenshot with the entire UI hidden should feel like a high-quality ocean nature documentary.

When the octopus starts manipulating the cube, viewers should clearly sense that it is observing, thinking, gripping and applying force.

Judge the experience above all by the life of the creature, the credibility of physical contact, the beauty of the underwater light and shadow, and the cinematic composition.
