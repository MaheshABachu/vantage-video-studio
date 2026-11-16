import React, { createContext, useContext } from "react";
import { fonts } from "./fonts";
import { palettes, type Palette, type ThemeName } from "./theme";

/**
 * Site sizes are for a ~1440px desktop. Videos are 1080px wide and watched on a
 * phone, so every component multiplies site px by `scale`.
 */
export const DEFAULT_SCALE = 2.4;

interface Brand {
  theme: ThemeName;
  p: Palette;
  fonts: typeof fonts;
  /** Scale a site px value to video px. */
  px: (sitePx: number) => number;
}

const BrandCtx = createContext<Brand | null>(null);

export const BrandProvider: React.FC<{ theme: ThemeName; scale?: number; children: React.ReactNode }> = ({
  theme,
  scale = DEFAULT_SCALE,
  children,
}) => {
  const value: Brand = { theme, p: palettes[theme], fonts, px: (n) => Math.round(n * scale * 10) / 10 };
  return <BrandCtx.Provider value={value}>{children}</BrandCtx.Provider>;
};

export function useBrand(): Brand {
  const b = useContext(BrandCtx);
  if (!b) throw new Error("useBrand() must be used inside <BrandProvider>");
  return b;
}
