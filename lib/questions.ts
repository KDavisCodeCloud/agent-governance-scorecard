// The 15 Agent Governance Scorecard questions, per the fixed methodology.
// Order matters for the UI but not for scoring -- id is the stable key
// stored in scorecard_findings, never the array index.

export type Answer = "yes" | "partial" | "no";

export interface Question {
  id: string;
  text: string;
}

export const QUESTIONS: Question[] = [
  { id: "human_override", text: "Do autonomous agents have a human override path?" },
  { id: "action_logging", text: "Are all agent actions logged with timestamps and actor identity?" },
  { id: "confidence_threshold", text: "Is there a confidence threshold below which the agent escalates to human review?" },
  { id: "credential_rotation", text: "Are LLM API credentials rotated on a schedule?" },
  { id: "rollback_procedure", text: "Is there a rollback procedure if an agent takes a bad action?" },
  { id: "least_privilege", text: "Are agent actions scoped to least-privilege permissions?" },
  { id: "audit_trail", text: "Is there an audit trail a SOC2 auditor could review?" },
  { id: "failure_modes", text: "Do agents have defined failure modes -- what happens when the LLM call fails?" },
  { id: "cost_monitoring", text: "Is there monitoring on agent cost per execution?" },
  { id: "data_boundaries", text: "Are there data boundary controls preventing cross-tenant context bleed?" },
  { id: "model_configurable", text: "Is model selection environment-configurable (not hardcoded)?" },
  { id: "approval_gate", text: "Is there a human approval gate for irreversible agent actions (database mutations, external API calls, emails sent)?" },
  { id: "drift_detection", text: "Is there drift detection on your infrastructure independent of deployment pipelines?" },
  { id: "automated_tests", text: "Are there automated tests that run before an agent change reaches production?" },
  { id: "escalation_path", text: "Is there a defined escalation path when an agent confidence score falls below threshold?" },
];

export const QUESTION_IDS = QUESTIONS.map((q) => q.id);
