import {
  calcMonthBranchByJeolgi,
  calcMonthPillar,
} from "@/engine/core/monthPillar";
import { BRANCHES, STEMS } from "@/engine/tables/basics";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

export function runMonthPillarSmoke(): void {
  const beforeGyeongchip = calcMonthBranchByJeolgi("1998-03-06", "02:59");
  const afterGyeongchip = calcMonthBranchByJeolgi("1998-03-06", "03:01");
  const afterCheongmyeong = calcMonthBranchByJeolgi("1998-04-05", "08:01");

  assert(beforeGyeongchip === "인", `Expected before GYEONGCHIP to be 인, got ${beforeGyeongchip}`);
  assert(afterGyeongchip === "묘", `Expected after GYEONGCHIP to be 묘, got ${afterGyeongchip}`);
  assert(afterCheongmyeong === "진", `Expected after CHEONGMYEONG to be 진, got ${afterCheongmyeong}`);

  const pillar = calcMonthPillar("1998-03-10", "10:00");
  assert(STEMS.includes(pillar.stem), `Month stem not in STEMS: ${pillar.stem}`);
  assert(BRANCHES.includes(pillar.branch), `Month branch not in BRANCHES: ${pillar.branch}`);
}

runMonthPillarSmoke();
