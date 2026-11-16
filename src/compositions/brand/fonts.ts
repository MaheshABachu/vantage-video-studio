import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono";

// Same families and weights the Vantage site loads from Google Fonts (index.html).
const inter = loadInter("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"] });
const mono = loadJetBrainsMono("normal", { weights: ["400", "500", "600"], subsets: ["latin"] });

export const fonts = {
  ui: `${inter.fontFamily}, -apple-system, "Segoe UI", sans-serif`,
  mono: `${mono.fontFamily}, ui-monospace, Menlo, monospace`,
};
