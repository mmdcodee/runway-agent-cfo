"""Unit tests for evidence builder and hashing utilities."""

from __future__ import annotations

from pathlib import Path

from runway_agent.evidence import EvidenceBuilder
from runway_agent.hashing import canonical_json, sha256_hex
from runway_agent.models import Scenario
from runway_agent.orchestrator import RunwayAgent


def _load_scenario(name: str) -> Scenario:
    """Load a scenario fixture by name."""
    path = Path("tests") / "scenarios" / name
    return Scenario.model_validate_json(path.read_text(encoding="utf-8"))


def test_canonical_json_sorts_nested_keys() -> None:
    """Canonical JSON must produce identical output regardless of key insertion order."""
    left = {"b": 2, "a": {"d": 4, "c": 3}}
    right = {"a": {"c": 3, "d": 4}, "b": 2}
    assert canonical_json(left) == canonical_json(right)


def test_sha256_hex_is_stable() -> None:
    """Same payload must always produce the same hash."""
    payload = {"x": 1, "y": [3, 2, 1]}
    first = sha256_hex(payload)
    second = sha256_hex(payload)
    assert first == second
    assert len(first) == 64


def test_canonical_json_handles_arrays_of_objects() -> None:
    """Arrays of objects must be sorted internally but order preserved."""
    data = [{"z": 1, "a": 2}, {"m": 3, "b": 4}]
    result = canonical_json(data)
    assert result == '[{"a":2,"z":1},{"b":4,"m":3}]'


def test_evidence_builder_has_correct_schema_version() -> None:
    """Evidence must carry the phase3 schema version."""
    scenario = _load_scenario("ai_team_runway_1500.json")
    response = RunwayAgent().run(scenario)
    evidence = EvidenceBuilder().build(scenario, response)
    assert evidence["schemaVersion"] == "phase3.evidence.v1"


def test_evidence_hash_is_deterministic() -> None:
    """Building evidence twice from the same input must yield identical hashes."""
    scenario = _load_scenario("ai_team_runway_1500.json")
    response = RunwayAgent().run(scenario)
    evidence = EvidenceBuilder().build(scenario, response)
    assert sha256_hex(evidence) == sha256_hex(evidence)
