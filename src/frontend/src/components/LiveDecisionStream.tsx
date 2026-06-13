/**
 * Live Decision Stream component.
 * Displays agent decision timeline with status indicators.
 */

"use client";

import {
  MessageSquare,
  Terminal,
  Shield,
  FileCheck,
  Link,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Loader2,
} from "lucide-react";

import type { DecisionEvent, EventStatus } from "../lib/demo-events";
import { formatTimestamp, getEventStatusColor } from "../lib/demo-events";
import { useTranslations } from "../contexts/LanguageContext";

/** Props for the LiveDecisionStream component. */
type LiveDecisionStreamProps = {
  readonly events: readonly DecisionEvent[];
  readonly isRunning?: boolean;
};

/** Get icon for event category. */
function getCategoryIcon(category: string) {
  switch (category) {
    case "intent":
      return <MessageSquare className="h-4 w-4" />;
    case "tool":
      return <Terminal className="h-4 w-4" />;
    case "policy":
      return <Shield className="h-4 w-4" />;
    case "evidence":
      return <FileCheck className="h-4 w-4" />;
    case "chain":
      return <Link className="h-4 w-4" />;
    default:
      return <Clock className="h-4 w-4" />;
  }
}

/** Get status icon with appropriate styling. */
function getStatusIcon(status: EventStatus) {
  switch (status) {
    case "pending":
      return <Clock className="h-4 w-4 text-gray-400" />;
    case "running":
      return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
    case "success":
      return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
    case "warning":
      return <AlertTriangle className="h-4 w-4 text-amber-500" />;
    case "blocked":
      return <XCircle className="h-4 w-4 text-red-500" />;
    default:
      return <Clock className="h-4 w-4 text-gray-400" />;
  }
}

/** Get event title based on locale. */
function getEventTitle(event: DecisionEvent, t: ReturnType<typeof useTranslations>) {
  switch (event.id) {
    case "intent-received":
      return t.decisionStream.intentReceived;
    case "treasury-inspected":
      return t.decisionStream.treasuryInspected;
    case "pool-checked":
      return t.decisionStream.poolChecked;
    case "swap-previewed":
      return t.decisionStream.swapPreviewed;
    case "policy-evaluated":
      return t.decisionStream.policyEvaluated;
    case "evidence-hashed":
      return t.decisionStream.evidenceHashed;
    case "mantle-updated":
      return t.decisionStream.mantleUpdated;
    default:
      return event.title;
  }
}

/** Get event description based on locale. */
function getEventDescription(event: DecisionEvent, t: ReturnType<typeof useTranslations>) {
  switch (event.id) {
    case "intent-received":
      return t.decisionStream.intentReceivedDesc;
    case "treasury-inspected":
      return t.decisionStream.treasuryInspectedDesc;
    case "pool-checked":
      return t.decisionStream.poolCheckedDesc;
    case "swap-previewed":
      return t.decisionStream.swapPreviewedDesc;
    case "policy-evaluated":
      return t.decisionStream.policyEvaluatedDesc;
    case "evidence-hashed":
      return t.decisionStream.evidenceHashedDesc;
    case "mantle-updated":
      return t.decisionStream.mantleUpdatedDesc;
    default:
      return event.description;
  }
}

export function LiveDecisionStream({
  events,
  isRunning = false,
}: LiveDecisionStreamProps) {
  const t = useTranslations();

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-50 p-2">
            <Terminal className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {t.decisionStream.title}
            </h2>
            <p className="text-sm text-gray-500">
              {t.decisionStream.subtitle}
            </p>
          </div>
        </div>
        {isRunning && (
          <span className="flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
            <Loader2 className="h-3 w-3 animate-spin" />
            {t.decisionStream.processing}
          </span>
        )}
      </div>

      <div className="mt-6 flow-root">
        <ul className="-mb-8">
          {events.map((event, eventIdx) => {
            const isLast = eventIdx === events.length - 1;
            const statusColor = getEventStatusColor(event.status);

            return (
              <li key={event.id}>
                <div className="relative pb-8">
                  {!isLast && (
                    <span
                      className="absolute left-5 top-5 -ml-px h-full w-0.5 bg-gray-200"
                      aria-hidden="true"
                    />
                  )}
                  <div className="relative flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-2 ring-gray-200">
                      {getStatusIcon(event.status)}
                    </div>
                    <div className="flex-1 rounded-lg border border-gray-100 bg-gray-50 p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={statusColor}>
                            {getCategoryIcon(event.category)}
                          </span>
                          <h3 className="text-sm font-medium text-gray-900">
                            {getEventTitle(event, t)}
                          </h3>
                        </div>
                        <span className="text-xs text-gray-500">
                          {formatTimestamp(event.timestamp)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-gray-600">
                        {getEventDescription(event, t)}
                      </p>
                      {event.detail && (
                        <p className="mt-2 text-xs font-mono text-gray-500">
                          {event.detail}
                        </p>
                      )}
                      {event.riskScore !== undefined && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-xs font-medium text-gray-700">
                            {t.decisionStream.riskScore}:
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-xs font-semibold ${
                              event.riskScore < 30
                                ? "bg-emerald-100 text-emerald-700"
                                : event.riskScore < 60
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-red-100 text-red-700"
                            }`}
                          >
                            {event.riskScore}
                          </span>
                        </div>
                      )}
                      {event.txHash && (
                        <a
                          className="mt-2 inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800"
                          href={event.explorerUrl}
                          rel="noreferrer"
                          target="_blank"
                        >
                          <Link className="h-3 w-3" />
                          {t.common.viewOnExplorer}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
