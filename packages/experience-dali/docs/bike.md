# The roadster, skiff and soundscape

## Construction

The [frame](../src/bike/frame.ts), [transmission](../src/bike/drivetrain.ts), [rider](../src/bike/rider.ts) and [wildlife](../src/wildlife.ts) are editable Three.js models. Opening the route rebuilds them in memory. No Blender files, downloaded models or additional exports are required. The [batch builder](../src/bike/model.ts) and wheel, saddle and rack layouts adapt the [Beijing roadster](../../experience-beijing/src/life/bike.ts), itself descended from the [Shanghai model](../../experience-shanghai/src/life/bike.ts). Hull grain follows the [Suzhou timber](../../experience-suzhou/src/boat/timber.ts) approach. The material maps are seeded noise and grain, 128 × 128 for the bicycle and 512 × 128 for the boat. They supply variation under sunlight and environment reflections.

- The [Pilen city bicycle](https://avantum.bike/pilen/bicicleta-clasica-de-paseo/pilen-classic-barra-alta-y-baja.html) informed the upright riding posture, contrasting saddle, fenders, rack and pale tire trim. The [rider's-eye photograph in Die Zeit](https://www.zeit.de/2023/32/fahrradfahrer-hamburg-strassenverkehr-strategie) helped frame the hands, bell and brake cables. The frame shape, measurements and gearing are design choices for this fictional roadster.
- In local side elevation, X points forward, Y up and Z right. The roadster's parent rotates this convention to face world −Z. Each wheel has 36 crossed spokes, a 0.355 m rolling radius and an independent axle. The steerable group carries the fork, wheel, basket, bell, grips and levers. The rider's wrists follow the grips. Two-segment inverse kinematics bend each arm towards its wrist and each leg towards a shoe held level on its pedal. A rising torso and head position are approximated through camera movement during mounting. The body uses a first-person torso and articulated limbs. Extreme steering poses can extend the limbs slightly.
- A 44-tooth chainring drives a 20-tooth cog. The crank throw is 165 mm. An instanced chain travels on a closed spline with nominal 12.7 mm link spacing. The one-way clutch freezes the cog, crank, chain and pedals together when the rider coasts. Wheel rotation continues with distance. Grip contact, braking fingers and basket fabric are kinematic approximations.
- A [small boat on Erhai](https://jp.trip.com/moments/detail/dali-city-1445616-143291297/) informed the low wooden silhouette. The boat has 5 m curved strakes, cross benches, a paddle, fenders and a coiled line. Bob, pitch and roll use a wave phase and local wind strength. The mooring line spans a fixed jetty post and the moving stern, with sag decreasing as the endpoints separate. It does not solve hull buoyancy or rope tension.
- [Little egret takeoff photography](https://www.birdsbase.com/bbis_test/heb/spec.jsp?id=102) informed the black legs, yellow feet and folded white wings. Six birds at each of two shallow sites use separate shoulder, wrist, neck and leg transforms. The wing tips lag the main stroke. Within 28 m, staggered starts leave small rings and droplets. The flock skims the lake and climbs offshore. Leaving the area by 88 m re-arms the encounter.

The external references above are for study. The project distributes no media from them.

## Motion model

[Trip](../src/motion.ts) supplies the road grade, headwind, surface roughness and control inputs to [Bike](../src/bike.ts) every 10 ms. Values below are tuning parameters for a short interactive ride.

| Parameter | Value |
| --- | --- |
| Total moving mass | 86 kg |
| Wheelbase | 1.10 m |
| Pedal force | Up to 115 N at startup, then a 139 W power envelope with a two-pulse crank modulation |
| Rolling resistance coefficient | 0.006 to 0.017 |
| Air density and equivalent drag area | 1.01 kg/m³ and 0.61 m² |
| Braking | Up to 4.65 m/s² in addition to passive losses |
| Steering | Up to 0.61 rad at low speed, with a 3.8 m/s² lateral acceleration target |

The signed quadratic drag uses ground speed plus headwind. The grade term is −9.81 sin(arctan(grade)) m/s². A stationary rider can hold the bicycle with one foot down. Steering sets yaw rate from speed times the tangent of steer angle divided by wheelbase. Roll follows the equilibrium bank angle with a damped response. The approximation assumes rolling contact and omits tire slip, crashes and separate front and rear brake balance.

## Sound

The [mixer](../src/audio.ts) builds all signals using Web Audio, with the spatial source and short delay approach from [Shanghai](../../experience-shanghai/src/audio.ts). The [freewheel recording description by stib](https://freesound.org/people/stib/sounds/494328/) is a reference for comparing a spin-up to unloaded coasting. All impacts here are synthesized. There are no embedded recordings or speech dependencies.

A procedural impact train represents 18 ratchet clicks per wheel turn when coasting, or 20 chain engagements when pedalling. Playback speed follows the wheel while bandpass resonances stay fixed. Brake rub and rough-road bumps use separate voices. Bell strikes excite a cluster of decaying partials. The wind bus uses the relative velocity vector for both timbre and stereo balance. Other sources include leaves upwind, reeds, shore wash, a gate, chime, cloth, footsteps, distant domestic sounds, wood creaks and the birds' encounter clock. Delay returns diminish on leaving the village. Shelter is approximated by the shared wind field and location-dependent mix, with no acoustic ray tracing.

Audio starts from a user gesture. For an offline render, call `createMix(offlineAudioContext)` once and pass its returned function the camera, bicycle, walking speed, sampled wind, volume, simulation time and output time in seconds for each sample of the trip. Start offline rendering once all events have been scheduled.

## Checks

Run the [motion tests](../tests/bike.test.mjs) from the repository root with Node 24.

```sh
node --experimental-strip-types --test packages/experience-dali/tests/bike.test.mjs
```

Eight seconds of full input from rest on flat ground at roughness 0.3 and zero wind reached 15.46 km/h. A further eight seconds of coasting reduced this to 11.40 km/h without advancing the crank. The tests also check grade, opposing and following wind, braking, restart, steering symmetry and recovery.

An isolated Chromium WebGL 2 review with SwiftShader at 1260 × 700 checked the parked frame, the grip and knee views, the descending camera, the mooring line and the sequence from folded wings to flight. It led to changes in shoulder placement, viewing distance on slopes, deck height and the skiff's offset from the pier. A 20 s, 48 kHz stereo offline render exercised pedalling, ringing, coasting, braking and stopping. The left channel peaked at 0.133 on a linear scale with volume 0.84. This is a signal check for that test sequence only.
