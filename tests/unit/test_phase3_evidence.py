"""Unit tests for Phase 3 evidence builder."""

from __future__ import annotations

from pathlib import Path

from runway_agent.config import AgentConfig, PlannerMode
from runway_agent.evidence import EvidenceBuilder
from runway_agent.models import Scenario
from runway_agent.orchestrator import RunwayAgent


def _load_scenario(name: str) -> Scenario:
    path = Path("tests") / "scenarios" / name
    return Scenario.model_validate_json(path.read_text(encoding="utf-8"))


def test_phase3_evidence_schema_version() -> None:
    """Phase 3 evidence should have phase3 schema version."""
    scenario = _load_scenario("ai_team_runway_1500.json")
    response = RunwayAgent(config=AgentConfig()).run(scenario)
    evidence = EvidenceBuilder().build(scenario, response)
    assert evidence["schemaVersion"] == "phase3.evidence.v1"


def test_phase3_evidence_contains_chain_context() -> None:
    """Phase 3 evidence should include chain context."""
    scenario = _load_scenario("ai_team_runway_1500.json")
    response = RunwayAgent(config=AgentConfig()).run(scenario)
    evidence = EvidenceBuilder().build(scenario, response)
    assert "chainContext" in evidence
    assert evidence["chainContext"]["network"] == "mantle-testnet"


def test_phase3_evidence_contains_tool_provider() -> None:
    """Phase 3 evidence tool traces should include provider field."""
    scenario = _load_scenario("ai_team_runway_1500.json")
    response = RunwayAgent(config=AgentConfig()).run(scenario)
    evidence = EvidenceBuilder().build(scenario, response)
    for trace in evidence["toolTrace"]:
        assert "provider" in trace
        assert "status" in trace


def test_phase3_evidence_contains_planner_without_secrets() -> None:
    """Planner metadata belongs in evidence, but provider secrets must not."""
    scenario = _load_scenario("ai_team_runway_1500.json")
    config = AgentConfig(
        planner_mode=PlannerMode.OPENAI,
        openai_planner_enabled=True,
        openai_api_key="",
    )
    response = RunwayAgent(config=config).run(scenario)
    evidence = EvidenceBuilder().build(scenario, response)
    serialized = str(evidence)

    assert "planner" in evidence
    assert "modelPlan" in evidence
    assert "openai_api_key" not in serialized
    assert "Authorization" not in serialized
    assert "Bearer" not in serialized


def test_phase3_evidence_agent_metadata_uses_runtime_config() -> None:
    """Agent metadata should carry executor mode and runtime version."""
    scenario = _load_scenario("ai_team_runway_1500.json")
    response = RunwayAgent(config=AgentConfig()).run(scenario)
    evidence = EvidenceBuilder().build(
        scenario,
        response,
        executor_mode="byreal_cli",
        agent_version="0.3.1-test",
    )

    assert evidence["agent"]["version"] == "0.3.1-test"
    assert evidence["agent"]["executorMode"] == "byreal_cli"
    assert "executorMode" not in evidence
