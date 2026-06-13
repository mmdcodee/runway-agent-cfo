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

const demo = readJson("deployments/mantle-testnet/demo-flow-ai-team-runway-1500.json");
const abi = readJson("src/contracts/registry-abi.json");
const evidence = readFirstJson([
  demo.evidencePath,
  "examples/evidence/ai_team_runway_1500.json",
  "reports/evidence/ai_team_runway_1500.json",
]).data;

function asBigInt(value) {
  return typeof value === "bigint" ? value : BigInt(value);
}

function assertCondition(condition, message) {
  if (!condition) {
    console.error(message);
    process.exit(1);
  }
}

function assertEqual(actual, expected, label) {
  assertCondition(
    String(actual).toLowerCase() === String(expected).toLowerCase(),
    `${label} mismatch. Expected ${expected}, got ${actual}`
  );
}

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
  assertEqual(demo.hashes[label], hash, `demo.hashes.${label}`);
}

console.log("Verifying on-chain state...\n");

const agent = await publicClient.readContract({
  address: demo.contractAddress,
  abi,
  functionName: "agents",
  args: [BigInt(demo.agentId)],
});
// agents() returns: owner, metadataHash, versionTag, identityURI, createdAt,
// decisionCount, successfulExecutionCount, active.
const agentOwner = agent[0];
const agentMetadataHash = agent[1];
const agentVersionTag = agent[2];
const decisionCount = agent[5];
const agentActive = agent[7];

console.log(`Agent ${demo.agentId}:`);
console.log(`  owner: ${agentOwner}`);
console.log(`  metadataHash: ${agentMetadataHash}`);
console.log(`  versionTag: ${agentVersionTag}`);
console.log(`  active: ${agentActive}`);
console.log(`  decisionCount: ${decisionCount}`);

assertEqual(agentOwner, account.address, "agent.owner");
assertEqual(agentMetadataHash, demo.hashes.metadataHash, "agent.metadataHash");
assertEqual(agentVersionTag, evidence.agent.version, "agent.versionTag");
assertCondition(agentActive, "Agent is not active!");
assertCondition(asBigInt(decisionCount) >= 1n, "Agent has no decisions recorded!");

const intent = await publicClient.readContract({
  address: demo.contractAddress,
  abi,
  functionName: "intents",
  args: [BigInt(demo.intentId)],
});
// intents() returns: owner, agentId, goalHash, policyHash, budgetCap, status,
// createdAt, updatedAt.
const intentOwner = intent[0];
const intentAgentId = intent[1];
const intentGoalHash = intent[2];
const intentPolicyHash = intent[3];
const intentStatus = intent[5];

console.log(`\nIntent ${demo.intentId}:`);
console.log(`  owner: ${intentOwner}`);
console.log(`  agentId: ${intentAgentId}`);
console.log(`  goalHash: ${intentGoalHash}`);
console.log(`  policyHash: ${intentPolicyHash}`);
console.log(`  status: ${intentStatus} (0=Active)`);

assertEqual(intentOwner, account.address, "intent.owner");
assertEqual(intentAgentId, demo.agentId, "intent.agentId");
assertEqual(intentGoalHash, demo.hashes.goalHash, "intent.goalHash");
assertEqual(intentPolicyHash, demo.hashes.policyHash, "intent.policyHash");
assertCondition(asBigInt(intentStatus) === 0n, `Intent status is not Active: ${intentStatus}`);

const decision = await publicClient.readContract({
  address: demo.contractAddress,
  abi,
  functionName: "decisions",
  args: [BigInt(demo.decisionId)],
});
// decisions() returns: intentId, decisionHash, riskScore, actionType,
// evidenceURI, toolTraceHash, createdAt.
console.log(`\nDecision ${demo.decisionId}:`);
console.log(`  intentId: ${decision[0]}`);
console.log(`  decisionHash: ${decision[1]}`);
console.log(`  riskScore: ${decision[2]}`);
console.log(`  toolTraceHash: ${decision[5]}`);

assertEqual(decision[0], demo.intentId, "decision.intentId");
assertEqual(decision[1], demo.hashes.decisionHash, "decision.decisionHash");
assertEqual(decision[2], evidence.decision.riskScore, "decision.riskScore");
assertEqual(decision[5], demo.hashes.toolTraceHash, "decision.toolTraceHash");

const benchmark = await publicClient.readContract({
  address: demo.contractAddress,
  abi,
  functionName: "benchmarks",
  args: [BigInt(demo.benchmarkId)],
});
// benchmarks() returns: intentId, predictedScore, actualScore, benchmarkType,
// confidenceScore, savingsBps, createdAt.
console.log(`\nBenchmark ${demo.benchmarkId}:`);
console.log(`  intentId: ${benchmark[0]}`);
console.log(`  predictedScore: ${benchmark[1]}`);
console.log(`  confidenceScore: ${benchmark[4]}`);
console.log(`  savingsBps: ${benchmark[5]}`);

assertEqual(benchmark[0], demo.intentId, "benchmark.intentId");
assertEqual(benchmark[1], evidence.benchmark.predicted_score, "benchmark.predictedScore");
assertEqual(benchmark[4], evidence.benchmark.confidence_score, "benchmark.confidenceScore");
assertEqual(benchmark[5], evidence.benchmark.savings_estimate_bps, "benchmark.savingsBps");

console.log("\nRegistry read verification passed!");
console.log(`agentId=${demo.agentId} decisionCount=${decisionCount}`);
console.log(`intentId=${demo.intentId} status=Active`);
