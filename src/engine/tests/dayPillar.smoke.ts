import { calcDayGanji } from "@/engine/core/dayPillar";
import { GANJI_60 } from "@/engine/tables/ganji";

function assertGanjiInTable(date: string): void {
  const result = calcDayGanji(date);
  if (!GANJI_60.includes(result)) {
    throw new Error(`Ganji not found in GANJI_60 for ${date}: ${result}`);
  }
}

export function runDayPillarSmoke(): void {
  assertGanjiInTable("1984-02-02");
  assertGanjiInTable("1990-01-01");
  assertGanjiInTable("2000-12-31");
}

runDayPillarSmoke();
