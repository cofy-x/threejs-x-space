import type { Shot, Study } from "../../contract";

export const shots = {
  hero: {
    eye: [3.06, -5.4, 12.69], target: [.06, -.08, .09], lens: 59, roll: .51, aperture: .086,
    portrait: { eye: [4.24, -5.83, 21.61], target: [.12, 0, .08], lens: 48, roll: .14, aperture: .05 },
  },
  macro: {
    eye: [2.46, -3.88, 4.41], target: [0, -.805, .208], lens: 115, roll: .23, aperture: .82,
    portrait: { eye: [2.38, -4.1, 7.96], target: [0, -.802, .201], lens: 118, roll: .06, aperture: .65 },
  },
  section: {
    eye: [8.04, -4.57, 10.4], target: [0, 0, -.085], lens: 72, roll: .39,
    portrait: { eye: [8.3, -4.98, 19.72], target: [.05, 0, 0], lens: 56, roll: .14 },
  },
  explode: {
    eye: [13.9, -4.91, 6.05], target: [0, 0, 0], lens: 65, roll: .04,
    portrait: { eye: [13.8, -2.9, 5.6], target: [0, 0, 0], lens: 24, roll: -1.44 },
  },
  back: {
    eye: [-4.6, -1.6, -13.4], target: [0, 0, -.15], lens: 71, roll: -.46, aperture: .056,
    portrait: { eye: [-4.61, -5.24, -21.7], target: [-.02, 0, -.12], lens: 52, roll: -.15 },
  },
  dial: {
    eye: [0, 0, 14.94], target: [0, 0, 0], lens: 70,
    portrait: { eye: [0, 0, 20], target: [.105, 0, 0], lens: 45 },
  },
  crown: { eye: [6.6, -1.5, 3.85], target: [1.95, 0, .02], lens: 98, roll: .38, aperture: .21 },
  barrel: { eye: [1.92, -2.54, 5.6], target: [0, .749, .031], lens: 105, roll: -.26, aperture: .26 },
  train: { eye: [-3.07, -1.26, -5.84], target: [-.309, -.17, -.314], lens: 100, roll: -.29, aperture: .26 },
  third: { eye: [1.7, -2.51, -4.04], target: [-.638, -.564, -.271], lens: 101, roll: .305, aperture: .25 },
  escapement: {
    eye: [.37, -1.28, 4.51], target: [0, -.858, -.073], lens: 95, roll: .055, aperture: .135,
    portrait: { eye: [.36, -1.2, 8.08], target: [0, -.858, -.07], lens: 74, roll: .04, aperture: .25 },
  },
  balance: { eye: [1.82, -2.16, 3.79], target: [0, -.86, .154], lens: 108, roll: -.31, aperture: .77 },
  jewel: { eye: [.28, -1.48, 1.67], target: [0, -.858, .272], lens: 137, roll: -.31, aperture: 1.29 },
  hands: { eye: [2.623, -1.82, 5.73], target: [.061, -.028, .347], lens: 105, roll: .4, aperture: .195 },
  reserve: { eye: [3.5, -1.25, 3.48], target: [1.006, -.706, .24], lens: 113, roll: .43, aperture: .22 },
} satisfies Study["shots"];

export const opening: (Shot & { at: number })[] = [
  { at: 0, ...shots.jewel },
  { at: .17, eye: [-.119, -1.975, 2.64], target: [.061, -.852, .268],
    lens: 139, roll: -.085, aperture: 1.21, focus: 2.715 },
  { at: .33, eye: [-1.755, -1.312, 2.74], target: [-.661, -.516, .245],
    lens: 122, roll: .195, aperture: 1.29 },
  { at: .44, eye: [-1.25, -.342, 2.14], target: [-.412, -.601, -.063],
    lens: 86, roll: .289, aperture: 1.14 },
  { at: .56, eye: [-.455, -.755, .339], target: [-.055, -.86, .177],
    lens: 34, roll: .25, aperture: 1.22,
    portrait: { eye: [-.35, -.77, .46], target: [0, -.86, .257], lens: 30, roll: .27, aperture: 1.08 } },
  { at: .62, eye: [-.358, -.912, .465], target: [-.041, -.86, .205],
    lens: 38, roll: .22, aperture: 1.64,
    portrait: { eye: [-.337, -.905, .548], target: [0, -.86, .259], lens: 30, roll: .27, aperture: 1.08 } },
  { at: .7, eye: [.61, -2.2, 1.96], target: [0, -.858, .21],
    lens: 67, roll: .24, aperture: 1.24 },
  { at: .81, ...shots.macro },
  { at: 1, ...shots.hero },
];
