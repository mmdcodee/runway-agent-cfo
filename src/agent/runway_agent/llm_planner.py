"""OpenAI-compatible model planner for Runway Agent CFO."""

from __future__ import annotations

import json
import re
from typing import Any

import httpx
from pydantic import ValidationError

from runway_agent.config import AgentConfig, OpenAIApiMode
from runway_agent.models import BudgetAnalysis, ModelPlan, Scenario, ToolCallTrace


class LlmPlannerError(Exception):
    """Raised when model planning cannot produce a valid plan."""


class OpenAIPlanner:
    """Generates a structured treasury recommendation with a model."""

    def __init__(self, config: AgentConfig) -> None:
        """Initialize planner with runtime config."""
        self._config = config

    def plan(
        self,
        scenario: Scenario,
        analysis: BudgetAnalysis,
        tool_calls: list[ToolCallTrace],
    ) -> ModelPlan:
        """Generate a model-backed plan.

        Args:
            scenario: User treasury scenario.
            analysis: Computed budget analysis.
            tool_calls: Byreal / RealClaw-style tool traces.

        Returns:
            Validated model plan.

        Raises:
            LlmPlannerError: If the model is unavailable or returns invalid JSON.
        """
        if not self._config.openai_api_key:
            raise LlmPlannerError("OPENAI_API_KEY is not configured.")

        context = self._build_context(scenario, analysis, tool_calls)
        headers = {
            "Authorization": f"Bearer {self._config.openai_api_key}",
            "Content-Type": "application/json",
        }

        if self._config.openai_api_mode == OpenAIApiMode.CHAT_COMPLETIONS:
            return self._plan_with_chat_completions(headers, context)
        return self._plan_with_responses(headers, context)

    def _plan_with_responses(
        self,
        headers: dict[str, str],
        context: dict[str, Any],
    ) -> ModelPlan:
        """Call the Responses API and validate the returned JSON plan."""
        payload = self._build_responses_payload(context)
        try:
            response = httpx.post(
                f"{self._config.openai_api_base_url}/responses",
                headers=headers,
                json=payload,
                timeout=self._config.openai_planner_timeout_seconds,
            )
            response.raise_for_status()
        except httpx.HTTPError as exc:
            raise LlmPlannerError(f"Model request failed: {exc}") from exc

        content = self._extract_text(response.json())
        return self._validate_plan(content)

    def _plan_with_chat_completions(
        self,
        headers: dict[str, str],
        context: dict[str, Any],
    ) -> ModelPlan:
        """Call an OpenAI-compatible Chat Completions API."""
        payload = self._build_chat_payload(context)
        try:
            response = httpx.post(
                f"{self._config.openai_api_base_url}/chat/completions",
                headers=headers,
                json=payload,
                timeout=self._config.openai_planner_timeout_seconds,
            )
            response.raise_for_status()
        except httpx.HTTPError as exc:
            raise LlmPlannerError(f"Model request failed: {exc}") from exc

        choices = response.json().get("choices", [])
        if not choices:
            raise LlmPlannerError("Model response did not contain choices.")
        message = choices[0].get("message", {})
        content = message.get("content")
        if not isinstance(content, str):
            raise LlmPlannerError("Model response did not contain message content.")

        return self._validate_plan(content)

    def _validate_plan(self, content: str) -> ModelPlan:
        """Parse and validate model JSON into a ModelPlan."""
        try:
            raw_plan = json.loads(self._extract_json_text(content))
        except json.JSONDecodeError as exc:
            raise LlmPlannerError("Model response was not valid JSON.") from exc

        if isinstance(raw_plan, dict):
            raw_plan = self._normalize_plan_payload(raw_plan)

        try:
            return ModelPlan.model_validate(raw_plan)
        except ValidationError as exc:
            first_error = exc.errors()[0] if exc.errors() else {}
            location = ".".join(str(item) for item in first_error.get("loc", []))
            message = first_error.get("msg", "schema validation failed")
            detail = f" at {location}" if location else ""
            raise LlmPlannerError(
                f"Model response did not match ModelPlan schema{detail}: {message}."
            ) from exc

    def _extract_json_text(self, content: str) -> str:
        """Extract a JSON object from plain text or fenced model output."""
        text = content.strip()
        fence_match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
        if fence_match:
            return fence_match.group(1)
        if text.startswith("{") and text.endswith("}"):
            return text
        start = text.find("{")
        end = text.rfind("}")
        if start >= 0 and end > start:
            return text[start : end + 1]
        return text

    def _normalize_plan_payload(self, payload: dict[str, Any]) -> dict[str, Any]:
        """Normalize common OpenAI-compatible provider JSON variants."""
        for wrapper_key in ("model_plan", "plan", "recommendation", "result"):
            wrapped = payload.get(wrapper_key)
            if isinstance(wrapped, dict):
                payload = wrapped
                break

        alias_map = {
            "recommended_action": (
                "recommended_action",
                "action",
                "recommendation",
                "recommendedAction",
            ),
            "action_amount_usd": (
                "action_amount_usd",
                "amount_usd",
                "amount",
                "actionAmountUsd",
                "notional_usd",
            ),
            "rationale": ("rationale", "reasoning", "reasons", "why"),
            "risk_notes": ("risk_notes", "risks", "riskNotes", "warnings"),
            "expected_impact": (
                "expected_impact",
                "impact",
                "expectedImpact",
            ),
            "confidence": ("confidence", "confidence_score", "confidenceScore"),
        }
        normalized: dict[str, Any] = {}
        for target_key, aliases in alias_map.items():
            for alias in aliases:
                if alias in payload:
                    normalized[target_key] = payload[alias]
                    break

        normalized.setdefault("recommended_action", "Hold funds and preserve operating reserve.")
        normalized.setdefault("action_amount_usd", 0)
        normalized.setdefault("rationale", [])
        normalized.setdefault("risk_notes", [])
        normalized.setdefault("expected_impact", {})
        normalized.setdefault("confidence", 50)

        normalized["action_amount_usd"] = self._coerce_float(
            normalized["action_amount_usd"]
        )
        confidence = self._coerce_float(normalized["confidence"])
        if 0 < confidence <= 1:
            confidence *= 100
        normalized["confidence"] = int(max(0, min(100, confidence)))
        normalized["rationale"] = self._coerce_string_list(normalized["rationale"])
        normalized["risk_notes"] = self._coerce_string_list(normalized["risk_notes"])
        if not isinstance(normalized["expected_impact"], dict):
            normalized["expected_impact"] = {"summary": str(normalized["expected_impact"])}

        return normalized

    def _coerce_float(self, value: Any) -> float:
        """Coerce model numeric values into floats."""
        if isinstance(value, int | float):
            return float(value)
        if isinstance(value, str):
            cleaned = value.replace("$", "").replace(",", "").replace("%", "").strip()
            try:
                return float(cleaned)
            except ValueError:
                return 0.0
        return 0.0

    def _coerce_string_list(self, value: Any) -> list[str]:
        """Coerce model list-ish fields into lists of strings."""
        if isinstance(value, list):
            return [str(item) for item in value if str(item).strip()]
        if value is None:
            return []
        return [str(value)]

    def _build_context(
        self,
        scenario: Scenario,
        analysis: BudgetAnalysis,
        tool_calls: list[ToolCallTrace],
    ) -> dict[str, Any]:
        """Build the treasury context sent to the model."""
        return {
            "scenario": scenario.model_dump(mode="json"),
            "budget_analysis": analysis.model_dump(mode="json"),
            "tool_trace": [call.model_dump(mode="json") for call in tool_calls],
            "policy_constraints": scenario.policy.model_dump(mode="json"),
        }

    def _instructions(self) -> str:
        """Return stable model instructions for both API modes."""
        return (
            "You are the planner for Runway Agent CFO, an AI treasury agent for "
            "AI builders and small teams. Use the scenario, budget analysis, "
            "Byreal/RealClaw tool traces, and policy constraints to recommend a "
            "dry-run-only treasury action. Never request private keys. Never claim "
            "funds were moved. Do not bypass policy limits. If tool traces are "
            "fallback/mock, say so in risk_notes. Return JSON only with keys: "
            "recommended_action, action_amount_usd, rationale, risk_notes, "
            "expected_impact, confidence."
        )

    def _plan_schema(self) -> dict[str, Any]:
        """JSON schema for structured planning output."""
        return {
            "type": "object",
            "additionalProperties": False,
            "properties": {
                "recommended_action": {"type": "string"},
                "action_amount_usd": {"type": "number", "minimum": 0},
                "rationale": {"type": "array", "items": {"type": "string"}},
                "risk_notes": {"type": "array", "items": {"type": "string"}},
                "expected_impact": {
                    "type": "object",
                    "additionalProperties": True,
                },
                "confidence": {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 100,
                },
            },
            "required": [
                "recommended_action",
                "action_amount_usd",
                "rationale",
                "risk_notes",
                "expected_impact",
                "confidence",
            ],
        }

    def _build_responses_payload(self, context: dict[str, Any]) -> dict[str, Any]:
        """Build a Responses API payload."""
        instructions = (
            self._instructions()
        )

        return {
            "model": self._config.openai_model,
            "input": [
                {
                    "role": "system",
                    "content": instructions,
                },
                {
                    "role": "user",
                    "content": json.dumps(context, ensure_ascii=False),
                },
            ],
            "text": {
                "format": {
                    "type": "json_schema",
                    "name": "runway_model_plan",
                    "schema": self._plan_schema(),
                    "strict": True,
                }
            },
        }

    def _build_chat_payload(self, context: dict[str, Any]) -> dict[str, Any]:
        """Build a Chat Completions payload for compatible providers."""
        return {
            "model": self._config.openai_model,
            "messages": [
                {
                    "role": "system",
                    "content": self._instructions(),
                },
                {
                    "role": "user",
                    "content": json.dumps(context, ensure_ascii=False),
                },
            ],
            "response_format": {"type": "json_object"},
        }

    def _extract_text(self, payload: dict[str, Any]) -> str:
        """Extract assistant text from a Responses API payload."""
        if isinstance(payload.get("output_text"), str):
            return str(payload["output_text"])

        output = payload.get("output", [])
        if isinstance(output, list):
            for item in output:
                if not isinstance(item, dict):
                    continue
                content = item.get("content", [])
                if not isinstance(content, list):
                    continue
                for part in content:
                    if isinstance(part, dict) and isinstance(part.get("text"), str):
                        return str(part["text"])

        raise LlmPlannerError("Model response did not contain text output.")
