// Coordinates are metres. Progress s increases downhill along world -Z.
export const level = (s: number) => -0.065 * Math.min(s, 350);
export const grade = (s: number) => (s < 350 ? -Math.atan(0.065) : 0);
export const pickup = 74;
export const crossing = 370;
export const destination = 394;
export const curb = 4.5;
export const facade = 7;
export const step = 0.14;

export type Source = (x: number, y: number, z: number, color: number, power: number) => void;
