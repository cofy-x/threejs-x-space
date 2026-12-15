import { Vector3, type WebGLRenderer } from "three";
import type { Piece } from "../contract";
import { cueAt, standby } from "../motion";
import type { Player } from "../player";
import { concert, concertLight } from "../score";
import { centered, easeComposition } from "./composition";
import { gestures } from "./gestures";
import { ChapterImportError } from "./loader";
import { projection, type Take } from "./projection";
import { adaptiveBudget } from "./sampling";

function photograph(canvas: HTMLCanvasElement, name: string) {
  canvas.toBlob(blob => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `OPUS-${name}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url),5000);
  }, "image/png");
}

export function present(gl: WebGLRenderer, player: Player) {
  const screen = projection(gl,player.quality);
  const canvas = gl.domElement;
  const endGestures = gestures(canvas,player,screen);
  const ratio = adaptiveBudget(player.quality);
  let lastW = 0, lastH = 0, lastRevision = -1, lastSequence = -1;
  let lastMedia: number | undefined;
  let previousSplit = 0, previousIntro = -1, lastCue = -1;
  let loading: Piece | undefined;
  const failedPreview = new Set<Piece>();
  let disposed = false, held = false;
  let files: Map<string,ArrayBuffer> | undefined;
  function prepare(piece: Piece) {
    const initial = player.finale && piece==="projector" ? { film:3 } : player.settings[piece];
    return screen.prepare(piece,{ files, initial });
  }
  const position = { ...centered };
  const direction = new Vector3(), right = new Vector3();
  let stillFrames = 0;
  const uniformSize = (w: number,h: number) => {
    if (canvas.width !== w || canvas.height !== h) gl.setDrawingBufferSize(w,h,1);
  };

  function request(piece: Piece) {
    if (loading === piece) return;
    loading = piece;
    failedPreview.clear();
    player.loading = true;
    player.sound.stop();
    player.notify();
    screen.retain(piece);
    prepare(piece).catch(error => {
      if (disposed || loading !== piece) return;
      console.error("OPUS study could not load",error);
      if (error instanceof ChapterImportError) {
        player.fail("A chapter file could not load. Try again or reload the page to get the latest version.", "module");
      } else {
        player.fail("This study could not load. Check your connection and try again.");
      }
    });
  }

  function frame(w: number, h: number, dt: number) {
    if (disposed || w <= 0 || h <= 0 || player.error || document.hidden || gl.getContext().isContextLost()) return;
    if (player.finale) files ??= new Map();
    else files = undefined;
    player.tick(false);
    const clock = player.transport;
    const cue = cueAt(clock.time);
    const wanted = player.finale && !player.handoff ? cue.piece : player.piece;
    const study = screen.select(wanted);
    if (!study) {
      request(wanted);
      return;
    }
    const fresh = player.study !== study;
    const buffering = player.loading;
    if (fresh) {
      loading = undefined;
      player.mounted(study,wanted);
    }
    if (player.finale) {
      const rapid = player.quality==="high" && clock.playing && !player.handoff;
      const queue = standby(wanted,clock.time,clock.rate,rapid);
      screen.retain(wanted,...queue);
      let warming = false;
      for (const next of queue) {
        if (screen.loaded.includes(next)) {
          // Keep shader work to one program per display update.
          if (!warming) warming = screen.warm(next);
        } else if (!failedPreview.has(next) && !screen.preparing(next)) {
          // The foreground loader will retry a missed background request.
          void prepare(next).catch(error => {
            if (error?.name !== "AbortError") failedPreview.add(next);
          });
        }
      }
    }
    if (fresh && !player.finale) screen.retain(wanted);
    const moving = (clock.playing || player.cover) && !player.reduced;
    const { scale:dpr,economy,interval } = ratio(fresh?0:dt,w,h,devicePixelRatio,moving,player.automatic);
    const width = Math.max(1,Math.floor(w*dpr));
    const height = Math.max(1,Math.floor(h*dpr));
    const newCue = player.finale && cue.start !== lastCue;
    const jump = player.sequence !== lastSequence;
    const reframing = easeComposition(position,player.composition,dt,fresh || player.reduced);
    const dirty = lastMedia !== study.revision || reframing || fresh || newCue || jump || previousIntro !== player.intro || lastRevision !== player.revision ||
      width !== lastW || height !== lastH || previousSplit !== player.split || player.photograph;
    const still = !clock.playing && (!player.cover || player.reduced) && !player.tour;
    if (still && !dirty && screen.rig.settled && ++stillFrames>2) {
      screen.settle(dt);
      return;
    }
    if (dirty || !still) stillFrames = 0;
    if (jump || (newCue && !player.handoff)) screen.rig.reset(fresh || newCue);
    if (player.handoff && !held && !fresh && !jump) screen.rig.take();
    held = player.handoff;
    const pose = player.pose();
    pose.interval = interval;
    const override = player.finale ? concert(cue,pose,player.handoff ? wanted : undefined) : undefined;
    player.displayFrame = pose;
    const sweep = player.cover ? Math.sin(player.runningTime*.31)*.26 :
      player.intro<1 ? Math.sin(player.intro*Math.PI)*.32 :
      player.finale && !player.handoff ? concertLight(cue,pose.time) : 0;
    const take: Take = {
      frame: pose, view: player.view, width, height, dt, still, lightSweep: sweep, override,
      composition: position, economy,
      outputAspect: player.mode==="photo" ? (w>=h ? 16/9 : 9/16) : undefined,
      immediate: fresh || (newCue && !player.handoff),
    };
    if (player.photograph) {
      player.photograph = false;
      const landscape = w>=h;
      const x = landscape ? 3840 : 2160, y = landscape ? 2160 : 3840;
      uniformSize(x,y);
      screen.draw({ ...take,width:x,height:y,still:true,immediate:true,dt:0,composition:centered,economy:false });
      photograph(canvas,`${wanted}-${pose.shot}`);
    }
    uniformSize(width,height);
    const lens = screen.draw(take);
    if (lens) player.optical = lens;
    if (player.sound.enabled && !player.finale) {
      right.setFromMatrixColumn(screen.camera.matrixWorld,0);
      const target = player.part?.shot.target ?? study.shots.hero.target;
      direction.set(...target).sub(screen.camera.position).normalize();
      player.sound.bearing = direction.dot(right)*.72 + right.z*.14;
    }
    lastW = width; lastH = height; lastCue = cue.start;
    lastRevision = player.revision;
    lastMedia = study.revision;
    lastSequence = player.sequence;
    previousSplit = player.split;
    previousIntro = player.intro;
    if (buffering) player.rebase();
  }

  return {
    screen,
    frame(w: number, h: number, dt: number) {
      try { frame(w,h,dt); } catch (error) {
        console.error("OPUS frame could not render",error);
        player.fail("The image could not be drawn. Try the Performance setting.");
      }
    },
    dispose() {
      disposed = true;
      endGestures();
      screen.dispose();
    },
  };
}
