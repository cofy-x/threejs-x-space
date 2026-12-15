/** Time belongs to the exhibit controller. Every bearing can be sampled independently. */
export const fanCount = 18;
export const ratio = 17 / 4;
export const tau = Math.PI * 2;
export const lowDrive = ["Fan", "LowShaft", "BoosterRotor", "LowTurbineRotor"] as const;
export const highDrive = ["CompressorRotor", "HighShaft", "HighTurbineRotor"] as const;

export function smooth(start: number, end: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function phase(seconds: number) {
  // The shortest joint cycle is four fan turns and seventeen core turns.
  const fan = -(seconds % 16) * tau / 4;
  return { fan, core: fan * ratio };
}

export function separate(amount: number) {
  const barrel = smooth(0, .55, amount);
  const rotor = smooth(.22, .82, amount);
  const core = smooth(.39, 1, amount);
  return {
    Inlet: 3.22 * barrel, FanCase: 2.53 * barrel, Fan: 1.53 * rotor,
    Bypass: 1.02 * rotor, Booster: .64 * core, Compressor: .12 * core,
    Burner: -.31 * core, HighTurbine: -.66 * core, LowTurbine: -1.1 * rotor, Nozzle: -1.91 * barrel,
  };
}

export function hinge(angle: number, sign: number) {
  // A point on the upper longitudinal hinge stays fixed throughout the swing.
  return { x: sign * 1.744 * Math.sin(angle), y: 1.744 * (1 - Math.cos(angle)), roll: angle * sign };
}

// The radius of each streamline is constrained at the same axial stations as the model.
const bypass = [
  [4.5, 1.41], [2.51, 1.204], [1.818, 1.135], [1.133, 1.154],
  [.565, 1.164], [0, 1.053], [-.81, 1.015], [-1.42, 1.036], [-2.68, .957], [-4.15, .929],
] as const;
const core = [
  [4.5, .82], [2.51, .722], [1.818, .658], [1.095, .603], [.545, .522],
  [-.336, .497], [-.477, .5], [-.86, .506], [-1.122, .501], [-1.998, .53],
  [-2.68, .356], [-4.15, .278],
] as const;

export function stream(bypassFlow: boolean, t: number, azimuth: number, layer: number) {
  const points = bypassFlow ? bypass : core;
  const z = 4.5 - t * 8.65;
  let r: number = points[0][1];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (!a || !b) continue;
    const u = (z - a[0]) / (b[0] - a[0]);
    r = a[1] + (b[1] - a[1]) * smooth(0, 1, u);
    if (u <= 1) break;
  }
  const compression = smooth(.18, .52, t) * (1 - smooth(.64, .85, t));
  r += layer * (bypassFlow ? .038 : .06 - .044 * compression);
  const angle = azimuth + .27 * smooth(.305, .408, t) - .07 * smooth(.43, .53, t)
    + (bypassFlow ? .16 : .54) * smooth(.57, .88, t);
  return { x: r * Math.sin(angle), y: r * Math.cos(angle), z, r };
}
