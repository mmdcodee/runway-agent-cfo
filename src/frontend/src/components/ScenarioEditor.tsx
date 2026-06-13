/**
 * Scenario Editor component.
 * Lets a demo operator adjust treasury inputs before running the agent.
 */

"use client";

import { SlidersHorizontal } from "lucide-react";

import type { Scenario } from "../lib/scenarios";
import { useLanguage } from "../contexts/LanguageContext";

type ScenarioEditorProps = {
  readonly scenario: Scenario;
  readonly disabled?: boolean;
  readonly onChange: (scenario: Scenario) => void;
};

function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function ScenarioEditor({
  scenario,
  disabled = false,
  onChange,
}: ScenarioEditorProps) {
  const { locale } = useLanguage();
  const isZh = locale === "zh";

  const updateScenario = (patch: Partial<Scenario>) => {
    onChange({ ...scenario, ...patch });
  };

  const updateExpense = (index: number, monthlyUsd: number) => {
    const monthly_expenses = scenario.monthly_expenses.map((expense, i) =>
      i === index ? { ...expense, monthly_usd: monthlyUsd } : expense
    );
    updateScenario({ monthly_expenses });
  };

  const updateAsset = (index: number, usdValue: number) => {
    const treasury = scenario.treasury.map((asset, i) =>
      i === index
        ? {
            ...asset,
            amount: usdValue,
            usd_value: usdValue,
          }
        : asset
    );
    updateScenario({ treasury });
  };

  const updatePolicy = (patch: Partial<Scenario["policy"]>) => {
    updateScenario({
      policy: {
        ...scenario.policy,
        ...patch,
      },
    });
  };

  const labels = {
    title: isZh ? "真实演示输入" : "Live Demo Inputs",
    subtitle: isZh
      ? "修改预算、资产和风控规则后再运行代理"
      : "Edit budget, assets, and policy before running the agent",
    runwayTarget: isZh ? "目标 runway（月）" : "Target runway (months)",
    expenses: isZh ? "每月支出" : "Monthly expenses",
    assets: isZh ? "资金资产" : "Treasury assets",
    policy: isZh ? "风控规则" : "Policy rules",
    maxAction: isZh ? "单次操作上限" : "Max action",
    manualThreshold: isZh ? "人工确认阈值" : "Manual threshold",
    reserveMonths: isZh ? "运营储备（月）" : "Reserve months",
    slippage: isZh ? "最大滑点 bps" : "Max slippage bps",
    usdValue: isZh ? "美元价值" : "USD value",
  };
  const inputClass =
    "w-full min-w-0 rounded-lg border border-gray-200 px-3 text-gray-900 disabled:bg-gray-50";
  const compactInputClass = `${inputClass} h-9 text-sm`;

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-slate-50 p-2">
          <SlidersHorizontal className="h-5 w-5 text-slate-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {labels.title}
          </h2>
          <p className="text-sm text-gray-500">{labels.subtitle}</p>
        </div>
      </div>

      <div className="mt-5 grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-4">
        <label className="grid min-w-0 gap-2 text-sm font-medium text-gray-700">
          {labels.runwayTarget}
          <input
            className={`${inputClass} h-10`}
            disabled={disabled}
            min={1}
            onChange={(event) =>
              updateScenario({
                runway_target_months: toNumber(event.target.value),
              })
            }
            type="number"
            value={scenario.runway_target_months}
          />
        </label>

        <div className="grid min-w-0 gap-2">
          <p className="text-sm font-medium text-gray-700">{labels.expenses}</p>
          {scenario.monthly_expenses.map((expense, index) => (
            <label
              className="grid min-w-0 gap-1 text-xs text-gray-500"
              key={expense.name}
            >
              {expense.name}
              <input
                className={compactInputClass}
                disabled={disabled}
                min={0}
                onChange={(event) =>
                  updateExpense(index, toNumber(event.target.value))
                }
                type="number"
                value={expense.monthly_usd}
              />
            </label>
          ))}
        </div>

        <div className="grid min-w-0 gap-2">
          <p className="text-sm font-medium text-gray-700">{labels.assets}</p>
          {scenario.treasury.map((asset, index) => (
            <label
              className="grid min-w-0 gap-1 text-xs text-gray-500"
              key={asset.symbol}
            >
              {asset.symbol} {labels.usdValue}
              <input
                className={compactInputClass}
                disabled={disabled}
                min={0}
                onChange={(event) =>
                  updateAsset(index, toNumber(event.target.value))
                }
                type="number"
                value={asset.usd_value}
              />
            </label>
          ))}
        </div>

        <div className="grid min-w-0 gap-2">
          <p className="text-sm font-medium text-gray-700">{labels.policy}</p>
          <label className="grid min-w-0 gap-1 text-xs text-gray-500">
            {labels.maxAction}
            <input
              className={compactInputClass}
              disabled={disabled}
              min={1}
              onChange={(event) =>
                updatePolicy({
                  max_single_action_usd: toNumber(event.target.value),
                })
              }
              type="number"
              value={scenario.policy.max_single_action_usd}
            />
          </label>
          <label className="grid min-w-0 gap-1 text-xs text-gray-500">
            {labels.manualThreshold}
            <input
              className={compactInputClass}
              disabled={disabled}
              min={1}
              onChange={(event) =>
                updatePolicy({
                  manual_approval_threshold_usd: toNumber(event.target.value),
                })
              }
              type="number"
              value={scenario.policy.manual_approval_threshold_usd}
            />
          </label>
          <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="grid min-w-0 gap-1 text-xs text-gray-500">
              {labels.reserveMonths}
              <input
                className={compactInputClass}
                disabled={disabled}
                min={1}
                onChange={(event) =>
                  updatePolicy({
                    min_operating_reserve_months: toNumber(event.target.value),
                  })
                }
                type="number"
                value={scenario.policy.min_operating_reserve_months}
              />
            </label>
            <label className="grid min-w-0 gap-1 text-xs text-gray-500">
              {labels.slippage}
              <input
                className={compactInputClass}
                disabled={disabled}
                min={0}
                onChange={(event) =>
                  updatePolicy({ max_slippage_bps: toNumber(event.target.value) })
                }
                type="number"
                value={scenario.policy.max_slippage_bps}
              />
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}
