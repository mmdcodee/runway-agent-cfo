"""Mock Byreal and RealClaw tool execution layer."""

from __future__ import annotations

from runway_agent.models import (
    BudgetAnalysis,
    Scenario,
    ToolCallStatus,
    ToolCallTrace,
)


class MockByrealToolExecutor:
    """Produces visible Phase 1 tool traces for later Byreal integration."""

    def inspect(
        self,
        scenario: Scenario,
        analysis: BudgetAnalysis,
        action_amount_usd: float,
    ) -> list[ToolCallTrace]:
        """Create a deterministic three-step tool trace.

        Args:
            scenario: Scenario being evaluated.
            analysis: Budget analysis from the planner.
            action_amount_usd: Proposed action amount.

        Returns:
            Mock tool call traces that mirror the expected Byreal decision chain.
        """
        treasury_symbols = [asset.symbol for asset in scenario.treasury]
        allowed_assets = scenario.policy.allowed_assets
        candidate_routes = self._build_candidate_routes(allowed_assets)
        best_route = candidate_routes[0] if candidate_routes else None

        return [
            ToolCallTrace(
                tool_name="byreal.wallet.balance_check",
                purpose="Read current treasury assets before planning.",
                request={"symbols": treasury_symbols},
                response={
                    "total_usd": analysis.total_treasury_usd,
                    "asset_count": len(scenario.treasury),
                },
                normalized={
                    "wallet_total_usd": analysis.total_treasury_usd,
                    "asset_count": len(scenario.treasury),
                    "source": "scenario_mock",
                },
                decision_impact="Confirms the treasury can support a runway calculation.",
                provider="mock",
                status=ToolCallStatus.SUCCESS,
            ),
            ToolCallTrace(
                tool_name="byreal.pool.lookup",
                purpose="Find policy-allowed liquidity routes for idle treasury.",
                request={
                    "allowed_assets": allowed_assets,
                    "max_slippage_bps": scenario.policy.max_slippage_bps,
                },
                response={
                    "candidate_routes": candidate_routes,
                    "policy_compatible": True,
                },
                normalized={
                    "candidate_routes": candidate_routes,
                    "route_assets": [
                        route.split("/") for route in candidate_routes
                    ],
                    "best_route": best_route,
                    "estimated_apr_bps": 420,
                    "policy_compatible": True,
                    "source": "scenario_mock",
                },
                decision_impact="Limits recommendations to assets allowed by the user policy.",
                provider="mock",
                status=ToolCallStatus.SUCCESS,
            ),
            ToolCallTrace(
                tool_name="byreal.swap.dry_run",
                purpose="Preview the proposed action before any on-chain execution.",
                request={"notional_usd": action_amount_usd, "mode": "preview_only"},
                response={
                    "expected_slippage_bps": min(
                        18, scenario.policy.max_slippage_bps
                    ),
                    "estimated_output_usd": round(action_amount_usd * 0.9982, 2),
                    "dry_run_success": action_amount_usd > 0,
                },
                normalized={
                    "expected_slippage_bps": min(
                        18, scenario.policy.max_slippage_bps
                    ),
                    "price_impact_bps": 8,
                    "estimated_output_usd": round(action_amount_usd * 0.9982, 2),
                    "dry_run_success": action_amount_usd > 0,
                    "execution_required_confirmation": True,
                    "source": "scenario_mock",
                },
                decision_impact=(
                    "Allows the policy judge to require confirmation or block unsafe actions."
                ),
                provider="mock",
                status=ToolCallStatus.SUCCESS,
            ),
        ]

    def _build_candidate_routes(self, allowed_assets: list[str]) -> list[str]:
        """Build deterministic mock routes using only policy-allowed assets."""
        if len(allowed_assets) < 2:
            return []

        base_asset = allowed_assets[0]
        return [f"{base_asset}/{asset}" for asset in allowed_assets[1:3]]
