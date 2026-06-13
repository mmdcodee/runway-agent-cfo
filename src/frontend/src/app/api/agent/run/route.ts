import { NextResponse } from "next/server";
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const REPO_ROOT = path.resolve(process.cwd(), "..", "..");
const PYTHON = "D:/anaconda3/envs/mantle-tt-2026/python.exe";
const AGENT_TIMEOUT_MS = 120_000;
const AGENT_MAX_BUFFER_BYTES = 10 * 1024 * 1024;
const ERROR_SNIPPET_LENGTH = 2_000;
const PROJECT_ENV_KEYS = new Set([
  "AGENT_ENV",
  "AGENT_NAME",
  "AGENT_VERSION",
  "EVIDENCE_BASE_URI",
  "PLANNER_MODE",
  "OPENAI_API_KEY",
  "OPENAI_API_BASE_URL",
  "OPENAI_API_MODE",
  "OPENAI_MODEL",
  "OPENAI_PLANNER_ENABLED",
  "OPENAI_PLANNER_TIMEOUT_SECONDS",
  "OPENAI_PROMPT_VERSION",
  "TOOL_EXECUTOR",
  "BYREAL_CLI_PATH",
  "BYREAL_TIMEOUT_SECONDS",
  "BYREAL_ENABLE_EXECUTION",
  "BYREAL_ALLOW_FALLBACK",
  "BYREAL_RAW_OUTPUT_DIR",
  "BYREAL_TOKEN_MINTS",
  "SOLANA_RPC_URL",
  "BYREAL_WALLET_PROFILE",
  "RUNWAY_MAX_ACTION_USD",
  "RUNWAY_REQUIRE_CONFIRMATION_USD",
  "RUNWAY_ALLOWED_ASSETS",
]);
const ALLOWED_SCENARIOS: Record<string, string> = {
  ai_team_runway_1500: "tests/scenarios/ai_team_runway_1500.json",
  hackathon_team_grant_5000: "tests/scenarios/hackathon_team_grant_5000.json",
  small_ai_startup_3m_runway: "tests/scenarios/small_ai_startup_3m_runway.json",
};
const ALLOWED_EXECUTORS = new Set(["mock", "byreal_cli"]);
const ALLOWED_PLANNERS = new Set(["deterministic", "openai"]);

function loadProjectEnv(): Record<string, string> {
  const envPath = path.join(REPO_ROOT, ".env");
  if (!fs.existsSync(envPath)) {
    return {};
  }

  const loaded: Record<string, string> = {};
  const content = fs.readFileSync(envPath, "utf-8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const match = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
    if (!match || !PROJECT_ENV_KEYS.has(match[1])) {
      continue;
    }

    loaded[match[1]] = unquoteEnvValue(match[2]);
  }
  return loaded;
}

function unquoteEnvValue(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function formatAgentError(err: unknown) {
  if (!(err instanceof Error)) {
    return { error: "Unknown error" };
  }

  const childError = err as Error & {
    code?: string | number;
    signal?: string;
    stderr?: string;
    stdout?: string;
  };

  return {
    error: childError.message,
    code: childError.code,
    signal: childError.signal,
    stderr: trimSnippet(childError.stderr),
    stdout: trimSnippet(childError.stdout),
  };
}

function trimSnippet(value?: string): string | undefined {
  if (!value) {
    return undefined;
  }
  return value.length > ERROR_SNIPPET_LENGTH
    ? `${value.slice(0, ERROR_SNIPPET_LENGTH)}...`
    : value;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const scenarioId = String(body.scenarioId ?? "ai_team_runway_1500");
    const executor = String(body.executor ?? "mock");
    const planner = String(body.planner ?? "deterministic");
    const scenarioPayload = body.scenario;

    if (!scenarioPayload && !ALLOWED_SCENARIOS[scenarioId]) {
      return NextResponse.json({ error: "Unsupported scenarioId" }, { status: 400 });
    }
    if (!ALLOWED_EXECUTORS.has(executor)) {
      return NextResponse.json({ error: "Unsupported executor" }, { status: 400 });
    }
    if (!ALLOWED_PLANNERS.has(planner)) {
      return NextResponse.json({ error: "Unsupported planner" }, { status: 400 });
    }

    let fullScenarioPath: string;
    if (scenarioPayload) {
      const runtimeDir = path.join(REPO_ROOT, "reports", "runtime");
      fs.mkdirSync(runtimeDir, { recursive: true });
      fullScenarioPath = path.join(runtimeDir, `scenario_${scenarioId}.json`);
      fs.writeFileSync(
        fullScenarioPath,
        `${JSON.stringify(scenarioPayload, null, 2)}\n`,
        "utf-8"
      );
    } else {
      const scenarioPath = ALLOWED_SCENARIOS[scenarioId];
      fullScenarioPath = path.join(REPO_ROOT, scenarioPath);
    }
    const evidencePath = path.resolve(
      REPO_ROOT,
      "reports",
      "evidence",
      `phase3_${scenarioId}.json`
    );

    const args = [
      "-m", "runway_agent.main",
      "--scenario", fullScenarioPath,
      "--evidence-out", evidencePath,
      "--executor", executor,
      "--planner", planner,
      "--json-only",
    ];

    const { stdout } = await execFileAsync(PYTHON, args, {
      cwd: REPO_ROOT,
      timeout: AGENT_TIMEOUT_MS,
      maxBuffer: AGENT_MAX_BUFFER_BYTES,
      env: {
        ...process.env,
        ...loadProjectEnv(),
        PYTHONPATH: path.join(REPO_ROOT, "src", "agent"),
      },
    });

    const response = JSON.parse(stdout);
    return NextResponse.json(response);
  } catch (err: unknown) {
    return NextResponse.json(formatAgentError(err), { status: 500 });
  }
}
