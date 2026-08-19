# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

This repository has no application code yet. It contains only the project brief (`CLAUDE (1).md`) and a seed
precedent library (`precedents.json`). There is no build, lint, or test tooling to run because no project has
been scaffolded. When asked to start building, follow the "Suggested Tech Stack" and "Data Model" sections
below as the baseline, and set up the actual build/lint/test commands as the project is scaffolded (then
update this file with them).

## What Conditions Crusher is

A NSW-planning-focused PoC tool: given a condition of consent (CoC) from a development approval, it
classifies the condition, flags whether it looks disproportionate, surfaces relevant precedent (from a small
curated library, not live case-law scraping), and drafts a response — an assurance letter, a minor-works
alternative, or a formal s4.55 modification justification — to negotiate the condition down without
suggesting non-compliance.

It is explicitly a *negotiation and evidence-assembly aid*, not legal/engineering advice, and must not imply
conditions can be ignored or breached outside the formal modification/variation framework (s4.55
modifications, Clause 4.6-style reasoning, conditions review at Construction Certificate stage).

This is a companion portfolio piece to "NSW Trajectory" (upstream/strategic site-feasibility tool) —
Conditions Crusher is the downstream/tactical counterpart, covering post-approval delivery.

## Data model

Three core entities (see `precedents.json` for the `Precedent` shape in practice):

- **Condition**: `id`, `raw_text`, `category` (traffic/acoustic/bushfire/stormwater/heritage/etc),
  `source_instrument` (LEP/DCP/SEPP clause), `issuing_authority`
- **Precedent**: `id`, `condition_category`, `case_reference`, `verified` (bool), `source`, `outcome_summary`,
  `mechanism` (s4.55 mod / CC-stage certification / alternative solution), `response_type`
  (`modification_application` / `assurance_letter` / `minor_works_alternative` / `strategic_note`),
  `cost_time_saved_estimate`, `applicable_condition_text_example`
- **Response**: `id`, `condition_id`, `precedent_id`, `response_type`, `generated_text`

### The `verified` flag is load-bearing

Every precedent in `precedents.json` carries `verified: true|false`:

- `verified: true` — a real, citable NSWLEC/NSWCA case with a source (e.g. P001, P002, P003, P008). These
  still need re-verification against AustLII/Caselaw NSW before any real/client-facing use.
- `verified: false` — a generic "common industry practice" pattern used to fill categories with no on-point
  published case in this seed set (e.g. P004–P007). Directionally useful for demo purposes but must never be
  presented as case law.

Any UI or generated response must visibly distinguish the two (e.g. "Court precedent" vs "Common practice"
badges) — this is a credibility/liability requirement, not cosmetic. Two of the eight seed precedents (P003,
P008) are deliberately *negative/strategic* precedents (wrong appeal pathway, severability doctrine) rather
than wins — keep that distinction when matching precedents to conditions or generating responses.

## Suggested tech stack (per project brief, not yet implemented)

- Frontend: React + TypeScript, Vite, MUI or Tailwind — no Redux needed at PoC scale
- Backend: AWS Lambda + API Gateway, or a single serverless function calling Bedrock
- LLM: AWS Bedrock (Claude) for condition classification + draft response generation, prompted with the
  curated precedent library inline as context (RAG is unnecessary at 10–20 precedents)
- Storage: DynamoDB, or just the static `precedents.json` at PoC stage
- Hosting: S3 + CloudFront (same pattern as the NSW Trajectory project)

## Scope boundaries for the PoC

- Single-condition analysis, not whole-Notice-of-Determination batch analysis
- NSW only
- No live ingestion of NSWLEC judgments or council DA registers — the precedent library is hand-curated
- No user accounts/auth
- Every generated response must read as a draft for a qualified consultant to review, never as final legal or
  engineering advice
