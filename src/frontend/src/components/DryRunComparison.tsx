/**
 * Dry-run Comparison component.
 * Shows before/after impact of proposed treasury actions.
 */

"use client";

import {
  ArrowRight,
  Calendar,
  DollarSign,
  Shield,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

import type { ScenarioSummary } from "../lib/scenarios";
import { formatCurrency, formatRunway } from "../lib/scenarios";
import type { AgentRunResponse } from "../lib/agent-run";
import { useLanguage, useTranslations } from "../contexts/LanguageContext";

/** Props for the DryRunComparison component. */
type DryRunComparisonProps = {
  readonly summary: ScenarioSummary;
  readonly agentRun: AgentRunResponse | null;
};

/** Metric comparison state. */
type ComparisonMetric = {
  readonly label: string;
  readonly before: string;
  readonly after: string;
  readonly change: "positive" | "negative" | "neutral";
  readonly icon: React.ReactNode;
};

export function DryRunComparison({
  summary,
  agentRun,
}: DryRunComparisonProps) {
  const { locale } = useLanguage();
  const t = useTranslations();
  const { scenario, metrics } = summary;
  const actionAmount = agentRun?.action_amount_usd ?? 0;
  const isBlocked = agentRun?.policy_result.mode === "block";

  const newRunwayMonths = metrics.currentRunwayMonths;
  const newReserve = metrics.operatingReserveUsd;

  const metrics_comparison: ComparisonMetric[] = [
    {
      label: t.dryRun.runwayMonths,
      before: formatRunway(metrics.currentRunwayMonths, locale),
      after: isBlocked ? t.common.blocked : formatRunway(newRunwayMonths, locale),
      change: isBlocked ? "negative" : "neutral",
      icon: <Calendar className="h-4 w-4" />,
    },
    {
      label: t.dryRun.liquidReserve,
      before: formatCurrency(metrics.totalTreasuryUsd, locale),
      after: isBlocked
        ? t.common.blocked
        : formatCurrency(metrics.totalTreasuryUsd - actionAmount, locale),
      change: isBlocked ? "negative" : "negative",
      icon: <DollarSign className="h-4 w-4" />,
    },
    {
      label: t.dryRun.monthlyBurnCoverage,
      before: `${(metrics.totalTreasuryUsd / metrics.totalMonthlyBurn).toFixed(1)}x`,
      after: isBlocked
        ? t.common.blocked
        : `${((metrics.totalTreasuryUsd - actionAmount) / metrics.totalMonthlyBurn).toFixed(1)}x`,
      change: isBlocked ? "negative" : "negative",
      icon: <TrendingDown className="h-4 w-4" />,
    },
    {
      label: t.dryRun.reservePreserved,
      before: formatCurrency(newReserve, locale),
      after: isBlocked
        ? t.common.blocked
        : formatCurrency(Math.max(0, newReserve - actionAmount), locale),
      change: isBlocked ? "negative" : "neutral",
      icon: <Shield className="h-4 w-4" />,
    },
  ];

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-orange-50 p-2">
          <TrendingDown className="h-5 w-5 text-orange-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {t.dryRun.title}
          </h2>
          <p className="text-sm text-gray-500">
            {t.dryRun.subtitle}
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <p className="text-sm font-medium text-amber-800">
            {t.dryRun.dryRunOnly}
          </p>
        </div>
        <p className="mt-1 text-xs text-amber-700">
          {t.dryRun.dryRunOnlyDesc}
        </p>
      </div>

      {agentRun && (
        <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <h3 className="text-sm font-medium text-gray-900">{t.dryRun.proposedAction}</h3>
          <p className="mt-1 text-sm text-gray-600">
            {agentRun.recommended_action}
          </p>
          <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
            <span>{t.dryRun.amount} {formatCurrency(actionAmount, locale)}</span>
            <span>•</span>
            <span>{t.dryRun.mode} {agentRun.policy_result.mode === "allow"
              ? t.policy.allow
              : agentRun.policy_result.mode === "require_confirmation"
                ? t.policy.requireConfirmation
                : t.policy.block}</span>
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics_comparison.map((metric) => (
          <div
            key={metric.label}
            className="rounded-lg border border-gray-200 bg-white p-4"
          >
            <div className="flex items-center gap-2 text-gray-500">
              {metric.icon}
              <span className="text-xs font-medium">{metric.label}</span>
            </div>
            <div className="mt-4 grid gap-3">
              <div className="min-w-0 rounded-lg bg-gray-50 px-3 py-2">
                <p className="text-xs text-gray-500">{t.common.before}</p>
                <p className="mt-1 whitespace-nowrap text-2xl font-semibold leading-tight text-gray-900">
                  {metric.before}
                </p>
              </div>
              <div className="flex justify-center">
                <ArrowRight className="h-4 w-4 rotate-90 text-gray-400" />
              </div>
              <div className="min-w-0 rounded-lg bg-gray-50 px-3 py-2">
                <p className="text-xs text-gray-500">{t.common.after}</p>
                <p
                  className={`mt-1 whitespace-nowrap text-2xl font-semibold leading-tight ${
                    metric.change === "positive"
                      ? "text-emerald-600"
                      : metric.change === "negative"
                        ? "text-red-600"
                        : "text-gray-900"
                  }`}
                >
                  {metric.after}
                </p>
              </div>
            </div>
            {metric.change === "negative" && !isBlocked && (
              <div className="mt-2 flex items-center gap-1 text-xs text-amber-600">
                <AlertTriangle className="h-3 w-3" />
                <span>{t.dryRun.reduced}</span>
              </div>
            )}
            {isBlocked && (
              <div className="mt-2 flex items-center gap-1 text-xs text-red-600">
                <AlertTriangle className="h-3 w-3" />
                <span>{t.dryRun.blockedByPolicy}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {agentRun?.policy_result.mode === "require_confirmation" && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-amber-600" />
            <p className="text-sm font-medium text-amber-800">
              {t.dryRun.humanConfirmationRequired}
            </p>
          </div>
          <p className="mt-1 text-xs text-amber-700">
            {t.dryRun.humanConfirmationDesc}
          </p>
        </div>
      )}
    </section>
  );
}
