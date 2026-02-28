import type { FourPillars } from "@/engine/types/pillars";
import type { SajuInput } from "@/engine/types/input";
import { calcDayGanji } from "@/engine/core/dayPillar";
import { splitGanji } from "@/engine/core/ganjiUtils";
import { calcHourPillar } from "@/engine/core/hourPillar";
import { calcMonthPillar } from "@/engine/core/monthPillar";
import { calcYearPillar } from "@/engine/core/yearPillar";

export function buildFourPillars(input: SajuInput): FourPillars {
  const dayGanji = calcDayGanji(input.birthDate);
  const day = splitGanji(dayGanji);
  const hour = calcHourPillar(day.stem, input.birthTime);
  const year = calcYearPillar(input.birthDate, input.birthTime);
  const month = calcMonthPillar(input.birthDate, input.birthTime);

  return {
    year,
    month,
    day,
    hour,
  };
}
