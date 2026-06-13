/**
 * API route for Phase 3 evidence data.
 * Provides access to tool execution evidence and policy decisions.
 */

import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(process.cwd(), "..", "..");
const EVIDENCE_DIR = path.join(REPO_ROOT, "reports", "evidence");
const ALLOWED_PHASES = new Set(["phase3"]);
const ALLOWED_SCENARIOS = new Set([
  "ai_team_runway_1500",
  "hackathon_team_grant_5000",
  "small_ai_startup_3m_runway",
]);

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const phase = url.searchParams.get("phase") ?? "phase3";
    const scenarioId = url.searchParams.get("scenarioId") ?? "ai_team_runway_1500";

    if (!ALLOWED_PHASES.has(phase)) {
      return NextResponse.json(
        { error: `Unsupported evidence phase: ${phase}` },
        { status: 400 }
      );
    }
    if (!ALLOWED_SCENARIOS.has(scenarioId)) {
      return NextResponse.json(
        { error: `Unsupported scenarioId: ${scenarioId}` },
        { status: 400 }
      );
    }

    const fileName = `${phase}_${scenarioId}.json`;
    const filePath = path.join(EVIDENCE_DIR, fileName);

    if (!fs.existsSync(filePath)) {
      return NextResponse.json(
        {
          error: `Evidence file not found: ${fileName}`,
          hint: `Run the agent with --evidence-out reports/evidence/${fileName}`,
        },
        { status: 404 }
      );
    }

    const content = fs.readFileSync(filePath, "utf-8");
    const evidence = JSON.parse(content);

    return NextResponse.json(evidence);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
