import { Answer, QUESTIONS } from "./questions";

export const POINTS: Record<Answer, number> = { yes: 7, partial: 3, no: 0 };
const MAX_RAW_SCORE = QUESTIONS.length * 7; // 105

export type RiskBand = "low" | "medium" | "high" | "critical";

export interface RiskBandInfo {
  band: RiskBand;
  label: string;
  summary: string;
}

// One sentence of plain-language consequence per question -- what actually
// goes wrong when this control is missing, not a restatement of the
// question itself. Used for the "top 3 gaps" callout.
export const CONSEQUENCES: Record<string, string> = {
  human_override:
    "An agent can take an irreversible action and nobody finds out until after the damage is done.",
  action_logging:
    "When something goes wrong, there's no way to reconstruct which agent did what, or prove it to an auditor.",
  confidence_threshold:
    "Agents act on low-certainty decisions with the same confidence as high-certainty ones -- you can't tell which outputs to trust.",
  credential_rotation:
    "A single leaked LLM API key stays valid indefinitely, giving an attacker unmonitored access until someone notices.",
  rollback_procedure:
    "A bad agent action has no defined path back to a known-good state, so recovery becomes ad hoc under pressure.",
  least_privilege:
    "A compromised or misbehaving agent can reach far more of your systems than the task it was built for actually requires.",
  audit_trail:
    "You cannot pass a SOC2 audit or a customer security review without evidence of what your agents actually did.",
  failure_modes:
    "An LLM call failing silently can leave a workflow in a half-completed, undetected, inconsistent state.",
  cost_monitoring:
    "A runaway agent loop or a prompt-injection-driven cost spike goes unnoticed until the bill arrives.",
  data_boundaries:
    "One tenant's data or context can leak into another tenant's agent session with no technical barrier stopping it.",
  model_configurable:
    "A vendor outage, price change, or deprecation forces an emergency code change instead of a config change.",
  approval_gate:
    "Database writes, external API calls, and outbound emails can fire autonomously with no human ever in the loop.",
  drift_detection:
    "A manual console change silently diverges from what your infrastructure-as-code believes is deployed.",
  automated_tests:
    "An agent behavior change reaches production with no automated check that it didn't break something else.",
  escalation_path:
    "A low-confidence agent decision has nowhere defined to go, so it either blocks silently or proceeds unchecked.",
};

const RISK_BANDS: { min: number; info: RiskBandInfo }[] = [
  {
    min: 85,
    info: {
      band: "low",
      label: "Low risk",
      summary: "Governance foundation solid -- the core controls are in place.",
    },
  },
  {
    min: 70,
    info: {
      band: "medium",
      label: "Medium risk",
      summary: "Real gaps exist, but they're addressable without a ground-up rebuild.",
    },
  },
  {
    min: 50,
    info: {
      band: "high",
      label: "High risk",
      summary: "Production incidents from these gaps are likely, not hypothetical.",
    },
  },
  {
    min: 0,
    info: {
      band: "critical",
      label: "Critical risk",
      summary: "Immediate action required -- multiple foundational controls are missing.",
    },
  },
];

export function riskBandFor(normalizedScore: number): RiskBandInfo {
  const match = RISK_BANDS.find((b) => normalizedScore >= b.min);
  // RISK_BANDS' last entry has min: 0, so this is unreachable for any
  // valid 0-100 score -- the fallback exists only to satisfy TypeScript's
  // control-flow analysis, not because it can actually happen.
  return match ? match.info : RISK_BANDS[RISK_BANDS.length - 1].info;
}

export interface Gap {
  questionId: string;
  text: string;
  consequence: string;
  answer: Answer;
}

export interface ScoreResult {
  rawScore: number;
  normalizedScore: number;
  riskBand: RiskBandInfo;
  topGaps: Gap[];
}

export function computeScore(answers: Record<string, Answer>): ScoreResult {
  const missing = QUESTIONS.filter((q) => !(q.id in answers)).map((q) => q.id);
  if (missing.length > 0) {
    throw new Error(`Missing answers for: ${missing.join(", ")}`);
  }

  const rawScore = QUESTIONS.reduce((sum, q) => sum + POINTS[answers[q.id]], 0);
  const normalizedScore = Math.round((rawScore / MAX_RAW_SCORE) * 100);
  const riskBand = riskBandFor(normalizedScore);

  // Gaps ranked by severity (no worse than partial), original question
  // order as the tiebreak within the same severity -- not all 15
  // questions carry an explicit weight in this scorecard (unlike the AI
  // Readiness Audit's critical-question flags), so answer severity is the
  // only real signal available to rank by.
  const gaps = QUESTIONS.filter((q) => answers[q.id] !== "yes")
    .map((q) => ({
      questionId: q.id,
      text: q.text,
      consequence: CONSEQUENCES[q.id],
      answer: answers[q.id],
    }))
    .sort((a, b) => POINTS[a.answer] - POINTS[b.answer]);

  return { rawScore, normalizedScore, riskBand, topGaps: gaps.slice(0, 3) };
}
