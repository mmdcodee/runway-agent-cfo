"""Unit tests for model planner response normalization."""

from __future__ import annotations

import json

from runway_agent.config import AgentConfig
from runway_agent.llm_planner import OpenAIPlanner


def test_llm_planner_accepts_wrapped_alias_payload() -> None:
    """OpenAI-compatible providers may return wrapped JSON with alias keys."""
    planner = OpenAIPlanner(AgentConfig())
    content = json.dumps(
        {
            "plan": {
                "recommendation": "Dry-run a treasury rebalance.",
                "amount_usd": "$840",
                "reasoning": "Runway is below target.",
                "risks": "Byreal trace is fallback.",
                "impact": "Adds optional yield while preserving reserves.",
                "confidence_score": "72",
            }
        }
    )

    plan = planner._validate_plan(content)

    assert plan.recommended_action == "Dry-run a treasury rebalance."
    assert plan.action_amount_usd == 840
    assert plan.rationale == ["Runway is below target."]
    assert plan.risk_notes == ["Byreal trace is fallback."]
    assert plan.expected_impact == {
        "summary": "Adds optional yield while preserving reserves."
    }
    assert plan.confidence == 72


def test_llm_planner_accepts_fenced_json() -> None:
    """Some models wrap JSON in markdown fences despite JSON-only instructions."""
    planner = OpenAIPlanner(AgentConfig())
    content = """```json
{
  "recommended_action": "Hold funds.",
  "action_amount_usd": 0,
  "rationale": ["Reserve is too low."],
  "risk_notes": [],
  "expected_impact": {},
  "confidence": 80
}
```"""

    plan = planner._validate_plan(content)

    assert plan.recommended_action == "Hold funds."
    assert plan.confidence == 80


def test_llm_planner_treats_fractional_confidence_as_percent() -> None:
    """Some models return confidence as 0.72 instead of 72."""
    planner = OpenAIPlanner(AgentConfig())
    content = json.dumps(
        {
            "recommended_action": "Dry-run a treasury rebalance.",
            "action_amount_usd": 840,
            "rationale": [],
            "risk_notes": [],
            "expected_impact": {},
            "confidence": 0.72,
        }
    )

    plan = planner._validate_plan(content)

    assert plan.confidence == 72
