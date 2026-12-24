import test from "node:test";
import assert from "node:assert/strict";
import { checkText } from "../scripts/check-content.mjs";

const config = {
  forbidEmDashes: true,
  wordsPerMinute: 220,
  maxReadTimeDriftMinutes: 1,
  dialectRules: [{ avoid: "organization", prefer: "organisation" }],
  watchlistTerms: ["ACME-INTERNAL"],
  bannedPhrases: ["here is the hard truth"]
};

test("catches em dash, dialect, watchlist, email, banned phrase, and readTime drift", () => {
  const raw = `---
readTime: 6 min read
---
Here is the hard truth — our organization ran ACME-INTERNAL. Email bob@realcompany.ch.`;

  const findings = checkText("sample.md", raw, config);
  const rules = new Set(findings.map((f) => f.rule));
  assert.ok(rules.has("style/em-dash"));
  assert.ok(rules.has("style/dialect"));
  assert.ok(rules.has("privacy/watchlist"));
  assert.ok(rules.has("privacy/email"));
  assert.ok(rules.has("voice/banned-phrase"));
  assert.ok(rules.has("meta/read-time"));
});

test("allows example.com placeholder emails and clean British English", () => {
  const raw = `---
readTime: 1 min read
---
Our organisation tests flows with demo.user@example.com and ships calmly.`;

  const findings = checkText("clean.md", raw, config);
  assert.equal(findings.length, 0);
});
