import { createPublicClient, formatEther, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { chainConfig, deployerPrivateKey } from "./lib/config.mjs";

const account = privateKeyToAccount(deployerPrivateKey);
const publicClient = createPublicClient({
  transport: http(chainConfig.rpcUrl),
});

console.log("Mantle RPC configured");
console.log(`Configured Chain ID: ${chainConfig.id}`);
console.log(`Deployer address: ${account.address}`);

const remoteChainId = await publicClient.getChainId();
if (remoteChainId !== chainConfig.id) {
  throw new Error(`RPC chain ID mismatch. Expected ${chainConfig.id}, got ${remoteChainId}`);
}

const balance = await publicClient.getBalance({ address: account.address });
console.log(`RPC Chain ID: ${remoteChainId}`);
console.log(`Deployer balance: ${formatEther(balance)} MNT`);

if (balance === 0n) {
  console.warn("Warning: deployer has zero balance. Fund it with Mantle Testnet MNT.");
}
