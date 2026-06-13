# Final Submission Checklist

## Project Information

- Project name: Runway Agent CFO
- Track: Agentic Wallets & Economy
- Path: AI Driven - RealClaw Real-Life Expansion
- License: MIT
- Execution mode: dry-run only; real swaps are disabled by default

## Submission Links

- GitHub Repo: TBD
- Public Demo: TBD
- Demo Video: TBD
- DoraHacks Project Page: TBD
- Contract Explorer: <https://explorer.testnet.mantle.xyz/address/0xa303d2a671f5c453150b27dc1d88d6454cc9e132>

## One-Line Pitch

Runway Agent CFO helps AI builders turn compute budgets and runway goals into risk-controlled on-chain actions, with Byreal-powered dry-runs and audit-ready decision logs on Mantle.

## Suggested Submission Description

Runway Agent CFO is an agentic wallet CFO for AI teams. It reads compute budgets, treasury assets, runway targets, and risk policies, then uses Byreal CLI tools to inspect wallet state, discover liquidity routes, and dry-run treasury actions. If live slippage violates policy, the agent self-corrects by reducing notional size before producing a final recommendation. Every final decision can be recorded on Mantle Testnet with agent identity, user intent, decision hash, tool trace hash, and benchmark metrics.

## Core Features

- Inputs AI team monthly expenses, treasury assets, and runway targets.
- Calculates current runway, target reserve, operating reserve, and optimizable balance.
- Calls Byreal CLI for wallet balance, liquidity pool lookup, and swap dry-run.
- Evaluates policy rules: max action size, manual approval threshold, allowed assets, and max slippage.
- Automatically lowers notional size and retries dry-run when slippage exceeds policy.
- Generates evidence JSON and deterministic hashes.
- Records Agent / Intent / Decision / Benchmark on Mantle Testnet.
- Shows live decision stream, model plan, policy console, tool trace, dry-run comparison, and on-chain evidence in the frontend.

## Byreal Integration

The project uses three core Byreal CLI capabilities:

| Tool | Purpose | Impact on Agent Decision |
| --- | --- | --- |
| `wallet balance` | Checks wallet asset state | Helps validate real tool connectivity and asset context |
| `pools list` | Finds liquidity pools and candidate routes | Restricts recommendations to policy-allowed asset routes |
| `swap execute --dry-run` | Previews a swap | Feeds price impact, output amount, and route data into the policy judge |

If dry-run price impact exceeds `max_slippage_bps`, the agent lowers notional size and runs another dry-run before approving the final recommendation.

## Mantle Evidence

- Network: Mantle Testnet / Mantle Sepolia
- Chain ID: `5003`
- Contract: `0xa303d2a671f5c453150b27dc1d88d6454cc9e132`
- Explorer: <https://explorer.testnet.mantle.xyz/address/0xa303d2a671f5c453150b27dc1d88d6454cc9e132>
- Deployer: `0x5efD252c2f151Da3593Bac37E68f4cB32095E682`
- Deployment tx: `0x409ba9f83522ba608eb33617b9b3cc24494c153ed85a841bb29b8ceb6d15cd9d`

### Phase 3 Records

- Agent ID: `3`
- Intent ID: `3`
- Decision ID: `3`
- Benchmark ID: `3`
- `registerAgent`: `0xb2874f6fc0d497d6723af056beec4d610f88185ede3777deaec5cd41506842b5`
- `createIntent`: `0x77dc34a30ae2ed6351ccf47a14f16eb30cf4f832d946fcb3b07f56a8cf9d6505`
- `recordDecision`: `0x78132addee84d8936237b8f83356014bc7a671e655f8e5dcc9a7027141c61ee6`
- `recordBenchmark`: `0x8fc337198ed00c7e9bcbf4da787d7e63203244051a9d1bb2ffa1c6f943a03b20`

## Required Before Final Submission

- [ ] GitHub repo is public.
- [ ] Public demo URL is accessible.
- [ ] Demo video URL is accessible and at least 2 minutes long.
- [ ] English and Chinese README files are updated.
- [ ] English and Chinese submission docs have no encoding issues.
- [ ] `.env.example` contains no real secrets.
- [ ] `.env` is not committed.
- [x] Latest Phase 3 evidence has been written to Mantle and verified.
- [ ] DoraHacks submission form is complete.
