"""Policy guard for risk-controlled treasury actions."""

from __future__ import annotations

from runway_agent.models import (
    BudgetAnalysis,
    ExecutionMode,
    PolicyResult,
    Scenario,
    ToolCallTrace,
)


class PolicyJudge:
    """Evaluates proposed agent actions against user policy."""

    def judge(
        self,
        scenario: Scenario,
        analysis: BudgetAnalysis,
        action_amount_usd: float,
    ) -> PolicyResult:
        """Evaluate the proposed action.

        Args:
            scenario: Scenario with policy settings.
            analysis: Budget analysis from the planner.
            action_amount_usd: Proposed action amount in USD.

        Returns:
            Policy result with mode, risk score, and rule explanations.
        """
        reasons: list[str] = []
        blocked_rules: list[str] = []
        risk_score = 20

        if action_amount_usd <= 0:
            return PolicyResult(
                mode=ExecutionMode.ALLOW,
                risk_score=5,
                reasons=["No treasury action requested; funds remain unchanged."],
                blocked_rules=[],
            )

        if action_amount_usd > scenario.policy.max_single_action_usd:
            blocked_rules.append("max_single_action_usd")
            risk_score += 35

        if analysis.current_runway_months < scenario.policy.min_operating_reserve_months:
            blocked_rules.append("min_operating_reserve_months")
            risk_score += 30

        if action_amount_usd >= scenario.policy.manual_approval_threshold_usd:
            reasons.append("Action amount crosses the manual approval threshold.")
            risk_score += 20

        if blocked_rules:
            return PolicyResult(
                mode=ExecutionMode.BLOCK,
                risk_score=min(risk_score, 100),
                reasons=reasons or ["One or more hard policy rules were triggered."],
                blocked_rules=blocked_rules,
            )

        if action_amount_usd >= scenario.policy.manual_approval_threshold_usd:
            return PolicyResult(
                mode=ExecutionMode.REQUIRE_CONFIRMATION,
                risk_score=min(risk_score, 100),
                reasons=reasons,
                blocked_rules=[],
            )

        return PolicyResult(
            mode=ExecutionMode.ALLOW,
            risk_score=min(risk_score, 100),
            reasons=["Action stays within budget, reserve, and approval limits."],
            blocked_rules=[],
        )

    def judge_with_tools(
        self,
        scenario: Scenario,
        analysis: BudgetAnalysis,
        action_amount_usd: float,
        tool_calls: list[ToolCallTrace],
    ) -> PolicyResult:
        """Evaluate with real tool data for enhanced risk assessment.

        Calls the base judge() first for standard rules, then applies additional
        checks using normalized fields from tool traces.

        Args:
            scenario: Scenario with policy settings.
            analysis: Budget analysis from the planner.
            action_amount_usd: Proposed action amount in USD.
            tool_calls: Tool call traces from the executor.

        Returns:
            Policy result incorporating tool-level risk signals.
        """
        result = self.judge(scenario, analysis, action_amount_usd)

        # If already blocked by base rules, return early.
        if result.mode == ExecutionMode.BLOCK:
            return result

        extra_reasons: list[str] = list(result.reasons)
        extra_blocks: list[str] = list(result.blocked_rules)
        risk_score = result.risk_score

        for trace in tool_calls:
            normalized = trace.normalized or {}
            response = trace.response or {}

            # Check dry-run success from normalized data.
            dry_run_ok = normalized.get("dry_run_success", True)
            if dry_run_ok is False:
                extra_blocks.append("dry_run_failed")
                extra_reasons.append(
                    f"Tool {trace.tool_name}: dry-run reported failure."
                )
                risk_score += 40

            # Check slippage against policy threshold.
            slippage_bps = normalized.get(
                "expected_slippage_bps",
                response.get("expected_slippage_bps"),
            )
            if slippage_bps is not None:
                slippage_val = int(slippage_bps)
                max_slippage = scenario.policy.max_slippage_bps
                if slippage_val > max_slippage:
                    extra_blocks.append("slippage_exceeds_policy")
                    extra_reasons.append(
                        f"Tool {trace.tool_name}: slippage {slippage_val} bps "
                        f"exceeds policy limit {max_slippage} bps."
                    )
                elif slippage_val > max_slippage // 2:
                    risk_score += 10

            route_assets = self._extract_route_assets(normalized)
            allowed = {asset.upper() for asset in scenario.policy.allowed_assets}
            for route in route_assets:
                for asset in route:
                    if allowed and asset.upper() not in allowed:
                        extra_blocks.append("asset_not_allowed")
                        risk_score += 15
                        extra_reasons.append(
                            f"Tool {trace.tool_name}: route contains "
                            f"non-allowed asset '{asset}'."
                        )
                        break

        risk_score = min(risk_score, 100)

        if extra_blocks:
            return PolicyResult(
                mode=ExecutionMode.BLOCK,
                risk_score=risk_score,
                reasons=extra_reasons,
                blocked_rules=extra_blocks,
            )

        if risk_score >= 60:
            return PolicyResult(
                mode=ExecutionMode.REQUIRE_CONFIRMATION,
                risk_score=risk_score,
                reasons=extra_reasons,
                blocked_rules=[],
            )

        return PolicyResult(
            mode=result.mode,
            risk_score=risk_score,
            reasons=extra_reasons,
            blocked_rules=[],
        )

    def _extract_route_assets(
        self, normalized: dict[str, object]
    ) -> list[list[str]]:
        """Extract route assets from normalized tool output.

        Structured `route_assets` is preferred. `candidate_routes` is parsed only as
        a fallback for simple pair strings such as `USDC/MNT`.
        """
        route_assets = normalized.get("route_assets")
        if isinstance(route_assets, list):
            parsed_routes: list[list[str]] = []
            for route in route_assets:
                if isinstance(route, list):
                    parsed = [str(asset) for asset in route if str(asset)]
                    if parsed:
                        parsed_routes.append(parsed)
            if parsed_routes:
                return parsed_routes

        candidate_routes = normalized.get("candidate_routes")
        if not isinstance(candidate_routes, list):
            return []

        parsed_routes = []
        for route in candidate_routes:
            route_text = str(route)
            if "/" not in route_text and "-" not in route_text:
                continue
            parts = route_text.replace("-", "/").split("/")
            parsed = [part.strip() for part in parts if part.strip()][:2]
            if parsed:
                parsed_routes.append(parsed)
        return parsed_routes
