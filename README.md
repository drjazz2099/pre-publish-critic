# pre-publish-critic

A lightweight, zero-dependency **two-stage quality gate** for essays, case studies, documentation, and technical writing, designed to run as an agent skill or standalone CLI check.

Most teams let the same agent session write *and* approve its own prose. `pre-publish-critic` separates the two jobs:

1. **Deterministic gate in code (`scripts/check-content.mjs`):** catches mechanical issues reliably (em dashes, dialect drift, anonymisation watchlist leaks, read-time mismatches, dead relative links).
2. **Adversarial read-only critic (`SKILL.md`):** a fresh subagent with zero edit tools reviews voice authenticity, sourcing, internal consistency, reader payoff, and fluff.

## Quick Start

Run the deterministic checker against a Markdown or HTML file (or a folder of files):

```bash
node scripts/check-content.mjs examples/sample-post.md
```

Pass a custom configuration file:

```bash
node scripts/check-content.mjs path/to/articles --config critic.config.json
```

Run the test suite (built-in `node:test`, zero dependencies):

```bash
node --test
```

## Configuration (`critic.config.json`)

```json
{
  "forbidEmDashes": true,
  "wordsPerMinute": 220,
  "maxReadTimeDriftMinutes": 1,
  "dialectRules": [
    { "avoid": "organization", "prefer": "organisation" },
    { "avoid": "behavior", "prefer": "behaviour" },
    { "avoid": "optimize", "prefer": "optimise" },
    { "avoid": "program", "prefer": "programme" }
  ],
  "watchlistTerms": [
    "INTERNAL-CLIENT-NAME",
    "CONFIDENTIAL-CODENAME"
  ],
  "bannedPhrases": [
    "here is the hard truth",
    "quite the opposite",
    "game-changer"
  ]
}
```

## Using as an Agent Skill

Copy this folder into `.agents/skills/pre-publish-critic/` (or your agent's equivalent skills root). Follow the workflow inside `SKILL.md`:

1. Execute `node scripts/check-content.mjs <target>`.
2. Spawn a **read-only** critic subagent with the script output and your voice benchmarks.
3. Return a fixed verdict schema: `BLOCK` | `REVISE` | `SHIP`.

## Context

This applies the exact same software-factory discipline (deterministic verify gate + read-only reviewer) described in **[Building an AI Software Factory](https://jazzkang.ch/insights/building-an-ai-software-factory)** at [jazzkang.ch](https://jazzkang.ch).

## License

MIT © 2026 Jazz Kang
