export const STEMS = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"] as const;

export const BRANCHES = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"] as const;

export type Stem = (typeof STEMS)[number];
export type Branch = (typeof BRANCHES)[number];
export type Element = "목" | "화" | "토" | "금" | "수";

export const STEM_ELEMENT: Record<Stem, Element> = {
  갑: "목",
  을: "목",
  병: "화",
  정: "화",
  무: "토",
  기: "토",
  경: "금",
  신: "금",
  임: "수",
  계: "수",
};

export const STEM_IS_YIN: Record<Stem, boolean> = {
  갑: false,
  을: true,
  병: false,
  정: true,
  무: false,
  기: true,
  경: false,
  신: true,
  임: false,
  계: true,
};

export const BRANCH_MAIN_ELEMENT: Record<Branch, Element> = {
  자: "수",
  축: "토",
  인: "목",
  묘: "목",
  진: "토",
  사: "화",
  오: "화",
  미: "토",
  신: "금",
  유: "금",
  술: "토",
  해: "수",
};
