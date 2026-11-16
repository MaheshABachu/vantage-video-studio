import React from "react";
import { useBrand } from "../brand/BrandContext";
import { components, radius, withAlpha } from "../brand/theme";

export type Difficulty = "easy" | "medium" | "hard";
const spec = components.difficultyPill;

/** .tag.company-questions__difficulty--{easy|medium|hard} */
export const DifficultyPill: React.FC<{ difficulty: Difficulty; style?: React.CSSProperties }> = ({ difficulty, style }) => {
  const { p, fonts, px } = useBrand();
  const color = p[spec.colors[difficulty]];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        width: px(spec.width),
        padding: `${px(spec.paddingY)}px ${px(spec.paddingX)}px`,
        borderRadius: radius.pill,
        fontFamily: fonts.ui,
        fontSize: px(spec.fontSize),
        fontWeight: spec.fontWeight,
        lineHeight: 1.35,
        whiteSpace: "nowrap",
        color,
        background: withAlpha(color, spec.fillAlpha[difficulty]),
        ...style,
      }}
    >
      {spec.labels[difficulty]}
    </span>
  );
};
