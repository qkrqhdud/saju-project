import { GANJI_60, type Ganji } from "@/engine/tables/ganji";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const REFERENCE_GANJI_INDEX = 0; // "갑자"
const REFERENCE_UTC_MS = Date.UTC(1984, 1, 2); // 1984-02-02 UTC

function parseUtcDateMs(date: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (match == null) {
    throw new Error(`Invalid birthDate format: ${date}`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMs = Date.UTC(year, month - 1, day);
  const parsed = new Date(utcMs);

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error(`Invalid birthDate value: ${date}`);
  }

  return utcMs;
}

export function calcDayGanji(birthDate: string): Ganji {
  const birthDay = Math.floor(parseUtcDateMs(birthDate) / MS_PER_DAY);
  const referenceDay = Math.floor(REFERENCE_UTC_MS / MS_PER_DAY);
  const dayDiff = birthDay - referenceDay;
  const ganjiIndex =
    ((REFERENCE_GANJI_INDEX + dayDiff) % GANJI_60.length + GANJI_60.length) %
    GANJI_60.length;

  return GANJI_60[ganjiIndex];
}
