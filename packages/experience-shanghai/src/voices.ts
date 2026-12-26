import type { Walker } from "./walk";

// Local playback only. Speech synthesis runs outside the browser's Web Audio
// graph, so estimate attenuation here and leave the silent version intact.
export function voices() {
  const synth = window.speechSynthesis;
  let lastEvent = -1,
    busy = false,
    radio = false,
    lastKitchen = -20,
    lastBroadcast = -20;
  const available = () =>
    synth?.getVoices().filter((v) => v.localService && /^(zh|cmn|wuu)/i.test(v.lang)) ?? [];
  function stop() {
    if (busy) synth?.cancel();
    busy = false;
  }
  function update(w: Walker, volume: number, active: boolean) {
    const e = w.event,
      prev = lastEvent;
    lastEvent = e;
    if (w.time < lastKitchen) lastKitchen = -20;
    if (w.time < lastBroadcast) lastBroadcast = -20;
    if (e < prev || volume <= 0 || (radio && !w.radio)) stop();
    if (!synth || !active || volume <= 0) return;
    function speak(text: string, level: number, pitch: number, rate: number, role: number) {
      if ((synth.speaking || synth.pending) && !(busy && role === 1)) return;
      const local = available();
      const voice = local[role % local.length];
      if (!voice) return;
      const line = new SpeechSynthesisUtterance(text);
      line.voice = voice;
      line.lang = voice.lang;
      line.pitch = pitch;
      line.rate = rate;
      line.volume = Math.min(1, volume * level);
      line.onend = line.onerror = () => {
        busy = synth.pending;
      };
      radio = role === 3;
      busy = true;
      synth.speak(line);
    }
    if (prev < 13.3 && e >= 13.3) {
      const r = Math.hypot(w.eyeX - 5.9, w.eyeZ + 55.35, 3.33);
      speak("阿爸！", 2.65 / r, 1.43, 1.14, 0);
    } else if (prev < 14.42 && e >= 14.42) {
      const r = Math.hypot(w.eyeX - 3.11, w.eyeZ + 55, 0.7);
      speak("哎，回来啦。", 1.68 / r, 0.86, 1.18, 1);
    }
    const kitchen = Math.hypot(w.eyeX + 8.42, w.eyeZ + 35);
    if (kitchen < 2.9 && w.time - lastKitchen > 42) {
      lastKitchen = w.time;
      speak("菜洗好了，吃饭了。", 0.175, 0.98, 1.06, 2);
    }
    if (w.radio && Math.hypot(w.eyeX + 0.2, w.eyeZ + 82.6) < 3.22 && w.time - lastBroadcast > 35) {
      lastBroadcast = w.time;
      speak("上海市区，明天晴到多云，午后局部有雷阵雨。", 0.099, 0.93, 1.04, 3);
    }
  }
  return { update, stop, available };
}
