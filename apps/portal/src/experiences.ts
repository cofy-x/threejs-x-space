import { DaliPreview } from "./components/dali-preview";
import type { ComponentType } from "react";
import { BeijingPreview } from "./components/beijing-preview";
import { HongKongPreview } from "./components/hong-kong-preview";
import { ShanghaiPreview } from "./components/shanghai-preview";
import { SuzhouPreview } from "./components/suzhou-preview";
import { ChongqingPreview } from "./components/chongqing-preview";
import { AfterRainPreview } from "./components/after-rain-preview";
import { CourierPreview } from "./components/courier-preview";
import { CubePreview } from "./components/cube-preview";
import { LivingInkPreview } from "./components/living-ink-preview";
import { OrbitalPreview } from "./components/orbital-preview";
import { RobotPreview } from "./components/robot-preview";
import { OpusPreview } from "./components/opus-preview";

interface ExperienceMetaBase {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  description: string;
  path: string;
  tags: string[];
  accent: string;
  chromeTheme: "dark" | "light";
  runtime: string;
  interaction: string;
  preview?: ComponentType;
}

export type ExperienceMeta = ExperienceMetaBase &
  (
    | {
        status: "live";
        load: () => Promise<{ default: ComponentType }>;
      }
    | {
        status: "coming-soon";
        load?: never;
      }
  );

export const EXPERIENCES: ExperienceMeta[] = [
  {
    id: "mechanical-symphony",
    number: "01",
    title: "OPUS — Mechanical Symphony",
    shortTitle: "OPUS",
    description:
      "Turn a handwheel to set six machines in motion, from a turbofan to a jeweled hummingbird. Hear them play together in the finale.",
    path: "/experiences/mechanical-symphony",
    tags: ["Kinematics", "Macro photography", "Web Audio"],
    accent: "#956432",
    chromeTheme: "dark",
    runtime: "WebGL / R3F",
    interaction: "Crank / Explore",
    status: "live",
    preview: OpusPreview,
    load: () =>
      import("@threejs-x-space/experience-mechanical-symphony").then((module) => ({
        default: module.MechanicalSymphonyExperience,
      })),
  },
  {
    id: "orbital",
    number: "02",
    title: "ORBITAL — The Grand Tour",
    shortTitle: "ORBITAL — The Grand Tour",
    description:
      "Pilot ASTRA-02 past three worlds. Chart a gravity-bent flight, photograph each encounter and replay the expedition.",
    path: "/experiences/orbital",
    tags: ["WebGL Shaders", "3D Physics", "Postprocessing"],
    accent: "#d88a35",
    chromeTheme: "dark",
    runtime: "WebGL 2 / R3F",
    interaction: "Aim / Launch",
    status: "live",
    preview: OrbitalPreview,
    load: () =>
      import("@threejs-x-space/experience-orbital").then((module) => ({
        default: module.OrbitalExperience,
      })),
  },
  {
    id: "living-ink",
    number: "03",
    title: "Living Ink",
    shortTitle: "Living Ink",
    description:
      "Touch a quiet sheet of paper and guide living currents into an evolving pigment composition.",
    path: "/experiences/living-ink",
    tags: ["GPGPU", "GLSL", "Generative Art"],
    accent: "#b65349",
    chromeTheme: "light",
    runtime: "WebGL 2 / GLSL",
    interaction: "Touch / Paint",
    status: "live",
    preview: LivingInkPreview,
    load: () =>
      import("@threejs-x-space/experience-living-ink").then((module) => ({
        default: module.LivingInkExperience,
      })),
  },
  {
    id: "robot",
    number: "04",
    title: "Aster — Hangar 04",
    shortTitle: "Aster — Hangar 04",
    description:
      "Transform four machines in a rain-soaked coastal hangar. Follow a wheel into a shoulder joint or unfold a motorcycle into a mechanical panther.",
    path: "/experiences/robot",
    tags: ["Blender", "Kinematics", "HDR Lighting"],
    accent: "#c6532e",
    chromeTheme: "dark",
    runtime: "WebGL 2 / R3F",
    interaction: "Transform / Track / Inspect",
    status: "live",
    preview: RobotPreview,
    load: () =>
      import("@threejs-x-space/experience-robot").then((module) => ({
        default: module.RobotExperience,
      })),
  },
  {
    id: "courier",
    number: "05",
    title: "Clockwork Courier",
    shortTitle: "Clockwork Courier",
    description:
      "Help Pip carry the last spark across four floating islands. Wind up the machines and light the way home for a lost mailship.",
    path: "/experiences/courier",
    tags: ["Blender", "Puzzle Adventure", "Three.js"],
    accent: "#f4ba59",
    chromeTheme: "dark",
    runtime: "WebGL / R3F",
    interaction: "Explore / Solve / Deliver",
    status: "live",
    preview: CourierPreview,
    load: () =>
      import("@threejs-x-space/experience-courier").then((module) => ({
        default: module.CourierExperience,
      })),
  },
  {
    id: "cube",
    number: "06",
    title: "Octo's Cube",
    shortTitle: "Octo's Cube",
    description:
      "Octo has found a puzzle on the reef. Follow those amber eyes to the next turn, then move closer to see how the arms work together.",
    path: "/experiences/cube",
    tags: ["Blender", "Character Animation", "Rubik's Cube"],
    accent: "#79b9b2",
    chromeTheme: "dark",
    runtime: "Three.js / WebGL 2",
    interaction: "Watch / Scramble / Explore",
    status: "live",
    preview: CubePreview,
    load: () =>
      import("@threejs-x-space/experience-cube").then((module) => ({
        default: module.CubeExperience,
      })),
  },
  {
    id: "after-rain",
    number: "07",
    title: "After Rain",
    shortTitle: "After Rain",
    description:
      "Follow the last light down a Japanese residential lane. Look up through the wires, then down at a sunset caught in the puddles.",
    path: "/experiences/after-rain",
    tags: ["First Person", "Global Illumination", "Reflections"],
    accent: "#a64d32",
    chromeTheme: "dark",
    runtime: "WebGL 2 / Three.js",
    interaction: "Walk / Look around",
    status: "live",
    preview: AfterRainPreview,
    load: () =>
      import("@threejs-x-space/experience-after-rain").then((module) => ({
        default: module.AfterRainExperience,
      })),
  },
  {
    id: "chongqing",
    number: "08",
    title: "Chongqing — River Steps",
    shortTitle: "Chongqing",
    description:
      "Walk down the rain-darkened steps of Yuzhong. Beyond a noodle shop and the roots of an old fig tree, the lane opens onto the Yangtze at dusk.",
    path: "/experiences/chongqing",
    tags: ["First Person", "Global Illumination", "Water Shaders"],
    accent: "#bb542e",
    chromeTheme: "dark",
    runtime: "WebGL 2 / Three.js",
    interaction: "Walk / Look around",
    status: "live",
    preview: ChongqingPreview,
    load: () =>
      import("@threejs-x-space/experience-chongqing").then((module) => ({
        default: module.ChongqingExperience,
      })),
  },
  {
    id: "suzhou",
    number: "09",
    title: "Suzhou — Rain at Six",
    shortTitle: "Suzhou",
    description:
      "Walk past a breakfast shop opening in the rain. From the crest of a stone bridge, watch a sculling boat slip through the reflections of the old town.",
    path: "/experiences/suzhou",
    tags: ["First Person", "Water Shaders", "Spatial Audio"],
    accent: "#40675c",
    chromeTheme: "dark",
    runtime: "WebGL 2 / Three.js",
    interaction: "Walk / Look around",
    status: "live",
    preview: SuzhouPreview,
    load: () =>
      import("@threejs-x-space/experience-suzhou").then((module) => ({
        default: module.SuzhouExperience,
      })),
  },
  {
    id: "shanghai",
    number: "10",
    title: "Shanghai — The Long Summer",
    shortTitle: "Shanghai",
    description:
      "Shanghai, 1996. Step out of a cool passage into the last heat of the day. A bicycle bell rings behind the washing.",
    path: "/experiences/shanghai",
    tags: ["First Person", "Cloth Physics", "Global Illumination"],
    accent: "#a04728",
    chromeTheme: "dark",
    runtime: "WebGL 2 / Three.js",
    interaction: "Walk / Listen / Sit",
    status: "live",
    preview: ShanghaiPreview,
    load: () =>
      import("@threejs-x-space/experience-shanghai").then((module) => ({
        default: module.ShanghaiExperience,
      })),
  },
  {
    id: "hong-kong",
    number: "11",
    title: "Hong Kong — The Last Fare",
    shortTitle: "Hong Kong",
    description:
      "Hong Kong, 1998. Leave a late-night café in a downpour. Take a red taxi down to the harbour and watch a tram pass through the rain.",
    path: "/experiences/hong-kong",
    tags: ["First Person", "Wet Reflections", "Spatial Audio"],
    accent: "#bc4333",
    chromeTheme: "dark",
    runtime: "WebGL 2 / Three.js",
    interaction: "Walk / Ride / Listen",
    status: "live",
    preview: HongKongPreview,
    load: () =>
      import("@threejs-x-space/experience-hong-kong").then((module) => ({
        default: module.HongKongExperience,
      })),
  },
  {
    id: "beijing",
    number: "12",
    title: "Beiping — First Snow",
    shortTitle: "Beijing",
    description:
      "Beijing, 1992. Follow bicycle tracks through the first snow. Beyond the red gate, someone is lifting the curtain for dinner.",
    path: "/experiences/beijing",
    tags: ["First Person", "Snow Simulation", "Global Illumination"],
    accent: "#a84430",
    chromeTheme: "dark",
    runtime: "WebGL 2 / Three.js",
    interaction: "Walk / Open doors / Wipe glass",
    status: "live",
    preview: BeijingPreview,
    load: () =>
      import("@threejs-x-space/experience-beijing").then((module) => ({
        default: module.BeijingExperience,
      })),
  },
  {
    id: "dali",
    number: "13",
    title: "Dali — The Lake Wind",
    shortTitle: "Dali",
    description:
      "An October afternoon on Erhai. Walk between lengths of indigo cotton, find a bicycle under the old tree and coast down to the water.",
    path: "/experiences/dali",
    tags: ["Bicycle Physics", "Wind", "Terrain"],
    accent: "#24608b",
    chromeTheme: "light",
    runtime: "WebGL 2 / Three.js",
    interaction: "Walk / Ride / Sit",
    status: "live",
    preview: DaliPreview,
    load: () =>
      import("@threejs-x-space/experience-dali").then((module) => ({
        default: module.DaliExperience,
      })),
  },
];
