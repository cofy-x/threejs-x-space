// Import from the camera lab's console. This exercise reads the actual WebGL
// framebuffer and calls the production study. No additional test renderer.
function check(value, message) {
  if (!value) throw new Error(message);
}

function movement(study) {
  const state = {
    time: 0, speed: 1, playing: true, reduced: false, effects: true, mode: "run", selected: "",
    shot: "hero", explode: 0, intro: 1, cover: false, reserve: 1, turns: 0, options: {}, pattern: [],
  };
  const get = name => study.model.getObjectByName(name);
  const fan = ["Fan","BoosterRotor","LowTurbineRotor","LowShaft"].map(get);
  const high = ["CompressorRotor","HighTurbineRotor","HighShaft"].map(get);
  const fixed = ["BoosterStator","CompressorStator","HighTurbineStator","LowTurbineStator"].map(get);
  const train = ["Inlet","FanCase","Fan","Bypass","Booster","Compressor","Burner","HighTurbine","LowTurbine","Nozzle"].map(get);
  const errors = [];
  function angle(obj, expected) {
    const d = obj.rotation.z - expected;
    const error = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
    check(error < .000001, obj.name);
    errors.push(error);
  }

  study.update(state);
  study.model.updateMatrixWorld(true);
  const initial = new Map();
  study.model.traverse(n => initial.set(n.uuid, n.matrixWorld.clone()));
  for (let i = -150; i <= 630; i++) {
    const time = i * 16 / 480;
    for (const speed of [.025,0,1,-12]) {
      const selected = i%2 ? "blade" : "";
      study.update({ ...state, time, speed, selected, playing: speed !== 0, mode: selected ? "follow" : "run" });
      for (const n of fan) angle(n, -time * Math.PI / 2);
      for (const n of high) angle(n, -time * Math.PI * 17/8);
      for (const n of fixed) angle(n, 0);
    }
  }
  for (const time of [0,.049,11.53,3.3,-9.29,16,4.1,0]) {
    for (let i = 0; i <= 160; i++) {
      const explode = 1 - Math.abs(80-i)/80;
      study.update({ ...state, time, explode, mode: "explode", options: { flow: 3 } });
      study.model.updateMatrixWorld(true);
      for (const n of [...high, ...fan, get("NearCowl"), get("Accessories"), get("Inlet")]) {
        check(n.matrixWorld.elements.every(Number.isFinite), n.name);
      }
      check(train.every((n,j) => !j || n.position.z <= train[j-1].position.z), "Separation order");
    }
  }
  study.update(state);
  study.model.updateMatrixWorld(true);
  study.model.traverse(n => check(n.matrixWorld.equals(initial.get(n.uuid)), "Reassembly of " + n.name));
  for (const part of study.parts) {
    for (let casing = 0; casing <= 2; casing++) {
      study.update({
        ...state, shot: "interior", time: 8.71, mode: "follow", selected: part.id,
        isolated: true, options: { casing, flow: 3 },
      });
      let visible = 0;
      for (const group of part.nodes) {
        for (let p = group; p; p = p.parent) check(p.visible, "Hidden " + p.name);
        group.traverseVisible(n => { if (n.isMesh) visible++; });
      }
      check(visible > 0, "Isolation of " + part.id);
    }
  }
  return {
    clockSamples: 781 * 4, separations: 8 * 161, isolations: study.parts.length * 3,
    maxError: Math.max(...errors),
  };
}

function shutter({ canvas, sample }) {
  const gl = canvas.getContext("webgl2");
  const width = 672, height = 382, size = width * height;
  // Interior of the frontal annulus, excluding spinner and stationary lip.
  const indices = [];
  for (let i = 0; i < size; i++) {
    const x = i%width - width * .5;
    const y = Math.floor(i/width) - height * .532;
    const r = Math.hypot(x,y);
    if (r > 50 && r < 92) indices.push(i);
  }
  const data = new Uint8Array(size*4);
  function luminance(time, speed) {
    sample({ shot: "intake", width, height, speed, time, effects: false, playing: true, view: { auto: false } });
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return indices.map(i => data[4*i]*.2126 + data[4*i+1]*.7152 + data[4*i+2]*.0722);
  }
  function difference(a,b) {
    return a.reduce((sum,x,i) => sum + Math.abs(x - b[i]), 0) / a.length;
  }
  const first = luminance(.173,0);
  const sharp = difference(first, luminance(.373,0));
  const averaged = difference(luminance(.173,12), luminance(.373,12));
  const repeated = difference(first, luminance(.173,0));
  check(sharp > 1, "Test region must include visible blades");
  check(averaged < sharp*.4, "Blade shutter at maximum speed");
  check(repeated < .1, "The same time with fixed exposure must reproduce the same photograph");
  return { sharp, averaged, repeated };
}

export function audit(review) {
  try {
    return { ...movement(review.study), ...shutter(review) };
  } finally {
    review.sample({ shot: "hero" });
  }
}
