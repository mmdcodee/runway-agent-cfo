"""Unit tests for the Byreal CLI executor."""

from __future__ import annotations

from pathlib import Path

from runway_agent.byreal_executor import ByrealCliExecutor
from runway_agent.config import AgentConfig, ToolExecutorMode
from runway_agent.models import BudgetAnalysis, Scenario, ToolCallStatus


def _load_scenario(name: str) -> Scenario:
    """Load a scenario fixture by name."""
    path = Path("tests") / "scenarios" / name
    return Scenario.model_validate_json(path.read_text(encoding="utf-8"))


def _make_config() -> AgentConfig:
    """Create a test config with fallback enabled."""
    return AgentConfig(
        tool_executor=ToolExecutorMode.BYREAL_CLI,
        byreal_cli_path="byreal-cli",
        byreal_timeout_seconds=5,
        byreal_enable_execution=False,
        byreal_allow_fallback=True,
        byreal_raw_output_dir="",
    )


def test_fallback_on_cli_not_found() -> None:
    """Should fall back to mock when byreal-cli is not installed."""
    config = _make_config()
    executor = ByrealCliExecutor(config)
    scenario = _load_scenario("ai_team_runway_1500.json")
    analysis = BudgetAnalysis(
        monthly_burn_usd=1500,
        total_treasury_usd=14400,
        current_runway_months=9.6,
        target_reserve_usd=18000,
        operating_reserve_usd=9000,
        optimizable_usd=5400,
    )
    traces = executor.inspect(scenario, analysis, 1080.0)
    assert len(traces) == 3
    for trace in traces:
        assert trace.status == ToolCallStatus.FALLBACK
        assert trace.provider == "mock"


def test_fallback_returns_correct_tool_names() -> None:
    """Fallback traces should match the expected 3-step tool chain."""
    config = _make_config()
    executor = ByrealCliExecutor(config)
    scenario = _load_scenario("ai_team_runway_1500.json")
    analysis = BudgetAnalysis(
        monthly_burn_usd=1500,
        total_treasury_usd=14400,
        current_runway_months=9.6,
        target_reserve_usd=18000,
        operating_reserve_usd=9000,
        optimizable_usd=5400,
    )
    traces = executor.inspect(scenario, analysis, 1080.0)
    tool_names = [t.tool_name for t in traces]
    assert "byreal.wallet.balance_check" in tool_names
    assert "byreal.pool.lookup" in tool_names
    assert "byreal.swap.dry_run" in tool_names


def test_error_trace_when_fallback_disabled() -> None:
    """Should return error traces when fallback is disabled."""
    config = AgentConfig(
        tool_executor=ToolExecutorMode.BYREAL_CLI,
        byreal_allow_fallback=False,
        byreal_raw_output_dir="",
    )
    executor = ByrealCliExecutor(config)
    scenario = _load_scenario("ai_team_runway_1500.json")
    analysis = BudgetAnalysis(
        monthly_burn_usd=1500,
        total_treasury_usd=14400,
        current_runway_months=9.6,
        target_reserve_usd=18000,
        operating_reserve_usd=9000,
        optimizable_usd=5400,
    )
    traces = executor.inspect(scenario, analysis, 1080.0)
    for trace in traces:
        assert trace.status == ToolCallStatus.FAILED
        assert trace.error is not None


def test_missing_mint_mapping_falls_back_for_swap() -> None:
    """Swap dry-run should not call the CLI with token symbols as mint addresses."""
    config = _make_config()
    executor = ByrealCliExecutor(config)
    scenario = _load_scenario("ai_team_runway_1500.json")

    trace = executor._swap_dry_run(scenario, 500.0)  # noqa: SLF001

    assert trace.tool_name == "byreal.swap.dry_run"
    assert trace.status == ToolCallStatus.FALLBACK
    assert trace.provider == "mock"
    assert trace.error is not None
    assert "Missing mint mapping" in trace.error


def test_zero_amount_swap_returns_no_action_trace() -> None:
    """A hold recommendation should not call Byreal's swap router with amount 0."""
    config = _make_config()
    executor = ByrealCliExecutor(config)
    scenario = _load_scenario("ai_team_runway_1500.json")

    trace = executor._swap_dry_run(scenario, 0.0)  # noqa: SLF001

    assert trace.tool_name == "byreal.swap.dry_run"
    assert trace.status == ToolCallStatus.SUCCESS
    assert trace.provider == "byreal_cli"
    assert trace.command is None
    assert trace.request["mode"] == "no_action"
    assert trace.normalized["expected_slippage_bps"] == 0
    assert trace.normalized["dry_run_success"] is True


def test_normalize_swap_treats_string_false_as_failure() -> None:
    """String false from CLI JSON should be treated as an unsafe dry-run failure."""
    config = _make_config()
    config.byreal_token_mints = {"USDC": "usdc-mint", "MNT": "mnt-mint"}
    executor = ByrealCliExecutor(config)
    scenario = _load_scenario("ai_team_runway_1500.json")

    normalized = executor._normalize_swap(  # noqa: SLF001
        {"dry_run_success": "false", "slippageBps": 12},
        scenario,
    )

    assert normalized["dry_run_success"] is False
    assert normalized["expected_slippage_bps"] == 12
