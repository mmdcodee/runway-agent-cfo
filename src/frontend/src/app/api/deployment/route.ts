import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(process.cwd(), "..", "..");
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

export async function GET() {
  try {
    if (!fs.existsSync(DEPLOYMENT_PATH)) {
      return NextResponse.json(
        { error: "No deployment found. Run: npm run deploy:mantle" },
        { status: 404 }
      );
    }

    const deployment = JSON.parse(fs.readFileSync(DEPLOYMENT_PATH, "utf-8"));
    const explorerUrl = deployment.explorerUrl ?? "";

    let agentId: string | undefined;
    let intentId: string | undefined;
    const transactions: { label: string; hash: string; explorerUrl: string }[] = [];

    if (fs.existsSync(DEMO_FLOW_PATH)) {
      const demoFlow = JSON.parse(fs.readFileSync(DEMO_FLOW_PATH, "utf-8"));
      agentId = demoFlow.agentId;
      intentId = demoFlow.intentId;

      const txMap = demoFlow.transactions ?? {};
      const explorerBaseUrl =
        demoFlow.explorerBaseUrl ?? deployment.explorerUrl?.replace(/\/address\/.*/, "");
      appendTransactions(transactions, txMap, explorerBaseUrl, "phase2");
    }

    if (fs.existsSync(PHASE3_FLOW_PATH)) {
      const phase3Flow = JSON.parse(fs.readFileSync(PHASE3_FLOW_PATH, "utf-8"));
      agentId = phase3Flow.agentId ?? agentId;
      intentId = phase3Flow.intentId ?? intentId;

      const txMap = phase3Flow.transactions ?? {};
      const explorerBaseUrl =
        phase3Flow.explorerBaseUrl ?? deployment.explorerUrl?.replace(/\/address\/.*/, "");
      appendTransactions(transactions, txMap, explorerBaseUrl, "phase3");
    }

    return NextResponse.json({
      contractAddress: deployment.address,
      explorerUrl,
      agentId,
      intentId,
      transactions,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load deployment data" },
      { status: 500 }
    );
  }
}
