# After Rain · Original prompt

This is a full English translation of the original Chinese prompt. The [experience notes](../README.md) describe the design and implementation choices that followed.

```text
Use Three.js and HDR-capable global illumination (indirect and bounced light)
to create an impressive, real-time 3D scene in the browser. Make it as
photorealistic as possible and provide the complete code.

Scene and setting

Set the scene in a narrow residential lane in Japan just after rain. Line
both sides with closely spaced, older two-story Japanese houses with tiled
roofs, mortar-rendered walls and wooden siding. Pay close attention to the
retaining walls, wooden fences, gateposts and nameplates, potted plants and
greenery at the entrances, outdoor air-conditioning units, downpipes and
U-shaped drainage channels. Make the neighborhood feel lived in.

Put up concrete utility poles with power lines crisscrossing overhead and
service lines running to the houses. Plant tall garden trees between the
houses, both pines and broadleaf trees, with branches reaching out over the
lane. Let the lane curve gently, with a car visible at the far end, its
headlights on.

Avoid an overly uniform streetscape. Show real signs of use and age in the
cracks and wear on the asphalt, rain streaks and stains on the facades, and
moss and weathering on the boundary walls. Give particular emphasis to the
contrast in surface roughness. Strong specular reflections on rain-soaked
asphalt and scattered puddles should stand out against the more matte
patches of partially dried road, mortar and wood. Aim for the visual
credibility of live-action footage.

Lighting and atmosphere

Set the scene at dusk after rain, in the magic hour as golden hour gives
way to blue hour. Fill the sky with towering volumetric cumulus clouds
(nyūdōgumo) lit by the setting sun. Let the colors grade from orange through
pink and purple to deep blue, bringing out the silhouettes of tall garden
trees, overhead wires and rooftops.

Create a strong color-temperature contrast between the cool, clear ambient
light of the evening sky and the warm artificial light from vintage street
lamps, home windows and entryways, and the distant headlights. Show the
colors of the sky, street lamps and windows stretching into long, beautiful
reflections across the wet road and puddles. Show how the light bounces
onto nearby surfaces.

Camera and experience design

Let the player walk through the scene from a realistic first-person
perspective. Aim for the feeling of wearing an action camera while walking
around the lane after rain. Use a natural eye height, subtle movement with
each step (including vertical head bob), the distinctive perspective of a
wide-angle lens, auto exposure, slight lens distortion and film grain.
Give the camera movement and post-processing the raw, unpolished quality
of real footage.

Development process and quality standards

- Proactively gather the reference images you need and use visual
  understanding tools to study them.
- Go beyond writing the code. Launch the scene in a browser, walk through
  it, take screenshots from multiple viewpoints and assess them visually.
  Look for distorted scale, overexposure or underexposure, floating objects
  and unnatural signs of computer graphics. Keep refining the look until
  it comes close to the reference images.
- Make extensive use of subagents. Divide tasks like the following among
  them and work in parallel to achieve an exceptionally high density of
  visual detail.
  - Rendering foundations, HDR/GI, and sky and cloud shaders
  - Residential building exteriors, road surfaces and drainage channels
  - Detailed props such as utility poles, wires, street lamps, outdoor
    air-conditioning units, flowerpots and vehicles
  - Original texture and roughness map generation for wet asphalt and
    weathered walls
```
