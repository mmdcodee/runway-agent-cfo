import { createPublicClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { chainConfig, deployerPrivateKey } from "./lib/config.mjs";
import { bytes32Hash } from "./lib/hash.mjs";
import { readFirstJson, readJson } from "./lib/io.mjs";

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

const phase3 = readJson("deployments/mantle-testnet/phase3-flow-ai-team-runway-1500.json");
const abi = readJson("src/contracts/registry-abi.json");
const evidence = readFirstJson([
  phase3.evidencePath,
  "reports/evidence/phase3_ai_team_runway_1500.json",
  "examples/evidence/phase3_ai_team_runway_1500.json",
]).data;

function asBigInt(value) {
  return typeof value === "bigint" ? value : BigInt(value);
}

function assertCondition(condition, message) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exit(1);
  }
}

function assertEqual(actual, expected, label) {
  assertCondition(
    String(actual).toLowerCase() === String(expected).toLowerCase(),
    `${label} mismatch. Expected ${expected}, got ${actual}`
  );
}

// Recompute hashes from Phase 3 evidence and compare with stored hashes.
const expectedHashes = {
  metadataHash: bytes32Hash(evidence.agent),
  goalHash: bytes32Hash({
    scenarioId: evidence.scenario.scenario_id,
    runwayTargetMonths: evidence.scenario.runway_target_months,
    teamType: evidence.scenario.team_type,
  }),
  policyHash: bytes32Hash(evidence.scenario.policy),
  decisionHash: bytes32Hash(evidence.decision),
  toolTraceHash: bytes32Hash(evidence.toolTrace),
};

for (const [label, hash] of Object.entries(expectedHashes)) {
  assertEqual(phase3.hashes[label], hash, `phase3.hashes.${label}`);
}

console.log("Hash verification passed. Verifying on-chain state...\n");

// Verify Agent 1 is still active.
const agent = await publicClient.readContract({
  address: phase3.contractAddress,
  abi,
  functionName: "agents",
  args: [BigInt(phase3.agentId)],
});
const agentOwner = agent[0];
const agentMetadataHash = agent[1];
const agentVersionTag = agent[2];
const decisionCount = agent[5];
const agentActive = agent[7];

console.log(`Agent ${phase3.agentId}:`);
console.log(`  owner: ${agentOwner}`);
console.log(`  metadataHash: ${agentMetadataHash}`);
console.log(`  versionTag: ${agentVersionTag}`);
console.log(`  active: ${agentActive}`);
console.log(`  decisionCount: ${decisionCount}`);

assertEqual(agentOwner, account.address, "agent.owner");
assertEqual(agentMetadataHash, phase3.hashes.metadataHash, "agent.metadataHash");
assertCondition(agentActive, "Agent is not active!");

// Verify new Intent status is Active (0).
const intent = await publicClient.readContract({
  address: phase3.contractAddress,
  abi,
  functionName: "intents",
  args: [BigInt(phase3.intentId)],
});
const intentOwner = intent[0];
const intentAgentId = intent[1];
const intentGoalHash = intent[2];
const intentPolicyHash = intent[3];
const intentStatus = intent[5];

console.log(`\nIntent ${phase3.intentId}:`);
console.log(`  owner: ${intentOwner}`);
console.log(`  agentId: ${intentAgentId}`);
console.log(`  goalHash: ${intentGoalHash}`);
console.log(`  policyHash: ${intentPolicyHash}`);
console.log(`  status: ${intentStatus} (0=Active)`);

assertEqual(intentOwner, account.address, "intent.owner");
assertEqual(intentAgentId, phase3.agentId, "intent.agentId");
assertEqual(intentGoalHash, phase3.hashes.goalHash, "intent.goalHash");
assertEqual(intentPolicyHash, phase3.hashes.policyHash, "intent.policyHash");
assertCondition(asBigInt(intentStatus) === 0n, `Intent status is not Active: ${intentStatus}`);

// Verify new Decision's toolTraceHash and riskScore match Phase 3 evidence.
const decision = await publicClient.readContract({
  address: phase3.contractAddress,
  abi,
  functionName: "decisions",
  args: [BigInt(phase3.decisionId)],
});
console.log(`\nDecision ${phase3.decisionId}:`);
console.log(`  intentId: ${decision[0]}`);
console.log(`  decisionHash: ${decision[1]}`);
console.log(`  riskScore: ${decision[2]}`);
console.log(`  actionType: ${decision[3]}`);
console.log(`  toolTraceHash: ${decision[5]}`);

assertEqual(decision[0], phase3.intentId, "decision.intentId");
assertEqual(decision[1], phase3.hashes.decisionHash, "decision.decisionHash");
assertEqual(decision[2], evidence.decision.riskScore, "decision.riskScore");
assertEqual(decision[5], phase3.hashes.toolTraceHash, "decision.toolTraceHash");

// Verify new Benchmark matches Phase 3 evidence.
const benchmark = await publicClient.readContract({
  address: phase3.contractAddress,
  abi,
  functionName: "benchmarks",
  args: [BigInt(phase3.benchmarkId)],
});
console.log(`\nBenchmark ${phase3.benchmarkId}:`);
console.log(`  intentId: ${benchmark[0]}`);
console.log(`  predictedScore: ${benchmark[1]}`);
console.log(`  confidenceScore: ${benchmark[4]}`);
console.log(`  savingsBps: ${benchmark[5]}`);

assertEqual(benchmark[0], phase3.intentId, "benchmark.intentId");
assertEqual(benchmark[1], evidence.benchmark.predicted_score, "benchmark.predictedScore");
assertEqual(benchmark[4], evidence.benchmark.confidence_score, "benchmark.confidenceScore");
assertEqual(benchmark[5], evidence.benchmark.savings_estimate_bps, "benchmark.savingsBps");

console.log("\nPhase 3 registry read verification passed!");
console.log(`agentId=${phase3.agentId} active=true`);
console.log(`intentId=${phase3.intentId} status=Active`);
console.log(`decisionId=${phase3.decisionId} toolTraceHash matches evidence`);
console.log(`benchmarkId=${phase3.benchmarkId} scores match evidence`);
