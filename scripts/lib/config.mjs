import "dotenv/config";

/**
 * Returns the value of a required environment variable.
 * @param {string} name - Environment variable name.
 * @returns {string} The variable value.
 * @throws {Error} If the variable is not set.
 */
export function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value;
}

export const chainConfig = {
  id: Number(requireEnv("MANTLE_CHAIN_ID")),
  name: "Mantle Testnet",
  rpcUrl: requireEnv("MANTLE_RPC_URL"),
  explorerUrl: process.env.NEXT_PUBLIC_MANTLE_EXPLORER_URL ?? "https://explorer.testnet.mantle.xyz",
};

export const deployerPrivateKey = requireEnv("PRIVATE_KEY");
