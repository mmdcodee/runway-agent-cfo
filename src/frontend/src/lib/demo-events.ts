/**
 * Live Decision Stream event types and constructors.
 * Represents the timeline of agent decision-making for dashboard display.
 */

/** Event status in the decision stream. */
export type EventStatus =
  | "pending"
  | "running"
  | "success"
  | "warning"
  | "blocked";

/** Category of decision event for visual grouping. */
export type EventCategory =
  | "intent"
  | "tool"
  | "policy"
  | "evidence"
  | "chain";

/** Single event in the Live Decision Stream. */
export type DecisionEvent = {
  readonly id: string;
  readonly timestamp: number;
  readonly category: EventCategory;
  readonly status: EventStatus;
  readonly title: string;
  readonly description: string;
  readonly detail?: string;
  readonly toolCallIndex?: number;
  readonly txHash?: string;
  readonly explorerUrl?: string;
  readonly riskScore?: number;
};

/** Formatter for relative timestamps. */
export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/** Get status color class for event badge. */
export function getEventStatusColor(status: EventStatus): string {
  switch (status) {
    case "pending":
      return "bg-gray-100 text-gray-600";
    case "running":
      return "bg-blue-100 text-blue-700 animate-pulse";
    case "success":
      return "bg-emerald-100 text-emerald-700";
    case "warning":
      return "bg-amber-100 text-amber-700";
    case "blocked":
      return "bg-red-100 text-red-700";
    default:
      return "bg-gray-100 text-gray-600";
  }
}

/** Get category icon name for event display. */
export function getEventCategoryIcon(category: EventCategory): string {
  switch (category) {
    case "intent":
      return "MessageSquare";
    case "tool":
      return "Terminal";
    case "policy":
      return "Shield";
    case "evidence":
      return "FileCheck";
    case "chain":
      return "Link";
    default:
      return "Circle";
  }
}

/** Create initial events for a new agent run. */
export function createInitialEvents(): DecisionEvent[] {
  const now = Date.now();
  return [
    {
      id: "intent-received",
      timestamp: now,
      category: "intent",
      status: "pending",
      title: "Intent received",
      description: "Agent receives treasury management request",
    },
    {
      id: "treasury-inspected",
      timestamp: now + 100,
      category: "tool",
      status: "pending",
      title: "Treasury balance inspected",
      description: "Read current wallet balances and compute runway",
      toolCallIndex: 0,
    },
    {
      id: "pool-checked",
      timestamp: now + 200,
      category: "tool",
      status: "pending",
      title: "Byreal pool / route checked",
      description: "Find policy-compatible liquidity routes",
      toolCallIndex: 1,
    },
    {
      id: "swap-previewed",
      timestamp: now + 300,
      category: "tool",
      status: "pending",
      title: "Swap dry-run previewed",
      description: "Preview slippage and estimated output",
      toolCallIndex: 2,
    },
    {
      id: "policy-evaluated",
      timestamp: now + 400,
      category: "policy",
      status: "pending",
      title: "Policy evaluated",
      description: "Check action against safety rules",
    },
    {
      id: "evidence-hashed",
      timestamp: now + 500,
      category: "evidence",
      status: "pending",
      title: "Evidence hash prepared",
      description: "Generate deterministic hash of decision evidence",
    },
    {
      id: "mantle-updated",
      timestamp: now + 600,
      category: "chain",
      status: "pending",
      title: "Mantle registry updated",
      description: "Record decision on-chain for verification when Phase 3 flow is written",
    },
  ];
}

/** Update events based on agent run response. */
export function updateEventsFromRunResponse(
  events: DecisionEvent[],
  response: {
    tool_calls: Array<{ status: string; latency_ms: number }>;
    policy_result: { mode: string; risk_score: number };
    evidence_uri: string;
  },
  phase3ChainRecord?: { txHash: string; explorerUrl: string }
): DecisionEvent[] {
  const now = Date.now();

  return events.map((event, index) => {
    const updatedEvent = { ...event, timestamp: now + index * 100 };

    switch (event.id) {
      case "intent-received":
        return { ...updatedEvent, status: "success" as const };

      case "treasury-inspected":
      case "pool-checked":
      case "swap-previewed": {
        const toolIndex = event.toolCallIndex ?? 0;
        const toolCall = response.tool_calls[toolIndex];
        if (toolCall) {
          return {
            ...updatedEvent,
            status: toolCall.status === "success" ? "success" :
                    toolCall.status === "fallback" ? "warning" : "blocked",
            detail: `Completed in ${toolCall.latency_ms}ms`,
          };
        }
        return updatedEvent;
      }

      case "policy-evaluated": {
        const policyMode = response.policy_result.mode;
        return {
          ...updatedEvent,
          status: policyMode === "allow" ? "success" :
                  policyMode === "require_confirmation" ? "warning" : "blocked",
          riskScore: response.policy_result.risk_score,
          detail: `Risk score: ${response.policy_result.risk_score}`,
        };
      }

      case "evidence-hashed":
        return {
          ...updatedEvent,
          status: "success",
          detail: response.evidence_uri,
        };

      case "mantle-updated":
        if (phase3ChainRecord) {
          return {
            ...updatedEvent,
            status: "success",
            txHash: phase3ChainRecord.txHash,
            explorerUrl: phase3ChainRecord.explorerUrl,
            detail: "Phase 3 decision is recorded on Mantle.",
          };
        }
        return {
          ...updatedEvent,
          status: "pending",
          detail: "Pending npm run phase3:write and npm run phase3:verify.",
        };

      default:
        return updatedEvent;
    }
  });
}
