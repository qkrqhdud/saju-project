import type { SajuInput } from "./types/input";
import { buildFourPillars } from "./core/buildPillars";
import { calculateSajuInternal } from "./core/calculateSaju";
import type { EngineResult } from "./types/result";

export function calculateSaju(input: SajuInput): EngineResult {
  const pillars = buildFourPillars(input);
  const seed = `${input.birthDate}|${input.birthTime}|${input.gender}|${input.mbti ?? ""}`;
  return calculateSajuInternal(pillars, seed);
}
