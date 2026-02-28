import type { Branch, Stem } from "@/engine/tables/basics";

export type Pillar = {
  stem: Stem;
  branch: Branch;
};

export type FourPillars = {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar;
};
