import React from "react";
import { useBrand } from "../brand/BrandContext";
import { components, radius } from "../brand/theme";

const spec = components.card;
const tagSpec = components.tag;

/** .card with optional .card__title (dot + title, as on the company view). */
export const Card: React.FC<{
  title?: string;
  dotColor?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ title, dotColor, style, children }) => {
  const { p, fonts, px } = useBrand();
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        background: p[spec.background],
        border: `${Math.max(1, px(1) / 1.5)}px solid ${p[spec.border]}`,
        borderRadius: px(radius[spec.radius]),
        padding: `${px(spec.paddingY)}px ${px(spec.paddingX)}px`,
        fontFamily: fonts.ui,
        color: p.text,
        ...style,
      }}
    >
      {title ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: px(8),
            marginBottom: px(14),
            fontSize: px(spec.titleSize),
            fontWeight: spec.titleWeight,
            letterSpacing: spec.titleTracking,
            color: p.text,
          }}
        >
          {dotColor ? (
            <span style={{ width: px(6), height: px(6), borderRadius: radius.pill, background: dotColor }} />
          ) : null}
          {title}
        </div>
      ) : null}
      {children}
    </div>
  );
};

/** .tag — neutral chip (topics, labels). */
export const Tag: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({
  children,
  style,
}) => {
  const { p, fonts, px } = useBrand();
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: `${px(tagSpec.paddingY)}px ${px(tagSpec.paddingX)}px`,
        borderRadius: radius.pill,
        border: `${Math.max(1, px(1) / 1.5)}px solid ${p[tagSpec.border]}`,
        background: p[tagSpec.background],
        color: p[tagSpec.color],
        fontFamily: fonts.ui,
        fontSize: px(tagSpec.fontSize),
        fontWeight: tagSpec.fontWeight,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </span>
  );
};
