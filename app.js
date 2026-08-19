// Conditions Crusher — PoC front end.
// Rule-based classification + template-driven drafting against a curated precedent library.
// No backend / LLM call in this PoC: matching and drafting are deterministic so the demo works offline.

const CATEGORY_LABELS = {
  traffic_intersection_upgrade: "Traffic — Intersection Upgrade",
  acoustic_assessment: "Acoustic Assessment",
  bushfire_bal_rating: "Bushfire — BAL Rating",
  stormwater_detention: "Stormwater — OSD",
  tree_protection_excavation: "Tree Protection — Excavation",
  development_contributions: "Development Contributions",
  condition_validity_severability: "Condition Validity / Severability",
  heritage_facade_retention: "Heritage — Façade Retention",
};

// Keyword hints used only to classify freely-pasted condition text (seed conditions already carry a category).
const KEYWORD_MAP = [
  { category: "traffic_intersection_upgrade", words: ["intersection", "signal", "traffic", "roundabout", "trip generation", "road upgrade"] },
  { category: "acoustic_assessment", words: ["acoustic", "noise"] },
  { category: "bushfire_bal_rating", words: ["bal-", "bal ", "bushfire", "as 3959", "bal rating"] },
  { category: "stormwater_detention", words: ["osd", "detention", "stormwater", "drainage", "discharge"] },
  { category: "tree_protection_excavation", words: ["tree", "excavation", "tpz", "trunk", "canopy"] },
  { category: "development_contributions", words: ["contribution", "s7.11", "7.11", "7.12", "s7.12"] },
  { category: "condition_validity_severability", words: ["severable", "invalid condition", "validity"] },
  { category: "heritage_facade_retention", words: ["heritage", "façade", "facade", "conservation management plan", "conserve"] },
];

const RATIONALE = {
  traffic_intersection_upgrade: "Full signalised intersection works are usually only proportionate once cumulative development in the catchment crosses a defined trip-generation threshold. A small subdivision's marginal contribution is rarely enough on its own to justify the full works upfront.",
  acoustic_assessment: "A full acoustic engineering report is a heavy requirement for a use with limited hours, no fixed noise-generating plant, or negligible amplified sound. Councils often accept a lighter-touch compliance statement for this risk profile.",
  bushfire_bal_rating: "Desktop/mapping-tool BAL ratings default to conservative vegetation and slope assumptions. A site-specific assessment by an accredited BAL assessor frequently supports a lower band once actual site conditions are measured.",
  stormwater_detention: "Blanket OSD requirements applied uniformly across a catchment can overstate the discharge impact of a single low-impervious-area infill site, especially where existing drainage is already favourable.",
  tree_protection_excavation: "A fixed exclusion-zone radius doesn't always reflect the actual root plate or structural sensitivity of the specific tree — an arborist assessment can often support a reduced zone without harming the tree.",
  development_contributions: "Contribution conditions calculated mechanically against a plan can double-count public benefit already secured through another condition on the same consent, or apply the wrong plan/formula.",
  condition_validity_severability: "This category is about pathway selection, not challengeability on the merits — see the strategic note below before choosing how to contest a condition in this class.",
  heritage_facade_retention: "No seed precedent in this PoC library is on point for this category yet — this is a live gap, not a finding that the condition is proportionate.",
};

const state = { conditions: [], precedents: [], activeId: null, activeCustom: null };

async function loadData() {
  const [condRes, precRes] = await Promise.all([
    fetch("data/conditions.json"),
    fetch("precedents.json"),
  ]);
  const condData = await condRes.json();
  const precData = await precRes.json();
  state.conditions = condData.conditions;
  state.precedents = precData.precedents;
}

function renderSidebar() {
  const list = document.getElementById("condition-list");
  list.innerHTML = "";
  state.conditions.forEach((c) => {
    const li = document.createElement("li");
    li.className = "condition-item";
    li.dataset.id = c.id;
    li.innerHTML = `
      <div class="ci-title">${c.short_title}</div>
      <div class="ci-cat">${CATEGORY_LABELS[c.category] || c.category}</div>
    `;
    li.addEventListener("click", () => selectSeedCondition(c.id));
    list.appendChild(li);
  });

  const verified = state.precedents.filter((p) => p.verified).length;
  document.getElementById("header-stats").innerHTML = `
    <div><span class="stat-num">${state.conditions.length}</span>seed conditions</div>
    <div><span class="stat-num">${state.precedents.length}</span>precedents (${verified} court, ${state.precedents.length - verified} common practice)</div>
  `;
  document.getElementById("footer-precedent-count").textContent = state.precedents.length;
}

function selectSeedCondition(id) {
  state.activeId = id;
  state.activeCustom = null;
  document.querySelectorAll(".condition-item").forEach((el) => {
    el.classList.toggle("active", el.dataset.id === id);
  });
  const condition = state.conditions.find((c) => c.id === id);
  renderAnalysis(condition);
}

function classifyCustomText(text) {
  const lower = text.toLowerCase();
  for (const entry of KEYWORD_MAP) {
    if (entry.words.some((w) => lower.includes(w))) return entry.category;
  }
  return null;
}

function analyzeCustom() {
  const text = document.getElementById("custom-input").value.trim();
  if (!text) return;
  document.querySelectorAll(".condition-item").forEach((el) => el.classList.remove("active"));
  state.activeId = null;

  const category = classifyCustomText(text);
  const condition = {
    id: "CUSTOM",
    short_title: "Custom pasted condition",
    category: category || "unclassified",
    raw_text: text,
    source_instrument: "Not specified (pasted text)",
    issuing_authority: "Not specified",
  };
  state.activeCustom = condition;
  renderAnalysis(condition);
}

function matchPrecedents(condition) {
  return state.precedents.filter((p) => p.condition_category === condition.category);
}

function precedentBadge(p) {
  return p.verified
    ? `<span class="badge badge-verified">✓ Court precedent</span>`
    : `<span class="badge badge-common">◆ Common practice</span>`;
}

function buildDraftLetter(condition, precedent) {
  const today = new Date().toLocaleDateString("en-AU", { year: "numeric", month: "long", day: "numeric" });
  const citation = precedent.verified
    ? `${precedent.case_reference}`
    : `an established pattern of comparable outcomes (${precedent.source})`;

  if (precedent.response_type === "modification_application") {
    return `${today}

Attention: [Council Development Assessment / Modifications Team]
Re: Section 4.55 Modification Application — Condition [No.] of Development Consent [DA No.]

We act on behalf of the applicant in relation to the above development consent and seek modification of the following condition:

"${condition.raw_text}"

The condition as imposed is disproportionate to the scale and impact of the approved development. ${RATIONALE[condition.category] || ""}

A directly comparable outcome is available in ${citation}${precedent.verified ? "" : ""}: ${precedent.outcome_summary}

We submit that the same reasoning applies here, and request that the condition be modified under section 4.55 of the Environmental Planning and Assessment Act 1979 to [insert proposed alternative wording], supported by [insert supporting technical report].

This request does not seek to avoid the underlying planning outcome the condition is directed at — it seeks a proportionate mechanism for achieving it.

We would welcome the opportunity to discuss this request with the assessing officer prior to formal lodgement.

[Applicant / Consultant name]
[Contact details]`;
  }

  if (precedent.response_type === "assurance_letter") {
    return `${today}

Attention: [Council Construction Certificate / Compliance Team]
Re: Compliance Assurance — Condition [No.] of Development Consent [DA No.]

This letter is provided in satisfaction of the following condition of consent:

"${condition.raw_text}"

Rather than the default full-scope assessment contemplated by the condition, we provide this assurance on the basis of [insert qualified professional's assessment / certification], which demonstrates that the underlying planning and amenity intent of the condition is met without the full works or report being necessary.

This approach reflects common accepted practice for developments of this risk profile: ${precedent.outcome_summary}

Basis: ${citation}.

We consider this satisfies the intent of the condition and request Council's confirmation that no further action is required, or advice on any additional information needed.

[Qualified consultant name and accreditation]
[Contact details]`;
  }

  if (precedent.response_type === "minor_works_alternative") {
    return `${today}

Attention: [Council Development Assessment Team]
Re: Proposed Minor Works Alternative — Condition [No.] of Development Consent [DA No.]

The following condition is currently imposed on the consent:

"${condition.raw_text}"

We propose an alternative, lower-impact means of satisfying the intent of this condition: [insert proposed alternative — e.g. site-specific assessment, staged trigger, contribution-in-lieu, reduced-scope works].

${RATIONALE[condition.category] || ""}

Precedent for this approach: ${precedent.outcome_summary} (${citation}).

Estimated benefit of this approach: ${precedent.cost_time_saved_estimate}

We request Council's in-principle agreement to this alternative, supported by [insert technical report / engineer's certification], ahead of formal lodgement of a modification application if required.

[Applicant / Consultant name]
[Contact details]`;
  }

  return null; // strategic_note precedents don't produce a draft letter — handled separately in the UI.
}

function renderAnalysis(condition) {
  const results = document.getElementById("results");
  const matches = matchPrecedents(condition);
  const actionable = matches.filter((p) => p.response_type !== "strategic_note");
  const strategic = matches.filter((p) => p.response_type === "strategic_note");
  const primary = actionable[0];

  let html = "";

  // Condition summary card
  html += `
    <div class="card">
      <div class="card-head-row">
        <h3>Condition as issued</h3>
        <span class="badge badge-category">${CATEGORY_LABELS[condition.category] || "Unclassified"}</span>
      </div>
      <div class="condition-text-block">${escapeHtml(condition.raw_text)}</div>
      <div class="meta-row">
        <span><b>Source instrument:</b> ${escapeHtml(condition.source_instrument)}</span>
        <span><b>Issuing authority:</b> ${escapeHtml(condition.issuing_authority)}</span>
      </div>
      <div class="flag-box ${matches.length ? "risk" : "none"}">
        ${
          matches.length
            ? `<b>Potentially disproportionate.</b> ${RATIONALE[condition.category] || ""}`
            : `<b>No seed precedent matched.</b> ${condition.category === "unclassified"
                ? "This PoC's rule-based classifier didn't recognise the category from the pasted text — try including keywords like traffic, acoustic, bushfire/BAL, stormwater/OSD, tree/excavation, contributions, or heritage."
                : "This category exists in the taxonomy but has no precedent in the curated library yet — flag for manual review, not evidence of proportionality."}`
        }
      </div>
    </div>
  `;

  // Precedent match(es)
  if (matches.length) {
    html += `<div class="card"><h3>Matched precedent${matches.length > 1 ? "s" : ""}</h3>`;
    matches.forEach((p) => {
      html += `
        <div class="precedent-card">
          <div class="precedent-head">
            <div>
              <div class="precedent-title">${escapeHtml(p.case_reference)}</div>
              <div class="precedent-source">${escapeHtml(p.source)}</div>
            </div>
            ${precedentBadge(p)}
          </div>
          <div class="precedent-summary">${escapeHtml(p.outcome_summary)}</div>
          <div class="precedent-meta">
            <span><b>Mechanism:</b> ${escapeHtml(p.mechanism)}</span>
            <span><b>Response type:</b> ${escapeHtml(p.response_type.replace(/_/g, " "))}</span>
          </div>
        </div>
      `;
    });
    html += `</div>`;
  }

  // Before/after savings strip (only when we have an actionable precedent)
  if (primary) {
    html += `
      <div class="card">
        <h3>Condition as negotiated</h3>
        <div class="savings-strip">
          <div class="savings-col before">
            <h4>Before</h4>
            <p>${escapeHtml(condition.raw_text.length > 160 ? condition.raw_text.slice(0, 157) + "…" : condition.raw_text)}</p>
          </div>
          <div class="arrow-col">→</div>
          <div class="savings-col after">
            <h4>After (proposed)</h4>
            <p>${escapeHtml(primary.outcome_summary)}</p>
          </div>
        </div>
        <div class="meta-row" style="margin-top:14px;">
          <span><b>Estimated saving:</b> ${escapeHtml(primary.cost_time_saved_estimate)}</span>
        </div>
      </div>
    `;
  }

  // Strategic notes (P003/P008-style) shown separately, never as a draft letter
  if (strategic.length) {
    html += `<div class="card"><h3>Strategic guidance</h3>`;
    strategic.forEach((p) => {
      html += `
        <div class="precedent-card">
          <div class="precedent-head">
            <div>
              <div class="precedent-title">${escapeHtml(p.case_reference)}</div>
              <div class="precedent-source">${escapeHtml(p.source)}</div>
            </div>
            ${precedentBadge(p)}
          </div>
          <div class="precedent-summary">${escapeHtml(p.outcome_summary)}</div>
        </div>
      `;
    });
    html += `</div>`;
  }

  // Draft response
  if (primary) {
    const letter = buildDraftLetter(condition, primary);
    html += `
      <div class="card">
        <div class="card-head-row">
          <h3>Draft response</h3>
          <div>
            <button class="btn-secondary" id="copy-letter">Copy draft</button>
            <span class="copy-feedback" id="copy-feedback">Copied</span>
          </div>
        </div>
        <div class="letter-doc" id="letter-doc">${escapeHtml(letter)}</div>
      </div>
    `;
  } else if (!strategic.length) {
    html += `
      <div class="card">
        <h3>Draft response</h3>
        <p style="color:var(--ink-soft); font-size:13.5px;">No draft available — no precedent-backed response type matched this condition. Add a precedent to <code>precedents.json</code> for this category, or route to manual review.</p>
      </div>
    `;
  }

  results.innerHTML = html;

  const copyBtn = document.getElementById("copy-letter");
  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      const text = document.getElementById("letter-doc").textContent;
      navigator.clipboard.writeText(text).then(() => {
        const fb = document.getElementById("copy-feedback");
        fb.classList.add("show");
        setTimeout(() => fb.classList.remove("show"), 1400);
      });
    });
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

async function init() {
  await loadData();
  renderSidebar();
  document.getElementById("analyze-custom").addEventListener("click", analyzeCustom);
  selectSeedCondition(state.conditions[0].id);
}

init();
