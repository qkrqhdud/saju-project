import { RULES } from "@/engine/tables/interpretationRules";
import type { Element } from "@/engine/tables/basics";
import type {
  InterpretationItem,
  InterpretationResult,
  InterpretationSection,
} from "@/engine/types/interpretation";
import type {
  EngineResult,
  InterpretationDebugTrace,
  InterpretationTraceStep,
  TenGodSummary,
} from "@/engine/types/result";
import type { TenGod } from "@/engine/core/tenGods";
import type { ElementCount } from "@/engine/core/elementCounter";

type TenGodGroup = "관성" | "재성" | "식상" | "인성" | "비겁";

const ELEMENT_PRIORITY: Element[] = ["목", "화", "토", "금", "수"];
const TEN_GOD_GROUP_PRIORITY: TenGodGroup[] = [
  "관성",
  "재성",
  "식상",
  "인성",
  "비겁",
];

const TEN_GOD_GROUP_MAP: Record<TenGod, TenGodGroup> = {
  비견: "비겁",
  겁재: "비겁",
  식신: "식상",
  상관: "식상",
  편재: "재성",
  정재: "재성",
  편관: "관성",
  정관: "관성",
  편인: "인성",
  정인: "인성",
};

function hashSeed(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function pickBySeedWithTrace<T>(
  items: readonly T[],
  seedHash: number,
  offset: number,
): { selected: T; selectedIndex: number; poolSize: number } {
  const selectedIndex = (seedHash + offset) % items.length;
  return {
    selected: items[selectedIndex],
    selectedIndex,
    poolSize: items.length,
  };
}

function pickByFixedPriority(
  values: ElementCount,
  mode: "max" | "min",
): Element {
  return ELEMENT_PRIORITY.reduce((selected, current) => {
    if (mode === "max") {
      return values[current] > values[selected] ? current : selected;
    }
    return values[current] < values[selected] ? current : selected;
  }, ELEMENT_PRIORITY[0]);
}

function pickDominantTenGodGroup(tenGods: TenGodSummary): TenGodGroup {
  const counts: Record<TenGodGroup, number> = {
    관성: 0,
    재성: 0,
    식상: 0,
    인성: 0,
    비겁: 0,
  };

  const stems: TenGod[] = [
    tenGods.year_stem,
    tenGods.month_stem,
    tenGods.day_stem,
    tenGods.hour_stem,
  ];

  for (const god of stems) {
    counts[TEN_GOD_GROUP_MAP[god]] += 1;
  }

  return TEN_GOD_GROUP_PRIORITY.reduce((selected, current) => {
    return counts[current] > counts[selected] ? current : selected;
  }, TEN_GOD_GROUP_PRIORITY[0]);
}

function withSection(
  item: InterpretationItem,
  section: InterpretationSection,
): InterpretationItem {
  return { ...item, section };
}

function buildStepTrace(
  step: InterpretationTraceStep["step"],
  conditionKey: string,
  offset: number,
  selectedIndex: number,
  poolSize: number,
  item: InterpretationItem,
): InterpretationTraceStep {
  return {
    step,
    conditionKey,
    ruleId: `${conditionKey}[${selectedIndex}]`,
    offset,
    selectedIndex,
    poolSize,
    section: item.section,
    text: item.text,
  };
}

export function interpret(
  result: EngineResult,
  seed: string,
  options?: { debugTrace?: boolean },
): { interpretation: InterpretationResult; debugTrace?: InterpretationDebugTrace } {
  const elements: ElementCount = result.five_elements;
  const tenGods: TenGodSummary = result.ten_gods;
  const seedHash = hashSeed(seed);

  const dominantElement = pickByFixedPriority(elements, "max");
  const lackElement = pickByFixedPriority(elements, "min");
  const maxValue = elements[dominantElement];
  const minValue = elements[lackElement];
  const balanceKey = maxValue - minValue >= 1.5 ? "skewed" : "balanced";
  const dominantGroup = pickDominantTenGodGroup(tenGods);

  const summaryPick = pickBySeedWithTrace(
    RULES.strength[result.strength],
    seedHash,
    11,
  );
  const dominantPick = pickBySeedWithTrace(
    RULES.elementDominant[dominantElement],
    seedHash,
    23,
  );
  const balancePick = pickBySeedWithTrace(RULES.elementBalance[balanceKey], seedHash, 37);
  const tenGodPick = pickBySeedWithTrace(RULES.tenGodGroup[dominantGroup], seedHash, 41);
  const lackPick = pickBySeedWithTrace(RULES.elementLack[lackElement], seedHash, 53);
  const advicePick = pickBySeedWithTrace(RULES.elementBalance[balanceKey], seedHash, 67);
  const fortunePick = pickBySeedWithTrace(RULES.tenGodGroup["관성"], seedHash, 79);

  const items: InterpretationItem[] = [
    withSection(summaryPick.selected, "요약"),
    withSection(dominantPick.selected, "성향"),
    withSection(balancePick.selected, "성향"),
    withSection(tenGodPick.selected, "일/학업"),
    withSection(lackPick.selected, "관계"),
    withSection(advicePick.selected, "조언"),
    withSection(fortunePick.selected, "운세"),
  ];

  if (!options?.debugTrace) {
    return { interpretation: { items } };
  }

  const debugTrace: InterpretationDebugTrace = {
    seed,
    seedHash,
    dominantElement,
    lackElement,
    balanceKey,
    dominantTenGodGroup: dominantGroup,
    steps: [
      buildStepTrace(
        "summary",
        `strength.${result.strength}`,
        11,
        summaryPick.selectedIndex,
        summaryPick.poolSize,
        summaryPick.selected,
      ),
      buildStepTrace(
        "dominant",
        `elementDominant.${dominantElement}`,
        23,
        dominantPick.selectedIndex,
        dominantPick.poolSize,
        dominantPick.selected,
      ),
      buildStepTrace(
        "balance",
        `elementBalance.${balanceKey}`,
        37,
        balancePick.selectedIndex,
        balancePick.poolSize,
        balancePick.selected,
      ),
      buildStepTrace(
        "tenGod",
        `tenGodGroup.${dominantGroup}`,
        41,
        tenGodPick.selectedIndex,
        tenGodPick.poolSize,
        tenGodPick.selected,
      ),
      buildStepTrace(
        "lack",
        `elementLack.${lackElement}`,
        53,
        lackPick.selectedIndex,
        lackPick.poolSize,
        lackPick.selected,
      ),
      buildStepTrace(
        "advice",
        `elementBalance.${balanceKey}`,
        67,
        advicePick.selectedIndex,
        advicePick.poolSize,
        advicePick.selected,
      ),
      buildStepTrace(
        "fortune",
        "tenGodGroup.관성",
        79,
        fortunePick.selectedIndex,
        fortunePick.poolSize,
        fortunePick.selected,
      ),
    ],
  };

  return { interpretation: { items }, debugTrace };
}
