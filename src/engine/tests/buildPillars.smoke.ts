import { buildFourPillars } from "@/engine/core/buildPillars";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

export function runBuildPillarsSmoke(): void {
  const morning = buildFourPillars({
    birthDate: "1990-01-01",
    birthTime: "09:30",
    gender: "M",
  });
  const night = buildFourPillars({
    birthDate: "1990-01-01",
    birthTime: "23:10",
    gender: "M",
  });
  const nextDay = buildFourPillars({
    birthDate: "1990-01-02",
    birthTime: "09:30",
    gender: "M",
  });

  assert(morning.hour.branch === "사", "Expected 09:30 -> hour.branch 사");
  assert(night.hour.branch === "자", "Expected 23:10 -> hour.branch 자");
  assert(
    morning.day.stem !== nextDay.day.stem ||
      morning.day.branch !== nextDay.day.branch,
    "Expected day pillar to change when birthDate changes",
  );
}

runBuildPillarsSmoke();
