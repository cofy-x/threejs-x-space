# A score for six machines

The first sound is air over metal. A pulse begins under the last shot of the fan, a small escapement cuts through the bass, and the gate of the projector divides each beat into twelve. When the intermittent mechanism stops on a frame, the picture shows a hummingbird. The next perforations belong to the loom. For the rest of the phrase, follow the bird from film to silk, from silk to the moving feather and finally back to the pins playing the melody.

Open `?piece=finale` or choose **Finale** in the chapter index. At its written tempo the performance lasts 120 seconds, 60 bars of 4/4 at 120 bpm. It opens with or without audio and requires a gesture to enable sound. Reduced motion holds the first frame until Play. Use the handwheel or timeline for rehearsal, the mixer for tempo, mute and solo, and **Direct the camera** or a drag to stay with a particular instrument. The score continues underneath. **Resume camera** returns to the current shot. With a held camera the same subject can also be photographed after another machine has entered.

## Cut sheet

The [score](../src/motion.ts) holds 39 cues. Each start includes its first frame and excludes the next cue's boundary. The [director](../src/score.ts) works with the chapter's actual lenses, moving targets and lights. The table follows the 120 bpm version. The MP4 chapter marks group these cuts into nine passages.

| Seconds | Subject and edits |
| --- | --- |
| 0–12 | Breath. Read a brushed blade at 0, the full nacelle at 4 and a circular intake at 9. |
| 12–24 | Pulse. Cut to the matching timing pulley at 12, open to both banks at 14, then move below the heads at 18 and along the crank at 21. |
| 24–36 | Time. Escapement at 24, carriage at 26, complete watch at 30 and train at 34. |
| 36–48 | Light. Shutter at 36, full booth at 38, registered film at 42 and Life on the screen at 44. |
| 48–60 | Weave. Card apertures at 48, entire loom at 51, the shuttle at 54 and the brocade at 57. |
| 60–76 | Life. Cylinder at 60, gearing at 64, wings opening at 66, flight at 70 and the visit to the pearl at 73.5. |
| 76–98 | Return. Enter the engine at 76. Follow valves at 79, case back at 82, gate mechanism at 86, silk at 90 and the automaton drive at 94. |
| 98–108 | Tutti. One bar each for fan, engine, balance, screen and fabric. |
| 108–120 | Coda. Flight at 108, drum at 112, full case at 115 and the final wing at 117. The air dies away under the high voices. |

Each angle combines a small sweep, a dolly move and a vertical correction about the focus target. Light travel follows the cut direction. The film uses the Life print even if the lamp was switched off in the individual study. The watch starts the concert at 88% charge. The automaton is wound off camera between appearances. Its musical phase remains continuous. Edits to the pin drum survive entry into the concert. A loom card belongs to the loom alone.

## One clock

[Transport](../src/motion.ts) integrates speed analytically. For a target speed `r`, initial speed `v` and time constant `τ`, the displacement in a real interval `t` is `r t + (v − r) τ (1 − exp(−t/τ))`. The fan coasts with `τ = 0.67 s`, the projector with 0.24 s and the remaining mechanisms with 0.075 s. The openings use fixed 1/120 s integration segments for variable-rate passages. The display can skip a frame without changing crank phase. A reverse seek samples a past pose and leaves stored spring energy unchanged.

At normal chapter speed the gestures have these meanings. One step advances the indicated amount of local time. Shift reduces handwheel displacement by ten. The watch crown and the automaton key also have a winding action.

| Instrument | Opening | One turn | One step | Upper rate |
| --- | ---: | ---: | ---: | ---: |
| Fan | 11 s | 4 s | 1/48 s | 12× |
| Crank | 14 s | 1 s | 1/72 s | 5× |
| Watch | 13 s | 2 s | 1/80 s | 4× |
| Film | 14 s | 1/24 s | 1 picture | 2× |
| Loom | 13 s | 0.5 s | 1 pick | 6× |
| Automaton | 16 s | 2 s | 1/64 s | 3× |
| Conductor | — | 4 s | 0.25 s | 180 bpm |

The separate studies go down to 0.025×. The conductor ranges from 60 to 180 bpm. With sound on, the AudioContext clock drives the player. While muted, a monotonic performance clock takes over. A 25 ms timer supplements display callbacks. If the audio device does not complete its start within four seconds, the player discards the suspended context. Playback continues on the visual clock and the same button offers another attempt. The [scheduler](../src/sound/live.ts) integrates the same speed law in slices up to 50 ms, queuing 3.5 s for the ensemble and shorter windows for single instruments. Pause, seek, retiming, tab visibility and edits cancel obsolete contacts. The score uses half-open event windows. Manual forward travel sounds the new detent and leaves the starting one silent.

## Prepare the next cut

[Standby selection](../src/motion.ts) reads the upcoming camera cuts. The concert caches compressed GLBs only while it owns the stage. The [presenter](../src/stage/presenter.ts) prepares the next different study up to five score seconds in advance, or five real seconds when moving faster than the default. An operator holding a camera keeps the current score subject on standby.

During High playback, two changes separated by at most 2.2 real seconds can reserve a second standby within the same window. This covers the fast return at the end without keeping the six decoded models open at once. Pausing, taking over the camera or using Balanced or Performance keeps only one standby. The [warm-up renderer](../src/stage/preload.ts) submits one group of materials sharing a program per update, giving priority to the closest change. A background failure gets another attempt at the cut. If the incoming subject is unavailable, the player holds the clock, cancels the outgoing sounds and resumes from the same phase when ready.

## Orchestration

[Events](../src/sound/events.ts) derive from the same angles and rows as the animation. [Voices](../src/sound/voices.ts) synthesize their samples at the active context rate. Each voice has a separate dynamics envelope, live gain and stereo position. Muting or soloing acts immediately on queued material. A solo respects written rests. In a single study the direct sound follows camera bearing and grows closer at macro distance. The ensemble maintains a fixed seating plan.

| Source | Contact or oscillator | Position |
| --- | --- | ---: |
| Breath | Filtered air with 36.75, 73.5, 294 and 882 Hz partials. Rate and written swells vary continuously. | −0.13 |
| Pulse | Six releases per second. Alternating banks carry a low resonant stroke, a falling transient and delayed metal contact over a repeating D ground. | +0.05 |
| Time | Eight alternating pallet contacts per second. The winding click has a separate resonance. | −0.41 |
| Light | 24 registrations per second with every sixth contact accented. A quieter loop carries drive friction. | +0.41 |
| Weave | A pick every 0.5 s. Cross the stereo field at offset 0.14 s, then sound the beater at 0.375 s. | −0.27 |
| Life | 64 columns turn in 16 seconds. The eight rows are D5, E5, F♯5, A5, B5, D6, E6 and F♯6. A column can contain silence, a single tongue or a chord. | +0.19 |

The room response is a generated stereo impulse, 0.87 s long. A soft compressor uses a −12 dB threshold, 7 dB knee, 3.5 ratio, 4 ms attack and 170 ms release. The offline print uses a higher master gain and fades the last 1.25 s. The individual browser demonstrations retain the live performance and actual frame cadence.

## Capture a performance

Complete the [browser setup](verification.md) first. Keep the development server on port 5177 for photographing the renderer and the production preview on port 4177 for operating the exhibition. Commands below start inside the experience package and use a fresh directory. FFmpeg with libx264 and AAC and its companion ffprobe should be on the path.

```sh
work="$(mktemp -d)"
export OPUS_ART="$work/art"
node scripts/film.mjs
node scripts/plates.mjs
node scripts/photographs.mjs "$work/photographs"
node scripts/demonstrate.mjs "$work/demonstrations"
OPUS_SIZE=1280x800 node scripts/live.mjs "$work/concert.json" "$work/live"
```

- [film.mjs](../scripts/film.mjs) photographs four original shorts. [plates.mjs](../scripts/plates.mjs) exposes the six index plates, two loading frames and the Portal cover. `OPUS_ART` stages both in a scratch directory. Review the staged prints before replacing the corresponding assets. Without that variable these two tools write directly to the owning folders. Reload the projector after updating a print and repeat its plate.
- [photographs.mjs](../scripts/photographs.mjs) saves 65 PNGs from the WebGL scene, including six vertical exposures. Use `OPUS_PLATES=hero,macro` and a chapter ID after the directory to select just those shots. The 4K photographs are separate from the 2560 × 1440 engineering, explode, follow and section views.
- [demonstrate.mjs](../scripts/demonstrate.mjs) controls the production page in real time, including the opening, sound, playback, inspection and chapter-specific actions. [screencast.mjs](../scripts/screencast.mjs) records the Chromium page through CDP and taps its AudioContext into MediaRecorder. Frames are timestamped. The 30 fps distribution copy holds the latest real frame between updates. No interpolation speeds up the motion. The sound pass aligns the captured bus to the first image, applies one level correction per take and adds a short ending fade. It measures the decoded AAC and reduces gain from the original recording until transient peaks stay at or below −2 dBTP. Use `OPUS_RAW` to redirect the intermediate frames.
- [live.mjs](../scripts/live.mjs) observes the complete running concert. Supplying the second path also records the browser interface, the live audio bus and the interval from Play through the last frame. The output is `live/finale.mp4`. The subdirectory `live/finale` holds the original captures and timestamps. Omit the second path for timing tests without capture overhead. Use `OPUS_TEMPO=60` or `OPUS_TEMPO=180` for additional passes at the two endpoints.

The clean performance print removes the user interface. Allow around 110 GB of free space for the intermediate RGBA images and encodes. The following sequence takes a full set of 7,200 separate GPU exposures in WebGL at 60 samples per second of score time. This can run much more slowly than playback.

```sh
node scripts/audio.mjs "$work/score.wav"
OPUS_FORMAT=png OPUS_FPS=60 OPUS_SIZE=3840x2160 \
  node scripts/concert.mjs "$work/frames"
node scripts/master.mjs "$work/frames" "$work/score.wav" "$work/films"
node scripts/check-film.mjs "$work/films" "$work/concert-prints.json"
```

[concert.mjs](../scripts/concert.mjs) uses the same draw function, mechanism updates, score, HDR lighting, moving lenses and display shader as the exhibition. The shot boundary resets lens history. No composite of prerendered device layers is involved. On a large machine split work by supplying disjoint chapter IDs after the folder or a comma-separated list of cue start seconds in `OPUS_STARTS`. A cue should stay in one process to preserve lens history. Each frame has a unique score index. For a quick rendering test use `OPUS_LIMIT=30` and a separate destination.

[audio.mjs](../scripts/audio.mjs) renders the original arrangement in a browser OfflineAudioContext with the default cylinder. Eight-second blocks keep the graph bounded. It checks sample levels and exports a 48 kHz, stereo 16-bit WAV with 5,760,000 samples per channel. Small floating-point differences can round one sample to a neighboring 16-bit value. [master.mjs](../scripts/master.mjs) checks the sequence, PNG dimensions and WAV header, decodes the frames, converts full-range RGB to video-range BT.709 and writes H.264 at 3840 × 2160 and 1920 × 1080. Both copies carry stereo 256 kbit/s AAC and chapter marks. It verifies duration, stream dimensions, sample rate, frame count and chapter timings using ffprobe. Choose a fresh output directory for each run.

## Film all six openings

The overture is a second edit with the six original opening moves in exhibition order. In the same shell, use a fresh set of paths. Keep the concert and the opening frames in different directories. Set aside roughly 80 GB for the UHD intermediates.

```sh
(
  export OPUS_OPENINGS=1 OPUS_FORMAT=png OPUS_FPS=60 OPUS_SIZE=3840x2160
  node scripts/concert.mjs "$work/entrances"
  node scripts/audio.mjs "$work/entrances.wav" "$work/entrances"
  node scripts/master.mjs "$work/entrances" "$work/entrances.wav" "$work/overture"
  node scripts/check-film.mjs "$work/overture" "$work/openings.json" "$work/entrances"
)
```

The [print order](../scripts/print-order.mjs) reads the opening lengths from the chapter catalogue. The cuts land at 0, 11, 25, 38, 52 and 65 seconds. The six camera paths run for 81 seconds in all. In this edit the projector carries the original fan print. Each opening resets the lens and follows the same hold, ramp, spring reserve, lighting sweep and path as Replay opening in the player. To distribute the 4,860 frames across render processes, pass different piece names after the frame directory. Keep each opening in one process to preserve its camera history.

The capture saves a JSON track per machine beside the numbered frames. Each row holds the mechanical time at both sides of the shutter interval, speed, focal length, focus distance and stereo bearing. The [opening mix](../scripts/opening-sound.mjs) uses these exact half-open intervals to schedule the same contact samples used in a solo study. Mapping a contact back into the exposure by its fractional position keeps the V12 in time during slow motion. The bearing and distance update the direct sound and room return. The edit adds a low air tone under the motionless blade and a click as the projector switch reaches its stop. Each room has its own level and a 340 ms release before the cut.

The result includes 4K and 1080p copies with six chapter marks. The [individual clips](../scripts/opening-clips.mjs) copy encoded pictures from the 1080p master at these keyframes. Each gets its own AAC track from the corresponding 48 kHz PCM range so another instrument cannot leak across an audio packet boundary. [English captions](../scripts/opening-captions.mjs) accompany the complete overture and the individual clips. Each separate WebVTT track starts at zero. The interactive player does not request any of these files.

[check-film.mjs](../scripts/check-film.mjs) decodes the finished pictures and sound. It verifies one presentation timestamp every 1/60 s, each camera cut on a keyframe, BT.709, the channel layout, decoded audio levels and the duration of both streams. It checks for black intervals of 60 ms or longer and freezes of 550 ms or longer. For the six openings it compares every H.264 packet against its place in the 1080p master in display order. Passing the optional folder of camera tracks also checks the exact sequence of mechanical strikes against the continuous interval from rest. Keep the small JSON files to repeat this check after removing the intermediate PNGs.

## The working parts

A third print keeps the camera still. Each instrument gets three views. The first shows the drive, the second separates and reassembles the moving device, and the last shows what it drives. For Life, stay with the assembled music box through one uninterrupted 16-second cycle. The [camera list](../scripts/fixed-camera.mjs) sets the speed and manual exposure for every shot. The assembly move follows the player's three seconds out, two seconds open and three seconds back. It samples the separation at the center of each shutter interval. The mechanical clock continues through both cuts.

| At | Study | Speed | First view | Final view |
| ---: | --- | ---: | --- | --- |
| 00:00 | Breath | ½ | Inlet | Blade surfaces |
| 00:16 | Pulse | ½ | Pistons | Valve train |
| 00:32 | Time | ½ | Gear train | Exposed escapement |
| 00:48 | Light | ⅛ | Geneva cross | Film gate |
| 01:04 | Weave | ½ | Punched cards | Shuttle |
| 01:20 | Life | 1 | Pin drum | Complete automaton |

The photographic effects, light sweep, automatic exposure and decorative particles stay off. The image retains the studio, shadows, occlusion, material shading, anti-aliasing and display transform. Each [capture](../scripts/concert.mjs) checks the camera's world and projection matrices against the first frame of the shot. This locks even the preset that usually follows the hummingbird's rise. The soundtrack uses the same event intervals, with the gate slowed to three strokes per second. The print omits the overture's switch and ventilation cues.

Use an empty folder with space for roughly 100 GB of temporary images. In the shell used for the other prints, run the following commands.

```sh
(
  export OPUS_LOCKED=1 OPUS_FORMAT=png OPUS_FPS=60 OPUS_SIZE=3840x2160
  node scripts/concert.mjs "$work/locked"
  node scripts/audio.mjs "$work/locked.wav" "$work/locked"
  node scripts/master.mjs "$work/locked" "$work/locked.wav" "$work/parts"
  node scripts/check-film.mjs "$work/parts" "$work/mechanisms.json" "$work/locked"
)
```

As with the overture, assign **whole instruments** to separate capture processes if desired. Use the same empty destination. Keep the six JSON files beside the frames until the sound mix and verification are complete. The [film check](../scripts/check-film.mjs) verifies the frame times, 18 camera locks, focus, manual exposure, mechanical clock, assembly travel, 27 caption cues and contact counts against the score. Both films contain 6,720 exposures in 112 seconds. All three film edits are independent of the browser's interactive mode.

## Listen to individual voices

The third argument of [audio.mjs](../scripts/audio.mjs) selects an instrument. Run these commands in the same shell to print all six voices and the written score.

```sh
node scripts/score.mjs "$work/listening"
for instrument in turbofan v12 tourbillon projector loom hummingbird
do
  node scripts/audio.mjs "$work/listening/$instrument.wav" "$instrument"
done
```

Every WAV starts at bar one and retains the same 120 seconds of rests, level changes, stereo placement and room response as the ensemble. The master compressor processes each solo on its own, so summing the six files can differ from the ensemble print.

[score.mjs](../scripts/score.mjs) writes `score.json` with the 39 camera cuts, a fader value every 50 ms and 3,860 contacts inside the audible envelopes. Air and motor sound run continuously under their own faders. The file also contains each cylinder pin as a bit in one of 64 column masks. `OPUS-Cylinder.mid` is a single-track Standard MIDI File of one 16-second turn at 480 ticks per quarter note. The [round-trip test](../scripts/sound.test.mjs) decodes its note events and checks all pin positions, including chords and silent columns.

Check the [measured results](verification.md) for the separate live browser pass. A 60 fps fixed-clock print measures the score on a reproducible timeline. The production visit records the actual delivery cadence, resource waits and scheduled audio contacts on the review machine.
