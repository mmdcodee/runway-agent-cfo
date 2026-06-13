import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const execFileAsync = promisify(execFile);
const REPO_ROOT = resolveRepoRoot(process.cwd());
const SCRIPT_TIMEOUT_MS = 300_000;
const SCRIPT_MAX_BUFFER_BYTES = 10 * 1024 * 1024;
const ERROR_SNIPPET_LENGTH = 3_000;

const DEPLOYMENT_PATH = path.join(
  REPO_ROOT,
  "deployments",
  "mantle-testnet",
  "RunwayPolicyRegistry.json"
);
const DEMO_FLOW_PATH = path.join(
  REPO_ROOT,
  "deployments",
  "mantle-testnet",
  "demo-flow-ai-team-runway-1500.json"
);
const PHASE3_FLOW_PATH = path.join(
  REPO_ROOT,
  "deployments",
  "mantle-testnet",
  "phase3-flow-ai-team-runway-1500.json"
);
const PHASE3_EVIDENCE_PATH = path.join(
  REPO_ROOT,
  "reports",
  "evidence",
  "phase3_ai_team_runway_1500.json"
);

type ScriptResult = {
  readonly script: string;
  readonly stdout: string;
  readonly stderr: string;
};

type Phase3Script = {
  readonly label: string;
  readonly fileName: string;
};

const PHASE3_WRITE_SCRIPT: Phase3Script = {
  label: "phase3:write",
  fileName: "write-phase3-flow.mjs",
};
const PHASE3_VERIFY_SCRIPT: Phase3Script = {
  label: "phase3:verify",
  fileName: "verify-phase3-flow.mjs",
};

function resolveRepoRoot(startDir: string): string {
  let currentDir = startDir;

  while (true) {
    const packagePath = path.join(currentDir, "package.json");
    if (fs.existsSync(packagePath)) {
      try {
        const packageJson = JSON.parse(fs.readFileSync(packagePath, "utf-8"));
        if (packageJson.name === "runway-agent-cfo") {
          return currentDir;
        }
      } catch {
        // Keep walking upward if an unrelated package file is unreadable.
      }
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      return path.resolve(startDir, "..", "..");
    }
    currentDir = parentDir;
  }
}

function appendTransactions(
  transactions: { label: string; hash: string; explorerUrl: string }[],
  txMap: Record<string, string>,
  explorerBaseUrl: string,
  prefix: string
) {
  for (const [label, hash] of Object.entries(txMap)) {
    transactions.push({
      label: `${prefix}.${label}`,
      hash,
      explorerUrl: `${explorerBaseUrl}/tx/${hash}`,
    });
  }
}

function loadPhase3DeploymentSummary() {
  const deployment = JSON.parse(fs.readFileSync(DEPLOYMENT_PATH, "utf-8"));
  const transactions: { label: string; hash: string; explorerUrl: string }[] = [];
  let agentId: string | undefined;
  let intentId: string | undefined;

  if (fs.existsSync(DEMO_FLOW_PATH)) {
    const demoFlow = JSON.parse(fs.readFileSync(DEMO_FLOW_PATH, "utf-8"));
    agentId = demoFlow.agentId;
    intentId = demoFlow.intentId;
    appendTransactions(
      transactions,
      demoFlow.transactions ?? {},
      demoFlow.explorerBaseUrl ??
        deployment.explorerUrl?.replace(/\/address\/.*/, "") ??
        "",
      "phase2"
    );
  }

  const phase3Flow = JSON.parse(fs.readFileSync(PHASE3_FLOW_PATH, "utf-8"));
  agentId = phase3Flow.agentId ?? agentId;
  intentId = phase3Flow.intentId ?? intentId;

  appendTransactions(
    transactions,
    phase3Flow.transactions ?? {},
    phase3Flow.explorerBaseUrl ??
      deployment.explorerUrl?.replace(/\/address\/.*/, "") ??
      "",
    "phase3"
  );

  return {
    contractAddress: deployment.address,
    explorerUrl: deployment.explorerUrl ?? "",
    agentId,
    intentId,
    transactions,
  };
}

function createChildEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    NODE_ENV: process.env.NODE_ENV ?? "development",
  };

  for (const [key, value] of Object.entries(process.env)) {
    if (
      value === undefined ||
      key.includes("\u0000") ||
      value.includes("\u0000")
    ) {
      continue;
    }
    env[key] = value;
  }

  return env;
}

async function runNodeScript(script: Phase3Script): Promise<ScriptResult> {
  const scriptPath = path.join(REPO_ROOT, "scripts", script.fileName);
  const { stdout, stderr } = await execFileAsync(process.execPath, [scriptPath], {
    cwd: REPO_ROOT,
    timeout: SCRIPT_TIMEOUT_MS,
    maxBuffer: SCRIPT_MAX_BUFFER_BYTES,
    env: createChildEnv(),
  });
  return { script: script.label, stdout, stderr };
}

function formatError(err: unknown, completed: readonly ScriptResult[]) {
  if (!(err instanceof Error)) {
    return { error: "Unknown chain write error", completed };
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
    completed,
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

export async function POST() {
  const completed: ScriptResult[] = [];

  try {
    if (!fs.existsSync(PHASE3_EVIDENCE_PATH)) {
      return NextResponse.json(
        {
          error:
            "Phase 3 evidence not found. Run the real Byreal agent flow before writing to Mantle.",
        },
        { status: 400 }
      );
    }

    completed.push(await runNodeScript(PHASE3_WRITE_SCRIPT));
    completed.push(await runNodeScript(PHASE3_VERIFY_SCRIPT));

    return NextResponse.json({
      ok: true,
      deployment: loadPhase3DeploymentSummary(),
      scripts: completed,
    });
  } catch (err: unknown) {
    return NextResponse.json(formatError(err, completed), { status: 500 });
  }
}
