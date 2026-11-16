import React from "react";
import { AbsoluteFill } from "remotion";
import { BrandProvider, useBrand } from "./brand/BrandContext";
import { Logo } from "./brand/Logo";
import { companyHue, type ThemeName } from "./brand/theme";
import { Card, Tag } from "./components/Card";
import { DifficultyPill } from "./components/DifficultyPill";
import { FrequencyBar } from "./components/FrequencyBar";
import { QuestionRow } from "./components/QuestionRow";

export type BrandTestSheetProps = { theme: ThemeName };

// Sample rows for the visual check only (copied from the Google view capture, 2026-11-16).
// Not used in any video.
const SAMPLE = [
  { title: "Two Sum", difficulty: "easy" as const, topics: ["Array", "Hash Table"], frequency: 100 },
  { title: "Add Two Numbers", difficulty: "medium" as const, topics: ["Linked List", "Math", "Recursion"], frequency: 78.6 },
  { title: "Median of Two Sorted Arrays", difficulty: "hard" as const, topics: ["Array", "Binary Search"], frequency: 73.9 },
];

const Sheet: React.FC = () => {
  const { p, fonts, px, theme } = useBrand();
  const teal = companyHue("Google", theme);
  const label: React.CSSProperties = { fontSize: px(11), color: p.textDim, fontWeight: 600, letterSpacing: "0.04em" };
  const swatches: [string, string][] = [
    ["bg", p.bg],
    ["surface", p.surface],
    ["surface2", p.surface2],
    ["border", p.border],
    ["text", p.text],
    ["textDim", p.textDim],
    ["textFaint", p.textFaint],
    ["accent", p.accent],
    ["green", p.green],
    ["amber", p.amber],
    ["red", p.red],
    ...Object.entries(p.hues),
  ];

  return (
    <AbsoluteFill style={{ background: p.bg, fontFamily: fonts.ui, color: p.text, padding: 64, gap: 36 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Logo size={26} />
        <Tag>{`Brand test sheet · ${theme}`}</Tag>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14 }}>
        {swatches.map(([name, color]) => (
          <div key={name} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ height: 64, borderRadius: px(6), background: color, border: `2px solid ${p.border}` }} />
            <span style={{ ...label, fontSize: 18 }}>{name}</span>
            <span style={{ fontFamily: fonts.mono, fontSize: 16, color: p.textFaint }}>{color}</span>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <span style={{ fontSize: 96, fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1 }}>Google&apos;s top 10</span>
        <span style={{ fontSize: px(22), fontWeight: 600 }}>Company Questions · heading 600</span>
        <span style={{ fontSize: px(14), fontWeight: 500, color: p.textDim }}>Body 500 — Inter, like the site</span>
        <span style={{ fontFamily: fonts.mono, fontSize: 72, fontWeight: 600 }}>2,344 · 183 · 73.9%</span>
      </div>

      <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
        <DifficultyPill difficulty="easy" />
        <DifficultyPill difficulty="medium" />
        <DifficultyPill difficulty="hard" />
        <Tag>Dynamic Programming</Tag>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <FrequencyBar value={100} hue={teal} width={300} />
        <FrequencyBar value={73.9} hue={teal} width={300} />
        <FrequencyBar value={41.2} hue={companyHue("Meta", theme)} width={300} />
      </div>

      <Card title="All questions" dotColor={teal}>
        <div style={{ border: `2px solid ${p.border}`, borderRadius: px(10), overflow: "hidden" }}>
          {SAMPLE.map((q, i) => (
            <QuestionRow key={q.title} {...q} hue={teal} divider={i > 0} />
          ))}
        </div>
      </Card>
    </AbsoluteFill>
  );
};

export const BrandTestSheet: React.FC<BrandTestSheetProps> = ({ theme }) => (
  <BrandProvider theme={theme}>
    <Sheet />
  </BrandProvider>
);
