import { Easing } from "remotion";

export const ff = {
  bg: "#0E1320",
  panel: "#161D2E",
  ink: "#EEF1F8",
  muted: "#8B93A7",
  line: "#3A4459",
  flow: "#3CC8E8",
  cap: "#F5B841",
  sSide: "#4ADE80",
  tSide: "#F2617A",
  residual: "#A78BFA",
  font: '"Inter", "Segoe UI", system-ui, sans-serif',
  math: '"Cambria Math", "Cambria", Georgia, serif',
  mono: '"Cascadia Code", Consolas, monospace',
};

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
