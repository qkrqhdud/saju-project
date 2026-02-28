#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const cache = new Map();
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

const TERM_NAME_KO = {
  SOHAN: "소한",
  DAEHAN: "대한",
  IPCHUN: "입춘",
  USU: "우수",
  GYEONGCHIP: "경칩",
  CHUNBUN: "춘분",
  CHEONGMYEONG: "청명",
  GOGU: "곡우",
  IPHA: "입하",
  SOMAN: "소만",
  MANGJONG: "망종",
  HAJI: "하지",
  SOSEO: "소서",
  DAESEO: "대서",
  IPCHU: "입추",
  CHEOSEO: "처서",
  BAEKRO: "백로",
  CHUBUN: "추분",
  HANRO: "한로",
  SANGGANG: "상강",
  IPDONG: "입동",
  SOSEOL: "소설",
  DAESEOL: "대설",
  DONGJI: "동지",
};

function parseArgs(argv) {
  const args = { printYear: null };
  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--print-year" && argv[i + 1]) {
      args.printYear = Number(argv[i + 1]);
      i += 1;
    }
  }
  if (args.printYear != null && !Number.isInteger(args.printYear)) {
    throw new Error("--print-year must be an integer");
  }
  return args;
}

function resolveTsPath(specifier, parentFile) {
  if (specifier.startsWith("@/")) {
    return path.join(process.cwd(), "src", `${specifier.slice(2)}.ts`);
  }
  if (specifier.startsWith(".")) {
    const resolved = path.resolve(path.dirname(parentFile), specifier);
    return resolved.endsWith(".ts") ? resolved : `${resolved}.ts`;
  }
  throw new Error(`Unsupported import specifier: ${specifier}`);
}

function loadTsModule(filePath) {
  const normalized = path.normalize(filePath);
  if (cache.has(normalized)) {
    return cache.get(normalized);
  }
  const source = fs.readFileSync(normalized, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: normalized,
  });

  const moduleObj = { exports: {} };
  cache.set(normalized, moduleObj.exports);

  function localRequire(specifier) {
    if (!specifier.startsWith("@/") && !specifier.startsWith(".")) {
      return require(specifier);
    }
    const childPath = resolveTsPath(specifier, normalized);
    return loadTsModule(childPath);
  }

  const wrapped = new Function(
    "require",
    "module",
    "exports",
    "__filename",
    "__dirname",
    transpiled.outputText,
  );
  wrapped(localRequire, moduleObj, moduleObj.exports, normalized, path.dirname(normalized));
  cache.set(normalized, moduleObj.exports);
  return moduleObj.exports;
}

function toMillis(utcIso) {
  const ms = Date.parse(utcIso);
  if (!Number.isFinite(ms)) {
    throw new Error(`Invalid utc iso: ${utcIso}`);
  }
  return ms;
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function kstInputFromIso(kstIso, offsetMinutes) {
  const baseMs = Date.parse(kstIso);
  if (!Number.isFinite(baseMs)) {
    throw new Error(`Invalid kst iso: ${kstIso}`);
  }
  const adjusted = new Date(baseMs + offsetMinutes * 60 * 1000 + KST_OFFSET_MS);
  const birthDate = `${adjusted.getUTCFullYear()}-${pad2(adjusted.getUTCMonth() + 1)}-${pad2(adjusted.getUTCDate())}`;
  const birthTime = `${pad2(adjusted.getUTCHours())}:${pad2(adjusted.getUTCMinutes())}`;
  return { birthDate, birthTime };
}

function assertSolarTermsTable(tableModule) {
  const { SOLAR_TERMS_1900_2050, SOLAR_TERM_SEQUENCE, SOLAR_TERMS_META } = tableModule;

  if (!SOLAR_TERMS_META) {
    throw new Error("Missing SOLAR_TERMS_META");
  }
  const metaFields = [
    "algoVersion",
    "deltaTModelName",
    "timeScaleNotes",
    "generatedAt",
    "checksum",
  ];
  for (const field of metaFields) {
    if (typeof SOLAR_TERMS_META[field] !== "string" || SOLAR_TERMS_META[field].length === 0) {
      throw new Error(`Invalid SOLAR_TERMS_META field: ${field}`);
    }
  }

  let prevYearLast = null;

  for (let year = 1900; year <= 2050; year += 1) {
    const row = SOLAR_TERMS_1900_2050[year];
    if (!row) {
      throw new Error(`Missing solar term year: ${year}`);
    }

    if (Object.keys(row).length !== 24) {
      throw new Error(`Year ${year} does not contain 24 events`);
    }

    const seen = new Set();
    let prevMs = null;

    for (const key of SOLAR_TERM_SEQUENCE) {
      const event = row[key];
      if (!event) {
        throw new Error(`Year ${year} missing key: ${key}`);
      }
      const ms = toMillis(event.utc);
      if (prevMs != null && ms <= prevMs) {
        throw new Error(`Year ${year} is not strictly increasing at ${key}`);
      }
      if (seen.has(ms)) {
        throw new Error(`Year ${year} has duplicated timestamp at ${key}`);
      }
      seen.add(ms);
      prevMs = ms;
    }

    if (prevYearLast != null && prevMs != null && prevMs <= prevYearLast) {
      throw new Error(`Year boundary is not increasing at year ${year}`);
    }

    if (prevMs != null) {
      prevYearLast = prevMs;
    }
  }

  const snapshots = [
    [1900, "IPCHUN", "1900-02-04T05:55:05Z"],
    [1998, "IPCHUN", "1998-02-04T00:54:24Z"],
    [2050, "DONGJI", "2050-12-21T16:37:54Z"],
  ];

  for (const [year, key, expectedUtc] of snapshots) {
    const actual = SOLAR_TERMS_1900_2050[year][key].utc;
    if (actual !== expectedUtc) {
      throw new Error(
        `Snapshot mismatch ${year}/${key}: expected=${expectedUtc}, actual=${actual}`,
      );
    }
  }
}

function assertEngineSmoke() {
  const { calcYearPillar } = loadTsModule(path.join(process.cwd(), "src/engine/core/yearPillar.ts"));
  const { calcMonthPillar } = loadTsModule(path.join(process.cwd(), "src/engine/core/monthPillar.ts"));

  const cases = [
    { date: "1900-02-05", time: "09:00" },
    { date: "1998-02-05", time: "09:00" },
    { date: "2030-11-21", time: "20:10" },
  ];

  for (const testCase of cases) {
    const year = calcYearPillar(testCase.date, testCase.time);
    const month = calcMonthPillar(testCase.date, testCase.time);
    if (!year || !month) {
      throw new Error(`Engine smoke failed for ${testCase.date} ${testCase.time}`);
    }
  }
}

function assertBoundaryRegression(tableModule) {
  const { SOLAR_TERMS_1900_2050 } = tableModule;
  const { calcYearPillar } = loadTsModule(path.join(process.cwd(), "src/engine/core/yearPillar.ts"));
  const { calcMonthPillar } = loadTsModule(path.join(process.cwd(), "src/engine/core/monthPillar.ts"));

  const cases = [
    { year: 1900, key: "GYEONGCHIP", expectedBeforeBranch: "인", expectedAfterBranch: "묘", expectYearChange: false },
    { year: 1998, key: "IPCHUN", expectedBeforeBranch: "축", expectedAfterBranch: "인", expectYearChange: true },
    { year: 2050, key: "IPCHUN", expectedBeforeBranch: "축", expectedAfterBranch: "인", expectYearChange: true },
  ];

  for (const testCase of cases) {
    const boundaryKst = SOLAR_TERMS_1900_2050[testCase.year]?.[testCase.key]?.kst;
    if (!boundaryKst) {
      throw new Error(`Missing ${testCase.key} KST for boundary regression year=${testCase.year}`);
    }

    const points = {
      minus120: kstInputFromIso(boundaryKst, -120),
      minus1: kstInputFromIso(boundaryKst, -1),
      plus1: kstInputFromIso(boundaryKst, 1),
      plus120: kstInputFromIso(boundaryKst, 120),
    };

    const yearBeforeFar = calcYearPillar(points.minus120.birthDate, points.minus120.birthTime);
    const yearBeforeNear = calcYearPillar(points.minus1.birthDate, points.minus1.birthTime);
    const yearAfterNear = calcYearPillar(points.plus1.birthDate, points.plus1.birthTime);
    const yearAfterFar = calcYearPillar(points.plus120.birthDate, points.plus120.birthTime);

    const beforeYearGanji = `${yearBeforeFar.stem}${yearBeforeFar.branch}`;
    const beforeYearNearGanji = `${yearBeforeNear.stem}${yearBeforeNear.branch}`;
    const afterYearNearGanji = `${yearAfterNear.stem}${yearAfterNear.branch}`;
    const afterYearGanji = `${yearAfterFar.stem}${yearAfterFar.branch}`;

    if (beforeYearGanji !== beforeYearNearGanji) {
      throw new Error(
        `Year boundary unstable(before) at ${testCase.year}/${testCase.key}: -120=${beforeYearGanji}, -1=${beforeYearNearGanji}`,
      );
    }
    if (afterYearNearGanji !== afterYearGanji) {
      throw new Error(
        `Year boundary unstable(after) at ${testCase.year}/${testCase.key}: +1=${afterYearNearGanji}, +120=${afterYearGanji}`,
      );
    }
    if (testCase.expectYearChange && beforeYearGanji === afterYearGanji) {
      throw new Error(
        `Year pillar did not change across ${testCase.key} at ${testCase.year}: value=${beforeYearGanji}`,
      );
    }
    if (!testCase.expectYearChange && beforeYearGanji !== afterYearGanji) {
      throw new Error(
        `Year pillar unexpectedly changed across ${testCase.key} at ${testCase.year}: before=${beforeYearGanji}, after=${afterYearGanji}`,
      );
    }

    const monthBeforeFar = calcMonthPillar(points.minus120.birthDate, points.minus120.birthTime);
    const monthBeforeNear = calcMonthPillar(points.minus1.birthDate, points.minus1.birthTime);
    const monthAfterNear = calcMonthPillar(points.plus1.birthDate, points.plus1.birthTime);
    const monthAfterFar = calcMonthPillar(points.plus120.birthDate, points.plus120.birthTime);

    if (
      monthBeforeFar.branch !== testCase.expectedBeforeBranch ||
      monthBeforeNear.branch !== testCase.expectedBeforeBranch
    ) {
      throw new Error(
        `Month boundary before ${testCase.key} mismatch at ${testCase.year}: expected=${testCase.expectedBeforeBranch}, -120=${monthBeforeFar.branch}, -1=${monthBeforeNear.branch}`,
      );
    }
    if (
      monthAfterNear.branch !== testCase.expectedAfterBranch ||
      monthAfterFar.branch !== testCase.expectedAfterBranch
    ) {
      throw new Error(
        `Month boundary after ${testCase.key} mismatch at ${testCase.year}: expected=${testCase.expectedAfterBranch}, +1=${monthAfterNear.branch}, +120=${monthAfterFar.branch}`,
      );
    }
  }
}

function printYearTable(tableModule, year) {
  const { SOLAR_TERMS_1900_2050, SOLAR_TERM_SEQUENCE } = tableModule;
  const row = SOLAR_TERMS_1900_2050[year];
  if (!row) {
    throw new Error(`No solar terms data for year: ${year}`);
  }

  console.log(`Solar terms for ${year}`);
  for (const key of SOLAR_TERM_SEQUENCE) {
    const event = row[key];
    const dateName = TERM_NAME_KO[key] || key;
    console.log(`${dateName} (${key}) | UTC=${event.utc} | KST=${event.kst}`);
  }
}

function run() {
  const { printYear } = parseArgs(process.argv);
  const tableModule = loadTsModule(path.join(process.cwd(), "src/engine/tables/solarTerms_1900_2050.ts"));

  assertSolarTermsTable(tableModule);
  assertEngineSmoke();
  assertBoundaryRegression(tableModule);

  if (printYear != null) {
    printYearTable(tableModule, printYear);
  }

  console.log("solar terms table/engine smoke passed.");
}

try {
  run();
} catch (error) {
  console.error(`smokeSolarTerms failed: ${error.message}`);
  process.exit(1);
}
