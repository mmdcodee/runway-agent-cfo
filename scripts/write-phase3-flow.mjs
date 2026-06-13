import {
  createPublicClient,
  createWalletClient,
  decodeEventLog,
  http,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { chainConfig, deployerPrivateKey } from "./lib/config.mjs";
import { bytes32Hash } from "./lib/hash.mjs";
import { readFirstJson, readJson, writeJson } from "./lib/io.mjs";

const account = privateKeyToAccount(deployerPrivateKey);
const mantleChain = {
  id: chainConfig.id,
  name: chainConfig.name,
  nativeCurrency: { name: "Mantle", symbol: "MNT", decimals: 18 },
  rpcUrls: { default: { http: [chainConfig.rpcUrl] } },
};

const publicClient = createPublicClient({
  chain: mantleChain,
  transport: http(chainConfig.rpcUrl),
});
const walletClient = createWalletClient({
  account,
  chain: mantleChain,
  transport: http(chainConfig.rpcUrl),
});

const deployment = readJson("deployments/mantle-testnet/RunwayPolicyRegistry.json");
const evidenceResult = readFirstJson([
  "reports/evidence/phase3_ai_team_runway_1500.json",
  "examples/evidence/phase3_ai_team_runway_1500.json",
]);
const evidence = evidenceResult.data;
const abi = readJson("src/contracts/registry-abi.json");
const registryAddress = deployment.address.toLowerCase();

function decodeRequiredEvent(receipt, eventName) {
  for (const log of receipt.logs) {
    if (log.address.toLowerCase() !== registryAddress) {
      continue;
    }

    try {
      const decoded = decodeEventLog({
        abi,
        data: log.data,
        topics: log.topics,
      });

      if (decoded.eventName === eventName) {
        return decoded.args;
      }
    } catch {
      // Ignore logs that do not match this ABI.
    }
  }

  throw new Error(`Missing ${eventName} event in tx ${receipt.transactionHash}`);
}

async function waitForSuccessfulReceipt(hash, label) {
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") {
    throw new Error(`${label} failed with tx hash ${hash}`);
  }
  return receipt;
}

// Compute hashes from Phase 3 evidence.
const metadataHash = bytes32Hash(evidence.agent);
const goalHash = bytes32Hash({
  scenarioId: evidence.scenario.scenario_id,
  runwayTargetMonths: evidence.scenario.runway_target_months,
  teamType: evidence.scenario.team_type,
});
const policyHash = bytes32Hash(evidence.scenario.policy);
const decisionHash = bytes32Hash(evidence.decision);
const toolTraceHash = bytes32Hash(evidence.toolTrace);

console.log("Phase 3 evidence loaded from:", evidenceResult.path);
console.log("\nComputed hashes:");
console.log(`  metadataHash:  ${metadataHash}`);
console.log(`  goalHash:      ${goalHash}`);
console.log(`  policyHash:    ${policyHash}`);
console.log(`  decisionHash:  ${decisionHash}`);
console.log(`  toolTraceHash: ${toolTraceHash}`);

const transactions = {};

// [1/4] registerAgent -- Phase 3 agent identity.
console.log("\n[1/4] registerAgent...");
let txHash = await walletClient.writeContract({
  address: deployment.address,
  abi,
  functionName: "registerAgent",
  args: [
    metadataHash,
    evidence.agent.version,
    `local://agent/runway-agent-cfo/${evidence.agent.version}`,
  ],
});
let receipt = await waitForSuccessfulReceipt(txHash, "registerAgent");
const agentRegistered = decodeRequiredEvent(receipt, "AgentRegistered");
const agentId = agentRegistered.agentId.toString();
transactions.registerAgent = txHash;
console.log(`  agentId=${agentId}, tx=${txHash}`);

// [2/4] createIntent -- new Intent for Phase 3.
console.log("\n[2/4] createIntent...");
const budgetCap = BigInt(Math.round(evidence.decision.actionAmountUsd * 1_000_000));
txHash = await walletClient.writeContract({
  address: deployment.address,
  abi,
  functionName: "createIntent",
  args: [BigInt(agentId), goalHash, policyHash, budgetCap],
});
receipt = await waitForSuccessfulReceipt(txHash, "createIntent");
const intentCreated = decodeRequiredEvent(receipt, "IntentCreated");
const intentId = intentCreated.intentId.toString();
transactions.createIntent = txHash;
console.log(`  intentId=${intentId}, tx=${txHash}`);

// [3/4] recordDecision -- Phase 3 decision with real tool trace.
console.log("\n[3/4] recordDecision...");
txHash = await walletClient.writeContract({
  address: deployment.address,
  abi,
  functionName: "recordDecision",
  args: [
    BigInt(intentId),
    decisionHash,
    evidence.decision.riskScore,
    "treasury_rebalance_dry_run",
    `local://evidence/${evidence.scenario.scenario_id}`,
    toolTraceHash,
  ],
});
receipt = await waitForSuccessfulReceipt(txHash, "recordDecision");
const decisionRecorded = decodeRequiredEvent(receipt, "DecisionRecorded");
const decisionId = decisionRecorded.decisionId.toString();
transactions.recordDecision = txHash;
console.log(`  decisionId=${decisionId}, tx=${txHash}`);

// [4/4] recordBenchmark -- Phase 3 benchmark.
console.log("\n[4/4] recordBenchmark...");
txHash = await walletClient.writeContract({
  address: deployment.address,
  abi,
  functionName: "recordBenchmark",
  args: [
    BigInt(intentId),
    evidence.benchmark.predicted_score,
    0,
    1,
    evidence.benchmark.confidence_score,
    evidence.benchmark.savings_estimate_bps,
  ],
});
receipt = await waitForSuccessfulReceipt(txHash, "recordBenchmark");
const benchmarkRecorded = decodeRequiredEvent(receipt, "BenchmarkRecorded");
const benchmarkId = benchmarkRecorded.benchmarkId.toString();
transactions.recordBenchmark = txHash;
console.log(`  benchmarkId=${benchmarkId}, tx=${txHash}`);

const phase3Flow = {
  contractAddress: deployment.address,
  evidencePath: evidenceResult.path,
  agentId,
  intentId,
  decisionId,
  benchmarkId,
  transactions,
  hashes: { metadataHash, goalHash, policyHash, decisionHash, toolTraceHash },
  explorerBaseUrl: chainConfig.explorerUrl,
};

writeJson("deployments/mantle-testnet/phase3-flow-ai-team-runway-1500.json", phase3Flow);

console.log("\nPhase 3 flow complete!");
console.log(`Agent ID: ${agentId}`);
console.log(`Intent ID: ${intentId}`);
console.log(`Decision ID: ${decisionId}`);
console.log(`Benchmark ID: ${benchmarkId}`);
console.log("Transactions:");
for (const [label, hash] of Object.entries(transactions)) {
  console.log(`  ${label}: ${chainConfig.explorerUrl}/tx/${hash}`);
}
