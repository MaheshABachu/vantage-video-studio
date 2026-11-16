import React from "react";
import { useBrand } from "../brand/BrandContext";
import { components, radius } from "../brand/theme";

const spec = components.frequencyBar;

/**
 * .company-questions__frequency: thin hue bar + mono "NN.N%".
 * `progress` (0..1) animates the fill and the counted-up label.
 */
export const FrequencyBar: React.FC<{
  value: number;
  hue?: string;
  progress?: number;
  width?: number;
  showLabel?: boolean;
}> = ({ value, hue, progress = 1, width = 104, showLabel = true }) => {
  const { p, fonts, px } = useBrand();
  const clamped = Math.min(100, Math.max(0, value));
  const shown = clamped * progress;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: px(8), width: px(width), flexShrink: 0 }}>
      <span
        style={{
          flex: 1,
          height: px(spec.height),
          borderRadius: radius.pill,
          background: p[spec.track],
          overflow: "hidden",
        }}
      >
        <span
          style={{
            display: "block",
            height: "100%",
            width: `${shown}%`,
            borderRadius: radius.pill,
            background: hue ?? p[spec.fallbackFill],
          }}
        />
      </span>
      {showLabel ? (
        <span
          style={{
            fontFamily: fonts.mono,
            fontSize: px(spec.labelSize),
            color: p[spec.labelColor],
            fontVariantNumeric: "tabular-nums",
            minWidth: px(42),
            textAlign: "right",
          }}
        >
          {shown.toFixed(1)}%
        </span>
      ) : null}
    </span>
  );
};
