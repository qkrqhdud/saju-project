#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const cache = new Map();

function parseArgs(argv) {
  const args = {
    birthDate: "1998-02-04",
    birthTime: "09:30",
    gender: "M",
    mbti: "",
  };

  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--birthDate" && argv[i + 1]) {
      args.birthDate = argv[i + 1];
      i += 1;
    } else if (token === "--birthTime" && argv[i + 1]) {
      args.birthTime = argv[i + 1];
      i += 1;
    } else if (token === "--gender" && argv[i + 1]) {
      args.gender = argv[i + 1];
      i += 1;
    } else if (token === "--mbti" && argv[i + 1]) {
      args.mbti = argv[i + 1];
      i += 1;
    }
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(args.birthDate)) {
    throw new Error(`Invalid --birthDate format: ${args.birthDate}`);
  }
  if (!/^\d{2}:\d{2}$/.test(args.birthTime)) {
    throw new Error(`Invalid --birthTime format: ${args.birthTime}`);
  }
  if (args.gender !== "M" && args.gender !== "F") {
    throw new Error(`Invalid --gender value: ${args.gender}`);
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
    return loadTsModule(resolveTsPath(specifier, normalized));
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

function run() {
  const input = parseArgs(process.argv);

  const { buildFourPillars } = loadTsModule(
    path.join(process.cwd(), "src/engine/core/buildPillars.ts"),
  );
  const { calculateSajuInternal } = loadTsModule(
    path.join(process.cwd(), "src/engine/core/calculateSaju.ts"),
  );

  const seed = `${input.birthDate}|${input.birthTime}|${input.gender}|${input.mbti ?? ""}`;
  const pillars = buildFourPillars(input);
  const result = calculateSajuInternal(pillars, seed, { debugTrace: true });

  console.log(JSON.stringify(result.debugTrace ?? null, null, 2));
}

try {
  run();
} catch (error) {
  console.error(`debugInterpretation failed: ${String(error?.message || error)}`);
  process.exit(1);
}
