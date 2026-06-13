"""Budget planning logic for Runway Agent CFO."""

from runway_agent.models import BudgetAnalysis, Scenario


class RunwayPlanner:
    """Computes runway metrics and a conservative treasury action."""

    def analyze(self, scenario: Scenario) -> BudgetAnalysis:
        """Build a budget analysis from a scenario.

        Args:
            scenario: Input scenario containing expenses, treasury, and risk policy.

        Returns:
            Budget analysis used by downstream tool and policy layers.
        """
        monthly_burn = sum(item.monthly_usd for item in scenario.monthly_expenses)
        total_treasury = sum(asset.usd_value for asset in scenario.treasury)
        current_runway = total_treasury / monthly_burn if monthly_burn else 0.0
        target_reserve = monthly_burn * scenario.runway_target_months
        operating_reserve = monthly_burn * scenario.policy.min_operating_reserve_months
        optimizable = max(total_treasury - operating_reserve, 0.0)

        return BudgetAnalysis(
            monthly_burn_usd=round(monthly_burn, 2),
            total_treasury_usd=round(total_treasury, 2),
            current_runway_months=round(current_runway, 2),
            target_reserve_usd=round(target_reserve, 2),
            operating_reserve_usd=round(operating_reserve, 2),
            optimizable_usd=round(optimizable, 2),
        )

    def recommend_action_amount(self, scenario: Scenario, analysis: BudgetAnalysis) -> float:
        """Recommend a conservative action size.

        Args:
            scenario: Scenario with policy boundaries.
            analysis: Computed runway metrics.

        Returns:
            Dollar amount for the proposed action.
        """
        if analysis.optimizable_usd <= 0:
            return 0.0

        suggested_size = analysis.optimizable_usd * 0.2
        capped_size = min(suggested_size, scenario.policy.max_single_action_usd)
        return round(capped_size, 2)
