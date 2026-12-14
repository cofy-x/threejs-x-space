const paths = {
  play: "M6.5 4.6a.7.7 0 0 1 1.05-.61l12.2 7.4a.71.71 0 0 1 0 1.22l-12.2 7.4a.7.7 0 0 1-1.05-.61Z",
  pause: "M6.5 4.5h3v15h-3z M14.5 4.5h3v15h-3z",
  replay: "M4 10a8 8 0 1 1 1.3 7M4 4v6h6",
  next: "M6 5.5 15.2 12 6 18.5z M18.5 5v14",
  previous: "M18 5.5 8.8 12l9.2 6.5z M5.5 5v14",
  capture:
    "M4 7h3.6l1.8-3h5.2l1.8 3H20a1.8 1.8 0 0 1 1.8 1.8v9.4A1.8 1.8 0 0 1 20 20H4a1.8 1.8 0 0 1-1.8-1.8V8.8A1.8 1.8 0 0 1 4 7ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  shuffle:
    "M3 6h2.3c5.5 0 7.6 12 13.1 12H21m-3.3-3.3L21 18l-3.3 3.3M3 18h2.3c2.4 0 4.25-2.25 5.15-3.5M13.5 9.3C15.1 7 16.5 6 18.4 6H21m-3.3-3.3L21 6l-3.3 3.3",
  fullscreen: "M8.5 3H3v5.5M15.5 3H21v5.5M3 15.5V21h5.5M21 15.5V21h-5.5",
  exit: "M3 8.5h5.5V3M21 8.5h-5.5V3M8.5 21v-5.5H3M15.5 21v-5.5H21",
  reset:
    "M5 7V4.2A1.2 1.2 0 0 1 6.2 3H9m6 0h2.8A1.2 1.2 0 0 1 19 4.2V7M5 17v2.8A1.2 1.2 0 0 0 6.2 21H9m6 0h2.8a1.2 1.2 0 0 0 1.2-1.2V17M16.2 12a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 0 1 8.4 0Z",
  moves: "m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v10M3 12l9 5 9-5",
  close: "M5 5l14 14M5 19 19 5",
  check: "m4.5 12.5 5 5 10-11",
  Habitat: "M2 4h20v16H2zM2 16l6-6 6 6 4-4 4 4M14 8h.1",
  Macro: "M16.4 12a4.4 4.4 0 1 1-8.8 0 4.4 4.4 0 0 1 8.8 0ZM9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6",
  Cinematic:
    "M4 5h16a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 5ZM3 8h18M3 16h18",
};

export type IconName = keyof typeof paths;
export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={name === "play" || name === "pause" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}
