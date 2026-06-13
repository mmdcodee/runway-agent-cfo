/**
 * Benchmark Scorecard component.
 * Displays predicted vs actual scores with confidence metrics.
 */

"use client";

import {
  BarChart3,
  Target,
  TrendingUp,
  Shield,
  ExternalLink,
  Clock,
} from "lucide-react";

import type { AgentRunResponse } from "../lib/agent-run";
import { useTranslations } from "../contexts/LanguageContext";

/** Props for the BenchmarkScorecard component. */
type BenchmarkScorecardProps = {
  readonly agentRun: AgentRunResponse | null;
  readonly benchmark?: {
    readonly predicted_score: number;
    readonly confidence_score: number;
    readonly benchmark_type: string;
    readonly savings_estimate_bps: number;
  };
  readonly isRecorded?: boolean;
};

/** Score indicator with color coding. */
function ScoreIndicator({
  value,
  label,
  max = 100,
}: {
  readonly value: number;
  readonly label: string;
  readonly max?: number;
}) {
  const percentage = (value / max) * 100;
  const color =
    percentage >= 70
      ? "text-emerald-600 bg-emerald-50"
      : percentage >= 40
        ? "text-amber-600 bg-amber-50"
        : "text-red-600 bg-red-50";

  return (
    <div className="flex items-center gap-3">
      <div className={`rounded-lg p-2 ${color}`}>
        <Target className="h-4 w-4" />
      </div>
      <div>
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <p className="text-lg font-semibold text-gray-900">{value}</p>
      </div>
    </div>
  );
}

export function BenchmarkScorecard({
  agentRun,
  benchmark,
  isRecorded = false,
}: BenchmarkScorecardProps) {
  const t = useTranslations();
  const benchmarkType = benchmark?.benchmark_type ?? "runway_safety";
  const predictedScore = benchmark?.predicted_score ?? 0;
  const confidenceScore = benchmark?.confidence_score ?? 0;
  const savingsBps = benchmark?.savings_estimate_bps ?? 0;
  const hasBenchmark = Boolean(benchmark);

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-teal-50 p-2">
          <BarChart3 className="h-5 w-5 text-teal-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            {t.benchmark.title}
          </h2>
          <p className="text-sm text-gray-500">
            {t.benchmark.subtitle}
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-gray-600" />
          <p className="text-sm font-medium text-gray-700">
            {t.benchmark.benchmarkType} {benchmarkType.replace("_", " ")}
          </p>
        </div>
        <p className="mt-1 text-xs text-gray-600">
          {t.benchmark.measuresHowWell}
        </p>
      </div>

      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        {hasBenchmark ? (
          <div className="space-y-4">
            <ScoreIndicator
              label={t.benchmark.predictedScore}
              value={predictedScore}
            />
            <ScoreIndicator
              label={t.benchmark.confidenceScore}
              value={confidenceScore}
            />
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-gray-300 p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gray-500" />
              <p className="text-sm font-medium text-gray-700">
                {t.benchmark.benchmarkPending}
              </p>
            </div>
            <p className="mt-2 text-xs leading-5 text-gray-500">
              {t.benchmark.benchmarkPendingDesc}
            </p>
          </div>
        )}

        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <h3 className="text-sm font-medium text-gray-900">{t.benchmark.scoreDetails}</h3>
          <div className="mt-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-600">{t.benchmark.predicted}</span>
              <span className="text-sm font-semibold text-gray-900">
                {predictedScore}/100
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-600">{t.benchmark.confidence}</span>
              <span className="text-sm font-semibold text-gray-900">
                {confidenceScore}/100
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-600">{t.benchmark.savingsEstimate}</span>
              <span className="text-sm font-semibold text-emerald-600">
                +{savingsBps} bps
              </span>
            </div>
          </div>
        </div>
      </div>

      {agentRun?.evidence_uri && (
        <div className="mt-4 flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4">
          <div>
            <p className="text-xs font-medium text-gray-600">{t.benchmark.evidenceUri}</p>
            <p className="mt-1 font-mono text-xs text-gray-900">
              {agentRun.evidence_uri}
            </p>
          </div>
          {agentRun.evidence_uri.startsWith("http") && (
            <a
              className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800"
              href={agentRun.evidence_uri}
              rel="noreferrer"
              target="_blank"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t.benchmark.view}
            </a>
          )}
        </div>
      )}

      <div
        className={`mt-4 rounded-lg border p-4 ${
          isRecorded
            ? "border-emerald-200 bg-emerald-50"
            : "border-amber-200 bg-amber-50"
        }`}
      >
        <div className="flex items-center gap-2">
          <TrendingUp
            className={`h-4 w-4 ${
              isRecorded ? "text-emerald-600" : "text-amber-600"
            }`}
          />
          <p
            className={`text-sm font-medium ${
              isRecorded ? "text-emerald-800" : "text-amber-800"
            }`}
          >
            {isRecorded
              ? t.benchmark.evidenceRecorded
              : t.benchmark.evidencePending}
          </p>
        </div>
        <p
          className={`mt-1 text-xs ${
            isRecorded ? "text-emerald-700" : "text-amber-700"
          }`}
        >
          {isRecorded
            ? t.benchmark.evidenceRecordedDesc
            : t.benchmark.evidencePendingDesc}
        </p>
      </div>
    </section>
  );
}
