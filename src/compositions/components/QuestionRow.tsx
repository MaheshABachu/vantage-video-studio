import React from "react";
import { useBrand } from "../brand/BrandContext";
import { components } from "../brand/theme";
import { DifficultyPill, type Difficulty } from "./DifficultyPill";
import { FrequencyBar } from "./FrequencyBar";

const spec = components.questionRow;

/** .company-questions__row: pill · title + topics · frequency bar. */
export const QuestionRow: React.FC<{
  title: string;
  difficulty: Difficulty;
  topics?: string[];
  frequency?: number;
  hue?: string;
  progress?: number;
  divider?: boolean;
  rank?: number;
}> = ({ title, difficulty, topics, frequency, hue, progress = 1, divider = false, rank }) => {
  const { p, fonts, px } = useBrand();
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: px(spec.gap),
        padding: `${px(spec.paddingY)}px ${px(spec.paddingX)}px`,
        borderTop: divider ? `${Math.max(1, px(1) / 1.5)}px solid ${p[spec.divider]}` : undefined,
        fontFamily: fonts.ui,
      }}
    >
      {rank !== undefined ? (
        <span style={{ fontFamily: fonts.mono, fontSize: px(12), color: p.textFaint, minWidth: px(16) }}>{rank}</span>
      ) : null}
      <DifficultyPill difficulty={difficulty} />
      <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: px(1) }}>
        <span
          style={{
            fontSize: px(spec.titleSize),
            fontWeight: spec.titleWeight,
            color: p.text,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </span>
        {topics?.length ? (
          <span
            style={{
              fontSize: px(spec.topicsSize),
              color: p[spec.topicsColor],
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {topics.join(", ")}
          </span>
        ) : null}
      </span>
      {frequency !== undefined ? <FrequencyBar value={frequency} hue={hue} progress={progress} /> : null}
    </div>
  );
};
