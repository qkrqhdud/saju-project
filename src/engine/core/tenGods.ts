import {
  STEMS,
  STEM_ELEMENT,
  STEM_IS_YIN,
  type Element,
  type Stem,
} from "@/engine/tables/basics";
import {
  ELEMENT_CONTROLS,
  ELEMENT_GENERATES,
} from "@/engine/tables/fiveElementRelations";

export type TenGod =
  | "비견"
  | "겁재"
  | "식신"
  | "상관"
  | "편재"
  | "정재"
  | "편관"
  | "정관"
  | "편인"
  | "정인";

function isSameYinYang(left: Stem, right: Stem): boolean {
  return STEM_IS_YIN[left] === STEM_IS_YIN[right];
}

function generates(source: Element, target: Element): boolean {
  return ELEMENT_GENERATES[source] === target;
}

function controls(source: Element, target: Element): boolean {
  return ELEMENT_CONTROLS[source] === target;
}

export function tenGod(dayMaster: Stem, target: Stem): TenGod {
  const dayElement = STEM_ELEMENT[dayMaster];
  const targetElement = STEM_ELEMENT[target];
  const sameYinYang = isSameYinYang(dayMaster, target);

  if (dayElement === targetElement) {
    return sameYinYang ? "비견" : "겁재";
  }

  if (generates(dayElement, targetElement)) {
    return sameYinYang ? "식신" : "상관";
  }

  if (controls(dayElement, targetElement)) {
    return sameYinYang ? "편재" : "정재";
  }

  if (controls(targetElement, dayElement)) {
    return sameYinYang ? "편관" : "정관";
  }

  if (generates(targetElement, dayElement)) {
    return sameYinYang ? "편인" : "정인";
  }

  throw new Error(
    `Unreachable relation for dayMaster=${dayMaster}, target=${target}`,
  );
}

export function buildTenGodTable(): Record<Stem, Record<Stem, TenGod>> {
  const table = {} as Record<Stem, Record<Stem, TenGod>>;

  for (const dayMaster of STEMS) {
    const row = {} as Record<Stem, TenGod>;
    for (const target of STEMS) {
      row[target] = tenGod(dayMaster, target);
    }
    table[dayMaster] = row;
  }

  return table;
}

/*
갑(甲) 기준 예시:
갑=비견, 을=겁재, 병=식신, 정=상관, 무=편재, 기=정재, 경=편관, 신=정관, 임=편인, 계=정인
*/
