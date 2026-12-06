import React from "react";
import { AbsoluteFill } from "remotion";
import { BrandProvider, useBrand } from "./brand/BrandContext";
import { Logo } from "./brand/Logo";
import { components, withAlpha } from "./brand/theme";

/**
 * YouTube channel art. Banner 2560×1440: everything that matters sits in the 1546×423 center
 * "safe on every device" box; the rest is backdrop. Avatar 800×800, shown as a circle.
 */

const Backdrop: React.FC<{ glowAt: string; glowSize: string }> = ({ glowAt, glowSize }) => {
  const { p } = useBrand();
  const hue = p.hues.cobalt;
  return (
    <AbsoluteFill style={{ background: p.bg }}>
      <AbsoluteFill style={{ background: `radial-gradient(${glowSize} at ${glowAt}, ${withAlpha(hue, 0.22)}, transparent 70%)` }} />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${withAlpha(p.text, 0.04)} 2px, transparent 2px), linear-gradient(90deg, ${withAlpha(p.text, 0.04)} 2px, transparent 2px)`,
          backgroundSize: "120px 120px",
          backgroundPosition: "center center",
          maskImage: "radial-gradient(closest-side, black, transparent)",
        }}
      />
    </AbsoluteFill>
  );
};

const BannerInner: React.FC = () => {
  const { p, fonts } = useBrand();
  return (
    <AbsoluteFill>
      <Backdrop glowAt="50% 50%" glowSize="1400px 700px" />
      {/* 1546×423 safe box, centered */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 1546, height: 423, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26, textAlign: "center" }}>
          <Logo size={56} />
          <div style={{ fontFamily: fonts.ui, fontWeight: 800, fontSize: 80, lineHeight: 1.02, whiteSpace: "nowrap", letterSpacing: "-0.04em", color: p.text }}>
            Every company&apos;s questions. One place.
          </div>
          <div style={{ fontFamily: fonts.ui, fontWeight: 600, fontSize: 38, color: p.textDim, display: "flex", alignItems: "center", gap: 22 }}>
            <span>Company-tagged interview questions</span>
            <span style={{ color: p.textFaint }}>·</span>
            <span>Internships</span>
            <span style={{ color: p.textFaint }}>·</span>
            <span>New-grad jobs</span>
          </div>
          <div style={{ fontFamily: fonts.mono, fontWeight: 600, fontSize: 34, color: p.accentContrast, background: p.accent, padding: "6px 22px", borderRadius: 14, marginTop: 4 }}>
            vantageprep.dev
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const AvatarInner: React.FC = () => {
  const { p } = useBrand();
  const logo = components.logo;
  return (
    <AbsoluteFill>
      <Backdrop glowAt="50% 50%" glowSize="520px 520px" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <svg width={400} height={400} viewBox={logo.viewBox} fill="none" style={{ color: p.accent, filter: `drop-shadow(0 0 40px ${withAlpha(p.hues.cobalt, 0.45)})`, transform: "translate(8px, 8px)" }}>
          <circle cx={logo.circle.cx} cy={logo.circle.cy} r={logo.circle.r} stroke="currentColor" strokeWidth={logo.circle.strokeWidth} />
          <path d={logo.handle} stroke="currentColor" strokeWidth={logo.circle.strokeWidth} strokeLinecap="round" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const ChannelBanner: React.FC = () => (
  <BrandProvider theme="dark" scale={1}>
    <BannerInner />
  </BrandProvider>
);

export const ChannelAvatar: React.FC = () => (
  <BrandProvider theme="dark" scale={1}>
    <AvatarInner />
  </BrandProvider>
);
