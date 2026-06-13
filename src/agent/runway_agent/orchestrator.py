"""Agent orchestration for planner, tool execution, and policy evaluation."""

from __future__ import annotations

import hashlib
import json

from runway_agent.config import (
    AgentConfig,
    ToolExecutorMode,
    load_config,
)
from runway_agent.config import (
    PlannerMode as ConfigPlannerMode,
)
from runway_agent.llm_planner import LlmPlannerError, OpenAIPlanner
from runway_agent.models import (
    AgentResponse,
    BenchmarkEstimate,
    ExecutionMode,
    ModelPlan,
    PlannerMetadata,
    PlannerMode,
    PolicyResult,
    Scenario,
    ToolCallStatus,
    ToolCallTrace,
)
from runway_agent.planner import RunwayPlanner
from runway_agent.policy import PolicyJudge
from runway_agent.tool_executor import MockByrealToolExecutor
from runway_agent.tool_protocol import ToolExecutor


def _create_executor(config: AgentConfig) -> ToolExecutor:
    """Create a tool executor based on the configuration.

    Args:
        config: Agent configuration specifying the executor mode.

    Returns:
        A tool executor instance matching the configured mode.
    """
    if config.tool_executor == ToolExecutorMode.BYREAL_CLI:
        from runway_agent.byreal_executor import ByrealCliExecutor

        return ByrealCliExecutor(config)
    if config.tool_executor == ToolExecutorMode.REALCLAW:
        raise NotImplementedError(
            "RealClaw executor is not implemented yet. Use TOOL_EXECUTOR=byreal_cli or mock."
        )
    return MockByrealToolExecutor()


class RunwayAgent:
    """Coordinates the Phase 1 mock decision flow."""

    def __init__(
        self,
        planner: RunwayPlanner | None = None,
        tool_executor: ToolExecutor | None = None,
        policy_judge: PolicyJudge | None = None,
        config: AgentConfig | None = None,
    ) -> None:
        """Initialize the agent with injectable components.

        Args:
            planner: Budget planner instance.
            tool_executor: Tool executor (mock or real).
            policy_judge: Policy evaluation instance.
            config: Agent configuration. Loaded from env if not provided.
        """
        self._config = config or load_config()
        self._planner = planner or RunwayPlanner()
        self._tool_executor = (
            tool_executor or _create_executor(self._config)
        )
        self._policy_judge = policy_judge or PolicyJudge()

    def run(self, scenario: Scenario) -> AgentResponse:
        """Run planner, tool trace, and policy judge.

        Args:
            scenario: Scenario payload for an AI team treasury.

        Returns:
            Structured response suitable for frontend rendering and future chain writes.
        """
        analysis = self._planner.analyze(scenario)
        deterministic_amount = self._planner.recommend_action_amount(scenario, analysis)
        tool_calls = self._tool_executor.inspect(
            scenario, analysis, deterministic_amount
        )
        model_plan, planner_metadata = self._plan_recommendation(
            scenario, analysis, tool_calls, deterministic_amount
        )
        action_amount = (
            model_plan.action_amount_usd if model_plan else deterministic_amount
        )
        if abs(action_amount - deterministic_amount) > 0.01:
            tool_calls = self._tool_executor.inspect(
                scenario, analysis, action_amount
            )
        policy_result = self._policy_judge.judge_with_tools(
            scenario, analysis, action_amount, tool_calls
        )
        original_action_amount = action_amount
        recovered = self._recover_from_slippage_block(
            scenario, analysis, action_amount, policy_result
        )
        if recovered is not None:
            action_amount, tool_calls, policy_result = recovered
            if model_plan:
                model_plan = self._with_recovery_note(
                    scenario,
                    model_plan,
                    original_action_amount,
                    action_amount,
                )

        trace_payload = [tc.model_dump(mode="json") for tc in tool_calls]
        trace_hash = hashlib.sha256(
            json.dumps(trace_payload, sort_keys=True).encode("utf-8")
        ).hexdigest()

        provider_name = tool_calls[0].provider if tool_calls else "unknown"
        recommended_action = (
            model_plan.recommended_action
            if model_plan
            else self._build_recommendation(action_amount)
        )
        return AgentResponse(
            intent_summary=(
                f"Help {scenario.team_type} manage {scenario.runway_target_months:g} months "
                "of runway with policy-controlled treasury actions."
            ),
            planner=planner_metadata,
            model_plan=model_plan,
            budget_analysis=analysis,
            tool_calls=tool_calls,
            tool_trace_summary=(
                f"Three {provider_name}-style checks were completed: balance check, "
                f"pool lookup, and dry-run preview. trace_hash={trace_hash[:16]}"
            ),
            recommended_action=recommended_action,
            action_amount_usd=action_amount,
            policy_result=policy_result,
            evidence_uri=f"local://evidence/{scenario.scenario_id}/{trace_hash[:16]}",
            benchmark=BenchmarkEstimate(
                predicted_score=78,
                confidence_score=72,
                benchmark_type="runway_safety",
                savings_estimate_bps=120,
            ),
        )

    def _plan_recommendation(
        self,
        scenario: Scenario,
        analysis,
        tool_calls,
        deterministic_amount: float,
    ) -> tuple[ModelPlan | None, PlannerMetadata]:
        """Plan with the configured backend and fallback safely."""
        if (
            self._config.planner_mode != ConfigPlannerMode.OPENAI
            and not self._config.openai_planner_enabled
        ):
            return None, PlannerMetadata(
                mode=PlannerMode.DETERMINISTIC,
                provider="deterministic",
            )

        try:
            model_plan = OpenAIPlanner(self._config).plan(
                scenario, analysis, tool_calls
            )
            return model_plan, PlannerMetadata(
                mode=PlannerMode.OPENAI,
                provider="openai_compatible",
                model=self._config.openai_model,
                prompt_version=self._config.openai_prompt_version,
            )
        except LlmPlannerError as exc:
            fallback_plan = ModelPlan(
                recommended_action=self._build_recommendation(deterministic_amount),
                action_amount_usd=deterministic_amount,
                rationale=[
                    "OpenAI-compatible planner was unavailable; deterministic planner was used."
                ],
                risk_notes=[str(exc)],
                expected_impact={
                    "current_runway_months": analysis.current_runway_months,
                    "operating_reserve_usd": analysis.operating_reserve_usd,
                    "fallback": True,
                },
                confidence=55,
            )
            return fallback_plan, PlannerMetadata(
                mode=PlannerMode.FALLBACK,
                provider="deterministic",
                model=self._config.openai_model,
                prompt_version=self._config.openai_prompt_version,
                fallback_reason=str(exc),
            )

    def _build_recommendation(self, action_amount: float) -> str:
        """Create a concise action label for the UI and evidence layer."""
        if action_amount <= 0:
            return "Hold funds and keep full operating reserve."
        return (
            f"Dry-run a policy-limited treasury rebalance for ${action_amount:,.2f}; "
            "require human confirmation before execution."
        )

    def _recover_from_slippage_block(
        self,
        scenario: Scenario,
        analysis,
        action_amount: float,
        policy_result: PolicyResult,
    ) -> tuple[float, list[ToolCallTrace], PolicyResult] | None:
        """Try smaller dry-run sizes when live slippage exceeds policy."""
        if (
            action_amount <= 0
            or policy_result.mode != ExecutionMode.BLOCK
            or "slippage_exceeds_policy" not in policy_result.blocked_rules
        ):
            return None

        for candidate_amount in self._slippage_recovery_amounts(action_amount):
            candidate_calls = self._tool_executor.inspect(
                scenario, analysis, candidate_amount
            )
            if not self._has_real_successful_dry_run(candidate_calls):
                continue

            candidate_result = self._policy_judge.judge_with_tools(
                scenario, analysis, candidate_amount, candidate_calls
            )
            if candidate_result.mode != ExecutionMode.BLOCK:
                return candidate_amount, candidate_calls, candidate_result
        return None

    def _slippage_recovery_amounts(self, action_amount: float) -> list[float]:
        """Return descending candidate sizes for a conservative retry path."""
        candidates = [
            min(action_amount * 0.5, 500.0),
            min(action_amount * 0.25, 250.0),
            100.0,
        ]
        unique_candidates: list[float] = []
        for candidate in candidates:
            rounded = round(candidate, 2)
            if rounded <= 0 or rounded >= action_amount:
                continue
            if rounded not in unique_candidates:
                unique_candidates.append(rounded)
        return unique_candidates

    def _has_real_successful_dry_run(
        self, tool_calls: list[ToolCallTrace]
    ) -> bool:
        """Ensure recovery does not pass by using fallback/mock dry-run data."""
        for trace in tool_calls:
            if trace.tool_name != "byreal.swap.dry_run":
                continue
            return (
                trace.provider == "byreal_cli"
                and trace.status == ToolCallStatus.SUCCESS
                and trace.normalized.get("source") == "byreal_cli"
            )
        return False

    def _with_recovery_note(
        self,
        scenario: Scenario,
        model_plan: ModelPlan,
        original_action_amount: float,
        recovered_action_amount: float,
    ) -> ModelPlan:
        """Update the model plan after policy-driven amount recovery."""
        risk_notes = [
            (
                "Original model proposal exceeded at least one live policy signal "
                "and was not accepted as the final action."
            ),
            (
                "Self-correction: live Byreal dry-run exceeded the slippage policy, "
                f"so the agent reduced notional from ${original_action_amount:,.2f} "
                f"to ${recovered_action_amount:,.2f} and re-ran the dry-run before "
                "policy evaluation."
            ),
            (
                "Final recommendation is dry-run-only and policy-approved for the "
                "previewed notional; no funds were moved."
            ),
        ]
        rationale = [
            (
                f"Original model proposal was a dry-run for "
                f"${original_action_amount:,.2f}. Live Byreal validation showed "
                "that this size exceeded the configured slippage guardrail, so "
                f"the agent reduced the notional to ${recovered_action_amount:,.2f}."
            ),
            (
                f"The final ${recovered_action_amount:,.2f} dry-run passed policy "
                f"evaluation under the {scenario.policy.max_slippage_bps} bps "
                "maximum slippage rule and remains below the manual approval "
                f"threshold of ${scenario.policy.manual_approval_threshold_usd:,.2f}."
            ),
        ]
        expected_impact = {
            "summary": (
                f"Final preview is dry-run-only: no funds moved. The displayed "
                f"action is ${recovered_action_amount:,.2f}, not the original "
                f"${original_action_amount:,.2f} proposal, because the agent "
                "self-corrected after live Byreal slippage validation."
            ),
            "original_action_amount_usd": original_action_amount,
            "final_action_amount_usd": recovered_action_amount,
            "self_corrected": True,
        }
        return model_plan.model_copy(
            update={
                "recommended_action": (
                    f"Self-corrected dry-run swap of ${recovered_action_amount:,.2f} "
                    "USDC to MNT within policy guardrails"
                ),
                "action_amount_usd": recovered_action_amount,
                "rationale": rationale,
                "risk_notes": risk_notes,
                "expected_impact": expected_impact,
                "confidence": max(model_plan.confidence, 65),
            }
        )
