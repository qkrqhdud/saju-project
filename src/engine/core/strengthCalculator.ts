import { STEM_ELEMENT, type Stem } from "@/engine/tables/basics";
import type { ElementCount } from "@/engine/core/elementCounter";
import {
  ELEMENT_CONTROLLED_BY,
  ELEMENT_GENERATED_BY,
} from "@/engine/tables/fiveElementRelations";

export function calculateStrength(
  dayMaster: Stem,
  elements: ElementCount,
): "strong" | "weak" {
  const dmElement = STEM_ELEMENT[dayMaster];

  const support = elements[dmElement] + elements[ELEMENT_GENERATED_BY[dmElement]];
  const pressure = elements[ELEMENT_CONTROLLED_BY[dmElement]];

  return support >= pressure ? "strong" : "weak";
}
