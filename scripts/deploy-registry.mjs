import fs from "node:fs";
import path from "node:path";
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { chainConfig, deployerPrivateKey } from "./lib/config.mjs";

const rootDir = process.cwd();
const account = privateKeyToAccount(deployerPrivateKey);

const mantleChain = {
  id: chainConfig.id,
  name: chainConfig.name,
  nativeCurrency: { name: "Mantle", symbol: "MNT", decimals: 18 },
  rpcUrls: { default: { http: [chainConfig.rpcUrl] } },
};

const publicClient = createPublicClient({ chain: mantleChain, transport: http(chainConfig.rpcUrl) });
const walletClient = createWalletClient({
  account,
  chain: mantleChain,
  transport: http(chainConfig.rpcUrl),
});

const artifactPath = path.join(rootDir, "artifacts", "contracts", "RunwayPolicyRegistry.json");
const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
const bytecode = artifact.evm?.bytecode?.object;

if (!bytecode) {
  throw new Error("Missing contract bytecode. Run `npm run compile:contracts` first.");
}

console.log(`Deploying RunwayPolicyRegistry from ${account.address}...`);

const hash = await walletClient.deployContract({
  abi: artifact.abi,
  bytecode: `0x${bytecode}`,
  args: [],
});

console.log(`Tx hash: ${hash}`);
console.log("Waiting for confirmation...");

const receipt = await publicClient.waitForTransactionReceipt({ hash });

if (receipt.status !== "success") {
  console.error("Deployment failed!");
  process.exit(1);
}
if (!receipt.contractAddress) {
  throw new Error(`Deployment receipt has no contract address. Tx hash: ${hash}`);
}

const deploymentDir = path.join(rootDir, "deployments", "mantle-testnet");
fs.mkdirSync(deploymentDir, { recursive: true });

const deployment = {
  network: "mantle-testnet",
  chainId: chainConfig.id,
  address: receipt.contractAddress,
  deployer: account.address,
  transactionHash: hash,
  deployedAt: new Date().toISOString(),
  explorerUrl: `${chainConfig.explorerUrl}/address/${receipt.contractAddress}`,
};

fs.writeFileSync(
  path.join(deploymentDir, "RunwayPolicyRegistry.json"),
  JSON.stringify(deployment, null, 2) + "\n"
);

console.log(`\nContract deployed at: ${receipt.contractAddress}`);
console.log(`Explorer: ${deployment.explorerUrl}`);
console.log(`Deployment saved to: deployments/mantle-testnet/RunwayPolicyRegistry.json`);
