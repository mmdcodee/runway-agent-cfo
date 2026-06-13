import type { Scenario } from "./scenarios";

export type ToolCallStatus = "success" | "failed" | "fallback" | "blocked";

export type ToolCallTrace = {
  tool_name: string;
  provider: string;
  purpose: string;
  command: string[] | null;
  request: Record<string, unknown>;
  response: Record<string, unknown>;
  normalized: Record<string, unknown>;
  status: ToolCallStatus;
  latency_ms: number;
  decision_impact: string;
  error: string | null;
};

export type PolicyResult = {
  mode: "allow" | "block" | "require_confirmation";
  risk_score: number;
  reasons: string[];
  blocked_rules: string[];
};

export type AgentRunResponse = {
  intent_summary: string;
  planner: {
    mode: "deterministic" | "openai" | "fallback";
    provider: string;
    model: string | null;
    prompt_version: string | null;
    fallback_reason: string | null;
  };
  model_plan: {
    recommended_action: string;
    action_amount_usd: number;
    rationale: string[];
    risk_notes: string[];
    expected_impact: Record<string, unknown>;
    confidence: number;
  } | null;
  budget_analysis: {
    monthly_burn_usd: number;
    total_treasury_usd: number;
    current_runway_months: number;
    target_reserve_usd: number;
    operating_reserve_usd: number;
    optimizable_usd: number;
  };
  tool_calls: ToolCallTrace[];
  tool_trace_summary: string;
  recommended_action: string;
  action_amount_usd: number;
  policy_result: PolicyResult;
  evidence_uri: string;
  benchmark: {
    predicted_score: number;
    confidence_score: number;
    benchmark_type: string;
    savings_estimate_bps: number;
  };
  evidence_path?: string;
  evidence_sha256?: string;
};

export async function runAgent(
  scenarioId: string,
  executor: "mock" | "byreal_cli" = "mock",
  scenario?: Scenario,
  planner: "deterministic" | "openai" = "deterministic"
): Promise<AgentRunResponse | null> {
  try {
    const res = await fetch("/api/agent/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenarioId, executor, scenario, planner }),
    });
    if (!res.ok) return null;
    return (await res.json()) as AgentRunResponse;
  } catch {
    return null;
  }
}
