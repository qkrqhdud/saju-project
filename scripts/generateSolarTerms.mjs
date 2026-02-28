#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const DEFAULT_START_YEAR = 1990;
const DEFAULT_END_YEAR = 2035;
const DEFAULT_KASI_24DIVISIONS_URL =
  "https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService/get24DivisionsInfo";

const JEOLGI_NAME_TO_KEY = {
  입춘: "IPCHUN",
  경칩: "GYEONGCHIP",
  청명: "CHEONGMYEONG",
  입하: "IPHA",
  망종: "MANGJONG",
  소서: "SOSEO",
  입추: "IPCHU",
  백로: "BAEKRO",
  한로: "HANRO",
  입동: "IPDONG",
  대설: "DAESEOL",
  소한: "SOHAN",
};

const JEOLGI_KEYS = [
  "IPCHUN",
  "GYEONGCHIP",
  "CHEONGMYEONG",
  "IPHA",
  "MANGJONG",
  "SOSEO",
  "IPCHU",
  "BAEKRO",
  "HANRO",
  "IPDONG",
  "DAESEOL",
  "SOHAN",
];

function loadEnvFiles() {
  const candidates = [".env.local", ".env"];
  for (const fileName of candidates) {
    const envPath = path.join(process.cwd(), fileName);
    if (!fs.existsSync(envPath)) continue;
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIndex = trimmed.indexOf("=");
      if (eqIndex <= 0) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      let value = trimmed.slice(eqIndex + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (process.env[key] == null) {
        process.env[key] = value;
      }
    }
  }
}

function parseArgs(argv) {
  const args = {
    startYear: DEFAULT_START_YEAR,
    endYear: DEFAULT_END_YEAR,
    debugYear: null,
    debugMonth: null,
  };
  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--start" && argv[i + 1]) {
      args.startYear = Number(argv[i + 1]);
      i += 1;
    } else if (token === "--end" && argv[i + 1]) {
      args.endYear = Number(argv[i + 1]);
      i += 1;
    } else if (token === "--debug-year" && argv[i + 1]) {
      args.debugYear = Number(argv[i + 1]);
      i += 1;
    } else if (token === "--debug-month" && argv[i + 1]) {
      args.debugMonth = Number(argv[i + 1]);
      i += 1;
    }
  }
  if (!Number.isInteger(args.startYear) || !Number.isInteger(args.endYear)) {
    throw new Error("startYear/endYear must be integers.");
  }
  if (args.startYear > args.endYear) {
    throw new Error("startYear must be <= endYear.");
  }
  if ((args.debugYear == null) !== (args.debugMonth == null)) {
    throw new Error("Use --debug-year and --debug-month together.");
  }
  if (args.debugMonth != null && (args.debugMonth < 1 || args.debugMonth > 12)) {
    throw new Error("debug-month must be between 1 and 12.");
  }
  return args;
}

function normalizeServiceKey(raw) {
  if (!raw) throw new Error("Missing service key");
  return raw.includes("%") ? raw : encodeURIComponent(raw);
}

function getServiceKeyOrThrow() {
  const primary = process.env.DATA_GO_KR_SERVICE_KEY;
  if (primary) {
    return normalizeServiceKey(primary);
  }

  const fallback = process.env.KASI_SERVICE_KEY;
  if (fallback) {
    console.warn(
      "[generateSolarTerms] Warning: Using fallback KASI_SERVICE_KEY. Prefer DATA_GO_KR_SERVICE_KEY.",
    );
    return normalizeServiceKey(fallback);
  }

  throw new Error(
    "Missing service key. Set DATA_GO_KR_SERVICE_KEY (preferred) or KASI_SERVICE_KEY in .env.local/.env.",
  );
}

function normalizeApiBaseUrl(raw) {
  const input = raw || DEFAULT_KASI_24DIVISIONS_URL;
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new Error(`Invalid endpoint URL: ${input}`);
  }
  const allowedPath = "/B090041/openapi/service/SpcdeInfoService/get24DivisionsInfo";
  if (!["https:", "http:"].includes(url.protocol)) {
    throw new Error(`Invalid endpoint protocol: ${url.protocol}`);
  }
  if (url.pathname !== allowedPath) {
    throw new Error(
      `Invalid endpoint path: ${url.pathname}. Expected ${allowedPath}`,
    );
  }
  return url.toString();
}

function normalizeIso(datePart, timePart) {
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    !Number.isInteger(hour) ||
    !Number.isInteger(minute)
  ) {
    throw new Error(`Invalid date/time for KST ISO: ${datePart} ${timePart}`);
  }
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  const hh = String(hour).padStart(2, "0");
  const mi = String(minute).padStart(2, "0");
  return `${year}-${mm}-${dd}T${hh}:${mi}:00+09:00`;
}

function parseKstField(kstRaw) {
  const compact = String(kstRaw).trim().replace(/\s+/g, " ");
  const m = compact.match(
    /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\s+(\d{1,2}):(\d{1,2})(?::\d{1,2})?$/,
  );
  if (!m) return null;
  const date = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  const time = `${m[4].padStart(2, "0")}:${m[5].padStart(2, "0")}`;
  return normalizeIso(date, time);
}

function parseLocDateTime(locdateRaw, loctimeRaw) {
  if (!locdateRaw) return null;
  const dateDigits = String(locdateRaw).replace(/\D/g, "");
  if (dateDigits.length !== 8) return null;
  const yyyy = dateDigits.slice(0, 4);
  const mm = dateDigits.slice(4, 6);
  const dd = dateDigits.slice(6, 8);

  let hh = "00";
  let mi = "00";
  if (loctimeRaw != null) {
    const timeDigits = String(loctimeRaw).replace(/\D/g, "");
    if (timeDigits.length >= 4) {
      hh = timeDigits.slice(0, 2);
      mi = timeDigits.slice(2, 4);
    }
  }
  return normalizeIso(`${yyyy}-${mm}-${dd}`, `${hh}:${mi}`);
}

function decodeEntity(text) {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
}

function extractTag(xml, tag) {
  const regex = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`);
  const match = xml.match(regex);
  return match ? decodeEntity(match[1].trim()) : "";
}

function extractItemsFromXml(xml) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let itemMatch;
  while ((itemMatch = itemRegex.exec(xml)) !== null) {
    const block = itemMatch[1];
    const fields = {};
    const fieldRegex = /<([a-zA-Z0-9_]+)>([\s\S]*?)<\/\1>/g;
    let fieldMatch;
    while ((fieldMatch = fieldRegex.exec(block)) !== null) {
      fields[fieldMatch[1]] = decodeEntity(String(fieldMatch[2]).trim());
    }
    items.push(fields);
  }
  return items;
}

function normalizeItem(raw) {
  const dateName = String(raw.dateName || raw.korname || raw.name || "").trim();
  if (!dateName) return null;
  const directMatch = JEOLGI_NAME_TO_KEY[dateName];
  const key =
    directMatch ||
    Object.entries(JEOLGI_NAME_TO_KEY).find(([name]) => dateName.includes(name))?.[1];
  if (!key) return null;

  const fromKst = raw.kst ? parseKstField(raw.kst) : null;
  const fromLoc = parseLocDateTime(raw.locdate, raw.loctime);
  const iso = fromKst || fromLoc;
  if (!iso) {
    throw new Error(`Failed to parse KST timestamp for ${dateName}: ${JSON.stringify(raw)}`);
  }
  return { key, iso };
}

function parseApiResponse(rawBody, contentType) {
  if (contentType.includes("application/json")) {
    let json;
    try {
      json = JSON.parse(rawBody);
    } catch {
      throw new Error(`JSON parse failed. raw=${rawBody.slice(0, 500)}`);
    }
    const header = json?.response?.header || {};
    const rawItems = json?.response?.body?.items?.item;
    if (!header || typeof header !== "object") {
      throw new Error(`Invalid JSON schema: missing response.header raw=${rawBody.slice(0, 500)}`);
    }
    const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];
    return {
      items,
      resultCode: String(header.resultCode || ""),
      resultMsg: String(header.resultMsg || ""),
      format: "json",
    };
  }

  const resultCode = extractTag(rawBody, "resultCode");
  const resultMsg = extractTag(rawBody, "resultMsg");
  const items = extractItemsFromXml(rawBody);
  return {
    items,
    resultCode,
    resultMsg,
    format: "xml",
  };
}

function writeDebugDump(year, month, rawBody, format) {
  const debugDir = path.join(process.cwd(), "scripts/_debug");
  fs.mkdirSync(debugDir, { recursive: true });
  const mm = String(month).padStart(2, "0");
  const ext = format === "json" ? "json" : "xml";
  const filePath = path.join(debugDir, `24divisions_${year}_${mm}.${ext}`);
  fs.writeFileSync(filePath, rawBody, "utf8");
  console.log(`[debug] wrote raw response: ${filePath}`);
}

async function fetchMonthlyJeolgi(baseUrl, serviceKey, year, month, debugTarget) {
  const query = [
    `ServiceKey=${serviceKey}`,
    `solYear=${encodeURIComponent(String(year))}`,
    `solMonth=${encodeURIComponent(String(month).padStart(2, "0"))}`,
    "numOfRows=100",
    "pageNo=1",
    "_type=json",
  ].join("&");
  const url = `${baseUrl}?${query}`;
  let res;
  try {
    res = await fetch(url);
  } catch (error) {
    if (debugTarget != null) {
      console.error("응답이 없어 원본 덤프 파일을 생성할 수 없음");
    }
    throw new Error(
      `KASI API network failure for ${year}-${String(month).padStart(2, "0")}: ${String(error?.message || error)}`,
    );
  }

  const rawBody = await res.text();
  if (!res.ok) {
    throw new Error(
      `KASI API request failed (${res.status}) for ${year}-${String(month).padStart(2, "0")} raw=${rawBody.slice(0, 500)}. Check serviceKey encoding/double-encoding.`,
    );
  }

  const contentType = res.headers.get("content-type") || "";
  const parsed = parseApiResponse(rawBody, contentType);

  if (
    debugTarget != null &&
    debugTarget.year === year &&
    debugTarget.month === month
  ) {
    writeDebugDump(year, month, rawBody, parsed.format);
  }

  if (parsed.resultCode !== "00") {
    console.error(
      `KASI API logical error: resultCode=${parsed.resultCode}, resultMsg=${parsed.resultMsg}`,
    );
    throw new Error(
      `KASI API resultCode=${parsed.resultCode} resultMsg=${parsed.resultMsg} for ${year}-${String(month).padStart(2, "0")} raw=${rawBody.slice(0, 500)}`,
    );
  }

  const normalizedItems = parsed.items.map(normalizeItem).filter(Boolean);
  const rawDateNames = parsed.items
    .map((item) => String(item.dateName || item.korname || item.name || "").trim())
    .filter(Boolean);
  const previewItems = parsed.items.slice(0, 4).map((item) => ({
    dateName: String(item.dateName || item.korname || item.name || "").trim(),
    locdate: String(item.locdate || "").trim(),
  }));

  return { normalizedItems, rawDateNames, previewItems };
}

function renderIpchunFile(ipchunMap) {
  const lines = [];
  lines.push("export type KstIsoString =");
  lines.push("  `${number}-${number}-${number}T${number}:${number}:00+09:00`;");
  lines.push("");
  lines.push("// Generated by scripts/generateSolarTerms.mjs from KASI OpenAPI.");
  lines.push("export const IPCHUN_KST: Record<number, KstIsoString> = {");
  for (const year of Object.keys(ipchunMap).map(Number).sort((a, b) => a - b)) {
    lines.push(`  ${year}: "${ipchunMap[year]}",`);
  }
  lines.push("};");
  lines.push("");
  return `${lines.join("\n")}\n`;
}

function renderJeolgiFile(jeolgiMap) {
  const lines = [];
  lines.push('import type { KstIsoString } from "@/engine/tables/solarTerms/ipchunKST";');
  lines.push("");
  lines.push("export type JeolgiKey =");
  for (const key of JEOLGI_KEYS) {
    lines.push(`  | "${key}"`);
  }
  lines.push(";");
  lines.push("");
  lines.push("// Generated by scripts/generateSolarTerms.mjs from KASI OpenAPI.");
  lines.push("export const JEOLGI_BOUNDARIES_KST: Record<number, Record<JeolgiKey, KstIsoString>> = {");
  for (const year of Object.keys(jeolgiMap).map(Number).sort((a, b) => a - b)) {
    lines.push(`  ${year}: {`);
    for (const key of JEOLGI_KEYS) {
      lines.push(`    ${key}: "${jeolgiMap[year][key]}",`);
    }
    lines.push("  },");
  }
  lines.push("};");
  lines.push("");
  return `${lines.join("\n")}\n`;
}

async function main() {
  loadEnvFiles();
  const { startYear, endYear, debugYear, debugMonth } = parseArgs(process.argv);
  const serviceKey = getServiceKeyOrThrow();

  const baseUrl = normalizeApiBaseUrl(process.env.KASI_SOLAR_TERMS_URL);

  const debugTarget =
    debugYear != null && debugMonth != null
      ? { year: debugYear, month: debugMonth }
      : null;

  const yearlyRaw = {};
  const yearlyDateNames = {};
  for (let year = startYear - 1; year <= endYear + 1; year += 1) {
    yearlyRaw[year] = {};
    yearlyDateNames[year] = new Set();
    for (let month = 1; month <= 12; month += 1) {
      const { normalizedItems, rawDateNames, previewItems } = await fetchMonthlyJeolgi(
        baseUrl,
        serviceKey,
        year,
        month,
        debugTarget,
      );
      rawDateNames.forEach((name) => yearlyDateNames[year].add(name));
      if (
        debugTarget != null &&
        debugTarget.year === year &&
        debugTarget.month === month
      ) {
        previewItems.forEach((preview, i) => {
          const dateName = preview.dateName;
          const locdate = preview.locdate;
          console.log(`[${i}] dateName=${dateName} locdate=${locdate}`);
        });
      }
      for (const item of normalizedItems) {
        yearlyRaw[year][item.key] = item.iso;
      }
    }
  }

  const ipchunMap = {};
  const jeolgiMap = {};
  for (let year = startYear; year <= endYear; year += 1) {
    const current = yearlyRaw[year];
    const next = yearlyRaw[year + 1];
    if (!current || !current.IPCHUN) {
      const names = Array.from(yearlyDateNames[year]).sort();
      throw new Error(
        `Missing IPCHUN for year ${year}. dateName summary=[${names.join(", ")}]`,
      );
    }
    if (!next || !next.SOHAN) {
      throw new Error(`Missing SOHAN for year ${year + 1} (needed by ${year}).`);
    }

    ipchunMap[year] = current.IPCHUN;
    jeolgiMap[year] = {
      IPCHUN: current.IPCHUN,
      GYEONGCHIP: current.GYEONGCHIP,
      CHEONGMYEONG: current.CHEONGMYEONG,
      IPHA: current.IPHA,
      MANGJONG: current.MANGJONG,
      SOSEO: current.SOSEO,
      IPCHU: current.IPCHU,
      BAEKRO: current.BAEKRO,
      HANRO: current.HANRO,
      IPDONG: current.IPDONG,
      DAESEOL: current.DAESEOL,
      SOHAN: next.SOHAN,
    };

    for (const key of JEOLGI_KEYS) {
      if (!jeolgiMap[year][key]) {
        throw new Error(`Missing ${key} for year ${year}.`);
      }
    }
  }

  const targetDir = path.join(process.cwd(), "src/engine/tables/solarTerms");
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, "ipchunKST.ts"), renderIpchunFile(ipchunMap), "utf8");
  fs.writeFileSync(
    path.join(targetDir, "jeolgiBoundariesKST.ts"),
    renderJeolgiFile(jeolgiMap),
    "utf8",
  );

  console.log(`Generated solar term tables for ${startYear}-${endYear} in ${targetDir}`);
}

main().catch((error) => {
  const message = String(error.message || error);
  if (message.includes("Missing service key")) {
    console.error(
      `generateSolarTerms failed: ${message}\nRequired env: DATA_GO_KR_SERVICE_KEY (preferred), KASI_SERVICE_KEY (fallback).`,
    );
  } else {
    console.error(
      `generateSolarTerms failed: ${message}\nHint: verify serviceKey encoding (already-encoded key should not be encoded again).`,
    );
  }
  process.exit(1);
});
