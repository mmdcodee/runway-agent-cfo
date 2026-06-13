/**
 * Runway Agent CFO Dashboard - Phase 4
 * Product-focused UI for AI treasury management demonstration.
 */

"use client";

import { Activity, Loader2, AlertTriangle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import type { AgentRunResponse } from "../lib/agent-run";
import { runAgent } from "../lib/agent-run";
import { writePhase3Evidence } from "../lib/chain-write";
import {
  DEMO_AGENT_RUN,
  DEMO_DEPLOYMENT,
  DEMO_PHASE3_DECISION_RECORD,
  DEMO_SCENARIO,
} from "../lib/demo-snapshot";
import type { DeploymentSummary } from "../lib/deployment";
import { loadDeployment } from "../lib/deployment";
import type { Scenario, ScenarioId, ScenarioSummary } from "../lib/scenarios";
import { createScenarioSummary } from "../lib/scenarios";
import type { DecisionEvent } from "../lib/demo-events";
import {
  createInitialEvents,
  updateEventsFromRunResponse,
} from "../lib/demo-events";
import { useLanguage } from "../contexts/LanguageContext";

import { ScenarioSwitcher } from "../components/ScenarioSwitcher";
import { RunwayOverview } from "../components/RunwayOverview";
import { LiveDecisionStream } from "../components/LiveDecisionStream";
import { PolicyDashboard } from "../components/PolicyDashboard";
import { DryRunComparison } from "../components/DryRunComparison";
import { OnChainEvidence } from "../components/OnChainEvidence";
import { BenchmarkScorecard } from "../components/BenchmarkScorecard";
import { ToolCallTracePanel } from "../components/ToolCallTrace";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { ScenarioEditor } from "../components/ScenarioEditor";
import { ModelPlanPanel } from "../components/ModelPlanPanel";

/** Default scenario when none is loaded. */
const DEFAULT_SCENARIO: ScenarioId = "ai_team_runway_1500";

function createDemoDecisionEvents(): DecisionEvent[] {
  return updateEventsFromRunResponse(
    createInitialEvents(),
    DEMO_AGENT_RUN,
    DEMO_PHASE3_DECISION_RECORD
  );
}

export default function DashboardPage() {
  const { t } = useLanguage();
  const [selectedScenario, setSelectedScenario] =
    useState<ScenarioId>(DEFAULT_SCENARIO);
  const [scenarioSummary, setScenarioSummary] =
    useState<ScenarioSummary | null>(createScenarioSummary(DEMO_SCENARIO));
  const [scenarioLoading, setScenarioLoading] = useState(false);
  const [scenarioError, setScenarioError] = useState<string | null>(null);

  const [deployment, setDeployment] =
    useState<DeploymentSummary | null>(DEMO_DEPLOYMENT);
  const [deploymentLoading, setDeploymentLoading] = useState(false);

  const [agentRun, setAgentRun] =
    useState<AgentRunResponse | null>(DEMO_AGENT_RUN);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [chainWriting, setChainWriting] = useState(false);
  const [chainWriteError, setChainWriteError] = useState<string | null>(null);
  const [currentRunRecorded, setCurrentRunRecorded] = useState(true);

  const [decisionEvents, setDecisionEvents] = useState<DecisionEvent[]>(
    createDemoDecisionEvents()
  );

  const hasPhase3BenchmarkRecord = Boolean(
    deployment?.transactions.some((tx) => tx.label === "phase3.recordBenchmark")
  );
  /** Load scenario data from API. */
  const loadScenario = useCallback(async (scenarioId: ScenarioId) => {
    setScenarioLoading(true);
    setScenarioError(null);
    try {
      const res = await fetch(`/api/scenarios?id=${scenarioId}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Failed to load scenario");
      }
      const data = await res.json();
      setScenarioSummary(createScenarioSummary(data.scenario));
    } catch (err) {
      if (scenarioId === DEFAULT_SCENARIO) {
        setScenarioSummary(createScenarioSummary(DEMO_SCENARIO));
        setScenarioError(null);
      } else {
        setScenarioError(
          err instanceof Error ? err.message : "Failed to load scenario"
        );
      }
    } finally {
      setScenarioLoading(false);
    }
  }, []);

  /** Apply live demo edits and clear stale run output. */
  const handleScenarioEdit = useCallback((scenario: Scenario) => {
    setScenarioSummary(createScenarioSummary(scenario));
    setAgentRun(null);
    setRunError(null);
    setChainWriteError(null);
    setCurrentRunRecorded(false);
    setDecisionEvents(createInitialEvents());
  }, []);

  /** Handle scenario switch. */
  const handleScenarioSwitch = useCallback(
    (scenarioId: ScenarioId) => {
      setSelectedScenario(scenarioId);
      setAgentRun(null);
      setRunError(null);
      setChainWriteError(null);
      setCurrentRunRecorded(false);
      setDecisionEvents(createInitialEvents());
      loadScenario(scenarioId);
    },
    [loadScenario]
  );

  /** Run agent with selected scenario. */
  const handleRun = useCallback(
    async (executor: "mock" | "byreal_cli" = "mock") => {
      setRunning(true);
      setRunError(null);
      setChainWriteError(null);
      setCurrentRunRecorded(false);
      const initialEvents = createInitialEvents();
      setDecisionEvents(initialEvents);

      const result = await runAgent(
        selectedScenario,
        executor,
        scenarioSummary?.scenario,
        executor === "byreal_cli" ? "openai" : "deterministic"
      );
      if (result) {
        setAgentRun(result);
        setDecisionEvents(updateEventsFromRunResponse(initialEvents, result));
      } else {
        setRunError(
          `${t.header.agentRunFailed} Public demo keeps showing the latest recorded Phase 3 snapshot.`
        );
        if (selectedScenario === DEFAULT_SCENARIO) {
          setAgentRun(DEMO_AGENT_RUN);
          setCurrentRunRecorded(true);
          setDecisionEvents(createDemoDecisionEvents());
        }
      }
      setRunning(false);
    },
    [selectedScenario, scenarioSummary, t.header.agentRunFailed]
  );

  /** Write the latest Phase 3 evidence to Mantle and verify the read-back. */
  const handleWritePhase3 = useCallback(async () => {
    if (!agentRun || chainWriting) {
      return;
    }

    setChainWriting(true);
    setChainWriteError(null);
    try {
      const result = await writePhase3Evidence();
      setDeployment(result.deployment);
      setCurrentRunRecorded(true);

      const decisionTx = result.deployment.transactions.find(
        (tx) => tx.label === "phase3.recordDecision"
      );
      setDecisionEvents((events) =>
        updateEventsFromRunResponse(
          events,
          agentRun,
          decisionTx
            ? {
                txHash: decisionTx.hash,
                explorerUrl: decisionTx.explorerUrl,
              }
            : undefined
        )
      );
    } catch (err) {
      setChainWriteError(
        err instanceof Error ? err.message : "Failed to write evidence to Mantle"
      );
      setCurrentRunRecorded(false);
    } finally {
      setChainWriting(false);
    }
  }, [agentRun, chainWriting]);

  // Load initial scenario and deployment data.
  useEffect(() => {
    loadScenario(selectedScenario);
  }, [selectedScenario, loadScenario]);

  useEffect(() => {
    let cancelled = false;
    loadDeployment().then((data) => {
      if (!cancelled) {
        setDeployment(data ?? DEMO_DEPLOYMENT);
        setDeploymentLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="flex flex-col gap-4 border-b border-gray-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                {t.header.track}
              </span>
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                {t.header.network}
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-bold text-gray-900">
              {t.header.title}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-600">
              {t.header.description}
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 lg:items-end">
            <div className="flex items-center gap-3">
              <LanguageSwitcher />
              <ScenarioSwitcher
                disabled={running}
                onSelect={handleScenarioSwitch}
                selectedId={selectedScenario}
              />
            </div>
            <div className="flex gap-2">
              <button
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-gray-900 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={running || scenarioLoading}
                onClick={() => handleRun("mock")}
                type="button"
              >
                {running ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Activity className="h-4 w-4" />
                )}
                {running ? t.header.running : t.header.runMockPlan}
              </button>
              <button
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-blue-200 bg-white px-4 text-sm font-medium text-blue-700 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={running || scenarioLoading}
                onClick={() => handleRun("byreal_cli")}
                type="button"
              >
                {running ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Activity className="h-4 w-4" />
                )}
                {running ? t.header.running : t.header.runRealByreal}
              </button>
            </div>
            {runError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                <p className="text-xs text-red-700">{runError}</p>
              </div>
            )}
          </div>
        </header>

        {/* Runway Overview */}
        {scenarioSummary && <RunwayOverview summary={scenarioSummary} />}

        {/* Editable demo inputs */}
        {scenarioSummary && (
          <ScenarioEditor
            disabled={running}
            onChange={handleScenarioEdit}
            scenario={scenarioSummary.scenario}
          />
        )}

        {/* Live Decision Stream */}
        <LiveDecisionStream events={decisionEvents} isRunning={running} />

        {/* Model Planner */}
        <ModelPlanPanel agentRun={agentRun} isRunning={running} />

        {/* Policy Dashboard and Tool Call Trace */}
        <section className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <PolicyDashboard
            allowedAssets={
              scenarioSummary?.scenario.policy.allowed_assets ?? []
            }
            manualApprovalUsd={
              scenarioSummary?.scenario.policy
                .manual_approval_threshold_usd ?? 0
            }
            maxActionUsd={
              scenarioSummary?.scenario.policy.max_single_action_usd ?? 0
            }
            maxSlippageBps={
              scenarioSummary?.scenario.policy.max_slippage_bps ?? 0
            }
            policyResult={agentRun?.policy_result ?? null}
          />
          <ToolCallTracePanel
            isRunning={running}
            toolCalls={agentRun?.tool_calls ?? []}
          />
        </section>

        {/* Dry-run Comparison and On-chain Evidence */}
        <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          {scenarioSummary && (
            <DryRunComparison agentRun={agentRun} summary={scenarioSummary} />
          )}
          <OnChainEvidence
            canWritePhase3={Boolean(agentRun) && !currentRunRecorded}
            currentRunRecorded={currentRunRecorded}
            deployment={deployment}
            hasCurrentRun={Boolean(agentRun)}
            isLoading={deploymentLoading}
            isWritingPhase3={chainWriting}
            onWritePhase3={handleWritePhase3}
            writeError={chainWriteError}
          />
        </section>

        {/* Benchmark Scorecard */}
        <BenchmarkScorecard
          agentRun={agentRun}
          benchmark={agentRun?.benchmark}
          isRecorded={
            Boolean(agentRun?.benchmark)
              ? currentRunRecorded
              : hasPhase3BenchmarkRecord
          }
        />

        {/* Footer */}
        <footer className="border-t border-gray-200 pt-6 text-center">
          <p className="text-xs text-gray-500">{t.footer.copyright}</p>
        </footer>
      </div>
    </main>
  );
}
