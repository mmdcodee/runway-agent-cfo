"""Unit tests for PolicyJudge with real tool data."""

from __future__ import annotations

from pathlib import Path

from runway_agent.models import (
    BudgetAnalysis,
    ExecutionMode,
    Scenario,
    ToolCallStatus,
    ToolCallTrace,
)
from runway_agent.policy import PolicyJudge


def _load_scenario(name: str) -> Scenario:
    path = Path("tests") / "scenarios" / name
    return Scenario.model_validate_json(path.read_text(encoding="utf-8"))


def _make_analysis() -> BudgetAnalysis:
    return BudgetAnalysis(
        monthly_burn_usd=1500,
        total_treasury_usd=14400,
        current_runway_months=9.6,
        target_reserve_usd=18000,
        operating_reserve_usd=9000,
        optimizable_usd=5400,
    )


def test_slippage_exceeds_policy_blocks() -> None:
    """Should block when dry-run slippage exceeds policy max."""
    scenario = _load_scenario("ai_team_runway_1500.json")
    analysis = _make_analysis()
    judge = PolicyJudge()

    tool_calls = [
        ToolCallTrace(
            tool_name="byreal.swap.dry_run",
            provider="byreal_cli",
            purpose="dry run",
            command=None,
            request={},
            response={},
            normalized={"expected_slippage_bps": 100, "dry_run_success": True},
            status=ToolCallStatus.SUCCESS,
            latency_ms=500,
            decision_impact="test",
        ),
    ]

    result = judge.judge_with_tools(scenario, analysis, 500.0, tool_calls)
    assert result.mode == ExecutionMode.BLOCK
    assert "slippage_exceeds_policy" in result.blocked_rules


def test_dry_run_failed_blocks() -> None:
    """Should block when dry-run reports failure."""
    scenario = _load_scenario("ai_team_runway_1500.json")
    analysis = _make_analysis()
    judge = PolicyJudge()

    tool_calls = [
        ToolCallTrace(
            tool_name="byreal.swap.dry_run",
            provider="byreal_cli",
            purpose="dry run",
            command=None,
            request={},
            response={},
            normalized={"expected_slippage_bps": 10, "dry_run_success": False},
            status=ToolCallStatus.SUCCESS,
            latency_ms=500,
            decision_impact="test",
        ),
    ]

    result = judge.judge_with_tools(scenario, analysis, 500.0, tool_calls)
    assert "dry_run_failed" in result.blocked_rules


def test_normal_dry_run_allows() -> None:
    """Should allow when dry-run succeeds within policy limits."""
    scenario = _load_scenario("ai_team_runway_1500.json")
    analysis = _make_analysis()
    judge = PolicyJudge()

    tool_calls = [
        ToolCallTrace(
            tool_name="byreal.swap.dry_run",
            provider="byreal_cli",
            purpose="dry run",
            command=None,
            request={},
            response={},
            normalized={"expected_slippage_bps": 18, "dry_run_success": True},
            status=ToolCallStatus.SUCCESS,
            latency_ms=500,
            decision_impact="test",
        ),
    ]

    result = judge.judge_with_tools(scenario, analysis, 500.0, tool_calls)
    assert result.mode in {ExecutionMode.ALLOW, ExecutionMode.REQUIRE_CONFIRMATION}
    assert "dry_run_failed" not in result.blocked_rules


def test_zero_action_is_safe_hold() -> None:
    """A planner hold decision should be allowed as a no-op."""
    scenario = _load_scenario("ai_team_runway_1500.json")
    analysis = _make_analysis()
    judge = PolicyJudge()

    result = judge.judge_with_tools(scenario, analysis, 0.0, [])

    assert result.mode == ExecutionMode.ALLOW
    assert result.risk_score == 5
    assert result.blocked_rules == []


def test_non_allowed_route_asset_blocks() -> None:
    """Should block when pool lookup returns assets outside the policy allowlist."""
    scenario = _load_scenario("hackathon_team_grant_5000.json")
    analysis = _make_analysis()
    judge = PolicyJudge()

    tool_calls = [
        ToolCallTrace(
            tool_name="byreal.pool.lookup",
            provider="byreal_cli",
            purpose="pool lookup",
            command=None,
            request={},
            response={},
            normalized={"candidate_routes": ["USDC/SOL"]},
            status=ToolCallStatus.SUCCESS,
            latency_ms=500,
            decision_impact="test",
        ),
        ToolCallTrace(
            tool_name="byreal.swap.dry_run",
            provider="byreal_cli",
            purpose="dry run",
            command=None,
            request={},
            response={},
            normalized={"expected_slippage_bps": 10, "dry_run_success": True},
            status=ToolCallStatus.SUCCESS,
            latency_ms=500,
            decision_impact="test",
        ),
    ]

    result = judge.judge_with_tools(scenario, analysis, 500.0, tool_calls)
    assert result.mode == ExecutionMode.BLOCK
    assert "asset_not_allowed" in result.blocked_rules


def test_route_assets_avoid_pool_name_false_positive() -> None:
    """Should not block on descriptive pool names when route assets are allowed."""
    scenario = _load_scenario("hackathon_team_grant_5000.json")
    analysis = _make_analysis()
    judge = PolicyJudge()

    tool_calls = [
        ToolCallTrace(
            tool_name="byreal.pool.lookup",
            provider="byreal_cli",
            purpose="pool lookup",
            command=None,
            request={},
            response={},
            normalized={
                "candidate_routes": ["USDC/MNT CLMM stable vault"],
                "route_assets": [["USDC", "MNT"]],
            },
            status=ToolCallStatus.SUCCESS,
            latency_ms=500,
            decision_impact="test",
        ),
        ToolCallTrace(
            tool_name="byreal.swap.dry_run",
            provider="byreal_cli",
            purpose="dry run",
            command=None,
            request={},
            response={},
            normalized={"expected_slippage_bps": 10, "dry_run_success": True},
            status=ToolCallStatus.SUCCESS,
            latency_ms=500,
            decision_impact="test",
        ),
    ]

    result = judge.judge_with_tools(scenario, analysis, 500.0, tool_calls)
    assert "asset_not_allowed" not in result.blocked_rules
