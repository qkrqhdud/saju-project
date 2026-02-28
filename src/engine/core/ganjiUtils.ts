import { BRANCHES, STEMS, type Branch, type Stem } from "@/engine/tables/basics";

function isStem(value: string): value is Stem {
  return STEMS.includes(value as Stem);
}

function isBranch(value: string): value is Branch {
  return BRANCHES.includes(value as Branch);
}

export function splitGanji(ganji: string): { stem: Stem; branch: Branch } {
  const chars = Array.from(ganji);
  if (chars.length !== 2) {
    throw new Error(`Invalid ganji length: ${ganji}`);
  }

  const stem = chars[0];
  const branch = chars[1];

  if (!isStem(stem) || !isBranch(branch)) {
    throw new Error(`Invalid ganji value: ${ganji}`);
  }

  return { stem, branch };
}
