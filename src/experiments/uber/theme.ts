import { Easing } from "remotion";

// Colors sampled from vantageprep.dev (dark, warm-black UI + periwinkle accent).
export const theme = {
  bg: "#171514",
  surface: "#211F1D",
  surface2: "#2A2725",
  line: "#36322F",
  ink: "#EDEBE8",
  muted: "#8E8883",
  accent: "#7C8CF8",
  accentSoft: "rgba(124, 140, 248, 0.16)",
  easy: "#5CC48C",
  easyBg: "#1D3528",
  med: "#E8B84A",
  medBg: "#3A3020",
  hard: "#E2665E",
  hardBg: "#3D2222",
  font: '"Inter", "Segoe UI", system-ui, sans-serif',
  mono: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
};

export type Difficulty = "Easy" | "Medium" | "Hard";

export const diffColors: Record<Difficulty, { fg: string; bg: string }> = {
  Easy: { fg: theme.easy, bg: theme.easyBg },
  Medium: { fg: theme.med, bg: theme.medBg },
  Hard: { fg: theme.hard, bg: theme.hardBg },
};

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
