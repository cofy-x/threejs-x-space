import type { ComponentPropsWithoutRef } from "react";

const paths = {
  sound: "M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6m3-9q6 6 0 12",
  mute: "M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5",
  camera: "M3 6h12v12H3z M15 10l6-4v12l-6-4",
  expand: "M3 9V4h6M15 4h6v5M3 15v5h6m6 0h6v-5",
  collapse: "M8 4v5H3m18 0h-5V4M3 15h5v5m8 0v-5h5",
  settings: "M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11 M8 4h4v4H8z M13 10h4v4h-4z M6 16h4v4H6z",
  down: "m6 9 6 6 6-6",
  right: "m9 6 6 6-6 6",
  forward: "m5 12 14 0m-5-5 5 5-5 5",
  close: "M5 5l14 14M19 5 5 19",
  previous: "M5 5v14m13-1L9 12l9-6z",
  next: "M19 5v14M6 6l9 6-9 6z",
  reverse: "M5 9a8 8 0 1 1-.5 6M4 4v6h6M14 9l-4 3 4 3z",
  restart: "M3 5v6h6M3.6 10a8.5 8.5 0 1 1 1.6 7",
  loop: "m15 3 3 3-3 3M18 6H7a4 4 0 0 0-4 4v2m6 9-3-3 3-3m-3 3h11a4 4 0 0 0 4-4v-2",
  pause: "M7 5h3v14H7zM14 5h3v14h-3z",
  play: "M6 4.5v15l13-7.5z",
  layers: "m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5",
  studio:
    "M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 6.7a5.3 5.3 0 1 0 0 10.6 5.3 5.3 0 1 0 0-10.6 M12 6.7v10.6",
  photo: "M2 7.5h5L9 4h6l2 3.5h5V20H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18.5 10h.5",
  reel: "M2.5 5h19v14h-19zM10 9l5 3-5 3zM5.5 5v14m13-14v14M3 9h2M3 15h2m14-6h2m-2 6h2",
  focus: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5 M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  save: "M12 3v12M7 10l5 5 5-5M4 15v5h16v-5",
  done: "m4 12 5 5L20 6",
  info: "M12 10v7m0-10v.5m9 4.5a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
  fleet: "M3 5h7v5H3zM14 5h7v5h-7zM3 14h7v5H3zM14 14h7v5h-7z",
  orbit: "M8.5 16a6 6 0 0 1 7-9.7M17.2 8.8A6 6 0 0 1 10 18M4 17c-4-1 1-6 7-9s11-3 10-1-5 6-11 8l-6 2v-4",
  cube: "m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10",
  hide: "M3 3l18 18M7 7a17 17 0 0 0-5 5q6 8 14 5M10 6q7-1 12 6l-3 3M10 10a3 3 0 0 0 4 4",
  switch: "m13 3 5 5-5 5M18 8H5m6 13-5-5 5-5M6 16h13",
};

export type Glyph = keyof typeof paths;
export function Icon({ name }: { name: Glyph }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.58"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} fill={name === "pause" || name === "play" ? "currentColor" : undefined} />
    </svg>
  );
}

interface IconButtonProps extends ComponentPropsWithoutRef<"button"> {
  icon: Glyph;
  label: string;
}

export function IconButton({ icon, label, className = "", children, ...props }: IconButtonProps) {
  return (
    <button type="button" className={`h04-icon ${className}`} aria-label={label} title={label} {...props}>
      <Icon name={icon} />
      {children}
    </button>
  );
}
