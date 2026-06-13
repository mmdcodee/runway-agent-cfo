# Submission Notes

## Project Name

Runway Agent CFO

## One-Line Pitch

Runway Agent CFO helps AI builders turn compute budgets and runway goals into risk-controlled on-chain actions, with Byreal-powered dry-runs and audit-ready decision logs on Mantle.

## Hackathon Information

- Hackathon: The Turing Test Hackathon 2026
- Track: Agentic Wallets & Economy
- Path: AI Driven - RealClaw Real-Life Expansion
- Target awards: Track First Prize, 20 Project Deployment Award, Best UI/UX Award

## Problem

AI teams spend heavily on OpenAI APIs, GPU rental, hosting, and observability. After receiving grants, prizes, or early funding, they need to understand:

- How many months of runway they have.
- How much stablecoin reserve must remain untouched.
- Which idle assets can be used for low-risk on-chain actions.
- Whether an agent recommendation was verified by real tools and policy rules.

Runway Agent CFO turns this workflow into a product: users provide budgets and risk rules, the agent calls Byreal CLI tools for validation, and final decision evidence is recorded on Mantle.

## Product Highlights

- Vertical focus: runway and treasury management for AI builder teams.
- Byreal toolchain: wallet balance, pool lookup, and swap dry-run.
- Self-correction: if live slippage exceeds policy, the agent lowers notional size and re-runs the dry-run.
- Policy console: max action size, manual approval threshold, allowed assets, max slippage, and dry-run status.
- On-chain evidence: agent, intent, decision, and benchmark records on Mantle Testnet.
- Dry-run only: real swaps are disabled by default and no real funds are moved.

## Byreal / RealClaw Alignment

The project uses Byreal CLI as the core tool layer for the Agentic Wallets & Economy track:

1. `wallet balance`: checks wallet state and validates real tool connectivity.
2. `pools list`: discovers liquidity pools and candidate routes.
3. `swap execute --dry-run`: previews output amount, price impact, router type, and pool addresses.

The agent feeds Byreal dry-run output into the policy judge. If slippage exceeds `max_slippage_bps`, the agent does not approve the original action. It retries with a smaller notional and records the final policy-approved decision.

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

## Submission Links

- GitHub Repo: TBD
- Public Demo: TBD
- Demo Video: TBD
- Contract Explorer: <https://explorer.testnet.mantle.xyz/address/0xa303d2a671f5c453150b27dc1d88d6454cc9e132>

## DoraHacks Description Draft

Runway Agent CFO is an agentic wallet CFO for AI teams. It reads compute budgets, treasury assets, runway targets, and risk policies, then uses Byreal CLI tools to inspect wallet state, discover liquidity routes, and dry-run treasury actions. If live slippage violates policy, the agent self-corrects by reducing notional size before producing a final recommendation. Every final decision can be recorded on Mantle Testnet with agent identity, user intent, decision hash, tool trace hash, and benchmark metrics.

## Still Needed

- Public demo URL.
- Demo video URL.
- Final submission tag.
- Final DoraHacks project page URL.
