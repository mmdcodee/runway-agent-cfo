/**
 * Runway Overview component.
 * Displays key treasury metrics: runway, burn, reserve, and action cap.
 */

"use client";

import { Calendar, Flame, Shield, Zap } from "lucide-react";

import type { ScenarioSummary } from "../lib/scenarios";
import { formatCurrency, formatRunway } from "../lib/scenarios";
import { useLanguage, useTranslations } from "../contexts/LanguageContext";

/** Props for the RunwayOverview component. */
type RunwayOverviewProps = {
  readonly summary: ScenarioSummary;
};

/** Metric card configuration. */
type MetricCard = {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly icon: React.ReactNode;
  readonly color: string;
};

export function RunwayOverview({ summary }: RunwayOverviewProps) {
  const { locale } = useLanguage();
  const t = useTranslations();
  const { scenario, metrics } = summary;

  const cards: MetricCard[] = [
    {
      label: t.runway.currentRunway,
      value: formatRunway(metrics.currentRunwayMonths, locale),
      detail: `${t.runway.target}: ${formatRunway(scenario.runway_target_months, locale)}`,
      icon: <Calendar className="h-5 w-5" />,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: t.runway.monthlyBurn,
      value: formatCurrency(metrics.totalMonthlyBurn, locale),
      detail: scenario.monthly_expenses
        .map((e) => e.name)
        .join(", "),
      icon: <Flame className="h-5 w-5" />,
      color: "text-orange-600 bg-orange-50",
    },
    {
      label: t.runway.operatingReserve,
      value: formatCurrency(metrics.operatingReserveUsd, locale),
      detail: `${scenario.policy.min_operating_reserve_months} ${t.runway.coverage}`,
      icon: <Shield className="h-5 w-5" />,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: t.runway.actionCap,
      value: formatCurrency(metrics.actionCapUsd, locale),
      detail: `${t.runway.manualApprovalAbove} ${formatCurrency(scenario.policy.manual_approval_threshold_usd, locale)}`,
      icon: <Zap className="h-5 w-5" />,
      color: "text-purple-600 bg-purple-50",
    },
  ];

  return (
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className={`rounded-lg p-2 ${card.color}`}>
              {card.icon}
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{card.label}</p>
              <p className="mt-1 text-2xl font-semibold text-gray-900">
                {card.value}
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-500">{card.detail}</p>
        </div>
      ))}
    </section>
  );
}
