import { Easing } from "remotion";

export const theme = {
  bg: "#F6F5FB",
  surface: "#FFFFFF",
  ink: "#16132B",
  muted: "#6B6884",
  line: "#E4E1F0",
  primary: "#5B3FD9",
  primarySoft: "#ECE8FF",
  teal: "#14A38B",
  tealSoft: "#DDF5EF",
  amber: "#E89B1C",
  amberSoft: "#FDF0D9",
  red: "#E0475B",
  redSoft: "#FCE3E6",
  font: '"Inter", "Segoe UI", system-ui, sans-serif',
};

// Colors cycled through for schedule blocks.
export const blockColors = [
  theme.primary,
  theme.teal,
  theme.amber,
  "#3B82F6",
  "#C2410C",
];

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
