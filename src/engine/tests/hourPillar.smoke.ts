import { calcHourBranch, calcHourStem } from "@/engine/core/hourPillar";
import { STEMS } from "@/engine/tables/basics";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

export function runHourPillarSmoke(): void {
  assert(calcHourBranch("09:30") === "사", "Expected 09:30 -> 사");
  assert(calcHourBranch("23:10") === "자", "Expected 23:10 -> 자");
  assert(calcHourBranch("00:59") === "자", "Expected 00:59 -> 자");

  const hourStem = calcHourStem("갑", "사");
  assert(STEMS.includes(hourStem), `Hour stem is not in STEMS: ${hourStem}`);
}

runHourPillarSmoke();
