import { BRANCHES, STEMS, type Branch, type Stem } from "@/engine/tables/basics";
import {
  HOUR_BRANCH_BY_HOUR,
  START_STEM_FOR_ZI_HOUR,
} from "@/engine/tables/hourPillarRules";

function parseBirthTime(birthTime: string): { hour: number; minute: number } {
  const match = /^(\d{2}):(\d{2})$/.exec(birthTime);
  if (match == null) {
    throw new Error(`Invalid birthTime format: ${birthTime}`);
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error(`Invalid birthTime value: ${birthTime}`);
  }

  return { hour, minute };
}

export function calcHourBranch(birthTime: string): Branch {
  const { hour } = parseBirthTime(birthTime);
  return HOUR_BRANCH_BY_HOUR[hour];
}

export function calcHourStem(dayStem: Stem, hourBranch: Branch): Stem {
  const startStem = START_STEM_FOR_ZI_HOUR[dayStem];
  const startIndex = STEMS.indexOf(startStem);
  const branchIndex = BRANCHES.indexOf(hourBranch);
  const stemIndex = (startIndex + branchIndex) % STEMS.length;
  return STEMS[stemIndex];
}

export function calcHourPillar(
  dayStem: Stem,
  birthTime: string,
): { stem: Stem; branch: Branch } {
  const branch = calcHourBranch(birthTime);
  const stem = calcHourStem(dayStem, branch);
  return { stem, branch };
}
