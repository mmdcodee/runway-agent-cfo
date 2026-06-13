"""Evidence builder for canonical on-chain evidence JSON."""

from __future__ import annotations

from typing import Any

from runway_agent.models import AgentResponse, Scenario

_SCHEMA_VERSION = "phase3.evidence.v1"
_AGENT_NAME = "Runway Agent CFO"
_TRACK = "Agentic Wallets & Economy"
_REGISTRY_ADDRESS = "0xa303d2a671f5c453150b27dc1d88d6454cc9e132"
_NETWORK = "mantle-testnet"
_CHAIN_ID = 5003


class EvidenceBuilder:
    """Builds canonical evidence payloads from agent responses."""

    def build(
        self,
        scenario: Scenario,
        response: AgentResponse,
        executor_mode: str = "mock",
        agent_version: str = "0.3.0",
    ) -> dict[str, Any]:
        """Build an evidence dict from a scenario and agent response.

        Args:
            scenario: The input scenario.
            response: The structured agent response.
            executor_mode: Tool executor mode used (mock, byreal_cli, realclaw).
            agent_version: Agent version used for metadata hashing.

        Returns:
            Canonical evidence dictionary suitable for hashing and chain writes.
        """
        return {
            "schemaVersion": _SCHEMA_VERSION,
            "agent": {
                "name": _AGENT_NAME,
                "version": agent_version,
                "track": _TRACK,
                "executorMode": executor_mode,
            },
            "scenario": scenario.model_dump(mode="json"),
            "decision": {
                "recommendedAction": response.recommended_action,
                "actionAmountUsd": response.action_amount_usd,
                "executionMode": response.policy_result.mode.value,
                "riskScore": response.policy_result.risk_score,
            },
            "planner": response.planner.model_dump(mode="json"),
            "modelPlan": (
                response.model_plan.model_dump(mode="json")
                if response.model_plan
                else None
            ),
            "budgetAnalysis": response.budget_analysis.model_dump(mode="json"),
            "policyResult": response.policy_result.model_dump(mode="json"),
            "chainContext": {
                "registryAddress": _REGISTRY_ADDRESS,
                "network": _NETWORK,
                "chainId": _CHAIN_ID,
            },
            "toolTrace": [
                call.model_dump(mode="json") for call in response.tool_calls
            ],
            "benchmark": response.benchmark.model_dump(mode="json"),
        }
