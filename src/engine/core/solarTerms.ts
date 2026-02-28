import {
  SOLAR_TERMS_1900_2050,
  type SolarTermKey,
  type SolarTermEvent,
} from "@/engine/tables/solarTerms_1900_2050";

export type MonthBoundaryKey =
  | "IPCHUN"
  | "GYEONGCHIP"
  | "CHEONGMYEONG"
  | "IPHA"
  | "MANGJONG"
  | "SOSEO"
  | "IPCHU"
  | "BAEKRO"
  | "HANRO"
  | "IPDONG"
  | "DAESEOL"
  | "SOHAN";

const MONTH_BOUNDARY_KEYS: readonly MonthBoundaryKey[] = [
  "IPCHUN",
  "GYEONGCHIP",
  "CHEONGMYEONG",
  "IPHA",
  "MANGJONG",
  "SOSEO",
  "IPCHU",
  "BAEKRO",
  "HANRO",
  "IPDONG",
  "DAESEOL",
  "SOHAN",
];

export function getSolarTermEvent(year: number, key: SolarTermKey): SolarTermEvent {
  const table = SOLAR_TERMS_1900_2050[year];
  if (table == null) {
    throw new Error(`Missing solar terms table for year: ${year}`);
  }
  return table[key];
}

export function getIpchunKst(year: number): string {
  return getSolarTermEvent(year, "IPCHUN").kst;
}

export function getMonthBoundariesKst(year: number): Record<MonthBoundaryKey, string> {
  const current = SOLAR_TERMS_1900_2050[year];
  if (current == null) {
    throw new Error(`Missing solar terms table for year: ${year}`);
  }

  const next = SOLAR_TERMS_1900_2050[year + 1];
  if (next == null) {
    throw new Error(`Missing solar terms table for year: ${year + 1}`);
  }

  return {
    IPCHUN: current.IPCHUN.kst,
    GYEONGCHIP: current.GYEONGCHIP.kst,
    CHEONGMYEONG: current.CHEONGMYEONG.kst,
    IPHA: current.IPHA.kst,
    MANGJONG: current.MANGJONG.kst,
    SOSEO: current.SOSEO.kst,
    IPCHU: current.IPCHU.kst,
    BAEKRO: current.BAEKRO.kst,
    HANRO: current.HANRO.kst,
    IPDONG: current.IPDONG.kst,
    DAESEOL: current.DAESEOL.kst,
    SOHAN: next.SOHAN.kst,
  };
}

export function getSupportedSolarTermYears(): readonly number[] {
  return Object.keys(SOLAR_TERMS_1900_2050)
    .map(Number)
    .sort((a, b) => a - b);
}

export function getMonthBoundaryKeys(): readonly MonthBoundaryKey[] {
  return MONTH_BOUNDARY_KEYS;
}
