import type {
  AutomationCandidate,
  CandidateRoi,
  DiscoverySummary,
  InterviewInsight,
  MockIntegration,
  RoiScenario,
  Stakeholder,
  Workflow,
  WorkflowMetrics,
} from "./domain";

export function getWorkflowMetrics(workflow: Workflow): WorkflowMetrics {
  const totals = workflow.steps.reduce(
    (accumulator, step) => {
      accumulator.totalMinutes += step.minutes;
      accumulator.weightedRiskMinutes += step.minutes * step.riskScore;

      if (step.type === "manual") {
        accumulator.manualMinutes += step.minutes;
      }

      if (step.type === "approval") {
        accumulator.approvalMinutes += step.minutes;
      }

      if (step.type === "system") {
        accumulator.systemMinutes += step.minutes;
      }

      return accumulator;
    },
    {
      totalMinutes: 0,
      manualMinutes: 0,
      approvalMinutes: 0,
      systemMinutes: 0,
      weightedRiskMinutes: 0,
    },
  );

  return {
    ...totals,
    monthlyHours: roundToOneDecimal((totals.totalMinutes * workflow.monthlyVolume) / 60),
    monthlyManualHours: roundToOneDecimal((totals.manualMinutes * workflow.monthlyVolume) / 60),
  };
}

export function estimateCandidateRoi(
  candidate: AutomationCandidate,
  workflow: Workflow,
  scenario: RoiScenario,
): CandidateRoi {
  if (candidate.workflowId !== workflow.id) {
    throw new Error(`Candidate ${candidate.id} does not belong to workflow ${workflow.id}.`);
  }

  if (scenario.candidateId !== candidate.id) {
    throw new Error(`ROI scenario ${scenario.candidateId} does not belong to candidate ${candidate.id}.`);
  }

  const automatedMinutesPerRun = workflow.steps
    .filter((step) => candidate.automatableStepIds.includes(step.id))
    .reduce((total, step) => total + step.minutes, 0);
  const workflowMinutes = getWorkflowMetrics(workflow).totalMinutes;
  const automationCoverage = workflowMinutes === 0 ? 0 : automatedMinutesPerRun / workflowMinutes;
  const monthlyHoursSaved =
    (automatedMinutesPerRun * workflow.monthlyVolume * scenario.projectedAdoption * candidate.confidenceScore) / 60;
  const monthlyLaborSavings = monthlyHoursSaved * scenario.laborRatePerHour;
  const monthlyOperatingCost =
    scenario.mockLicenseCostPerMonth + scenario.maintenanceHoursPerMonth * scenario.laborRatePerHour;
  const monthlyNetSavings = monthlyLaborSavings - monthlyOperatingCost;
  const implementationCost =
    candidate.estimatedImplementationWeeks * candidate.effortScore * scenario.laborRatePerHour * 10;
  const annualNetSavings = monthlyNetSavings * 12;
  const paybackMonths = monthlyNetSavings > 0 ? implementationCost / monthlyNetSavings : null;
  const score = scoreCandidate(candidate, workflow, monthlyNetSavings, automationCoverage, paybackMonths);

  return {
    candidateId: candidate.id,
    automatedMinutesPerRun: roundToOneDecimal(automatedMinutesPerRun),
    automationCoverage: roundToThreeDecimals(automationCoverage),
    monthlyHoursSaved: roundToOneDecimal(monthlyHoursSaved),
    monthlyLaborSavings: roundToNearestDollar(monthlyLaborSavings),
    monthlyOperatingCost: roundToNearestDollar(monthlyOperatingCost),
    monthlyNetSavings: roundToNearestDollar(monthlyNetSavings),
    implementationCost: roundToNearestDollar(implementationCost),
    annualNetSavings: roundToNearestDollar(annualNetSavings),
    paybackMonths: paybackMonths === null ? null : roundToOneDecimal(paybackMonths),
    score: roundToOneDecimal(score),
  };
}

export function prioritizeCandidates(
  candidates: AutomationCandidate[],
  workflows: Workflow[],
  scenarios: RoiScenario[],
): Array<AutomationCandidate & { roi: CandidateRoi }> {
  const workflowById = new Map(workflows.map((workflow) => [workflow.id, workflow]));
  const scenarioByCandidateId = new Map(scenarios.map((scenario) => [scenario.candidateId, scenario]));

  return candidates
    .map((candidate) => {
      const workflow = workflowById.get(candidate.workflowId);
      const scenario = scenarioByCandidateId.get(candidate.id);

      if (!workflow) {
        throw new Error(`Missing workflow for candidate ${candidate.id}.`);
      }

      if (!scenario) {
        throw new Error(`Missing ROI scenario for candidate ${candidate.id}.`);
      }

      return {
        ...candidate,
        roi: estimateCandidateRoi(candidate, workflow, scenario),
      };
    })
    .sort((left, right) => right.roi.score - left.roi.score || right.roi.annualNetSavings - left.roi.annualNetSavings);
}

export function summarizeDiscovery(
  stakeholders: Stakeholder[],
  interviews: InterviewInsight[],
  workflows: Workflow[],
): DiscoverySummary {
  const painByProcessArea = new Map<string, number>();

  interviews.forEach((interview) => {
    const weightedPain = interview.frequencyPerMonth * interview.hoursPerEvent * interview.severity;
    painByProcessArea.set(interview.processArea, (painByProcessArea.get(interview.processArea) ?? 0) + weightedPain);
  });

  const totalMonthlyManualHours = workflows.reduce(
    (total, workflow) => total + getWorkflowMetrics(workflow).monthlyManualHours,
    0,
  );

  return {
    stakeholderCount: stakeholders.length,
    interviewCount: interviews.length,
    totalMonthlyManualHours: roundToOneDecimal(totalMonthlyManualHours),
    highestFrictionAreas: Array.from(painByProcessArea.entries())
      .map(([processArea, weightedPain]) => ({ processArea, weightedPain: roundToOneDecimal(weightedPain) }))
      .sort((left, right) => right.weightedPain - left.weightedPain)
      .slice(0, 3),
  };
}

export function buildWorkflowMap(workflow: Workflow): Array<{ stepId: string; title: string; nextTitles: string[] }> {
  const stepById = new Map(workflow.steps.map((step) => [step.id, step]));

  return workflow.steps.map((step) => ({
    stepId: step.id,
    title: step.title,
    nextTitles: step.next.map((nextStepId) => stepById.get(nextStepId)?.title ?? `Unknown step: ${nextStepId}`),
  }));
}

export function getCandidateIntegrations(
  candidate: AutomationCandidate,
  integrations: MockIntegration[],
): MockIntegration[] {
  const integrationsById = new Map(integrations.map((integration) => [integration.id, integration]));
  return candidate.mockIntegrationIds.map((integrationId) => {
    const integration = integrationsById.get(integrationId);

    if (!integration) {
      throw new Error(`Missing mock integration ${integrationId} for candidate ${candidate.id}.`);
    }

    return integration;
  });
}

function scoreCandidate(
  candidate: AutomationCandidate,
  workflow: Workflow,
  monthlyNetSavings: number,
  automationCoverage: number,
  paybackMonths: number | null,
): number {
  const savingsScore = clamp(monthlyNetSavings / 220, -20, 34);
  const coverageScore = automationCoverage * 28;
  const confidenceScore = candidate.confidenceScore * 18;
  const effortPenalty = candidate.effortScore * 3.2;
  const riskPenalty = candidate.riskScore * 2.8;
  const exceptionBonus = workflow.exceptionRate * 18;
  const paybackBonus = paybackMonths === null ? -10 : clamp(16 - paybackMonths, 0, 14);

  return clamp(50 + savingsScore + coverageScore + confidenceScore + exceptionBonus + paybackBonus - effortPenalty - riskPenalty, 0, 100);
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function roundToThreeDecimals(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function roundToNearestDollar(value: number): number {
  return Math.round(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
