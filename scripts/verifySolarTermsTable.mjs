#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";
import {
  buildSolarTermsDataset,
  ALGO_VERSION,
  DELTA_T_MODEL_NAME,
  TIME_SCALE_NOTES,
} from "./generateSolarTermsAlgorithmic.mjs";

const require = createRequire(import.meta.url);
const cache = new Map();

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

function getTableModule() {
  const tablePath = path.join(process.cwd(), "src/engine/tables/solarTerms_1900_2050.ts");
  return loadTsModule(tablePath);
}

function getCoverageRange(table) {
  const years = Object.keys(table)
    .map(Number)
    .filter((year) => Number.isInteger(year))
    .sort((a, b) => a - b);

  if (years.length === 0) {
    throw new Error("No yearly entries in SOLAR_TERMS_1900_2050");
  }

  return { startYear: years[0], endYear: years[years.length - 1], years };
}

function collectDiffs(table, generated, sequence, years, limit = 3) {
  const diffs = [];

  for (const year of years) {
    for (const key of sequence) {
      const actual = table[year]?.[key];
      const expected = generated[year]?.[key];

      if (!actual || !expected) {
        diffs.push(
          `Missing entry at ${year}/${key}: actual=${Boolean(actual)} expected=${Boolean(expected)}`,
        );
      } else {
        if (actual.utc !== expected.utc) {
          diffs.push(`UTC mismatch ${year}/${key}: table=${actual.utc} generated=${expected.utc}`);
        }
        if (actual.kst !== expected.kst) {
          diffs.push(`KST mismatch ${year}/${key}: table=${actual.kst} generated=${expected.kst}`);
        }
        if (actual.longitude !== expected.longitude) {
          diffs.push(
            `Longitude mismatch ${year}/${key}: table=${actual.longitude} generated=${expected.longitude}`,
          );
        }
      }

      if (diffs.length >= limit) {
        return diffs;
      }
    }
  }

  return diffs;
}

function verify() {
  const { SOLAR_TERMS_1900_2050, SOLAR_TERM_SEQUENCE, SOLAR_TERMS_META } = getTableModule();
  if (!SOLAR_TERMS_1900_2050 || !SOLAR_TERM_SEQUENCE || !SOLAR_TERMS_META) {
    throw new Error("Invalid table module shape. Required: SOLAR_TERMS_1900_2050, SOLAR_TERM_SEQUENCE, SOLAR_TERMS_META");
  }

  const { startYear, endYear, years } = getCoverageRange(SOLAR_TERMS_1900_2050);
  const { yearly, meta } = buildSolarTermsDataset(startYear, endYear, false, SOLAR_TERMS_META.generatedAt);

  const metaErrors = [];
  if (SOLAR_TERMS_META.algoVersion !== ALGO_VERSION) {
    metaErrors.push(
      `algoVersion mismatch: table=${SOLAR_TERMS_META.algoVersion} expected=${ALGO_VERSION}`,
    );
  }
  if (SOLAR_TERMS_META.deltaTModelName !== DELTA_T_MODEL_NAME) {
    metaErrors.push(
      `deltaTModelName mismatch: table=${SOLAR_TERMS_META.deltaTModelName} expected=${DELTA_T_MODEL_NAME}`,
    );
  }
  if (SOLAR_TERMS_META.timeScaleNotes !== TIME_SCALE_NOTES) {
    metaErrors.push("timeScaleNotes mismatch between table and generator constant");
  }

  const checksumMatches = SOLAR_TERMS_META.checksum === meta.checksum;
  if (metaErrors.length > 0 || !checksumMatches) {
    const diffs = collectDiffs(SOLAR_TERMS_1900_2050, yearly, SOLAR_TERM_SEQUENCE, years, 3);

    if (metaErrors.length > 0) {
      console.error("[verify] meta mismatch:");
      for (const error of metaErrors) {
        console.error(`- ${error}`);
      }
    }

    if (!checksumMatches) {
      console.error(
        `[verify] checksum mismatch: table=${SOLAR_TERMS_META.checksum} generated=${meta.checksum}`,
      );
    }

    if (diffs.length > 0) {
      console.error("[verify] first diffs:");
      for (const diff of diffs) {
        console.error(`- ${diff}`);
      }
    } else {
      console.error("[verify] no per-entry diff found in first scan; check coverage/meta inputs.");
    }

    process.exit(1);
  }

  console.log(
    `solar terms table verified (coverage=${startYear}-${endYear}, checksum=${SOLAR_TERMS_META.checksum}).`,
  );
}

try {
  verify();
} catch (error) {
  console.error(`verifySolarTermsTable failed: ${String(error?.message || error)}`);
  process.exit(1);
}
