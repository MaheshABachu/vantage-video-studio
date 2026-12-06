import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useBrand } from "../brand/BrandContext";
import { Logo } from "../brand/Logo";
import { enter, SAFE } from "../short/layout";

/** End card: Vantage logo, ad headline, trial/URL line (wording from site.md via script.json). */
export const AdCard: React.FC<{ headline: string; subline: string | null; hue: string }> = ({ headline, subline }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { p, fonts } = useBrand();
  const logo = enter(frame, fps);
  const head = enter(frame, fps, 8);
  const sub = enter(frame, fps, 16);
  const rise = (t: number) => `translateY(${interpolate(t, [0, 1], [36, 0])}px)`;
  // Highlight the URL inside the subline.
  const parts = subline ? subline.split(/(vantageprep\.dev)/i) : [];

  return (
    <AbsoluteFill style={{ top: SAFE.contentTop, height: SAFE.contentH, bottom: "auto", padding: `0 ${SAFE.x}px`, justifyContent: "center", alignItems: "center", textAlign: "center", gap: 56 }}>
      <div style={{ opacity: logo, transform: rise(logo) }}>
        <Logo size={34} />
      </div>
      <div style={{ fontFamily: fonts.ui, fontWeight: 800, fontSize: 104, lineHeight: 1.02, letterSpacing: "-0.04em", color: p.text, opacity: head, transform: rise(head) }}>{headline}</div>
      {subline ? (
        <div style={{ fontFamily: fonts.ui, fontWeight: 600, fontSize: 50, lineHeight: 1.25, color: p.textDim, opacity: sub, transform: rise(sub) }}>
          {parts.map((s, i) =>
            /vantageprep\.dev/i.test(s) ? (
              <span key={i} style={{ color: p.accentContrast, background: p.accent, padding: "2px 18px", borderRadius: 14, whiteSpace: "nowrap" }}>
                {s}
              </span>
            ) : (
              <span key={i}>{s}</span>
            ),
          )}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
