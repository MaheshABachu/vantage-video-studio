import React from "react";
import { useBrand } from "./BrandContext";
import { components } from "./theme";

const logo = components.logo;

/** Vantage magnifier mark + wordmark (recruitLens/src/components/shared/Logo.tsx). */
export const Logo: React.FC<{ size?: number; showWordmark?: boolean }> = ({ size = 22, showWordmark = true }) => {
  const { p, fonts, px } = useBrand();
  const markSize = px(size);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: px(8), color: p.text }}>
      <svg width={markSize} height={markSize} viewBox={logo.viewBox} fill="none" style={{ color: p.accent }}>
        <circle
          cx={logo.circle.cx}
          cy={logo.circle.cy}
          r={logo.circle.r}
          stroke="currentColor"
          strokeWidth={logo.circle.strokeWidth}
        />
        <path d={logo.handle} stroke="currentColor" strokeWidth={logo.circle.strokeWidth} strokeLinecap="round" />
      </svg>
      {showWordmark ? (
        <span
          style={{
            fontFamily: fonts.ui,
            fontSize: px(size * (17 / 22)),
            fontWeight: logo.wordmarkWeight,
            letterSpacing: logo.wordmarkTracking,
          }}
        >
          {logo.wordmark}
        </span>
      ) : null}
    </div>
  );
};
