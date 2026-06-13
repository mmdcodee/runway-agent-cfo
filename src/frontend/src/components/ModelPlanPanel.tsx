/**
 * Model planning panel.
 * Shows how the AI planner contributed to the final treasury recommendation.
 */

"use client";

import { BrainCircuit, ShieldAlert } from "lucide-react";

import type { AgentRunResponse } from "../lib/agent-run";
import { useLanguage } from "../contexts/LanguageContext";

type ModelPlanPanelProps = {
  readonly agentRun: AgentRunResponse | null;
  readonly isRunning?: boolean;
};

function formatMode(mode?: string): string {
  if (!mode) return "deterministic";
  return mode.replace("_", " ");
}

export function ModelPlanPanel({
  agentRun,
  isRunning = false,
}: ModelPlanPanelProps) {
  const { locale } = useLanguage();
  const isZh = locale === "zh";
  const planner = agentRun?.planner;
  const plan = agentRun?.model_plan;

  const labels = {
    title: isZh ? "模型规划" : "Model Planner",
    subtitle: isZh
      ? "模型基于场景、Byreal 工具轨迹和策略边界生成建议"
      : "Model recommendation from scenario, Byreal traces, and policy limits",
    waiting: isZh ? "运行代理后查看模型规划结果" : "Run the agent to see model planning",
    mode: isZh ? "规划模式" : "Planner mode",
    provider: isZh ? "供应商" : "Provider",
    model: isZh ? "模型" : "Model",
    prompt: isZh ? "Prompt 版本" : "Prompt version",
    recommendation: isZh ? "模型建议" : "Recommendation",
    amount: isZh ? "建议金额" : "Action amount",
    confidence: isZh ? "置信度" : "Confidence",
    rationale: isZh ? "判断依据" : "Rationale",
    risks: isZh ? "风险提示" : "Risk notes",
    fallback: isZh ? "Fallback 原因" : "Fallback reason",
    deterministic: isZh
      ? "当前使用稳定确定性 planner。点击“运行真实 Byreal”会优先尝试 Byreal CLI 与模型 planner。"
      : "Using the stable deterministic planner. Run real Byreal to prioritize Byreal CLI plus the model planner.",
  };

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-violet-50 p-2">
          <BrainCircuit className="h-5 w-5 text-violet-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{labels.title}</h2>
          <p className="text-sm text-gray-500">{labels.subtitle}</p>
        </div>
      </div>

      {!agentRun && (
        <div className="mt-5 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4">
          <p className="text-sm font-medium text-gray-700">
            {isRunning ? labels.subtitle : labels.waiting}
          </p>
          <p className="mt-2 text-xs leading-5 text-gray-500">
            {labels.deterministic}
          </p>
        </div>
      )}

      {agentRun && (
        <div className="mt-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500">{labels.mode}</p>
              <p className="mt-1 text-sm font-semibold capitalize text-gray-900">
                {formatMode(planner?.mode)}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500">{labels.provider}</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">
                {planner?.provider ?? "deterministic"}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500">{labels.model}</p>
              <p className="mt-1 truncate text-sm font-semibold text-gray-900">
                {planner?.model ?? "local rules"}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs text-gray-500">{labels.prompt}</p>
              <p className="mt-1 truncate text-sm font-semibold text-gray-900">
                {planner?.prompt_version ?? "n/a"}
              </p>
            </div>
          </div>

          {planner?.fallback_reason && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 text-amber-600" />
                <div>
                  <p className="text-sm font-medium text-amber-900">
                    {labels.fallback}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-amber-800">
                    {planner.fallback_reason}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-lg border border-gray-200 p-4">
            <p className="text-xs font-medium text-gray-500">
              {labels.recommendation}
            </p>
            <p className="mt-2 text-sm leading-6 text-gray-900">
              {plan?.recommended_action ?? agentRun.recommended_action}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
                {labels.amount}: ${agentRun.action_amount_usd.toLocaleString()}
              </span>
              {plan && (
                <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                  {labels.confidence}: {plan.confidence}/100
                </span>
              )}
            </div>
          </div>

          {plan && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {labels.rationale}
                </p>
                <ul className="mt-2 space-y-2">
                  {plan.rationale.map((item) => (
                    <li className="text-xs leading-5 text-gray-600" key={item}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {labels.risks}
                </p>
                <ul className="mt-2 space-y-2">
                  {plan.risk_notes.map((item) => (
                    <li className="text-xs leading-5 text-gray-600" key={item}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
