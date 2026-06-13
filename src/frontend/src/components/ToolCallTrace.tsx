/**
 * Tool Call Trace component.
 * Displays detailed tool execution information with provider and impact.
 */

"use client";

import {
  Terminal,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useState } from "react";

import type { ToolCallTrace as ToolCallTraceType } from "../lib/agent-run";
import { useTranslations } from "../contexts/LanguageContext";

/** Props for the ToolCallTrace component. */
type ToolCallTraceProps = {
  readonly toolCalls: readonly ToolCallTraceType[];
  readonly isRunning?: boolean;
};

/** Get status icon and color. */
function getStatusDisplay(status: string) {
  switch (status) {
    case "success":
      return {
        icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
        color: "text-emerald-700 bg-emerald-50",
        label: "Success",
      };
    case "fallback":
      return {
        icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
        color: "text-amber-700 bg-amber-50",
        label: "Fallback",
      };
    case "failed":
      return {
        icon: <XCircle className="h-4 w-4 text-red-500" />,
        color: "text-red-700 bg-red-50",
        label: "Failed",
      };
    case "blocked":
      return {
        icon: <XCircle className="h-4 w-4 text-red-500" />,
        color: "text-red-700 bg-red-50",
        label: "Blocked",
      };
    default:
      return {
        icon: <Clock className="h-4 w-4 text-gray-400" />,
        color: "text-gray-700 bg-gray-50",
        label: "Pending",
      };
  }
}

/** Single tool call card. */
function ToolCallCard({
  call,
  index,
}: {
  readonly call: ToolCallTraceType;
  readonly index: number;
}) {
  const t = useTranslations();
  const [isExpanded, setIsExpanded] = useState(false);
  const statusDisplay = getStatusDisplay(call.status);

  return (
    <div className="rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-sm">
      <div
        className="flex cursor-pointer items-center gap-4 p-4"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-600">
          {index + 1}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-medium text-gray-900">
              {call.tool_name}
            </h3>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${statusDisplay.color}`}
            >
              {statusDisplay.icon}
              {statusDisplay.label}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-gray-600">{call.purpose}</p>
        </div>
        <div className="flex items-center gap-3">
          {call.latency_ms > 0 && (
            <span className="text-xs text-gray-500">{call.latency_ms}ms</span>
          )}
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-gray-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-400" />
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 px-4 pb-4">
          <div className="mt-3 grid gap-3 text-xs">
            <div>
              <p className="font-medium text-gray-700">{t.toolTrace.provider}</p>
              <p className="mt-1 rounded bg-gray-50 px-2 py-1.5 font-mono text-gray-600">
                {call.provider}
              </p>
            </div>

            <div>
              <p className="font-medium text-gray-700">{t.toolTrace.decisionImpact}</p>
              <p className="mt-1 rounded bg-gray-50 px-2 py-1.5 text-gray-600">
                {call.decision_impact}
              </p>
            </div>

            {call.command && call.command.length > 0 && (
              <div>
                <p className="font-medium text-gray-700">{t.toolTrace.command}</p>
                <p className="mt-1 rounded bg-gray-50 px-2 py-1.5 font-mono text-gray-600">
                  {call.command.join(" ")}
                </p>
              </div>
            )}

            <div>
              <p className="font-medium text-gray-700">{t.toolTrace.request}</p>
              <pre className="mt-1 overflow-auto rounded bg-gray-50 p-2 font-mono text-[11px] text-gray-600">
                {JSON.stringify(call.request, null, 2)}
              </pre>
            </div>

            <div>
              <p className="font-medium text-gray-700">{t.toolTrace.response}</p>
              <pre className="mt-1 overflow-auto rounded bg-gray-50 p-2 font-mono text-[11px] text-gray-600">
                {JSON.stringify(call.response, null, 2)}
              </pre>
            </div>

            {Object.keys(call.normalized).length > 0 && (
              <div>
                <p className="font-medium text-gray-700">{t.toolTrace.normalizedSignals}</p>
                <pre className="mt-1 overflow-auto rounded bg-gray-50 p-2 font-mono text-[11px] text-gray-600">
                  {JSON.stringify(call.normalized, null, 2)}
                </pre>
              </div>
            )}

            {call.error && (
              <div>
                <p className="font-medium text-red-700">{t.toolTrace.error}</p>
                <p className="mt-1 rounded bg-red-50 px-2 py-1.5 text-red-600">
                  {call.error}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ToolCallTracePanel({
  toolCalls,
  isRunning = false,
}: ToolCallTraceProps) {
  const t = useTranslations();

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-cyan-50 p-2">
            <Terminal className="h-5 w-5 text-cyan-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {t.toolTrace.title}
            </h2>
            <p className="text-sm text-gray-500">
              {t.toolTrace.subtitle}
            </p>
          </div>
        </div>
        {isRunning && (
          <span className="flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
            <Clock className="h-3 w-3 animate-pulse" />
            {t.toolTrace.executing}
          </span>
        )}
      </div>

      <div className="mt-5 space-y-3">
        {toolCalls.length > 0 ? (
          toolCalls.map((call, index) => (
            <ToolCallCard
              key={call.tool_name}
              call={call}
              index={index}
            />
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
            <Terminal className="mx-auto h-8 w-8 text-gray-400" />
            <p className="mt-2 text-sm text-gray-600">
              {t.toolTrace.runToSeeTraces}
            </p>
            <div className="mx-auto mt-4 grid max-w-xl gap-2 text-left text-xs text-gray-500 sm:grid-cols-3">
              <div className="rounded-md bg-white px-3 py-2">
                {t.toolTrace.balanceCheckStep}
              </div>
              <div className="rounded-md bg-white px-3 py-2">
                {t.toolTrace.routeLookupStep}
              </div>
              <div className="rounded-md bg-white px-3 py-2">
                {t.toolTrace.dryRunStep}
              </div>
            </div>
          </div>
        )}
      </div>

      {toolCalls.length > 0 && (
        <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
          <div className="flex items-center justify-between text-xs text-gray-600">
            <span>{t.toolTrace.totalCalls} {toolCalls.length}</span>
            <span>
              {t.toolTrace.successful}{" "}
              {toolCalls.filter((c) => c.status === "success").length}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
