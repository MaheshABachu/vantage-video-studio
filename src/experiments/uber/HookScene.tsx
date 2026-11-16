import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop, fadeIn, PopText, SearchIcon, UberTile } from "./components";
import { theme } from "./theme";

const QUERY = "Uber";
const TYPE_START = 4;
const PER_CHAR = 3;
const TYPED_AT = TYPE_START + QUERY.length * PER_CHAR; // 16
const SUBMIT = TYPED_AT + 4; // "enter" pressed

// Search bar types "Uber", lifts to the top, Uber tile slams in, headline pops.
export const HookScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const typed = QUERY.slice(0, Math.max(0, Math.floor((frame - TYPE_START) / PER_CHAR) + 1));
  const caret = Math.floor(frame / 8) % 2 === 0;

  const barIn = spring({ frame, fps, config: { damping: 18 } });
  const press = spring({ frame: frame - SUBMIT, fps, config: { damping: 10, stiffness: 300 } });
  const barUp = spring({ frame: frame - SUBMIT - 2, fps, config: { damping: 16, stiffness: 180 } });
  const tile = spring({ frame: frame - SUBMIT - 5, fps, config: { damping: 9, stiffness: 160 } });

  const submitted = frame >= SUBMIT;
  const pressScale = submitted ? 1 - Math.sin(Math.min(1, press) * Math.PI) * 0.04 : 1;

  return (
    <AbsoluteFill>
      <Backdrop glow={submitted ? 1.2 : 0.8} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "0 80px" }}>
        {/* Search bar */}
        <div
          style={{
            position: "absolute",
            top: 895 - barUp * 560,
            width: 900,
            height: 130,
            borderRadius: 28,
            backgroundColor: theme.surface,
            border: `3px solid ${frame >= TYPE_START ? theme.accent : theme.line}`,
            display: "flex",
            alignItems: "center",
            gap: 30,
            padding: "0 40px",
            opacity: barIn,
            transform: `scale(${(0.9 + barIn * 0.1 - barUp * 0.12) * pressScale})`,
            boxShadow: `0 0 ${submitted ? 70 : 40}px ${theme.accent}55`,
          }}
        >
          <SearchIcon size={52} color={frame >= TYPE_START ? theme.accent : theme.muted} />
          <div style={{ fontFamily: theme.font, fontSize: 62, color: theme.ink, fontWeight: 600 }}>
            {frame >= TYPE_START ? (
              typed
            ) : (
              <span style={{ color: theme.muted, fontWeight: 400 }}>Search a company…</span>
            )}
            {frame >= TYPE_START && caret && !submitted ? (
              <span style={{ color: theme.accent }}>|</span>
            ) : null}
          </div>
          {submitted ? null : (
            <div
              style={{
                marginLeft: "auto",
                fontFamily: theme.mono,
                fontSize: 28,
                color: theme.muted,
                border: `2px solid ${theme.line}`,
                borderRadius: 10,
                padding: "4px 14px",
                opacity: fadeIn(frame, TYPED_AT - 3, 4),
              }}
            >
              ↵ Enter
            </div>
          )}
        </div>

        {/* Result */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 56,
            marginTop: 200,
          }}
        >
          <div
            style={{
              opacity: Math.min(1, tile * 2),
              transform: `scale(${tile}) rotate(${(1 - tile) * -12}deg)`,
            }}
          >
            <UberTile size={220} />
          </div>
          {frame >= SUBMIT + 12 ? (
            <PopText
              text="Uber keeps asking the SAME questions."
              delay={SUBMIT + 12}
              size={98}
              highlight={["SAME"]}
            />
          ) : (
            <div style={{ height: 320 }} />
          )}
          <div
            style={{
              fontFamily: theme.font,
              fontSize: 48,
              color: theme.muted,
              opacity: fadeIn(frame, SUBMIT + 36),
              textAlign: "center",
            }}
          >
            Here are the top 5 from the last 3 months.
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
