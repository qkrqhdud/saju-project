#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const cache = new Map();

function parseArgs(argv) {
  const args = {
    out: null,
    top: 3,
  };

  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--out" && argv[i + 1]) {
      args.out = argv[i + 1];
      i += 1;
    } else if (token === "--top" && argv[i + 1]) {
      args.top = Number(argv[i + 1]);
      i += 1;
    }
  }

  if (!Number.isInteger(args.top) || args.top < 1) {
    throw new Error("--top must be a positive integer");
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

function normalizeText(text) {
  return String(text).trim().replace(/\s+/g, " ");
}

function flattenRuleGroups(value, prefix = "") {
  if (Array.isArray(value)) {
    return [{ conditionKey: prefix, items: value }];
  }
  if (value && typeof value === "object") {
    const groups = [];
    for (const [key, child] of Object.entries(value)) {
      const next = prefix ? `${prefix}.${key}` : key;
      groups.push(...flattenRuleGroups(child, next));
    }
    return groups;
  }
  return [];
}

function validateRules(rules) {
  const errors = [];
  const warnings = [];
  const duplicateGroups = [];
  const conflictGroups = [];
  const singleChoiceGroups = [];

  const groups = flattenRuleGroups(rules);
  if (groups.length === 0) {
    errors.push("No rule groups found in RULES.");
    return {
      errors,
      warnings,
      duplicateGroups,
      conflictGroups,
      singleChoiceGroups,
      groups,
    };
  }

  for (const group of groups) {
    if (!Array.isArray(group.items)) {
      errors.push(`Group ${group.conditionKey} is not an array.`);
      continue;
    }

    if (group.items.length === 0) {
      errors.push(`Group ${group.conditionKey} has no rules.`);
      continue;
    }

    if (group.items.length === 1) {
      singleChoiceGroups.push(group.conditionKey);
    }

    const duplicateMap = new Map();
    const sectionSet = new Set();

    group.items.forEach((item, index) => {
      const label = `${group.conditionKey}[${index}]`;

      if (item == null || typeof item !== "object") {
        errors.push(`${label} is not an object.`);
        return;
      }

      const section = item.section;
      const text = item.text;
      const tags = item.tags;

      if (typeof section !== "string" || section.trim().length === 0) {
        errors.push(`${label} missing required field: section`);
      } else {
        sectionSet.add(section.trim());
      }

      if (typeof text !== "string") {
        errors.push(`${label} missing required field: text`);
      } else {
        const normalized = normalizeText(text);
        if (normalized.length === 0) {
          errors.push(`${label} has empty/whitespace-only text`);
        } else {
          const dupKey = `${group.conditionKey}::${normalized}`;
          const hit = duplicateMap.get(dupKey) || [];
          hit.push(label);
          duplicateMap.set(dupKey, hit);
        }
      }

      if (tags == null) {
        warnings.push(`${label} missing tags (quality metadata recommended)`);
      } else if (!Array.isArray(tags)) {
        errors.push(`${label} tags must be an array of strings when provided`);
      } else {
        const invalid = tags.some((tag) => typeof tag !== "string" || tag.trim().length === 0);
        if (invalid) {
          errors.push(`${label} has invalid tags (empty or non-string)`);
        }
      }
    });

    for (const entries of duplicateMap.values()) {
      if (entries.length > 1) {
        duplicateGroups.push({
          conditionKey: group.conditionKey,
          entries,
          message: `Duplicate rules with same condition+text in ${group.conditionKey}`,
        });
      }
    }

    if (sectionSet.size > 1) {
      conflictGroups.push({
        conditionKey: group.conditionKey,
        sections: Array.from(sectionSet).sort(),
        message: `Multiple sections in same condition group ${group.conditionKey}`,
      });
    }
  }

  return {
    errors,
    warnings,
    duplicateGroups,
    conflictGroups,
    singleChoiceGroups,
    groups,
  };
}

function printSummary(report, topN) {
  const errorCount = report.errors.length + report.duplicateGroups.length;
  const warningCount = report.warnings.length + report.conflictGroups.length;

  console.log(`ERROR: ${errorCount}`);
  console.log(`WARN: ${warningCount}`);
  console.log(`INFO: groups=${report.groups.length}, single-choice=${report.singleChoiceGroups.length}`);

  if (report.duplicateGroups.length > 0) {
    console.log(`Top duplicate groups (max ${topN}):`);
    report.duplicateGroups.slice(0, topN).forEach((group) => {
      console.log(`- ${group.conditionKey} -> ${group.entries.join(", ")}`);
    });
  }

  if (report.conflictGroups.length > 0) {
    console.log(`Top conflict candidates (max ${topN}):`);
    report.conflictGroups.slice(0, topN).forEach((group) => {
      console.log(`- ${group.conditionKey} -> sections=${group.sections.join("/")}`);
    });
  }

  if (report.singleChoiceGroups.length > 0) {
    console.log(`Single-choice groups (diversity risk): ${report.singleChoiceGroups.join(", ")}`);
  }
}

function writeReport(outPath, report) {
  const resolved = path.isAbsolute(outPath) ? outPath : path.join(process.cwd(), outPath);
  const dir = path.dirname(resolved);
  fs.mkdirSync(dir, { recursive: true });

  const payload = {
    generatedAt: new Date().toISOString(),
    summary: {
      errors: report.errors.length + report.duplicateGroups.length,
      warnings: report.warnings.length + report.conflictGroups.length,
      groups: report.groups.length,
      singleChoiceGroups: report.singleChoiceGroups.length,
    },
    errors: [...report.errors],
    warnings: [...report.warnings],
    duplicateGroups: report.duplicateGroups,
    conflictCandidates: report.conflictGroups,
    singleChoiceGroups: report.singleChoiceGroups,
  };

  fs.writeFileSync(resolved, JSON.stringify(payload, null, 2), "utf8");
  console.log(`Wrote rules report: ${resolved}`);
}

function run() {
  const args = parseArgs(process.argv);
  const { RULES } = loadTsModule(
    path.join(process.cwd(), "src/engine/tables/interpretationRules.ts"),
  );

  if (RULES == null || typeof RULES !== "object") {
    throw new Error("RULES export not found or invalid");
  }

  const report = validateRules(RULES);
  printSummary(report, args.top);

  if (args.out) {
    writeReport(args.out, report);
  }

  const hasErrors = report.errors.length > 0 || report.duplicateGroups.length > 0;
  if (hasErrors) {
    process.exit(1);
  }
}

try {
  run();
} catch (error) {
  console.error(`verifyRules failed: ${String(error?.message || error)}`);
  process.exit(1);
}
