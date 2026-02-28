#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const DEFAULT_START_YEAR = 1900;
// Includes one trailing year so month boundary lookup can read next year's SOHAN.
export const DEFAULT_END_YEAR = 2051;
export const ALGO_VERSION = "solar-longitude-bisect-v1";
export const DELTA_T_MODEL_NAME = "deltaTApprox:none";
export const TIME_SCALE_NOTES =
  "Solar longitude evaluated on UTC-like timeline (TT-UTC correction not explicitly modeled).";
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * HOUR_MS;
const TERM_SPAN_MS = (365.2422 * DAY_MS) / 24;

export const SOLAR_TERMS = [
  { key: "SOHAN", longitude: 285 },
  { key: "DAEHAN", longitude: 300 },
  { key: "IPCHUN", longitude: 315 },
  { key: "USU", longitude: 330 },
  { key: "GYEONGCHIP", longitude: 345 },
  { key: "CHUNBUN", longitude: 0 },
  { key: "CHEONGMYEONG", longitude: 15 },
  { key: "GOGU", longitude: 30 },
  { key: "IPHA", longitude: 45 },
  { key: "SOMAN", longitude: 60 },
  { key: "MANGJONG", longitude: 75 },
  { key: "HAJI", longitude: 90 },
  { key: "SOSEO", longitude: 105 },
  { key: "DAESEO", longitude: 120 },
  { key: "IPCHU", longitude: 135 },
  { key: "CHEOSEO", longitude: 150 },
  { key: "BAEKRO", longitude: 165 },
  { key: "CHUBUN", longitude: 180 },
  { key: "HANRO", longitude: 195 },
  { key: "SANGGANG", longitude: 210 },
  { key: "IPDONG", longitude: 225 },
  { key: "SOSEOL", longitude: 240 },
  { key: "DAESEOL", longitude: 255 },
  { key: "DONGJI", longitude: 270 },
];

function parseArgs(argv) {
  const args = { startYear: DEFAULT_START_YEAR, endYear: DEFAULT_END_YEAR, verbose: false };
  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--start" && argv[i + 1]) {
      args.startYear = Number(argv[i + 1]);
      i += 1;
    } else if (token === "--end" && argv[i + 1]) {
      args.endYear = Number(argv[i + 1]);
      i += 1;
    } else if (token === "--verbose") {
      args.verbose = true;
    }
  }

  if (!Number.isInteger(args.startYear) || !Number.isInteger(args.endYear)) {
    throw new Error("startYear/endYear must be integers");
  }
  if (args.startYear > args.endYear) {
    throw new Error("startYear must be <= endYear");
  }
  return args;
}

function normalize360(value) {
  return ((value % 360) + 360) % 360;
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

function solarApparentLongitude(utcMs) {
  const jd = utcMs / DAY_MS + 2440587.5;
  const t = (jd - 2451545.0) / 36525;

  const l0 = normalize360(280.46646 + t * (36000.76983 + 0.0003032 * t));
  const m = normalize360(357.52911 + t * (35999.05029 - 0.0001537 * t));

  const mRad = toRadians(m);
  const c =
    (1.914602 - t * (0.004817 + 0.000014 * t)) * Math.sin(mRad) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * mRad) +
    0.000289 * Math.sin(3 * mRad);

  const trueLongitude = l0 + c;
  const omega = 125.04 - 1934.136 * t;
  const lambda = trueLongitude - 0.00569 - 0.00478 * Math.sin(toRadians(omega));

  return normalize360(lambda);
}

function signedAngleDiff(current, target) {
  return ((current - target + 540) % 360) - 180;
}

function evaluateLongitudeDiff(utcMs, targetLongitude) {
  const longitude = solarApparentLongitude(utcMs);
  return signedAngleDiff(longitude, targetLongitude);
}

function findBracket(approxUtcMs, targetLongitude, verbose) {
  const windowDaysCandidates = [6, 12, 20, 30];
  for (const windowDays of windowDaysCandidates) {
    const start = approxUtcMs - windowDays * DAY_MS;
    const end = approxUtcMs + windowDays * DAY_MS;
    const step = 3 * HOUR_MS;

    let prevT = start;
    let prevF = evaluateLongitudeDiff(prevT, targetLongitude);

    for (let t = start + step; t <= end; t += step) {
      const currentF = evaluateLongitudeDiff(t, targetLongitude);
      if (prevF === 0) {
        return [prevT, prevT];
      }
      if (currentF === 0) {
        return [t, t];
      }
      if (prevF * currentF < 0) {
        return [prevT, t];
      }
      prevT = t;
      prevF = currentF;
    }
  }

  if (verbose) {
    const sample = [];
    for (let i = -3; i <= 3; i += 1) {
      const t = approxUtcMs + i * DAY_MS;
      sample.push({
        offsetDays: i,
        diff: evaluateLongitudeDiff(t, targetLongitude),
      });
    }
    console.error("[bracket-debug] no sign change found", sample);
  }

  throw new Error(`Failed to bracket root for longitude=${targetLongitude}`);
}

function bisectRoot(lowerUtcMs, upperUtcMs, targetLongitude) {
  if (lowerUtcMs === upperUtcMs) {
    return lowerUtcMs;
  }

  let lo = lowerUtcMs;
  let hi = upperUtcMs;
  let flo = evaluateLongitudeDiff(lo, targetLongitude);
  const fhi0 = evaluateLongitudeDiff(hi, targetLongitude);
  if (flo * fhi0 > 0) {
    throw new Error(`Bisection requires sign change: flo=${flo}, fhi=${fhi0}`);
  }

  for (let i = 0; i < 120; i += 1) {
    const mid = Math.floor((lo + hi) / 2);
    const fmid = evaluateLongitudeDiff(mid, targetLongitude);

    if (Math.abs(fmid) < 1e-8 || hi - lo <= 1000) {
      return mid;
    }

    if (flo * fmid <= 0) {
      hi = mid;
    } else {
      lo = mid;
      flo = fmid;
    }
  }

  return Math.floor((lo + hi) / 2);
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function formatUtcIso(utcMs) {
  const d = new Date(utcMs);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}Z`;
}

function formatKstIso(utcMs) {
  const d = new Date(utcMs + KST_OFFSET_MS);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}+09:00`;
}

function computeYearSolarTerms(year, verbose) {
  const baseApprox = Date.UTC(year, 0, 5, 0, 0, 0);
  const events = {};

  for (let i = 0; i < SOLAR_TERMS.length; i += 1) {
    const term = SOLAR_TERMS[i];
    const approxUtcMs = baseApprox + Math.round(i * TERM_SPAN_MS);
    const [lo, hi] = findBracket(approxUtcMs, term.longitude, verbose);
    const rootUtcMs = bisectRoot(lo, hi, term.longitude);

    events[term.key] = {
      longitude: term.longitude,
      utc: formatUtcIso(rootUtcMs),
      kst: formatKstIso(rootUtcMs),
    };
  }

  return events;
}

export function fnv1aHex(input) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function renderSolarTermsTable(startYear, endYear, yearly, meta) {
  const lines = [];
  lines.push("export type UtcIsoString =");
  lines.push("  `${number}-${number}-${number}T${number}:${number}:${number}Z`;");
  lines.push("export type KstIsoString =");
  lines.push("  `${number}-${number}-${number}T${number}:${number}:${number}+09:00`;");
  lines.push("");
  lines.push("export type SolarTermKey =");
  for (const term of SOLAR_TERMS) {
    lines.push(`  | \"${term.key}\"`);
  }
  lines.push(";");
  lines.push("");
  lines.push("export type SolarTermEvent = {");
  lines.push("  longitude: number;");
  lines.push("  utc: UtcIsoString;");
  lines.push("  kst: KstIsoString;");
  lines.push("};");
  lines.push("");
  lines.push("export const SOLAR_TERM_SEQUENCE: readonly SolarTermKey[] = [");
  for (const term of SOLAR_TERMS) {
    lines.push(`  \"${term.key}\",`);
  }
  lines.push("];");
  lines.push("");
  lines.push("export type SolarTermsMeta = {");
  lines.push("  algoVersion: string;");
  lines.push("  deltaTModelName: string;");
  lines.push("  timeScaleNotes: string;");
  lines.push("  generatedAt: string;");
  lines.push("  checksum: string;");
  lines.push("};");
  lines.push("");
  lines.push("export const SOLAR_TERMS_META: SolarTermsMeta = {");
  lines.push(`  algoVersion: "${meta.algoVersion}",`);
  lines.push(`  deltaTModelName: "${meta.deltaTModelName}",`);
  lines.push(`  timeScaleNotes: "${meta.timeScaleNotes}",`);
  lines.push(`  generatedAt: "${meta.generatedAt}",`);
  lines.push(`  checksum: "${meta.checksum}",`);
  lines.push("};");
  lines.push("");
  lines.push("// Generated by scripts/generateSolarTermsAlgorithmic.mjs (offline astronomical approximation).");
  lines.push(
    `// Coverage: ${startYear}-${endYear}. Runtime must only read this table (no API/network).`,
  );
  lines.push(
    "export const SOLAR_TERMS_1900_2050: Record<number, Record<SolarTermKey, SolarTermEvent>> = {",
  );

  for (let year = startYear; year <= endYear; year += 1) {
    lines.push(`  ${year}: {`);
    for (const term of SOLAR_TERMS) {
      const event = yearly[year][term.key];
      lines.push(
        `    ${term.key}: { longitude: ${event.longitude}, utc: \"${event.utc}\", kst: \"${event.kst}\" },`,
      );
    }
    lines.push("  },");
  }

  lines.push("};");
  lines.push("");
  return `${lines.join("\n")}\n`;
}

function writeOutputFile(outputText) {
  const outputPath = path.join(process.cwd(), "src/engine/tables/solarTerms_1900_2050.ts");
  fs.writeFileSync(outputPath, outputText, "utf8");
  return outputPath;
}

export function buildSolarTermsDataset(
  startYear,
  endYear,
  verbose = false,
  generatedAt = new Date().toISOString(),
) {
  const yearly = {};

  for (let year = startYear; year <= endYear; year += 1) {
    yearly[year] = computeYearSolarTerms(year, verbose);
  }

  const checksumPayload = JSON.stringify({
    startYear,
    endYear,
    algoVersion: ALGO_VERSION,
    deltaTModelName: DELTA_T_MODEL_NAME,
    timeScaleNotes: TIME_SCALE_NOTES,
    yearly,
  });
  const meta = {
    algoVersion: ALGO_VERSION,
    deltaTModelName: DELTA_T_MODEL_NAME,
    timeScaleNotes: TIME_SCALE_NOTES,
    generatedAt,
    checksum: fnv1aHex(checksumPayload),
  };

  return { yearly, meta };
}

function main() {
  const { startYear, endYear, verbose } = parseArgs(process.argv);
  const { yearly, meta } = buildSolarTermsDataset(startYear, endYear, verbose);
  const outputText = renderSolarTermsTable(startYear, endYear, yearly, meta);
  const outputPath = writeOutputFile(outputText);

  console.log(`Generated algorithmic solar terms table: ${outputPath}`);
}

const isDirectRun =
  process.argv[1] != null &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  try {
    main();
  } catch (error) {
    console.error(`generateSolarTermsAlgorithmic failed: ${String(error?.message || error)}`);
    process.exit(1);
  }
}
