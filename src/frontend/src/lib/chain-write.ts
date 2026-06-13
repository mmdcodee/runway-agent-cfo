import type { DeploymentSummary } from "./deployment";

export type ChainWriteScriptResult = {
  readonly script: string;
  readonly stdout: string;
  readonly stderr: string;
};

export type ChainWriteResponse = {
  readonly ok: boolean;
  readonly deployment: DeploymentSummary;
  readonly scripts: readonly ChainWriteScriptResult[];
};

export type ChainWriteError = {
  readonly error: string;
  readonly code?: string | number;
  readonly signal?: string;
  readonly stderr?: string;
  readonly stdout?: string;
  readonly completed?: readonly ChainWriteScriptResult[];
};

export async function writePhase3Evidence(): Promise<ChainWriteResponse> {
  const res = await fetch("/api/chain/phase3", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    const payload = (await res.json()) as ChainWriteError;
    throw new Error(formatChainWriteError(payload));
  }

  return (await res.json()) as ChainWriteResponse;
}

function formatChainWriteError(payload: ChainWriteError): string {
  const parts = [payload.error];
  if (payload.stderr) {
    parts.push(`stderr: ${payload.stderr}`);
  }
  if (payload.stdout) {
    parts.push(`stdout: ${payload.stdout}`);
  }
  return parts.filter(Boolean).join("\n");
}
