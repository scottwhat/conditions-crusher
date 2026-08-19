# Conditions Crusher — PoC

A static, no-build front end demonstrating the core Conditions Crusher workflow: paste or pick a condition
of consent → get a category + disproportionality flag → see matched precedent(s) from the curated library →
get a drafted response (s4.55 modification / assurance letter / minor works alternative).

This PoC is deliberately rule-based (keyword classification + template drafting), not wired to an LLM — it
demonstrates the product shape and UX without needing Bedrock credentials. Swapping the classifier/drafting
functions in `app.js` for real Bedrock/Claude calls is the natural next step (see `CLAUDE.md`).

## Run it

Needs a static file server (the page `fetch()`s two local JSON files, which browsers block over `file://`):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/index.html

## Files

- `index.html`, `styles.css`, `app.js` — the whole app, no dependencies beyond Google Fonts
- `precedents.json` — the curated precedent library (8 entries; `verified: true/false` distinguishes real
  citable NSWLEC/NSWCA cases from generic common-practice patterns)
- `data/conditions.json` — 8 seed conditions covering every category in the precedent library, including one
  (`heritage_facade_retention`) with no precedent match, to demonstrate the "no evidence yet" fallback state

## What to try

- Click through the seed conditions in the sidebar — note the "Court precedent" (green) vs "Common practice"
  (amber) badges, and that the two development-contributions conditions surface different outcomes (one
  actionable win, one a "strategic guidance" negative precedent on appeal pathway).
- Paste your own condition text containing a keyword like "acoustic", "bushfire"/"BAL", "stormwater"/"OSD",
  "tree"/"excavation", "contribution", or "heritage" to see the same pipeline run on custom input.
- "Copy draft" on the generated letter copies plain text to the clipboard.
