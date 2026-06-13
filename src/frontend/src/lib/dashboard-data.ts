export const dashboardSections = [
  {
    label: "Current runway",
    value: "9.6 mo",
    detail: "Based on mock treasury and monthly compute spend"
  },
  {
    label: "Monthly burn",
    value: "$1.5k",
    detail: "API, GPU, hosting, and operational spend"
  },
  {
    label: "Action mode",
    value: "Confirm",
    detail: "Human approval required for Phase 1"
  },
  {
    label: "Trace depth",
    value: "3 calls",
    detail: "Balance, pool lookup, dry-run preview"
  }
];

export const policyRules = [
  {
    name: "Operating reserve",
    detail: "Keep six months of expenses untouched.",
    status: "ok"
  },
  {
    name: "Single action cap",
    detail: "No recommendation may exceed $2,500.",
    status: "ok"
  },
  {
    name: "Manual approval",
    detail: "Actions above $1,000 need confirmation.",
    status: "review"
  }
];

export const toolCalls = [
  {
    name: "byreal.wallet.balance_check",
    detail: "Reads the current treasury snapshot and converts it into a runway baseline."
  },
  {
    name: "byreal.pool.lookup",
    detail: "Finds policy-compatible liquidity routes before any suggested action."
  },
  {
    name: "byreal.swap.dry_run",
    detail: "Previews slippage and estimated output before the policy judge allows execution."
  }
];
