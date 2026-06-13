/**
 * Scenario metadata and configuration for the Runway Agent CFO dashboard.
 * Provides type-safe access to scenario data and computed metrics.
 */

/** Monthly expense item in a scenario. */
export type MonthlyExpense = {
  readonly name: string;
  readonly monthly_usd: number;
};

/** Treasury asset in a scenario. */
export type TreasuryAsset = {
  readonly symbol: string;
  readonly amount: number;
  readonly usd_value: number;
  readonly category: string;
};

/** Policy rules for a scenario. */
export type ScenarioPolicy = {
  readonly max_single_action_usd: number;
  readonly manual_approval_threshold_usd: number;
  readonly min_operating_reserve_months: number;
  readonly max_slippage_bps: number;
  readonly allowed_assets: readonly string[];
};

/** Complete scenario definition from JSON files. */
export type Scenario = {
  readonly scenario_id: string;
  readonly name: string;
  readonly team_type: string;
  readonly runway_target_months: number;
  readonly monthly_expenses: readonly MonthlyExpense[];
  readonly treasury: readonly TreasuryAsset[];
  readonly policy: ScenarioPolicy;
};

/** Computed metrics derived from scenario data. */
export type ScenarioMetrics = {
  readonly totalMonthlyBurn: number;
  readonly totalTreasuryUsd: number;
  readonly currentRunwayMonths: number;
  readonly operatingReserveUsd: number;
  readonly actionCapUsd: number;
};

/** Scenario with computed metrics for dashboard display. */
export type ScenarioSummary = {
  readonly scenario: Scenario;
  readonly metrics: ScenarioMetrics;
};

/** Available scenario identifiers. */
export type ScenarioId =
  | "ai_team_runway_1500"
  | "hackathon_team_grant_5000"
  | "small_ai_startup_3m_runway";

/** Scenario metadata for the switcher UI. */
export type ScenarioMeta = {
  readonly id: ScenarioId;
  readonly label: string;
  readonly description: string;
  readonly teamType: string;
};

/** Static list of available scenarios for the switcher. */
export const SCENARIO_OPTIONS: readonly ScenarioMeta[] = [
  {
    id: "ai_team_runway_1500",
    label: "AI Team Runway",
    description: "Three-person AI team with $1,500/mo compute budget",
    teamType: "AI builder team",
  },
  {
    id: "hackathon_team_grant_5000",
    label: "Hackathon Grant",
    description: "Hackathon team managing a $5,000 grant",
    teamType: "Hackathon team",
  },
  {
    id: "small_ai_startup_3m_runway",
    label: "AI Startup",
    description: "Small AI startup with 3-month runway pressure",
    teamType: "Small AI startup",
  },
] as const;

/** Format currency for display. */
export function formatCurrency(amount: number, locale: string = "en"): string {
  const currency = locale === "zh" ? "CNY" : "USD";
  return new Intl.NumberFormat(locale === "zh" ? "zh-CN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Format runway months for display. */
export function formatRunway(months: number, locale: string = "en"): string {
  if (months >= 12) {
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    if (remainingMonths === 0) {
      return locale === "zh" ? `${years} 年` : `${years} yr`;
    }
    return locale === "zh"
      ? `${years} 年 ${remainingMonths} 个月`
      : `${years} yr ${remainingMonths} mo`;
  }
  return locale === "zh" ? `${months.toFixed(1)} 个月` : `${months.toFixed(1)} mo`;
}

/** Compute metrics from a scenario definition. */
export function computeScenarioMetrics(scenario: Scenario): ScenarioMetrics {
  const totalMonthlyBurn = scenario.monthly_expenses.reduce(
    (sum, expense) => sum + expense.monthly_usd,
    0
  );

  const totalTreasuryUsd = scenario.treasury.reduce(
    (sum, asset) => sum + asset.usd_value,
    0
  );

  const currentRunwayMonths =
    totalMonthlyBurn > 0 ? totalTreasuryUsd / totalMonthlyBurn : Infinity;

  const operatingReserveUsd =
    totalMonthlyBurn * scenario.policy.min_operating_reserve_months;

  const actionCapUsd = scenario.policy.max_single_action_usd;

  return {
    totalMonthlyBurn,
    totalTreasuryUsd,
    currentRunwayMonths,
    operatingReserveUsd,
    actionCapUsd,
  };
}

/** Create a ScenarioSummary from a Scenario. */
export function createScenarioSummary(scenario: Scenario): ScenarioSummary {
  return {
    scenario,
    metrics: computeScenarioMetrics(scenario),
  };
}
