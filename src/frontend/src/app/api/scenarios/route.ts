/**
 * API route for scenario metadata and data.
 * Provides scenario definitions and computed metrics for the dashboard.
 */

import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

import type { Scenario, ScenarioId } from "../../../lib/scenarios";
import { computeScenarioMetrics } from "../../../lib/scenarios";

const REPO_ROOT = path.resolve(process.cwd(), "..", "..");
const SCENARIOS_DIR = path.join(REPO_ROOT, "tests", "scenarios");

const SCENARIO_FILES: Record<ScenarioId, string> = {
  ai_team_runway_1500: "ai_team_runway_1500.json",
  hackathon_team_grant_5000: "hackathon_team_grant_5000.json",
  small_ai_startup_3m_runway: "small_ai_startup_3m_runway.json",
};

/** Load a scenario from its JSON file. */
function loadScenario(scenarioId: ScenarioId): Scenario | null {
  const fileName = SCENARIO_FILES[scenarioId];
  if (!fileName) return null;

  const filePath = path.join(SCENARIOS_DIR, fileName);
  if (!fs.existsSync(filePath)) return null;

  try {
    const content = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(content) as Scenario;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const scenarioId = url.searchParams.get("id") as ScenarioId | null;

    if (scenarioId) {
      const scenario = loadScenario(scenarioId);
      if (!scenario) {
        return NextResponse.json(
          { error: `Scenario not found: ${scenarioId}` },
          { status: 404 }
        );
      }

      const metrics = computeScenarioMetrics(scenario);
      return NextResponse.json({ scenario, metrics });
    }

    const scenarios = Object.keys(SCENARIO_FILES).map((id) => {
      const scenario = loadScenario(id as ScenarioId);
      if (!scenario) return null;
      const metrics = computeScenarioMetrics(scenario);
      return { scenario, metrics };
    }).filter(Boolean);

    return NextResponse.json({ scenarios });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
