import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { openingCaptions } from "./opening-captions.mjs";

// Each entrance starts on a forced keyframe. Copy exactly its encoded pictures
// and take the corresponding PCM samples before encoding a fresh AAC track.
// This avoids clipping on AAC packet boundaries or a second video encode.
export async function separateOpenings(video,audio,folder,order) {
  await mkdir(folder,{recursive:true});
  await writeFile(resolve(folder,"..",order.name+"-English.vtt"),openingCaptions(order));
  const work = await mkdtemp(resolve(folder,"trim-"));
  const encode = (...args)=>execFileSync("ffmpeg",["-v","error","-nostdin","-n","-xerror",...args]);
  try {
    for (const [i,{ start,end,piece }] of order.cues.entries()) {
      const length = end-start;
      const fragment = resolve(work,piece+".mp4");
      const file = resolve(folder,piece+".mp4");
      encode("-ss",String(start),"-i",video,"-map","0:v:0","-map_chapters","-1","-map_metadata","-1",
        "-c:v","copy","-frames:v",String(length*60),fragment);
      encode("-i",fragment,"-ss",String(start),"-t",String(length),"-i",audio,
        "-map","0:v:0","-map","1:a:0","-metadata","title=OPUS · "+order.chapters[i].title,
        "-c:v","copy","-c:a","aac","-b:a","256k","-movflags","+faststart",file);
      const { streams }=JSON.parse(execFileSync("ffprobe",["-v","error","-of","json","-show_streams",file]));
      assert.equal(streams.length,2);
      assert.equal(+streams[0].nb_frames,length*60);
      assert.equal(streams[0].r_frame_rate,"60/1");
      assert.equal(streams[0].width,1920);
      assert.equal(streams[0].height,1080);
      assert.equal(+streams[1].sample_rate,48000);
      assert.equal(streams[1].channels,2);
      for (const track of streams) {
        assert.equal(+track.start_time,0);
        assert.equal(+track.duration,length);
      }
      await writeFile(resolve(folder,piece+".vtt"),openingCaptions(order,piece));
      console.log(piece, length,"seconds",length*60,"pictures");
    }
  } finally { await rm(work,{ recursive:true,force:true }); }
}
