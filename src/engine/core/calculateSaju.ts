import { countFiveElements } from "@/engine/core/elementCounter";
import { interpret } from "@/engine/core/interpretationEngine";
import { calculateStrength } from "@/engine/core/strengthCalculator";
import { tenGod } from "@/engine/core/tenGods";
import type { FourPillars } from "@/engine/types/pillars";
import type { EngineResult, TenGodSummary } from "@/engine/types/result";

export function calculateSajuInternal(
  pillars: FourPillars,
  seed: string,
  options?: { debugTrace?: boolean },
): EngineResult {
  const elements = countFiveElements(pillars);
  const strength = calculateStrength(pillars.day.stem, elements);
  const dayMaster = pillars.day.stem;
  const dayTenGods: TenGodSummary = {
    day_master: dayMaster,
    year_stem: tenGod(dayMaster, pillars.year.stem),
    month_stem: tenGod(dayMaster, pillars.month.stem),
    day_stem: tenGod(dayMaster, pillars.day.stem),
    hour_stem: tenGod(dayMaster, pillars.hour.stem),
  };

  const baseResult: EngineResult = {
    four_pillars: pillars,
    hidden_stems: null,
    five_elements: elements,
    ten_gods: dayTenGods,
    strength,
    structures: null,
    stars: null,
  };

  const interpreted = interpret(baseResult, seed, options);

  const finalResult: EngineResult = {
    ...baseResult,
    structures: {
      interpretation: interpreted.interpretation,
    },
  };

  if (interpreted.debugTrace != null) {
    finalResult.debugTrace = interpreted.debugTrace;
  }

  return finalResult;
}
