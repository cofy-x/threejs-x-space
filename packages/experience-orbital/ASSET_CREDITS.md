# ORBITAL — The Grand Tour asset credits

The spacecraft geometry and materials are original work created for this repository. The planetary imagery comes from NASA and NASA/JPL visualization products and is used with source credit, without implying endorsement by NASA, JPL, or Caltech.

## ASTRA-02 spacecraft

The [spacecraft](src/assets/astra-probe.glb), [editable Blender archive](docs/blender/astra-probe.blend) and [construction script](scripts/build-spacecraft.py) are original work by `threejs-x-space` contributors under the [MIT license](../../LICENSE). The [authoring guide](docs/blender/README.md) documents the current deterministic build and the portable glTF export. No third-party model, logo or spacecraft texture is included.

The remaster was built and inspected using Blender 5.2.5 LTS and its Python API through the CLI. The [Europa Clipper spacecraft overview](https://www.jpl.nasa.gov/press-kits/europa-clipper/mission/spacecraft/) and [ESA's BepiColombo thermal design article](https://www.esa.int/ga/articles/how-we-heat-proofed-esa-s-mercury-mission) informed the array hardware, insulation, heat pipes and instrument layout. The geometry and insignia were created specifically for ASTRA-02.

The 1,549,112-byte GLB contains 48,606 triangles, eight meshes, seven articulated or selectable assembly roots and 12 PBR materials. It uses `+Z` forward, `+Y` up and a nominal flight scale of `0.057`. The [browser component](src/spacecraft.tsx) owns articulation, the launch plume, status lighting and reflections from a Three.js RoomEnvironment PMREM.

## Blue Marble surface

The [Blue Marble mosaic](https://svs.gsfc.nasa.gov/2915/) from NASA/Goddard Space Flight Center Scientific Visualization Studio supplies the day maps. Blue Marble Next Generation data courtesy of Reto Stöckli, NASA/GSFC, and NASA Earth Observatory.

The compact map is `src/assets/earth-blue-marble.png` (2048 × 1024). For `src/assets/earth-surface.webp` (4096 × 2048), join the [western](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a002900/a002915/bluemarble-west-4096.png) and [eastern](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a002900/a002915/bluemarble-east-4096.png) 4096² hemispheres west to east, resample with Lanczos and encode with libwebp quality 92.

## Blue Marble clouds

The [Blue Marble cloud composite](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/) in `src/assets/earth-clouds.jpg` (2048 × 1024) is by Reto Stöckli, NASA Goddard Space Flight Center. The cyclone, secondary detail, shadows, scattering and aurora in [Pelagos](src/pelagos.tsx) are artistic additions.

## Earth at night

[Earth's City Lights](https://svs.gsfc.nasa.gov/30003/) from NASA/Goddard Space Flight Center supplies the night maps. The compact map is `src/assets/earth-night-lights.jpg` (1024 × 512). For `src/assets/earth-cities.webp` (4096 × 2048), resample the [4800 × 2400 TIFF](https://assets.science.nasa.gov/content/dam/science/cds/svs/a030000/a030000/a030003/earth_lights_4800.tif) with Lanczos and encode with libwebp quality 88.

## Solar surface

- File: `src/assets/sun-sdo-surface.jpg`
- Source: [Sunspot Group AR 1678](https://svs.gsfc.nasa.gov/11211/)
- Credit: NASA/SDO/HMI/Goddard Space Flight Center. The source full-disk observation was cropped and resized for real-time rendering.
- The [NASA SDO/AIA 304 Å observation](https://sdo.gsfc.nasa.gov/assets/img/browse/2026/12/20/20261220_083818_2048_0304.jpg) supplies the active-region pattern in `src/assets/sun-aia-304.jpg`. The 1128 × 1128 center crop starts at (460, 460) on the 2048 × 2048 frame. The scalar field uses 70% red and 30% green, encoded at JPEG quality 93. [Helios](src/helios.tsx) remaps and animates these solar observations. Its magnetic arches and corona are original graphics, and neither display mode represents a calibrated spectrum.
- Courtesy of NASA/SDO and the AIA, EVE, and HMI science teams. See [SDO image permissions](https://sdo.gsfc.nasa.gov/gallery/copyright/).

## Mars surface

- File: `src/assets/mars-viking.jpg`
- Source: [JPL Solar System Simulator Mars texture map](https://space.jpl.nasa.gov/tmaps/mars.html)
- Credit: NASA/JPL-Caltech/USGS. The global texture was created from Viking mission imagery.

### Elevation and surface normals

The independent relief map `src/assets/mars-relief.jpg` uses the NASA Mars Global Surveyor Mars Orbiter Laser Altimeter [Mission Experiment Gridded Data Record](https://pds-geosciences.wustl.edu/missions/mgs/megdr.html) (MOLA Science Team, Smith et al., 2003). The input is the 32 samples/degree topography grid `megt90n000fb.img`, provided in NetCDF format by Andre L. Belem for the [2022 EGU PyGMT course](https://www.generic-mapping-tools.org/egu22pygmt/mars_maps_extended.html). See the [USGS MOLA data record](https://astrogeology.usgs.gov/search/map/mars_mgs_mola_dem_463m) for the public-domain data policy.

To reproduce this map, download [mola32.nc](https://media.githubusercontent.com/media/andrebelem/PlanetaryMaps/v1.0/mola32.nc) outside the repository. Install NumPy, SciPy and Pillow and run the [relief generator](scripts/build-relief.py) from this package.

```sh
python3 scripts/build-relief.py /path/to/mola32.nc src/assets/mars-relief.jpg
```

The generator aligns the grid with the Viking mosaic, reduces it to 3600 × 1800 and packs two components of an exaggerated surface normal and the elevation into RGB. [Nyx](src/nyx.tsx) uses separate scales for the silhouette and the slopes. The [PlanetaryMaps NetCDF distribution](https://github.com/andrebelem/PlanetaryMaps/tree/v1.0) carries the following notice.

```text
MIT License

Copyright (c) 2022 Andre L. Belem

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Usage

NASA-sourced imagery is used under the [NASA Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). The Mars map is additionally subject to the [JPL Image Use Policy](https://www.jpl.nasa.gov/jpl-image-use-policy/). The repository's MIT license applies to the project code and the original Astra-02 model; it does not replace these image usage conditions, and no ownership of the source imagery is claimed.

The [Portal cover](../../apps/portal/src/components/orbital-cover.webp) is an in-browser still from this experience, reduced from 3840 × 2176 to 1344 × 762 and encoded as WebP at quality 92. The above NASA/Goddard day, cloud and night credits also apply to Pelagos in that still. The [instrument tones and score](src/audio.ts) use original Web Audio oscillators with no samples.
