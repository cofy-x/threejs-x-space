import { pieces, type Chapter, type Piece } from "../contract";
import { clamp, duration, pitches, voiceLevel } from "../motion";
import { contacts, type Contact } from "./events";

const tau = Math.PI*2;
const pan: Record<Piece,number> = {
  turbofan: -.13, v12: .05, tourbillon: -.41, projector: .41, loom: -.27, hummingbird: .19,
};

function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
}

type Mode = [frequency: number, gain: number, decay: number];
function resonance(modes: Mode[], t: number) {
  let value = 0;
  for (const [frequency,gain,decay] of modes) value += Math.sin(tau*frequency*t)*gain*Math.exp(-t/decay);
  return value;
}

const impacts: Record<string, { length: number; modes: Mode[]; noise: number; tail: number }> = {
  pallet: { length: .063, modes: [[3554,.18,.003],[6220,.075,.008],[1838,.045,.014]], noise: .112, tail: .0026 },
  gate: { length: .057, modes: [[425,.115,.006],[1230,.065,.0034],[6654,.035,.0018]], noise: .136, tail: .0048 },
  batten: { length: .38, modes: [[184,.19,.064],[391,.095,.036],[750,.078,.019],[1534,.05,.016]], noise: .15, tail: .024 },
  shuttle: { length: .29, modes: [[632,.06,.025],[1265,.04,.021]], noise: .05, tail: .068 },
  winding: { length: .13, modes: [[990,.17,.008],[3459,.084,.019],[4604,.08,.005]], noise: .19, tail: .009 },
  stroke: { length: .46, modes: [[73.416,.21,.093],[146.83,.11,.049],[289,.04,.023],[1555,.036,.017]], noise: .085, tail: .011 },
};

function sample(ctx: BaseAudioContext, id: string) {
  const note = pitches[Number(id.split("-")[1])];
  const impact = impacts[id];
  const seconds = impact?.length ?? (note ? 2.6 : 4);
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.ceil(rate*seconds), rate);
  const data = buffer.getChannelData(0);
  const rnd = random(id.charCodeAt(0)*353);
  const hz = 440*2**(((note ?? 69)-69)/12);
  let slow = 0, fast = 0;
  for (let i=0;i<data.length;i++) {
    const t = i/rate;
    const white = rnd();
    slow += (white-slow)*.04;
    fast += (white-fast)*.37;
    let value = 0;
    if (impact) {
      value = resonance(impact.modes,t) + (white*.5+fast)*impact.noise*Math.exp(-t/impact.tail);
      if (id === "stroke") {
        value += .26*Math.sin(tau*(55*t+1.41*(1-Math.exp(-56*t))))*Math.exp(-15*t);
        if (t > .042) value += .045*Math.sin(3640*t)*Math.exp(-95*(t-.042));
      }
      if (id === "shuttle") value += (fast-slow)*Math.sin(Math.PI*t/seconds)**3*.1;
      if (id === "batten" && t>.027) value += .044*Math.sin(1970*(t-.027))*Math.exp(-41*(t-.027));
    } else if (note) {
      // A tuned tongue and two inharmonic bending modes, with a very short
      // release transient. Close paired modes produce the gentle beating tail.
      const a = tau*hz*t;
      value = .143*(Math.sin(a)+.36*Math.sin(a*1.0021))*Math.exp(-t*(1.98+hz*.00058))
        + (.061*Math.sin(a*2.012)+.036*Math.sin(a*4.17))*Math.exp(-t*10)
        + .017*Math.sin(a*5.43)*Math.exp(-t*31) + white*.034*Math.exp(-t*320);
    } else if (id === "breath") {
      const edge = Math.min(1, t*120, (seconds-t)*120);
      const wind = (slow*.248+(fast-slow)*.028) * (.87+.13*Math.sin(tau*.75*t)) * edge;
      value = wind + .041*Math.sin(tau*36.75*t) + .031*Math.sin(tau*73.5*t)
        + (.015+.006*Math.sin(tau*.5*t))*Math.sin(tau*294*t)
        + .007*Math.sin(tau*882*t);
    } else {
      value = (slow*.031+(fast-slow)*.012)*Math.min(1,t*150,(seconds-t)*150)+Math.sin(tau*96*t)*.011+Math.sin(tau*192.5*t)*.004;
    }
    const fade = impact || note ? Math.min(1,t*5000) : 1;
    data[i] = value * fade * (impact || note ? Math.min(1,(seconds-t)*250) : 1);
  }
  return buffer;
}

export function orchestra(ctx: BaseAudioContext) {
  const samples = new Map<string,AudioBuffer>();
  const gain = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -12;
  compressor.knee.value = 7;
  compressor.ratio.value = 3.5;
  compressor.attack.value = .004;
  compressor.release.value = .17;
  gain.connect(compressor).connect(ctx.destination);

  const room = ctx.createConvolver();
  const impulse = ctx.createBuffer(2, Math.round(ctx.sampleRate*.87),ctx.sampleRate);
  for (let channel=0;channel<2;channel++) {
    const rnd = random(499+channel);
    const samples = impulse.getChannelData(channel);
    for(let i=0;i<samples.length;i++) {
      const t = i/ctx.sampleRate;
      samples[i] = t<.013 ? 0 : rnd()*Math.exp(-8.4*t);
    }
  }
  room.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = .15;
  room.connect(wet).connect(gain);
  const buses = new Map<Piece,GainNode>();
  const stage = new Map<Piece,StereoPannerNode>();
  // Keep the written dynamics on their own faders. Live solo, mute and
  // distance changes must stay responsive during a queued crescendo.
  const dynamics = new Map<Piece,GainNode>();
  const sources = new Map<AudioBufferSourceNode, { amplifier: GainNode; when: number }>();
  const beds = new Map<Piece,AudioBufferSourceNode>();
  for (const piece of pieces) {
    const voice = ctx.createGain();
    const position = ctx.createStereoPanner();
    position.pan.value = pan[piece];
    stage.set(piece,position);
    const envelope = ctx.createGain();
    dynamics.set(piece,envelope);
    voice.connect(envelope).connect(position);
    position.connect(gain);
    position.connect(room);
    buses.set(piece,voice);
  }

  function burst(piece: Piece, id: string, when: number, level: number, pitch: number, loop = false, balance = 0, travel = 0) {
    if (level <= 0) return;
    let audio = samples.get(id);
    if (!audio) {
      audio = sample(ctx,id);
      samples.set(id,audio);
    }
    const source = ctx.createBufferSource();
    source.buffer = audio;
    source.playbackRate.value = pitch;
    source.loop = loop;
    const amplifier = ctx.createGain();
    amplifier.gain.value = level;
    const bus = buses.get(piece);
    if (!bus) return;
    source.connect(amplifier);
    const image = balance ? ctx.createStereoPanner() : undefined;
    if (image) {
      // Alternate the two banks, follow each crossing of the shed and
      // distribute the comb contacts across the width of the cylinder.
      image.pan.setValueAtTime(balance,when);
      if (travel) image.pan.linearRampToValueAtTime(-balance,when+travel);
      amplifier.connect(image).connect(bus);
    } else amplifier.connect(bus);
    sources.set(source,{ amplifier,when });
    source.onended = () => {
      sources.delete(source);
      source.disconnect();
      amplifier.disconnect();
      image?.disconnect();
    };
    source.start(when);
    if (loop) beds.set(piece,source);
  }

  function schedule(chapter: Chapter, start: number, end: number, clock: number, rate: number, pattern: readonly number[], manual = false) {
    if (rate <= 0) return;
    if (chapter==="finale") {
      for (const [piece, envelope] of dynamics) {
        const level = voiceLevel(piece,start);
        if (!beds.size) {
          envelope.gain.cancelScheduledValues(clock);
          envelope.gain.setValueAtTime(level,clock);
        } else envelope.gain.setTargetAtTime(level,clock,.022);
      }
    }
    contacts(chapter,start,end,pattern,(hit: Contact) => {
      const t = Math.max(ctx.currentTime,clock+(hit.at-start)/rate);
      if (chapter==="finale" && !voiceLevel(hit.piece,hit.at)) return;
      const scale = hit.piece === "hummingbird" ? 1 : clamp(rate**.21,.62,1.43);
      const travel = hit.sample === "shuttle" ? .1035/rate : 0;
      burst(hit.piece,hit.sample,t,hit.level,hit.pitch*scale,false,hit.pan,travel);
    });
    if (manual) return;
    for (const piece of ["turbofan","projector"] as const) {
      if (chapter!==piece && chapter!=="finale") continue;
      if (!beds.has(piece)) burst(piece, piece==="turbofan"?"breath":"motor",clock,1,1,true);
      const loop = beds.get(piece);
      if (!loop) continue;
      const amount = clamp(.74+rate*.26,.65,2.8);
      const pitch = piece==="turbofan" ? amount*(.95+.055*Math.sin(start*.86)+.14*Math.sin(start*.105)) : amount;
      loop.playbackRate.setTargetAtTime(pitch, clock,.062);
    }
  }

  function mix(chapter: Chapter, when: number, volumes: readonly number[], solo: number, proximity: number, bearing = 0) {
    pieces.forEach((piece,i) => {
      const bus = buses.get(piece);
      if (!bus) return;
      // Keep the ensemble in fixed seats. On the gallery floor, pan the
      // direct sound with the camera while leaving the room diffuse.
      const place = chapter === "finale" ? pan[piece] : clamp(bearing,-.68,.68);
      if (chapter === piece || chapter === "finale") stage.get(piece)?.pan.setTargetAtTime(place,when,.05);
      const level = (solo < 0 || solo===i) ? (volumes[i] ?? 1) : 0;
      bus.gain.setTargetAtTime(level * (1+.24*proximity), when,.022);
    });
    wet.gain.setTargetAtTime(.17-.095*proximity,when,.07);
  }

  function cancelFuture(at = ctx.currentTime) {
    for (const envelope of dynamics.values()) envelope.gain.cancelScheduledValues(at);
    for (const bed of beds.values()) bed.playbackRate.cancelScheduledValues(at);
    // A changed pin should not silence a neighbouring tongue still ringing.
    for (const [node,{when}] of sources) {
      if (!node.loop && when>at) {
        node.stop(at);
        sources.delete(node);
      }
    }
  }

  function stop(at = ctx.currentTime) {
    cancelFuture(at);
    // A resting voice may have a loop underneath it. Keep its fader down
    // until the outgoing sources are silent, even at the very last cut.
    for (const envelope of dynamics.values()) envelope.gain.setValueAtTime(1,at+.018);
    for (const [node,{amplifier}] of sources) {
      amplifier.gain.setTargetAtTime(0,at,.003);
      node.stop(at+.018);
    }
    sources.clear();
    beds.clear();
  }

  return { burst, schedule, stop, mix, gain, cancelFuture };
}

export async function perform(pattern: readonly number[], levels: readonly number[], sampleRate = 48000) {
  const context = new OfflineAudioContext(2,duration*sampleRate,sampleRate);
  const sound = orchestra(context);
  sound.gain.gain.value = 1.12;
  sound.gain.gain.setValueAtTime(1.12,duration-1.25);
  sound.gain.gain.linearRampToValueAtTime(0,duration);
  // Add four bars at a time. This also keeps the offline graph bounded
  // when all six mechanisms are sounding together.
  function schedule(from: number) {
    for (let i=from*20; i<Math.min(duration,from+8)*20; i++) {
      const t = i/20;
      sound.mix("finale",t,levels,-1,0);
      sound.schedule("finale",t,t+.05,t,1,pattern);
    }
  }
  schedule(0);
  for (let time=8; time<duration; time+=8) {
    void context.suspend(time-.15).then(()=>{
      schedule(time);
      return context.resume();
    });
  }
  return context.startRendering();
}
