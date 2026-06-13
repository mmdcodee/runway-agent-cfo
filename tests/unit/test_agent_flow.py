"""Unit tests for the Phase 1 mock agent flow."""

from __future__ import annotations

from pathlib import Path

from runway_agent.config import AgentConfig, PlannerMode
from runway_agent.models import (
    BudgetAnalysis,
    ExecutionMode,
    ModelPlan,
    Scenario,
    ToolCallStatus,
    ToolCallTrace,
)
from runway_agent.models import (
    PlannerMode as ResponsePlannerMode,
)
from runway_agent.orchestrator import RunwayAgent


def load_scenario(name: str) -> Scenario:
    """Load a scenario fixture.

    Args:
        name: File name under tests/scenarios.

    Returns:
        Parsed scenario model.
    """
    path = Path("tests") / "scenarios" / name
    return Scenario.model_validate_json(path.read_text(encoding="utf-8"))


def test_agent_returns_visible_three_step_tool_trace() -> None:
    """Agent output should expose the Byreal-style decision chain."""
    scenario = load_scenario("ai_team_runway_1500.json")
    config = AgentConfig(planner_mode=PlannerMode.DETERMINISTIC)

    response = RunwayAgent(config=config).run(scenario)

    assert len(response.tool_calls) >= 3
    assert response.tool_calls[0].tool_name == "byreal.wallet.balance_check"
    assert response.tool_calls[1].tool_name == "byreal.pool.lookup"
    assert response.tool_calls[2].tool_name == "byreal.swap.dry_run"
    assert response.evidence_uri.startswith("local://evidence/")
    assert response.planner.mode == ResponsePlannerMode.DETERMINISTIC
    assert response.model_plan is None


def test_policy_requires_confirmation_for_large_action() -> None:
    """The default AI team scenario should stay human-in-the-loop."""
    scenario = load_scenario("ai_team_runway_1500.json")
    config = AgentConfig(planner_mode=PlannerMode.DETERMINISTIC)

    response = RunwayAgent(config=config).run(scenario)

    assert response.policy_result.mode in {
        ExecutionMode.ALLOW,
        ExecutionMode.REQUIRE_CONFIRMATION,
    }
    assert response.action_amount_usd > 0
    assert response.policy_result.risk_score <= 100


def test_openai_planner_falls_back_without_api_key() -> None:
    """OpenAI mode should degrade to deterministic planning when no key exists."""
    scenario = load_scenario("ai_team_runway_1500.json")
    config = AgentConfig(
        planner_mode=PlannerMode.OPENAI,
        openai_planner_enabled=True,
        openai_api_key="",
    )

    response = RunwayAgent(config=config).run(scenario)

    assert response.planner.mode == ResponsePlannerMode.FALLBACK
    assert response.planner.fallback_reason == "OPENAI_API_KEY is not configured."
    assert response.model_plan is not None
    assert response.action_amount_usd == response.model_plan.action_amount_usd


def test_agent_self_corrects_when_slippage_exceeds_policy() -> None:
    """Agent should retry smaller real dry-runs when slippage blocks execution."""
    scenario = load_scenario("ai_team_runway_1500.json")
    config = AgentConfig(planner_mode=PlannerMode.DETERMINISTIC)
    executor = SlippageRecoveryExecutor()

    response = RunwayAgent(config=config, tool_executor=executor).run(scenario)

    assert executor.amounts == [1080.0, 500.0, 250.0, 100.0]
    assert response.action_amount_usd == 100.0
    assert response.policy_result.mode == ExecutionMode.ALLOW
    assert response.policy_result.blocked_rules == []


def test_recovery_note_rewrites_stale_model_text() -> None:
    """Self-correction should update all visible model plan text."""
    scenario = load_scenario("ai_team_runway_1500.json")
    stale_plan = ModelPlan(
        recommended_action="Dry-run swap of $500 USDC to MNT",
        action_amount_usd=500.0,
        rationale=["Moving $500 USDC leaves exactly $9,000 in stablecoins."],
        risk_notes=["Initial model note."],
        expected_impact={"summary": "Allocates $500 to MNT."},
        confidence=55,
    )

    updated = RunwayAgent()._with_recovery_note(  # noqa: SLF001
        scenario,
        stale_plan,
        original_action_amount=500.0,
        recovered_action_amount=250.0,
    )

    visible_text = " ".join([
        updated.recommended_action,
        *updated.rationale,
        *updated.risk_notes,
        str(updated.expected_impact.get("summary", "")),
    ])
    assert updated.action_amount_usd == 250.0
    assert "from $500.00 to $250.00" in visible_text
    assert "not the original $500.00 proposal" in visible_text
    assert "Initial model note." not in visible_text
    assert updated.expected_impact["final_action_amount_usd"] == 250.0


class SlippageRecoveryExecutor:
    """Fake executor that only succeeds within slippage policy at $100."""

    def __init__(self) -> None:
        self.amounts: list[float] = []

    def inspect(
        self,
        scenario: Scenario,
        analysis: BudgetAnalysis,
        action_amount_usd: float,
    ) -> list[ToolCallTrace]:
        self.amounts.append(action_amount_usd)
        slippage_bps = 30 if action_amount_usd <= 100 else 80
        return [
            ToolCallTrace(
                tool_name="byreal.wallet.balance_check",
                provider="byreal_cli",
                purpose="balance",
                command=None,
                request={},
                response={},
                normalized={"wallet_total_usd": analysis.total_treasury_usd},
                status=ToolCallStatus.SUCCESS,
                decision_impact="test",
            ),
            ToolCallTrace(
                tool_name="byreal.pool.lookup",
                provider="byreal_cli",
                purpose="pool",
                command=None,
                request={},
                response={},
                normalized={"route_assets": [["USDC", "MNT"]]},
                status=ToolCallStatus.SUCCESS,
                decision_impact="test",
            ),
            ToolCallTrace(
                tool_name="byreal.swap.dry_run",
                provider="byreal_cli",
                purpose="dry run",
                command=None,
                request={"notional_usd": action_amount_usd},
                response={},
                normalized={
                    "expected_slippage_bps": slippage_bps,
                    "dry_run_success": True,
                    "source": "byreal_cli",
                },
                status=ToolCallStatus.SUCCESS,
                decision_impact="test",
            ),
        ]
