export type WorkflowStepType = "manual" | "approval" | "system" | "handoff";

export type IntegrationStatus = "mocked-ok" | "mocked-needs-review" | "mocked-paused";

export interface Stakeholder {
  id: string;
  name: string;
  role: string;
  department: string;
  concerns: string[];
  desiredOutcomes: string[];
}

export interface InterviewInsight {
  id: string;
  stakeholderId: string;
  processArea: string;
  quote: string;
  friction: string;
  frequencyPerMonth: number;
  hoursPerEvent: number;
  severity: 1 | 2 | 3 | 4 | 5;
  evidenceTags: string[];
}

export interface WorkflowStep {
  id: string;
  owner: string;
  title: string;
  type: WorkflowStepType;
  minutes: number;
  riskScore: 1 | 2 | 3 | 4 | 5;
  notes: string;
  next: string[];
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  monthlyVolume: number;
  exceptionRate: number;
  baselineCostPerHour: number;
  steps: WorkflowStep[];
}

export interface AutomationCandidate {
  id: string;
  workflowId: string;
  title: string;
  trigger: string;
  summary: string;
  effortScore: 1 | 2 | 3 | 4 | 5;
  confidenceScore: number;
  riskScore: 1 | 2 | 3 | 4 | 5;
  automatableStepIds: string[];
  estimatedImplementationWeeks: number;
  mockIntegrationIds: string[];
}

export interface MockIntegration {
  id: string;
  name: string;
  kind: string;
  status: IntegrationStatus;
  mockedEndpoint: string;
  lastMockSync: string;
  notes: string;
}

export interface RoiScenario {
  candidateId: string;
  laborRatePerHour: number;
  projectedAdoption: number;
  maintenanceHoursPerMonth: number;
  mockLicenseCostPerMonth: number;
}

export interface WorkflowMetrics {
  totalMinutes: number;
  manualMinutes: number;
  approvalMinutes: number;
  systemMinutes: number;
  monthlyHours: number;
  monthlyManualHours: number;
  weightedRiskMinutes: number;
}

export interface CandidateRoi {
  candidateId: string;
  automatedMinutesPerRun: number;
  automationCoverage: number;
  monthlyHoursSaved: number;
  monthlyLaborSavings: number;
  monthlyOperatingCost: number;
  monthlyNetSavings: number;
  implementationCost: number;
  annualNetSavings: number;
  paybackMonths: number | null;
  score: number;
}

export interface DiscoverySummary {
  stakeholderCount: number;
  interviewCount: number;
  totalMonthlyManualHours: number;
  highestFrictionAreas: Array<{
    processArea: string;
    weightedPain: number;
  }>;
}
