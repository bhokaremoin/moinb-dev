/** Every small 3D scene that can stand beside something on the home page. */
export const STATION_KINDS = [
  "visual-testing",
  "servers",
  "graphics-card",
  "clipboard",
  "video-questions",
  "traffic",
  "website",
  "language-model",
  "launch",
] as const;

export type StationKind = (typeof STATION_KINDS)[number];
