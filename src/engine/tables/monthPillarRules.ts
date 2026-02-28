import type { Branch, Stem } from "@/engine/tables/basics";

export type MonthBoundaryKey =
  | "IPCHUN"
  | "GYEONGCHIP"
  | "CHEONGMYEONG"
  | "IPHA"
  | "MANGJONG"
  | "SOSEO"
  | "IPCHU"
  | "BAEKRO"
  | "HANRO"
  | "IPDONG"
  | "DAESEOL"
  | "SOHAN";

export const MONTH_BRANCH_ORDER: Branch[] = [
  "인",
  "묘",
  "진",
  "사",
  "오",
  "미",
  "신",
  "유",
  "술",
  "해",
  "자",
  "축",
];

export const MONTH_BOUNDARY_ORDER: { key: MonthBoundaryKey; branch: Branch }[] =
  [
  { key: "IPCHUN", branch: "인" },
  { key: "GYEONGCHIP", branch: "묘" },
  { key: "CHEONGMYEONG", branch: "진" },
  { key: "IPHA", branch: "사" },
  { key: "MANGJONG", branch: "오" },
  { key: "SOSEO", branch: "미" },
  { key: "IPCHU", branch: "신" },
  { key: "BAEKRO", branch: "유" },
  { key: "HANRO", branch: "술" },
  { key: "IPDONG", branch: "해" },
  { key: "DAESEOL", branch: "자" },
  { key: "SOHAN", branch: "축" },
];

export const INWOL_START_STEM_BY_YEAR_STEM: Record<Stem, Stem> = {
  갑: "병",
  기: "병",
  을: "무",
  경: "무",
  병: "경",
  신: "경",
  정: "임",
  임: "임",
  무: "갑",
  계: "갑",
};
