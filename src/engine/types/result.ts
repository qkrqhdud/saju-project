import type { ElementCount } from "@/engine/core/elementCounter";
import type { TenGod } from "@/engine/core/tenGods";
import type { Stem } from "@/engine/tables/basics";
import type { InterpretationResult } from "@/engine/types/interpretation";
import type { FourPillars } from "@/engine/types/pillars";

export type TenGodSummary = {
  day_master: Stem;
  year_stem: TenGod;
  month_stem: TenGod;
  day_stem: TenGod;
  hour_stem: TenGod;
};

export type InterpretationTraceStep = {
  step:
    | "summary"
    | "dominant"
    | "balance"
    | "tenGod"
    | "lack"
    | "advice"
    | "fortune";
  conditionKey: string;
  ruleId: string;
  offset: number;
  selectedIndex: number;
  poolSize: number;
  section: string;
  text: string;
};

export type InterpretationDebugTrace = {
  seed: string;
  seedHash: number;
  dominantElement: "목" | "화" | "토" | "금" | "수";
  lackElement: "목" | "화" | "토" | "금" | "수";
  balanceKey: "balanced" | "skewed";
  dominantTenGodGroup: "관성" | "재성" | "식상" | "인성" | "비겁";
  steps: InterpretationTraceStep[];
};

export type EngineResult = {
  four_pillars: FourPillars;
  hidden_stems: null;
  five_elements: ElementCount;
  ten_gods: TenGodSummary;
  strength: "strong" | "weak";
  structures: null | { interpretation: InterpretationResult };
  stars: null;
  debugTrace?: InterpretationDebugTrace;
};
