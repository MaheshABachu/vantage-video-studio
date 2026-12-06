import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useBrand } from "../brand/BrandContext";
import { withAlpha } from "../brand/theme";
import { enter, SAFE } from "../short/layout";
import type { CaptureView } from "../short/props";

const FRAME_TOP = SAFE.contentTop + 96; // room for the caption chip
const FRAME_H = SAFE.contentH - 96;
const ZOOM_START = 14; // frames showing the whole page before zooming in

/**
 * A real Vantage capture on a brand background: starts on the whole page, then zooms + pans into the
 * focus element and outlines it in the company hue.
 */
export const CaptureFocus: React.FC<{ capture: CaptureView; focusIndex: number | null; caption: string | null; hue: string }> = ({
  capture,
  focusIndex,
  caption,
  hue,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { p, fonts } = useBrand();
  const W = SAFE.contentW;
  const H = FRAME_H;

  // Whole page, fit to the frame.
  const s0 = Math.min(W / capture.width, H / capture.height);
  const c0 = { x: capture.width / 2, y: capture.height / 2 };

  const box = focusIndex !== null ? capture.focus[focusIndex]?.box ?? null : null;
  let s1 = s0;
  let c1 = c0;
  let c2 = c0;
  if (box) {
    // Look at the top of tall elements (aspect of the frame), then pan down through the rest.
    const viewH = Math.min(box.h, box.w * (H / W));
    s1 = Math.min(W / box.w, H / viewH) * 0.94;
    const visibleH = H / s1;
    c1 = { x: box.x + box.w / 2, y: box.y + Math.min(box.h, visibleH) / 2 };
    const panRoom = Math.max(0, box.h - visibleH);
    c2 = { x: c1.x, y: c1.y + Math.min(panRoom, visibleH * 0.18) };
  }

  const zoom = enter(frame, fps, ZOOM_START, 22);
  const pan = interpolate(frame, [ZOOM_START + 20, durationInFrames - 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const s = interpolate(zoom, [0, 1], [s0, s1]);
  const cx = interpolate(zoom, [0, 1], [c0.x, c1.x]) + (c2.x - c1.x) * pan;
  const cy = interpolate(zoom, [0, 1], [c0.y, c1.y]) + (c2.y - c1.y) * pan;
  const tx = W / 2 - cx * s;
  const ty = H / 2 - cy * s;
  const appear = enter(frame, fps);
  const outline = interpolate(zoom, [0.6, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill>
      {caption ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: SAFE.contentTop,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            fontFamily: fonts.ui,
            fontWeight: 700,
            fontSize: 38,
            color: p.textDim,
            opacity: appear,
          }}
        >
          <span style={{ width: 14, height: 14, borderRadius: 999, background: hue }} />
          {caption}
        </div>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: SAFE.x,
          top: FRAME_TOP,
          width: W,
          height: H,
          overflow: "hidden",
          borderRadius: 30,
          border: `2px solid ${p.border}`,
          background: p.bg,
          boxShadow: `0 30px 80px ${withAlpha("#000000", 0.35)}`,
          opacity: appear,
          transform: `scale(${interpolate(appear, [0, 1], [0.96, 1])})`,
        }}
      >
        <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
          <Img src={staticFile(capture.src)} style={{ width: capture.width, height: capture.height, display: "block" }} />
          {box ? (
            <div
              style={{
                position: "absolute",
                left: box.x - 10 / s,
                top: box.y - 10 / s,
                width: box.w + 20 / s,
                height: box.h + 20 / s,
                border: `${5 / s}px solid ${hue}`,
                borderRadius: 18 / s,
                boxShadow: `0 0 ${40 / s}px ${withAlpha(hue, 0.45)}`,
                opacity: outline,
              }}
            />
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};
