import { splitGanji } from "@/engine/core/ganjiUtils";
import { getIpchunKst } from "@/engine/core/solarTerms";
import { GANJI_60 } from "@/engine/tables/ganji";
import type { Pillar } from "@/engine/types/pillars";

const GANJI_BASE_YEAR = 1984; // 갑자

function parseBirthDateTime(
  birthDate: string,
  birthTime: string,
): { year: number; birthKstIso: string } {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (dateMatch == null) {
    throw new Error(`Invalid birthDate format: ${birthDate}`);
  }

  const timeMatch = /^(\d{2}):(\d{2})$/.exec(birthTime);
  if (timeMatch == null) {
    throw new Error(`Invalid birthTime format: ${birthTime}`);
  }

  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    throw new Error(`Invalid birthDate or birthTime value: ${birthDate} ${birthTime}`);
  }

  return {
    year: Number(dateMatch[1]),
    birthKstIso: `${birthDate}T${birthTime}:00+09:00`,
  };
}

export function calcYearGanjiByIpchun(
  birthDate: string,
  birthTime: string,
): string {
  const { year, birthKstIso } = parseBirthDateTime(birthDate, birthTime);
  const ipchun = getIpchunKst(year);

  const effectiveYear = birthKstIso < ipchun ? year - 1 : year;
  const offset =
    ((effectiveYear - GANJI_BASE_YEAR) % GANJI_60.length + GANJI_60.length) %
    GANJI_60.length;

  return GANJI_60[offset];
}

export function calcYearPillar(birthDate: string, birthTime: string): Pillar {
  const ganji = calcYearGanjiByIpchun(birthDate, birthTime);
  return splitGanji(ganji);
}
