import evidenceSnapshot from "../data/phase3_ai_team_runway_1500.evidence.json";
import phase2FlowSnapshot from "../data/phase2_ai_team_runway_1500.flow.json";
import phase3FlowSnapshot from "../data/phase3_ai_team_runway_1500.flow.json";
import scenarioSnapshot from "../data/ai_team_runway_1500.scenario.json";

import type { AgentRunResponse, ToolCallTrace } from "./agent-run";
import type { DeploymentSummary, DemoTransaction } from "./deployment";
import type { Scenario } from "./scenarios";

type FlowSnapshot = {
  readonly contractAddress: string;
  readonly agentId: string;
  readonly intentId: string;
  readonly transactions: Record<string, string>;
  readonly explorerBaseUrl: string;
};

const evidence = evidenceSnapshot;
const phase2Flow = phase2FlowSnapshot as FlowSnapshot;
const phase3Flow = phase3FlowSnapshot as FlowSnapshot;

function createTransactions(
  flow: FlowSnapshot,
  prefix: "phase2" | "phase3"
): DemoTransaction[] {
  return Object.entries(flow.transactions).map(([label, hash]) => ({
    label: `${prefix}.${label}`,
    hash,
    explorerUrl: `${flow.explorerBaseUrl}/tx/${hash}`,
  }));
}

function createToolTraceSummary(toolCalls: readonly ToolCallTrace[]): string {
  const successfulCalls = toolCalls.filter((call) => call.status === "success");
  return `${successfulCalls.length}/${toolCalls.length} Byreal tool calls completed successfully in the recorded Phase 3 run.`;
}

function toPlannerMode(value: string): AgentRunResponse["planner"]["mode"] {
  if (value === "openai" || value === "fallback") {
    return value;
  }
  return "deterministic";
}

function toPolicyMode(value: string): AgentRunResponse["policy_result"]["mode"] {
  if (value === "block" || value === "require_confirmation") {
    return value;
  }
  return "allow";
}

export const DEMO_SCENARIO = scenarioSnapshot as Scenario;

export const DEMO_DEPLOYMENT: DeploymentSummary = {
  contractAddress: phase3Flow.contractAddress,
  explorerUrl: `${phase3Flow.explorerBaseUrl}/address/${phase3Flow.contractAddress}`,
  agentId: phase3Flow.agentId,
  intentId: phase3Flow.intentId,
  transactions: [
    ...createTransactions(phase2Flow, "phase2"),
    ...createTransactions(phase3Flow, "phase3"),
  ],
};

export const DEMO_PHASE3_DECISION_RECORD = {
  txHash: phase3Flow.transactions.recordDecision,
  explorerUrl: `${phase3Flow.explorerBaseUrl}/tx/${phase3Flow.transactions.recordDecision}`,
};

const demoToolCalls = evidence.toolTrace.map((call) => ({
  tool_name: call.tool_name,
  provider: call.provider,
  purpose: call.purpose,
  command: call.command,
  request: call.request,
  response: call.response,
  normalized: call.normalized,
  status: call.status,
  latency_ms: call.latency_ms,
  decision_impact: call.decision_impact,
  error: call.error,
})) as ToolCallTrace[];

export const DEMO_AGENT_RUN: AgentRunResponse = {
  intent_summary:
    "Recorded public demo snapshot for the AI team runway management scenario.",
  planner: {
    mode: toPlannerMode(evidence.planner.mode),
    provider: evidence.planner.provider,
    model: evidence.planner.model,
    prompt_version: evidence.planner.prompt_version,
    fallback_reason: evidence.planner.fallback_reason,
  },
  model_plan: {
    recommended_action: evidence.modelPlan.recommended_action,
    action_amount_usd: evidence.modelPlan.action_amount_usd,
    rationale: evidence.modelPlan.rationale,
    risk_notes: evidence.modelPlan.risk_notes,
    expected_impact: evidence.modelPlan.expected_impact,
    confidence: evidence.modelPlan.confidence,
  },
  budget_analysis: {
    monthly_burn_usd: evidence.budgetAnalysis.monthly_burn_usd,
    total_treasury_usd: evidence.budgetAnalysis.total_treasury_usd,
    current_runway_months: evidence.budgetAnalysis.current_runway_months,
    target_reserve_usd: evidence.budgetAnalysis.target_reserve_usd,
    operating_reserve_usd: evidence.budgetAnalysis.operating_reserve_usd,
    optimizable_usd: evidence.budgetAnalysis.optimizable_usd,
  },
  tool_calls: demoToolCalls,
  tool_trace_summary: createToolTraceSummary(demoToolCalls),
  recommended_action: evidence.decision.recommendedAction,
  action_amount_usd: evidence.decision.actionAmountUsd,
  policy_result: {
    mode: toPolicyMode(evidence.policyResult.mode),
    risk_score: evidence.policyResult.risk_score,
    reasons: evidence.policyResult.reasons,
    blocked_rules: evidence.policyResult.blocked_rules,
  },
  evidence_uri: "local://evidence/phase3_ai_team_runway_1500.json",
  benchmark: {
    predicted_score: evidence.benchmark.predicted_score,
    confidence_score: evidence.benchmark.confidence_score,
    benchmark_type: evidence.benchmark.benchmark_type,
    savings_estimate_bps: evidence.benchmark.savings_estimate_bps,
  },
  evidence_path: "reports/evidence/phase3_ai_team_runway_1500.json",
};
