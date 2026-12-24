---
name: pre-publish-critic
description: >-
  Runs a strict two-stage pre-publish quality gate on articles, docs, and case
  studies. Combines a deterministic Node checker with a fresh read-only critic
  subagent covering voice, sourcing, anonymisation, consistency, and structure.
---

# Pre-Publish Critic

Never let the author agent grade its own prose. Every review runs in two stages:

1. **Deterministic gate in code** (`scripts/check-content.mjs`) for mechanical checks.
2. **Adversarial read-only critic subagent** for judgement calls.

## Step 1: Deterministic Gate

```bash
node scripts/check-content.mjs <path-to-file-or-dir> --config critic.config.json
```

Record every `CRITICAL`, `HIGH`, `MEDIUM`, and `LOW` finding.

## Step 2: Adversarial Read-Only Critic

Spawn a **read-only** subagent (no write/edit tools) with:
- The deterministic findings from Step 1.
- The target draft.
- 2–3 benchmark pieces representing the author's real human voice.

Require evaluation across **six lenses**:
1. **Human Voice & AI Tells:** contractions, sentence-length variance, lived specificity, banned transitions, symmetrical triplets, em dashes.
2. **Sourcing & Sceptical Reader:** flag unattributed numbers, overstated benchmarks, and preprints framed as peer-reviewed results.
3. **Cross-Site Consistency:** check claims against bios, CVs, docs, and earlier posts.
4. **Anonymisation & Confidentiality:** check client names, NDA specifics, internal figures, emails, and unreleased partnerships.
5. **Structure & Reader Experience:** check broken links, section density, visual alignment, and whether the opening earns 15 seconds of attention.
6. **Cut-the-Fluff Editor:** name the weakest paragraph, the densest section, and the #1 highest-leverage edit.

## Step 3: Output Schema

- **Verdict:** `BLOCK` | `REVISE` | `SHIP`
- **Deterministic Gate:** summary of `check-content.mjs` output
- **Voice Score (1–10):** honest comparison against benchmarks with exact quotes
- **Findings by Severity:** exact quote + why a sceptical reader notices + concrete fix
- **Top 3 Highest-Leverage Edits:** ranked by impact
