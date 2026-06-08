import { describe, expect, it } from "vitest";
import { automationCandidates, interviews, roiScenarios, stakeholders, workflows } from "./data/seed";
import {
  buildWorkflowMap,
  estimateCandidateRoi,
  getWorkflowMetrics,
  prioritizeCandidates,
  summarizeDiscovery,
} from "./planner";

describe("process discovery planner", () => {
  it("calculates workflow metrics from synthetic workflow steps", () => {
    const workflow = workflows.find((item) => item.id === "wf-invoice-exceptions");

    expect(workflow).toBeDefined();
    const metrics = getWorkflowMetrics(workflow!);

    expect(metrics.totalMinutes).toBe(98);
    expect(metrics.manualMinutes).toBe(46);
    expect(metrics.monthlyManualHours).toBeCloseTo(141.8, 1);
  });

  it("estimates ROI with operating cost and implementation payback", () => {
    const candidate = automationCandidates.find((item) => item.id === "ac-invoice-triage");
    const workflow = workflows.find((item) => item.id === candidate?.workflowId);
    const scenario = roiScenarios.find((item) => item.candidateId === candidate?.id);

    expect(candidate).toBeDefined();
    expect(workflow).toBeDefined();
    expect(scenario).toBeDefined();

    const roi = estimateCandidateRoi(candidate!, workflow!, scenario!);

    expect(roi.automatedMinutesPerRun).toBe(80);
    expect(roi.monthlyNetSavings).toBeGreaterThan(8000);
    expect(roi.paybackMonths).not.toBeNull();
  });

  it("prioritizes every candidate with a deterministic score", () => {
    const ranked = prioritizeCandidates(automationCandidates, workflows, roiScenarios);

    expect(ranked).toHaveLength(automationCandidates.length);
    expect(ranked[0].roi.score).toBeGreaterThanOrEqual(ranked[1].roi.score);
    expect(ranked.map((candidate) => candidate.id)).toContain("ac-invoice-triage");
  });

  it("summarizes discovery signals into highest friction areas", () => {
    const summary = summarizeDiscovery(stakeholders, interviews, workflows);

    expect(summary.stakeholderCount).toBe(4);
    expect(summary.interviewCount).toBe(5);
    expect(summary.totalMonthlyManualHours).toBeGreaterThan(300);
    expect(summary.highestFrictionAreas[0].processArea).toBe("Invoice exceptions");
  });

  it("builds a readable workflow adjacency map", () => {
    const workflow = workflows.find((item) => item.id === "wf-field-dispatch");

    expect(workflow).toBeDefined();
    const map = buildWorkflowMap(workflow!);

    expect(map[0]).toEqual({
      stepId: "fd-triage",
      title: "Triage service request",
      nextTitles: ["Match skills and travel window"],
    });
  });
});
