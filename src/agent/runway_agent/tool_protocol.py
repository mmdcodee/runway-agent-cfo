"""Protocol definition for tool executors."""

from __future__ import annotations

from typing import Protocol

from runway_agent.models import BudgetAnalysis, Scenario, ToolCallTrace


class ToolExecutor(Protocol):
    """Interface for mock, Byreal CLI, and RealClaw executors."""

    def inspect(
        self,
        scenario: Scenario,
        analysis: BudgetAnalysis,
        action_amount_usd: float,
    ) -> list[ToolCallTrace]:
        """Run the tool chain and return normalized traces.

        Args:
            scenario: Scenario being evaluated.
            analysis: Budget analysis from the planner.
            action_amount_usd: Proposed action amount.

        Returns:
            List of tool call traces with structured results.
        """
        ...
