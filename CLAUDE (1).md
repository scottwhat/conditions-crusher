# Conditions Crusher — Project Brief

## Problem
Councils and the Department of Planning routinely attach conditions of consent (CoC) that are disproportionate to the actual risk or impact of a development — e.g. requiring a full traffic signal upgrade for a 6-lot subdivision, or a costly acoustic assessment for a use with negligible noise generation. These conditions add cost and delay but are rarely challenged because:
- Proponents don't have time/budget to build a case against each one
- There's no structured precedent library of "this condition was successfully varied/removed and here's how"
- Consultants write submissions from scratch every time, reinventing arguments that already exist elsewhere

## Core Concept
A tool that takes a **condition of consent** (or a set of them, e.g. from a Notice of Determination) and:
1. Classifies the condition (type, source instrument, typical trigger)
2. Flags whether it looks disproportionate relative to comparable approvals
3. Surfaces precedent — similar conditions that were varied, removed, or satisfied cheaply elsewhere (Land and Environment Court appeals, s4.55 modifications, other DAs)
4. Generates a draft response: either
   - An **engineering/planning assurance** (e.g. a letter from a suitably qualified person certifying compliance without the full works), or
   - A **minor works alternative** that satisfies the underlying intent at lower cost, or
   - A **formal variation/modification request** with supporting argument

This is NOT a tool that tells the user to ignore or breach conditions — it's a negotiation and evidence-assembly aid, positioned squarely within the existing modification/variation framework (s4.55 modifications, Clause 4.6 style reasoning, conditions review at Construction Certificate stage).

## Target Users
- Developers / proponents trying to reduce holding costs from over-engineered conditions
- Planning consultants preparing s4.55 modification applications
- Engineers looking for precedent to justify an alternative solution

## Example Scenarios (for PoC seed data)
1. **Traffic condition**: Council requires full intersection upgrade for a 10-lot subdivision with negligible peak-hour trip generation increase → precedent shows a contribution-in-lieu or staged trigger was accepted elsewhere.
2. **Acoustic condition**: Condition requires a full acoustic report for a low-impact land use (e.g. home business) → precedent shows a self-assessed compliance statement was accepted.
3. **Bushfire/BAL condition**: Overly conservative BAL rating requiring expensive construction upgrades → precedent shows a site-specific bushfire assessment reduced the rating.
4. **Stormwater/OSD condition**: Blanket on-site detention requirement disproportionate to catchment contribution → precedent shows a reduced or waived requirement with engineer's certification.

Each scenario should have: original condition text, the issue, the precedent/comparable, the generated response, and estimated cost/time saved.

## Proof of Concept Scope (v0)
**In scope:**
- Condition input (paste text or select from a small seed set of ~15–20 real/representative conditions)
- Rule-based + LLM classification of condition type and instrument source
- A small curated precedent library (hand-built, 10–20 entries) rather than live scraping of NSWLEC/case law — PoC doesn't need to be exhaustive, just illustrative
- LLM-generated draft response (assurance letter / minor works alternative / modification justification) grounded in the matched precedent
- Simple before/after view: condition as issued → condition as negotiated, with estimated $ and time saved

**Out of scope for PoC:**
- Live ingestion of NSWLEC judgments or council DA registers
- Any suggestion that conditions can be legally disregarded without formal process
- Multi-state coverage (NSW only, aligned with your planning background)
- User accounts / auth — single-session demo is fine

## Data Model (draft)
- `Condition`: id, raw_text, category (traffic/acoustic/bushfire/stormwater/heritage/etc), source_instrument (LEP/DCP/SEPP clause), issuing_authority
- `Precedent`: id, condition_category, case_reference (LEC case, DA number, or generic "typical practice"), outcome_summary, mechanism (s4.55 mod / CC-stage certification / alternative solution), cost_time_saved_estimate
- `Response`: id, condition_id, precedent_id, response_type (assurance/minor works/mod application), generated_text

## Suggested Tech Stack
Consistent with your NSW Trajectory stack for reuse of skills/infra:
- Frontend: React + TypeScript, Vite, MUI or Tailwind (skip Redux for PoC — local state is enough)
- Backend: AWS Lambda + API Gateway, or even simpler for a PoC — a single serverless function calling Bedrock
- LLM: AWS Bedrock (Claude) for classification + draft generation, prompted against the curated precedent library (RAG not required at this scale — inline context is fine for 10–20 precedents)
- Storage: DynamoDB or even a static JSON file for the precedent library at PoC stage — don't over-engineer this
- Hosting: S3 + CloudFront, same pattern as NSW Trajectory

## Positioning / Why This Matters
This is a strong complementary portfolio piece to NSW Trajectory:
- NSW Trajectory = strategic/upstream (where and what to build)
- Conditions Crusher = tactical/downstream (how to get an approved project delivered cheaper and faster)
Together they demonstrate coverage of the full planning-to-delivery pipeline — relevant to both the Mecone (PlanTech) and Enterprise AI Group (DAISY, DA assessment) conversations, since DAISY is about assessing DAs and this is about what happens *after* the DA is approved.

## Success Criteria for PoC Demo
- 3–4 worked examples showing condition → precedent → generated response → estimated saving
- Clear framing that outputs are a negotiation starting point / draft for a qualified consultant to review, not legal or engineering advice
- Demonstrates the same technical competencies as NSW Trajectory (Bedrock integration, planning domain modelling) without duplicating its functionality

## Precedent Library — Seed Data
A starter precedent library has been built from public sources and saved as `precedents.json` alongside this brief. It covers 8 entries across tree protection, development contributions, traffic, acoustic, bushfire (BAL), stormwater/OSD, and condition-validity strategy.

**Important distinction baked into the data**: each entry has a `verified` flag.
- `verified: true` — a real, citable NSWLEC/NSWCA case with a source, e.g. `117 O'Sullivan Pty Ltd v Woollahra Municipal Council [2022] NSWLEC 1348` (tree protection condition removed via s4.55) and `Beaini Projects Pty Ltd v Cumberland Council [2019] NSWLEC 1547` (contributions condition reduced under s7.13(3)).
- `verified: false` — a generic "common industry practice" pattern (traffic contribution-in-lieu, acoustic compliance statements, site-specific BAL reassessment, OSD reduction) used to fill categories where no single on-point published case was found in this quick pass. These are directionally correct and useful for demo purposes but must not be presented as case law.

Before any real/client-facing use: re-verify all `verified: true` cases against AustLII or Caselaw NSW, and either source real cases for the `verified: false` categories or clearly label generated responses in those categories as "common practice" rather than precedent-backed.

The app should visibly distinguish these two types in the UI (e.g. a badge: "Court precedent" vs "Common practice") — this is a credibility and liability issue, not just a nice-to-have.

## Open Questions to Resolve Before Building
- Where does the precedent library come from initially — hand-curated from your CSSI/SSD experience, or pulled from NSWLEC judgment summaries?
- Should responses cite real case law (requires verification/liability care) or stay generic ("commonly accepted alternative approach") for the PoC?
- Single condition analysis vs whole Notice of Determination batch analysis — recommend starting single-condition for PoC simplicity
