import { calcYearGanjiByIpchun } from "@/engine/core/yearPillar";
import { GANJI_60 } from "@/engine/tables/ganji";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

function ganjiByYear(year: number): string {
  const offset = ((year - 1984) % GANJI_60.length + GANJI_60.length) % GANJI_60.length;
  return GANJI_60[offset];
}

export function runYearPillarSmoke(): void {
  const beforeIpchun = calcYearGanjiByIpchun("1998-02-03", "09:00");
  const afterIpchun = calcYearGanjiByIpchun("1998-02-05", "09:00");

  assert(
    beforeIpchun === ganjiByYear(1997),
    `Expected pre-ipchun ganji of 1997, got ${beforeIpchun}`,
  );
  assert(
    afterIpchun === ganjiByYear(1998),
    `Expected post-ipchun ganji of 1998, got ${afterIpchun}`,
  );

  assert(GANJI_60.includes(beforeIpchun as (typeof GANJI_60)[number]), "beforeIpchun not in GANJI_60");
  assert(GANJI_60.includes(afterIpchun as (typeof GANJI_60)[number]), "afterIpchun not in GANJI_60");
}

runYearPillarSmoke();
