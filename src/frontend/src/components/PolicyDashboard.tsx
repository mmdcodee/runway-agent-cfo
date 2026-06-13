/**
 * Policy Dashboard component.
 * Displays policy rules with color-coded status indicators.
 */

"use client";

import {
  Shield,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  DollarSign,
  TrendingDown,
  Route,
  Play,
} from "lucide-react";

import type { PolicyResult } from "../lib/agent-run";
import { useLanguage, useTranslations } from "../contexts/LanguageContext";
import { formatCurrency } from "../lib/scenarios";

/** Props for the PolicyDashboard component. */
type PolicyDashboardProps = {
  readonly policyResult: PolicyResult | null;
  readonly maxActionUsd: number;
  readonly manualApprovalUsd: number;
  readonly allowedAssets: readonly string[];
  readonly maxSlippageBps: number;
};

/** Policy rule with status. */
type PolicyRule = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly status: "allow" | "require_confirmation" | "block";
  readonly icon: React.ReactNode;
  readonly detail?: string;
};

/** Get status color classes. */
function getStatusColors(status: PolicyRule["status"]) {
  switch (status) {
    case "allow":
      return {
        bg: "bg-emerald-50",
        border: "border-emerald-200",
        text: "text-emerald-700",
        icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
      };
    case "require_confirmation":
      return {
        bg: "bg-amber-50",
        border: "border-amber-200",
        text: "text-amber-700",
        icon: <AlertTriangle className="h-5 w-5 text-amber-500" />,
      };
    case "block":
      return {
        bg: "bg-red-50",
        border: "border-red-200",
        text: "text-red-700",
        icon: <XCircle className="h-5 w-5 text-red-500" />,
      };
    default:
      return {
        bg: "bg-gray-50",
        border: "border-gray-200",
        text: "text-gray-700",
        icon: <CheckCircle2 className="h-5 w-5 text-gray-400" />,
      };
  }
}

export function PolicyDashboard({
  policyResult,
  maxActionUsd,
  manualApprovalUsd,
  allowedAssets,
  maxSlippageBps,
}: PolicyDashboardProps) {
  const { locale } = useLanguage();
  const t = useTranslations();

  const rules: PolicyRule[] = [
    {
      id: "max-action",
      name: t.policy.maxActionAmount,
      description: `${t.policy.maxActionAmountDesc} ${formatCurrency(maxActionUsd, locale)}`,
      status: policyResult?.mode === "block" ? "block" : "allow",
      icon: <DollarSign className="h-4 w-4" />,
      detail: policyResult?.blocked_rules.includes("max_action_amount")
        ? t.policy.exceededLimit
        : undefined,
    },
    {
      id: "manual-approval",
      name: t.policy.manualConfirmation,
      description: `${t.policy.manualConfirmationDesc} ${formatCurrency(manualApprovalUsd, locale)}`,
      status: policyResult?.mode === "require_confirmation"
        ? "require_confirmation"
        : "allow",
      icon: <Shield className="h-4 w-4" />,
      detail: policyResult?.mode === "require_confirmation"
        ? t.policy.confirmationRequired
        : undefined,
    },
    {
      id: "allowed-assets",
      name: t.policy.allowedAssets,
      description: `${t.policy.allowedAssetsDesc} ${allowedAssets.join(", ")}`,
      status: "allow",
      icon: <TrendingDown className="h-4 w-4" />,
    },
    {
      id: "max-slippage",
      name: t.policy.maxSlippage,
      description: `${t.policy.maxSlippageDesc} ${maxSlippageBps} bps`,
      status: "allow",
      icon: <Route className="h-4 w-4" />,
    },
    {
      id: "dry-run",
      name: t.policy.dryRunSuccess,
      description: t.policy.dryRunSuccessDesc,
      status: "allow",
      icon: <Play className="h-4 w-4" />,
    },
  ];

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-purple-50 p-2">
          <Shield className="h-5 w-5 text-purple-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {t.policy.title}
          </h2>
          <p className="text-sm text-gray-500">
            {t.policy.subtitle}
          </p>
        </div>
      </div>

      {policyResult && (
        <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">
                {t.policy.policyMode}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                  policyResult.mode === "allow"
                    ? "bg-emerald-100 text-emerald-700"
                    : policyResult.mode === "require_confirmation"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-red-100 text-red-700"
                }`}
              >
                {policyResult.mode === "allow"
                  ? t.policy.allow
                  : policyResult.mode === "require_confirmation"
                    ? t.policy.requireConfirmation
                    : t.policy.block}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">
                {t.policy.riskScore}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                  policyResult.risk_score < 30
                    ? "bg-emerald-100 text-emerald-700"
                    : policyResult.risk_score < 60
                      ? "bg-amber-100 text-amber-700"
                      : "bg-red-100 text-red-700"
                }`}
              >
                {policyResult.risk_score}
              </span>
            </div>
          </div>
          {policyResult.reasons.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-medium text-gray-600">{t.policy.reasons}</p>
              <ul className="mt-1 space-y-1">
                {policyResult.reasons.map((reason) => (
                  <li key={reason} className="text-xs text-gray-600">
                    • {reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="mt-5 space-y-3">
        {rules.map((rule) => {
          const colors = getStatusColors(rule.status);
          return (
            <div
              key={rule.id}
              className={`flex items-center gap-4 rounded-lg border p-4 transition-colors ${colors.bg} ${colors.border}`}
            >
              <div className={`rounded-lg p-2 ${colors.bg}`}>{rule.icon}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium text-gray-900">
                    {rule.name}
                  </h3>
                  {colors.icon}
                </div>
                <p className="mt-0.5 text-xs text-gray-600">
                  {rule.description}
                </p>
                {rule.detail && (
                  <p className={`mt-1 text-xs font-medium ${colors.text}`}>
                    {rule.detail}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
