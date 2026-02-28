import { STEM_ELEMENT, type Element, type Stem } from "@/engine/tables/basics";
import { HIDDEN_STEMS } from "@/engine/tables/hiddenStems";
import type { FourPillars, Pillar } from "@/engine/types/pillars";

export type ElementCount = Record<Element, number>;

const EMPTY_ELEMENT_COUNT: ElementCount = {
  목: 0,
  화: 0,
  토: 0,
  금: 0,
  수: 0,
};

function addStemElement(counts: ElementCount, stem: Stem, weight: number): void {
  const element = STEM_ELEMENT[stem];
  counts[element] += weight;
}

function countPillar(counts: ElementCount, pillar: Pillar): void {
  addStemElement(counts, pillar.stem, 1.0);

  for (const hidden of HIDDEN_STEMS[pillar.branch]) {
    addStemElement(counts, hidden.stem, hidden.weight);
  }
}

export function countFiveElements(pillars: FourPillars): ElementCount {
  const counts: ElementCount = { ...EMPTY_ELEMENT_COUNT };

  countPillar(counts, pillars.year);
  countPillar(counts, pillars.month);
  countPillar(counts, pillars.day);
  countPillar(counts, pillars.hour);

  return counts;
}
