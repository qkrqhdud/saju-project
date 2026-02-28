import type { Branch, Stem } from "@/engine/tables/basics";

export type HiddenStemWeight = 1.0 | 0.5 | 0.3;

export type HiddenStem = {
  stem: Stem;
  weight: HiddenStemWeight;
};

export const HIDDEN_STEMS: Record<Branch, HiddenStem[]> = {
  자: [{ stem: "계", weight: 1.0 }],
  축: [
    { stem: "기", weight: 1.0 },
    { stem: "계", weight: 0.5 },
    { stem: "신", weight: 0.3 },
  ],
  인: [
    { stem: "갑", weight: 1.0 },
    { stem: "병", weight: 0.5 },
    { stem: "무", weight: 0.3 },
  ],
  묘: [{ stem: "을", weight: 1.0 }],
  진: [
    { stem: "무", weight: 1.0 },
    { stem: "을", weight: 0.5 },
    { stem: "계", weight: 0.3 },
  ],
  사: [
    { stem: "병", weight: 1.0 },
    { stem: "무", weight: 0.5 },
    { stem: "경", weight: 0.3 },
  ],
  오: [
    { stem: "정", weight: 1.0 },
    { stem: "기", weight: 0.5 },
  ],
  미: [
    { stem: "기", weight: 1.0 },
    { stem: "정", weight: 0.5 },
    { stem: "을", weight: 0.3 },
  ],
  신: [
    { stem: "경", weight: 1.0 },
    { stem: "임", weight: 0.5 },
    { stem: "무", weight: 0.3 },
  ],
  유: [{ stem: "신", weight: 1.0 }],
  술: [
    { stem: "무", weight: 1.0 },
    { stem: "신", weight: 0.5 },
    { stem: "정", weight: 0.3 },
  ],
  해: [
    { stem: "임", weight: 1.0 },
    { stem: "갑", weight: 0.5 },
  ],
};
