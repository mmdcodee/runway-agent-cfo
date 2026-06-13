/** Transaction entry from the demo flow. */
export type DemoTransaction = {
  label: string;
  hash: string;
  explorerUrl: string;
};

/** Summary of the on-chain deployment and demo flow. */
export type DeploymentSummary = {
  contractAddress: string;
  explorerUrl: string;
  agentId?: string;
  intentId?: string;
  transactions: DemoTransaction[];
};

/** Shorten a hex hash for display: first 6 + last 4 chars. */
export function shortHash(hash: string): string {
  if (hash.length <= 12) return hash;
  return `${hash.slice(0, 6)}...${hash.slice(-4)}`;
}

/**
 * Load deployment data from the API route.
 * Returns null if no deployment exists yet.
 */
export async function loadDeployment(): Promise<DeploymentSummary | null> {
  try {
    const res = await fetch("/api/deployment", { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as DeploymentSummary;
  } catch {
    return null;
  }
}
