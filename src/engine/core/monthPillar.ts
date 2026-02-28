import { splitGanji } from "@/engine/core/ganjiUtils";
import { calcYearPillar } from "@/engine/core/yearPillar";
import { getMonthBoundariesKst } from "@/engine/core/solarTerms";
import { BRANCHES, STEMS, type Branch, type Stem } from "@/engine/tables/basics";
import {
  INWOL_START_STEM_BY_YEAR_STEM,
  MONTH_BOUNDARY_ORDER,
  MONTH_BRANCH_ORDER,
} from "@/engine/tables/monthPillarRules";
import type { Pillar } from "@/engine/types/pillars";

function toKstIso(birthDate: string, birthTime: string): { year: number; kstIso: string } {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(birthTime);
  if (dateMatch == null || timeMatch == null) {
    throw new Error(`Invalid birthDate or birthTime format: ${birthDate} ${birthTime}`);
  }

  const year = Number(dateMatch[1]);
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

  return { year, kstIso: `${birthDate}T${birthTime}:00+09:00` };
}

export function calcMonthBranchByJeolgi(
  birthDate: string,
  birthTime: string,
): Branch {
  const { year, kstIso } = toKstIso(birthDate, birthTime);
  const currentYearTable = getMonthBoundariesKst(year);
  const boundaryYear = kstIso < currentYearTable.IPCHUN ? year - 1 : year;
  const boundaries = getMonthBoundariesKst(boundaryYear);

  for (let i = 0; i < MONTH_BOUNDARY_ORDER.length - 1; i += 1) {
    const current = MONTH_BOUNDARY_ORDER[i];
    const next = MONTH_BOUNDARY_ORDER[i + 1];
    if (kstIso >= boundaries[current.key] && kstIso < boundaries[next.key]) {
      return current.branch;
    }
  }

  const sohan = boundaries.SOHAN;
  if (kstIso >= sohan) {
    const nextYearTable = getMonthBoundariesKst(boundaryYear + 1);
    if (kstIso < nextYearTable.IPCHUN) {
      return "축";
    }
  }

  throw new Error(`Could not resolve month branch for ${kstIso}`);
}

export function calcMonthStem(yearStem: Stem, monthBranch: Branch): Stem {
  if (!BRANCHES.includes(monthBranch)) {
    throw new Error(`Invalid month branch: ${monthBranch}`);
  }

  const startStem = INWOL_START_STEM_BY_YEAR_STEM[yearStem];
  const startIndex = STEMS.indexOf(startStem);
  const monthIndex = MONTH_BRANCH_ORDER.indexOf(monthBranch);
  if (monthIndex < 0) {
    throw new Error(`Unsupported month branch: ${monthBranch}`);
  }

  return STEMS[(startIndex + monthIndex) % STEMS.length];
}

export function calcMonthPillar(birthDate: string, birthTime: string): Pillar {
  const year = calcYearPillar(birthDate, birthTime);
  const normalizedYear = splitGanji(`${year.stem}${year.branch}`);
  const branch = calcMonthBranchByJeolgi(birthDate, birthTime);
  const stem = calcMonthStem(normalizedYear.stem, branch);
  return { stem, branch };
}
