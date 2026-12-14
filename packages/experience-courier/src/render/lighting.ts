import * as T from "three";

const { lerp, smoothstep } = T.MathUtils;
const key = new T.Vector3(1, 0.49, -0.29).normalize();
const rim = new T.Vector3(-0.28, 0.48, 1).normalize();

// A local HDR environment, including the warm return from the paving and
// the cooler, broken light reflected by the clouds. The two SH probes and
// the PMREM use the same incident directions in the same working space.
function studio(gl: T.WebGLRenderer) {
  const width = 256, height = width / 2;
  const radiance = new Uint16Array(width * height * 4);
  const day = new T.SphericalHarmonics3();
  const night = new T.SphericalHarmonics3();
  const dir = new T.Vector3(), sky = new T.Vector3(), blue = new T.Vector3();
  const basis: number[] = [];
  for (let j = 0; j < height; j++) {
    const angle = ((j + .5) / height - .5) * Math.PI;
    const radius = Math.cos(angle), y = Math.sin(angle);
    const weight = radius * 2 * Math.PI ** 2 / (width * height);
    const upper = smoothstep(y, -.06, .18);
    for (let i = 0; i < width; i++) {
      const phi = ((i + .5) / width - .5) * 2 * Math.PI;
      dir.set(Math.cos(phi) * radius, y, Math.sin(phi) * radius);
      const banks = Math.sin(phi * 7 + y * 15) * .048 + Math.cos(y * 22 - phi * 9) * .042;
      const gold = Math.max(0, dir.dot(key)) ** 12;
      const window = Math.max(0, dir.dot(rim)) ** 24;
      sky.set(
        lerp(.31 + banks, .85 - .47 * y + 1.7 * gold, upper),
        lerp(.208 + banks, .74 - .22 * y + .69 * gold, upper),
        lerp(.162 + banks, .82 + .12 * y + .25 * gold, upper),
      ).addScalar(window * .43);
      blue.set(.039 + .092 * upper, .049 + .14 * upper, .102 + .298 * upper);
      T.SphericalHarmonics3.getBasisAt(dir, basis);
      for (let k = 0; k < 9; k++) {
        const solidAngle = (basis[k] ?? 0) * weight;
        day.coefficients[k]?.addScaledVector(sky, solidAngle);
        night.coefficients[k]?.addScaledVector(blue, solidAngle);
      }
      // The small hot disk is specular only. Direct irradiance and
      // occlusion come from the moving, shadow-casting key.
      const disk = Math.max(0, dir.dot(key)) ** 620 * 28;
      const offset = (i + j * width) * 4;
      radiance[offset] = T.DataUtils.toHalfFloat(sky.x + disk);
      radiance[offset + 1] = T.DataUtils.toHalfFloat(sky.y + disk * .65);
      radiance[offset + 2] = T.DataUtils.toHalfFloat(sky.z + disk * .36);
      radiance[offset + 3] = T.DataUtils.toHalfFloat(1);
    }
  }
  const texture = new T.DataTexture(radiance, width, height, T.RGBAFormat, T.HalfFloatType);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.colorSpace = T.LinearSRGBColorSpace;
  texture.needsUpdate = true;
  const filter = new T.PMREMGenerator(gl);
  const reflection = filter.fromEquirectangular(texture);
  filter.dispose();
  texture.dispose();
  return { reflection, day, night };
}

export function createLight(gl: T.WebGLRenderer, scene: T.Scene, hdr: boolean) {
  const stage = hdr ? studio(gl) : null;
  scene.environment = stage?.reflection.texture ?? null;
  const probe = new T.LightProbe();
  const ambient = new T.HemisphereLight(0xe4efff, 0xb29576, stage ? 0 : 1.8);
  const sun = new T.DirectionalLight();
  const fill = new T.DirectionalLight();
  const daylight = new T.Color(0xffddb1), sunset = new T.Color(0xff9053), moon = new T.Color(0x9cb9ff);
  const face = new T.Color(0xffeedf), blue = new T.Color(0xb1d0ff);
  const fog = new T.FogExp2(0xffe2cf, .019);
  const goldHaze = new T.Color(0xffe6d4), roseHaze = new T.Color(0xffb59d), violetHaze = new T.Color(0x6374ab);
  const center = new T.Vector3(11, 2.2, -4.6);
  sun.castShadow = true;
  sun.target.position.copy(center);
  fill.position.set(-9, 9, 13);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: .5, far: 80 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.000135;
  sun.shadow.normalBias = .018;
  sun.shadow.mapSize.setScalar(2048);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  gl.shadowMap.autoUpdate = false;
  scene.add(sun, sun.target, fill, probe, ambient);
  scene.fog = fog;
  let previous = -1;
  return {
    sun,
    update(time: number, t: number, quality: number, viewRange: number, moving: boolean) {
      const warm = smoothstep(t, 0, .72), late = smoothstep(t, .64, 1);
      const width = quality > .82 ? 3072 : quality > .23 ? 2048 : 1024;
      if (width !== sun.shadow.mapSize.width) {
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
        sun.shadow.mapSize.setScalar(width);
        previous = -1;
      }
      if (stage) probe.sh.copy(stage.day).lerp(stage.night, t * .26 + late * .74);
      probe.intensity = lerp(.41, .91, late);
      ambient.intensity = stage ? 0 : lerp(1.6, .82, t);
      scene.environmentIntensity = lerp(.59, .18, .42 * warm + .58 * late);
      fill.color.copy(face).lerp(blue, .33 + .67 * t);
      fill.intensity = lerp(.54, .52, warm);
      sun.position.set(1, lerp(.69, .36, warm) + .32 * late, -.29).normalize().multiplyScalar(40).add(center);
      sun.color.copy(daylight).lerp(sunset, warm).lerp(moon, late);
      sun.intensity = lerp(4.39, 3.14, warm) - late * 1.53;
      fog.color.copy(goldHaze).lerp(roseHaze, warm).lerp(violetHaze, late);
      fog.density = lerp(.0168, .0068, smoothstep(viewRange, 9, 36));
      // Static pauses need no shadow renders. Keep contacts in lockstep
      // with the mechanisms while letting idle flags run at lower cost.
      gl.shadowMap.needsUpdate = previous < 0 || moving || time < previous ||
        time - previous >= (quality < .24 ? .125 : .053);
      if (gl.shadowMap.needsUpdate) previous = time;
    },
    dispose() {
      scene.remove(sun, sun.target, fill, probe, ambient);
      scene.environment = null;
      scene.fog = null;
      sun.shadow.dispose();
      stage?.reflection.dispose();
      gl.shadowMap.autoUpdate = true;
    },
  };
}
