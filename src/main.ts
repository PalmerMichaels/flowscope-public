import "./styles.css";
import {
  automationCandidates,
  interviews,
  mockIntegrations,
  roiScenarios,
  stakeholders,
  workflows,
} from "./data/seed";
import type { AutomationCandidate, CandidateRoi, InterviewInsight, MockIntegration, Workflow } from "./domain";
import {
  buildWorkflowMap,
  getCandidateIntegrations,
  getWorkflowMetrics,
  prioritizeCandidates,
  summarizeDiscovery,
} from "./planner";

type RankedCandidate = AutomationCandidate & { roi: CandidateRoi };

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Missing #app root element.");
}

const appRoot = app;

let selectedWorkflowId = workflows[0]?.id ?? "";

function render(): void {
  const summary = summarizeDiscovery(stakeholders, interviews, workflows);
  const selectedWorkflow = workflows.find((workflow) => workflow.id === selectedWorkflowId) ?? workflows[0];
  const rankedCandidates = prioritizeCandidates(automationCandidates, workflows, roiScenarios);
  const workflowCandidates = rankedCandidates.filter((candidate) => candidate.workflowId === selectedWorkflow.id);
  const topCandidate = workflowCandidates[0];
  const metrics = getWorkflowMetrics(selectedWorkflow);
  const selectedInterviews = interviews.filter((interview) => interview.processArea === selectedWorkflow.name);
  const nextTitlesByStepId = new Map(
    buildWorkflowMap(selectedWorkflow).map((step) => [step.stepId, step.nextTitles]),
  );

  appRoot.innerHTML = `
    <header class="hero">
      <nav class="topline" aria-label="Demo metadata">
        <span>Clean-room public-copy demo</span>
        <span>Synthetic data only</span>
        <span>Mock integrations</span>
      </nav>
      <section class="hero-grid">
        <div>
          <p class="eyebrow">Process discovery workspace</p>
          <h1>Map interview signals into automation plans without touching live systems.</h1>
          <p class="hero-copy">
            This original TypeScript demo turns synthetic stakeholder interviews, workflow maps, and ROI assumptions
            into a practical automation backlog for business process planning.
          </p>
        </div>
        <aside class="disclaimer-card" aria-label="Clean-room disclaimer">
          <strong>Clean-room boundary</strong>
          <p>
            Planning aid only. No real consulting deliverables, credentials, private data, regulated advice,
            production provisioning, or proprietary flows are included.
          </p>
        </aside>
      </section>
    </header>

    <main>
      <section class="scoreboard" aria-label="Discovery summary">
        ${renderMetricCard("Stakeholders", summary.stakeholderCount.toString(), "synthetic interview panel")}
        ${renderMetricCard("Interview notes", summary.interviewCount.toString(), "seeded discovery snippets")}
        ${renderMetricCard("Manual hours", `${formatNumber(summary.totalMonthlyManualHours)}/mo`, "across mapped workflows")}
        ${renderMetricCard("Top backlog score", `${formatNumber(rankedCandidates[0]?.roi.score ?? 0)}`, "deterministic priority model")}
      </section>

      <section class="workspace-shell">
        <div class="panel selector-panel">
          <label for="workflow-select">Workflow focus</label>
          <select id="workflow-select">
            ${workflows
              .map(
                (workflow) => `
                  <option value="${escapeHtml(workflow.id)}" ${workflow.id === selectedWorkflow.id ? "selected" : ""}>
                    ${escapeHtml(workflow.name)}
                  </option>
                `,
              )
              .join("")}
          </select>
          <p>${escapeHtml(selectedWorkflow.description)}</p>
        </div>

        <div class="panel friction-panel">
          <div class="panel-heading">
            <span>Friction heat</span>
            <strong>${escapeHtml(summary.highestFrictionAreas[0]?.processArea ?? "None")}</strong>
          </div>
          ${summary.highestFrictionAreas.map(renderFrictionRow).join("")}
        </div>
      </section>

      <section class="two-column">
        <article class="panel workflow-panel">
          <div class="panel-heading">
            <span>Workflow map</span>
            <strong>${formatNumber(metrics.monthlyHours)} hrs/mo total</strong>
          </div>
          <div class="workflow-stats">
            <span>${formatNumber(metrics.monthlyManualHours)} manual hrs/mo</span>
            <span>${formatPercent(selectedWorkflow.exceptionRate)} exception rate</span>
            <span>${formatNumber(metrics.weightedRiskMinutes)} risk-min/run</span>
          </div>
          <ol class="step-list">
            ${selectedWorkflow.steps
              .map((step) => renderWorkflowStep(step, nextTitlesByStepId.get(step.id) ?? []))
              .join("")}
          </ol>
        </article>

        <article class="panel interview-panel">
          <div class="panel-heading">
            <span>Interview evidence</span>
            <strong>${selectedInterviews.length} linked notes</strong>
          </div>
          <div class="interview-stack">
            ${(selectedInterviews.length > 0 ? selectedInterviews : interviews.slice(0, 2)).map(renderInterview).join("")}
          </div>
        </article>
      </section>

      <section class="panel candidates-panel">
        <div class="panel-heading">
          <span>Automation candidates</span>
          <strong>${workflowCandidates.length} for this workflow</strong>
        </div>
        <div class="candidate-grid">
          ${workflowCandidates.map((candidate) => renderCandidate(candidate, selectedWorkflow)).join("")}
        </div>
      </section>

      <section class="two-column final-row">
        <article class="panel roi-panel">
          <div class="panel-heading">
            <span>Recommended next experiment</span>
            <strong>${escapeHtml(topCandidate?.title ?? "No candidate")}</strong>
          </div>
          ${topCandidate ? renderRoiBrief(topCandidate) : "<p>No candidate available.</p>"}
        </article>

        <article class="panel integration-panel">
          <div class="panel-heading">
            <span>Mock integration workbench</span>
            <strong>No live connections</strong>
          </div>
          <div class="integration-stack">
            ${(topCandidate ? getCandidateIntegrations(topCandidate, mockIntegrations) : mockIntegrations.slice(0, 2))
              .map(renderIntegration)
              .join("")}
          </div>
        </article>
      </section>
    </main>
  `;

  document.querySelector<HTMLSelectElement>("#workflow-select")?.addEventListener("change", (event) => {
    if (!(event.currentTarget instanceof HTMLSelectElement)) {
      return;
    }

    selectedWorkflowId = event.currentTarget.value;
    render();
  });
}

function renderMetricCard(label: string, value: string, detail: string): string {
  return `
    <article class="metric-card">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
      <small>${escapeHtml(detail)}</small>
    </article>
  `;
}

function renderFrictionRow(item: { processArea: string; weightedPain: number }): string {
  const maxPain = 700;
  const width = Math.min((item.weightedPain / maxPain) * 100, 100);

  return `
    <div class="friction-row">
      <div>
        <strong>${escapeHtml(item.processArea)}</strong>
        <span>${formatNumber(item.weightedPain)} weighted pain</span>
      </div>
      <div class="bar" aria-hidden="true"><span style="width: ${width}%"></span></div>
    </div>
  `;
}

function renderWorkflowStep(step: Workflow["steps"][number], nextTitles: string[]): string {
  return `
    <li>
      <div class="step-type ${escapeHtml(step.type)}">${escapeHtml(step.type)}</div>
      <div>
        <h3>${escapeHtml(step.title)}</h3>
        <p>${escapeHtml(step.notes)}</p>
        <small>${escapeHtml(step.owner)} - ${step.minutes} min - risk ${step.riskScore}/5${nextTitles.length ? ` - next ${escapeHtml(nextTitles.join(", "))}` : ""}</small>
      </div>
    </li>
  `;
}

function renderInterview(interview: InterviewInsight): string {
  const stakeholder = stakeholders.find((item) => item.id === interview.stakeholderId);

  return `
    <figure class="interview-card">
      <blockquote>"${escapeHtml(interview.quote)}"</blockquote>
      <figcaption>
        ${escapeHtml(stakeholder?.name ?? "Synthetic stakeholder")} - severity ${interview.severity}/5
      </figcaption>
      <p>${escapeHtml(interview.friction)}</p>
      <div class="tag-row">
        ${interview.evidenceTags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}
      </div>
    </figure>
  `;
}

function renderCandidate(candidate: RankedCandidate, workflow: Workflow): string {
  const scenario = roiScenarios.find((item) => item.candidateId === candidate.id);
  const adoption = scenario ? formatPercent(scenario.projectedAdoption) : "n/a";

  return `
    <article class="candidate-card">
      <div class="candidate-topline">
        <strong>${escapeHtml(candidate.title)}</strong>
        <span>${formatNumber(candidate.roi.score)}</span>
      </div>
      <p>${escapeHtml(candidate.summary)}</p>
      <dl>
        <div><dt>Trigger</dt><dd>${escapeHtml(candidate.trigger)}</dd></div>
        <div><dt>Coverage</dt><dd>${formatPercent(candidate.roi.automationCoverage)}</dd></div>
        <div><dt>Annual net</dt><dd>${formatCurrency(candidate.roi.annualNetSavings)}</dd></div>
        <div><dt>Adoption</dt><dd>${adoption}</dd></div>
      </dl>
      <small>${escapeHtml(workflow.name)} - ${candidate.estimatedImplementationWeeks} week mock plan</small>
    </article>
  `;
}

function renderRoiBrief(candidate: RankedCandidate): string {
  const payback = candidate.roi.paybackMonths === null ? "No positive payback" : `${formatNumber(candidate.roi.paybackMonths)} months`;

  return `
    <div class="roi-brief">
      <p>${escapeHtml(candidate.summary)}</p>
      <div class="roi-grid">
        ${renderMetricCard("Hours saved", `${formatNumber(candidate.roi.monthlyHoursSaved)}/mo`, "synthetic estimate")}
        ${renderMetricCard("Monthly net", formatCurrency(candidate.roi.monthlyNetSavings), "after mock run costs")}
        ${renderMetricCard("Payback", payback, "planning estimate")}
      </div>
      <p class="guardrail">
        Human approval remains required for policy, finance, security, and customer-impacting decisions.
      </p>
    </div>
  `;
}

function renderIntegration(integration: MockIntegration): string {
  return `
    <article class="integration-card">
      <div>
        <strong>${escapeHtml(integration.name)}</strong>
        <span>${escapeHtml(integration.kind)}</span>
      </div>
      <p>${escapeHtml(integration.notes)}</p>
      <code>${escapeHtml(integration.mockedEndpoint)}</code>
      <small>${escapeHtml(integration.status)} - last mock sync ${formatDate(integration.lastMockSync)}</small>
    </article>
  `;
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value);
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPercent(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

render();
