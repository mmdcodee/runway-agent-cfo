"""Typed data models for the Runway Agent CFO mock flow."""

from __future__ import annotations

from enum import StrEnum

from pydantic import BaseModel, Field


class ExecutionMode(StrEnum):
    """Allowed execution outcomes after policy evaluation."""

    ALLOW = "allow"
    BLOCK = "block"
    REQUIRE_CONFIRMATION = "require_confirmation"


class PlannerMode(StrEnum):
    """Planner mode used for an agent run."""

    DETERMINISTIC = "deterministic"
    OPENAI = "openai"
    FALLBACK = "fallback"


class ExpenseItem(BaseModel):
    """Recurring operational expense for the team."""

    name: str
    monthly_usd: float = Field(ge=0)


class TreasuryAsset(BaseModel):
    """Treasury asset snapshot used for runway analysis."""

    symbol: str
    amount: float = Field(ge=0)
    usd_value: float = Field(ge=0)
    category: str


class RiskPolicy(BaseModel):
    """User-defined policy boundaries for agent recommendations."""

    max_single_action_usd: float = Field(gt=0)
    manual_approval_threshold_usd: float = Field(gt=0)
    min_operating_reserve_months: float = Field(gt=0)
    max_slippage_bps: int = Field(ge=0, le=10_000)
    allowed_assets: list[str] = Field(default_factory=list)


class Scenario(BaseModel):
    """Repeatable demo scenario for agent planning."""

    scenario_id: str
    name: str
    team_type: str
    runway_target_months: float = Field(gt=0)
    monthly_expenses: list[ExpenseItem]
    treasury: list[TreasuryAsset]
    policy: RiskPolicy


class BudgetAnalysis(BaseModel):
    """Computed runway and treasury metrics."""

    monthly_burn_usd: float
    total_treasury_usd: float
    current_runway_months: float
    target_reserve_usd: float
    operating_reserve_usd: float
    optimizable_usd: float


class ToolCallStatus(StrEnum):
    """Status of a tool call execution."""

    SUCCESS = "success"
    FAILED = "failed"
    FALLBACK = "fallback"
    BLOCKED = "blocked"


class ToolCallTrace(BaseModel):
    """Visible trace for one Byreal or RealClaw-style tool call."""

    tool_name: str
    purpose: str
    request: dict[str, object]
    response: dict[str, object]
    decision_impact: str
    # Phase 3 extensions
    provider: str = "mock"
    command: list[str] | None = None
    normalized: dict[str, object] = Field(default_factory=dict)
    status: ToolCallStatus = ToolCallStatus.SUCCESS
    latency_ms: int = 0
    raw_output_path: str | None = None
    error: str | None = None


class PolicyResult(BaseModel):
    """Risk policy evaluation result."""

    mode: ExecutionMode
    risk_score: int = Field(ge=0, le=100)
    reasons: list[str]
    blocked_rules: list[str]


class BenchmarkEstimate(BaseModel):
    """Phase 1 benchmark estimate to be written on-chain later."""

    predicted_score: int = Field(ge=0, le=100)
    confidence_score: int = Field(ge=0, le=100)
    benchmark_type: str
    savings_estimate_bps: int = Field(ge=0)


class ModelPlan(BaseModel):
    """Structured recommendation produced by a model planner."""

    recommended_action: str
    action_amount_usd: float = Field(ge=0)
    rationale: list[str] = Field(default_factory=list)
    risk_notes: list[str] = Field(default_factory=list)
    expected_impact: dict[str, object] = Field(default_factory=dict)
    confidence: int = Field(ge=0, le=100)


class PlannerMetadata(BaseModel):
    """Metadata describing how the recommendation was planned."""

    mode: PlannerMode
    provider: str
    model: str | None = None
    prompt_version: str | None = None
    fallback_reason: str | None = None


class AgentResponse(BaseModel):
    """Complete structured output from the Phase 1 agent."""

    intent_summary: str
    planner: PlannerMetadata
    model_plan: ModelPlan | None = None
    budget_analysis: BudgetAnalysis
    tool_calls: list[ToolCallTrace]
    tool_trace_summary: str
    recommended_action: str
    action_amount_usd: float
    policy_result: PolicyResult
    evidence_uri: str
    benchmark: BenchmarkEstimate
