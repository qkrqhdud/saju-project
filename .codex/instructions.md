# Project Rules and Workflow

## Purpose
This file defines shared engineering rules and a standard workflow for this repository.

This project builds a Saju-based psychological analysis engine (70% psychology / 30% fortune) with a stable and deterministic architecture.

--------------------------------------------------
PROJECT-SPECIFIC PRINCIPLES (SAJU ENGINE)
--------------------------------------------------

Phase 1 Scope (Strict)
- No Daewoon / Seoon (대운/세운) calculations
- No AI-generated interpretation
- No premium report system
- No authentication / membership
- No consultation feature

Focus: Stable calculation engine only.

Architecture Rules (Very Important)
- src/engine/tables → immutable rule tables only
- src/engine/core → pure calculation logic only
- src/engine/utils → deterministic helper functions
- src/app → UI layer only

UI must never:
- contain calculation logic
- contain rule tables
- directly manipulate internal engine state

Engine must:
- be deterministic (same input → same output)
- return a single structured JSON object
- contain no formatting logic

Engine JSON Contract:
{
  four_pillars,
  hidden_stems,
  five_elements,
  ten_gods,
  strength,
  structures,
  stars
}

--------------------------------------------------
CORE ENGINEERING RULES
--------------------------------------------------

Core Rules
- Keep changes focused: one logical change per commit.
- Prefer small, reviewable PRs over large mixed changes.
- Do not commit secrets, tokens, or private keys.
- Keep naming explicit and consistent.
- Avoid breaking public behavior unless intentional and documented.

Code Quality Rules
- Follow existing project structure before introducing new abstractions.
- Prefer table-driven rules over hardcoded condition trees.
- Update tables before modifying logic.
- Add or update tests for behavior changes.
- Run lint and type-check before merging.
- Remove dead code and unused imports.

Deterministic Rule (Critical)
All engine logic must be:
- Pure functions
- No randomness
- No time-based branching
- No network calls
- No side effects

--------------------------------------------------
WORKFLOW
--------------------------------------------------

1. Define Scope
- Confirm exact rule or feature.
- Confirm it is within Phase 1 scope.

2. Plan Minimal Change
- Identify affected tables first.
- Identify calculation layer impact.

3. Implement
- Update tables before logic.
- Implement core calculation.
- Do not modify UI unless required.

4. Verify
- Run npm run lint
- Run type-check
- Confirm deterministic output

5. Self-Review (Mandatory)
- No engine logic inside UI
- No duplicated rule logic
- JSON contract preserved
- No scope violation

6. Merge
- Only after checks pass.

--------------------------------------------------
PR CHECKLIST
--------------------------------------------------

- Problem and solution clearly described.
- Tables updated before logic if rule-based.
- Tests cover changed behavior.
- No unrelated file changes.
- JSON output contract preserved.
- No UI-engine mixing.

--------------------------------------------------
COMMUNICATION NORMS
--------------------------------------------------

- State assumptions explicitly.
- Surface rule conflicts early.
- Prefer table expansion over logic branching.
- Document chosen interpretation standard when ambiguity exists.

--------------------------------------------------
UPDATE POLICY
--------------------------------------------------

Update this file whenever:
- Engine structure changes
- Scope changes
- JSON contract changes

This document governs architectural consistency.