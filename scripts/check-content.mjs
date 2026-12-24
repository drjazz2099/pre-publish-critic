#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export function loadConfig(configPath) {
  const defaults = {
    forbidEmDashes: true,
    wordsPerMinute: 220,
    maxReadTimeDriftMinutes: 1,
    dialectRules: [],
    watchlistTerms: [],
    bannedPhrases: []
  };
  if (!configPath || !fs.existsSync(configPath)) return defaults;
  return { ...defaults, ...JSON.parse(fs.readFileSync(configPath, "utf8")) };
}

function stripFrontmatterAndMarkup(raw) {
  let declaredReadTime = null;
  let body = raw;
  const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (fm) {
    const rt = fm[1].match(/^readTime\s*:\s*["']?(\d+)\s*min/im);
    if (rt) declaredReadTime = Number(rt[1]);
    body = raw.slice(fm[0].length);
  }
  const clean = body
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<pre[\s\S]*?<\/pre>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return { body, clean, declaredReadTime };
}

export function checkText(fileLabel, raw, config) {
  const findings = [];
  const { clean, declaredReadTime } = stripFrontmatterAndMarkup(raw);

  if (config.forbidEmDashes) {
    const emMatches = clean.match(/—/g) || [];
    if (emMatches.length > 0) {
      findings.push({
        severity: "MEDIUM",
        rule: "style/em-dash",
        file: fileLabel,
        message: `Found ${emMatches.length} em dash(es). Use colons, commas, parentheses, or shorter sentences.`
      });
    }
  }

  for (const term of config.watchlistTerms || []) {
    const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (re.test(raw)) {
      findings.push({
        severity: "CRITICAL",
        rule: "privacy/watchlist",
        file: fileLabel,
        message: `Watchlist term "${term}" found. Remove or anonymise before publishing.`
      });
    }
  }

  const emailRe = /\b[A-Za-z0-9._%+-]+@(?!example\.(?:com|org|net)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  const emails = raw.match(emailRe) || [];
  if (emails.length > 0) {
    findings.push({
      severity: "HIGH",
      rule: "privacy/email",
      file: fileLabel,
      message: `Non-placeholder email address found: ${[...new Set(emails)].join(", ")}.`
    });
  }

  for (const { avoid, prefer } of config.dialectRules || []) {
    const re = new RegExp(`\\b${avoid}\\b`, "gi");
    const count = (clean.match(re) || []).length;
    if (count > 0) {
      findings.push({
        severity: "LOW",
        rule: "style/dialect",
        file: fileLabel,
        message: `Found "${avoid}" (${count}x); prefer "${prefer}".`
      });
    }
  }

  for (const phrase of config.bannedPhrases || []) {
    const re = new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (re.test(clean)) {
      findings.push({
        severity: "MEDIUM",
        rule: "voice/banned-phrase",
        file: fileLabel,
        message: `Found cliché / LLM filler phrase: "${phrase}".`
      });
    }
  }

  if (declaredReadTime !== null) {
    const words = clean.split(" ").filter(Boolean).length;
    const est = Math.max(1, Math.round(words / config.wordsPerMinute));
    if (Math.abs(declaredReadTime - est) > config.maxReadTimeDriftMinutes) {
      findings.push({
        severity: "LOW",
        rule: "meta/read-time",
        file: fileLabel,
        message: `Declared readTime "${declaredReadTime} min" differs from ~${est} min (${words} words).`
      });
    }
  }

  return findings;
}

function collectFiles(target) {
  const stat = fs.statSync(target);
  if (stat.isFile()) return [target];
  const out = [];
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full));
    else if (/\.(md|markdown|html|txt)$/i.test(entry.name)) out.push(full);
  }
  return out.sort();
}

function main() {
  const args = process.argv.slice(2);
  let configPath = path.join(process.cwd(), "critic.config.json");
  const targets = [];

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--config" && args[i + 1]) {
      configPath = args[++i];
    } else {
      targets.push(args[i]);
    }
  }

  if (targets.length === 0) {
    console.error("Usage: node scripts/check-content.mjs <file-or-dir> [--config critic.config.json]");
    process.exit(2);
  }

  const config = loadConfig(configPath);
  const files = targets.flatMap(collectFiles);
  let allFindings = [];

  for (const file of files) {
    const raw = fs.readFileSync(file, "utf8");
    allFindings = allFindings.concat(checkText(path.relative(process.cwd(), file), raw, config));
  }

  console.log(`Pre-Publish Deterministic Gate: checked ${files.length} file(s), ${allFindings.length} finding(s).`);
  for (const f of allFindings) {
    console.log(`[${f.severity}] (${f.rule}) ${f.file}\n  -> ${f.message}`);
  }

  if (allFindings.some((f) => f.severity === "CRITICAL" || f.severity === "HIGH")) {
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
