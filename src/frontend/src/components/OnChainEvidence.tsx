/**
 * On-chain Evidence component.
 * Displays Mantle blockchain records grouped by phase.
 */

"use client";

import {
  Link,
  ExternalLink,
  Copy,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { useState } from "react";

import type { DeploymentSummary } from "../lib/deployment";
import { shortHash } from "../lib/deployment";
import { useTranslations } from "../contexts/LanguageContext";

/** Props for the OnChainEvidence component. */
type OnChainEvidenceProps = {
  readonly deployment: DeploymentSummary | null;
  readonly isLoading: boolean;
  readonly canWritePhase3: boolean;
  readonly isWritingPhase3: boolean;
  readonly writeError: string | null;
  readonly hasCurrentRun: boolean;
  readonly currentRunRecorded: boolean;
  readonly onWritePhase3: () => void;
};

/** Transaction group by phase. */
type TransactionGroup = {
  readonly phase: string;
  readonly label: string;
  readonly description: string;
  readonly transactions: readonly {
    readonly label: string;
    readonly hash: string;
    readonly explorerUrl: string;
  }[];
};

/** Copy button with feedback. */
function CopyButton({ text }: { readonly text: string }) {
  const t = useTranslations();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      className="rounded p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
      onClick={handleCopy}
      title={t.common.copyToClipboard}
      type="button"
    >
      {copied ? (
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

export function OnChainEvidence({
  canWritePhase3,
  currentRunRecorded,
  deployment,
  hasCurrentRun,
  isLoading,
  isWritingPhase3,
  onWritePhase3,
  writeError,
}: OnChainEvidenceProps) {
  const t = useTranslations();

  if (isLoading) {
    return (
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-indigo-50 p-2">
            <Link className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {t.onChain.title}
            </h2>
            <p className="text-sm text-gray-500">{t.onChain.loading}</p>
          </div>
        </div>
      </section>
    );
  }

  if (!deployment) {
    return (
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-indigo-50 p-2">
            <Link className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {t.onChain.title}
            </h2>
            <p className="text-sm text-gray-500">{t.onChain.noDeployment}</p>
          </div>
        </div>
        <div className="mt-4 rounded-lg border border-dashed border-gray-300 p-4 text-center">
          <p className="text-sm text-gray-600">
            {t.onChain.runDeployScript}
          </p>
          <code className="mt-2 block rounded bg-gray-100 px-3 py-1.5 text-xs font-mono text-gray-700">
            npm run deploy:mantle
          </code>
        </div>
      </section>
    );
  }

  const phase2Txs = deployment.transactions.filter((tx) =>
    tx.label.startsWith("phase2.")
  );
  const phase3Txs = deployment.transactions.filter((tx) =>
    tx.label.startsWith("phase3.")
  );
  const hasHistoricalPhase3Record = phase3Txs.length > 0;

  const groups: TransactionGroup[] = [
    {
      phase: "phase2",
      label: t.onChain.phase2Title,
      description: t.onChain.phase2Desc,
      transactions: phase2Txs,
    },
    {
      phase: "phase3",
      label: t.onChain.phase3Title,
      description: t.onChain.phase3Desc,
      transactions: phase3Txs,
    },
  ];

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-indigo-50 p-2">
            <Link className="h-5 w-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {t.onChain.title}
            </h2>
            <p className="text-sm text-gray-500">
              {t.onChain.subtitle}
            </p>
          </div>
        </div>
        <button
          className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium leading-5 text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600 sm:w-auto sm:px-4"
          disabled={!canWritePhase3 || isWritingPhase3}
          onClick={onWritePhase3}
          title={
            hasCurrentRun
              ? t.onChain.writeLatestTitle
              : t.onChain.runAgentFirstTitle
          }
          type="button"
        >
          {isWritingPhase3 ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UploadCloud className="h-4 w-4" />
          )}
          {isWritingPhase3
            ? t.onChain.writingAndVerifying
            : t.onChain.writeAndVerify}
        </button>
      </div>

      {hasCurrentRun && (
        <div
          className={`mt-4 rounded-lg border p-3 ${
            currentRunRecorded
              ? "border-emerald-200 bg-emerald-50"
              : "border-amber-200 bg-amber-50"
          }`}
        >
          <div className="flex items-start gap-2">
            {currentRunRecorded ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            )}
            <p
              className={`min-w-0 text-xs font-medium leading-5 ${
                currentRunRecorded ? "text-emerald-800" : "text-amber-800"
              }`}
            >
              {currentRunRecorded
                ? t.onChain.currentRunRecorded
                : t.onChain.currentRunPending}
            </p>
          </div>
          {!currentRunRecorded && (
            <p className="mt-1 text-xs leading-5 text-amber-700">
              {t.onChain.currentRunPendingDesc}
            </p>
          )}
        </div>
      )}

      {!hasCurrentRun && hasHistoricalPhase3Record && (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <p className="min-w-0 text-xs font-medium leading-5 text-blue-800">
              {t.onChain.historicalPhase3Record}
            </p>
          </div>
        </div>
      )}

      {writeError && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>
              <p className="text-xs font-medium text-red-800">
                {t.onChain.writeFailed}
              </p>
              <pre className="mt-1 max-h-36 overflow-auto whitespace-pre-wrap break-words text-[11px] leading-5 text-red-700">
                {writeError}
              </pre>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-600">{t.onChain.contract}</p>
            <a
              className="mt-1 flex items-center gap-1 font-mono text-sm text-blue-600 hover:text-blue-800"
              href={deployment.explorerUrl}
              rel="noreferrer"
              target="_blank"
            >
              {shortHash(deployment.contractAddress)}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <CopyButton text={deployment.contractAddress} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs font-medium text-gray-600">{t.onChain.agentId}</p>
            <p className="mt-1 font-mono text-sm text-gray-900">
              {deployment.agentId ?? (
                <span className="text-gray-400">{t.common.pending}</span>
              )}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-gray-600">{t.onChain.intentId}</p>
            <p className="mt-1 font-mono text-sm text-gray-900">
              {deployment.intentId ?? (
                <span className="text-gray-400">{t.common.pending}</span>
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {groups.map((group) => (
          <div key={group.phase}>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-gray-900">
                {group.label}
              </h3>
              {group.transactions.length === 0 && (
                <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                  <Clock className="h-3 w-3" />
                  {t.onChain.pending}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-gray-500">{group.description}</p>

            {group.transactions.length > 0 ? (
              <div className="mt-2 space-y-2">
                {group.transactions.map((tx) => (
                  <div
                    key={tx.label}
                    className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-gray-600">
                        {tx.label.replace(`${group.phase}.`, "")}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        className="flex items-center gap-1 font-mono text-xs text-blue-600 hover:text-blue-800"
                        href={tx.explorerUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {shortHash(tx.hash)}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <CopyButton text={tx.hash} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-2 rounded-lg border border-dashed border-gray-300 p-3 text-center">
                <p className="text-xs text-gray-600">
                  {t.onChain.runPhase3Script}
                </p>
                <code className="mt-1 block rounded bg-gray-100 px-2 py-1 text-[11px] font-mono text-gray-700">
                  npm run phase3:write
                </code>
              </div>
            )}
          </div>
        ))}
      </div>

      {currentRunRecorded && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <p className="text-xs font-medium text-emerald-800">
            {t.onChain.phase3EvidenceRecorded}
          </p>
        </div>
      )}
    </section>
  );
}
