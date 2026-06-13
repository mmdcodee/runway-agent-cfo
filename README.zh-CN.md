# Runway Agent CFO

[English README](README.md)

Runway Agent CFO 是一个面向 AI builder 团队的 agentic wallet CFO。它把 OpenAI API、GPU 租赁、云服务支出和 runway 目标转化为带风控约束的链上决策，并通过 Byreal CLI dry-run 和 Mantle 测试网证据记录实现可审计闭环。

本项目为 **The Turing Test Hackathon 2026** / DoraHacks 参赛项目。

## 参赛赛道

- 赛道：Agentic Wallets & Economy
- 方向：AI Driven - RealClaw Real-Life Expansion
- 目标奖项：赛道一等奖、20 Project Deployment Award、Best UI/UX Award

## 一句话介绍

Runway Agent CFO 帮助 AI 团队把 compute budget 和 runway 目标转化为可风控的链上行动建议，并用 Byreal dry-run 与 Mantle 链上日志记录完整决策证据。

## 项目解决什么问题

很多 AI 团队会拿到 grant、黑客松奖金或早期资金，但每月又要持续支付 OpenAI API、GPU rental、hosting 和 observability 成本。团队需要知道：

- 当前资金还能撑几个月。
- 必须保留多少稳定币作为运营储备。
- 哪些闲置资金可以做低风险链上操作。
- Agent 的建议是否真的经过工具验证和风控约束。

Runway Agent CFO 的流程是：

1. 读取团队月支出、资产、runway 目标和风控规则。
2. 计算 runway、运营储备和可优化资产。
3. 调用 Byreal CLI 执行 wallet balance、pool lookup、swap dry-run。
4. 使用策略引擎判断 allow、block 或 require confirmation。
5. 当实时滑点超过策略上限时，自动降低金额并重新 dry-run。
6. 将 Agent 身份、用户意图、决策哈希、工具轨迹哈希和 benchmark 记录到 Mantle 测试网。

默认不会执行真实 swap。当前 demo 是 dry-run only。

## 当前实现状态

- 前端 Dashboard：已实现实时决策流、模型规划、策略控制台、工具调用轨迹、dry-run 对比、链上证据、Benchmark 记分卡。
- Agent 后端：已实现 Python planner、OpenAI-compatible 模型规划、策略判断、Byreal CLI executor、证据生成。
- Byreal 集成：支持真实 wallet balance、pool lookup、swap dry-run，并在工具不可用时明确标记 fallback。
- Mantle 集成：`RunwayPolicyRegistry` 已部署到 Mantle Testnet，Phase 2 和 Phase 3 证据闭环均可验证。
- 工程质量：提供 ruff、pytest、TypeScript check、Solidity compile 等检查命令。

公开 demo 链接和 demo 视频链接需要在最终提交前补充。

## Mantle 测试网部署

- 网络：Mantle Testnet / Mantle Sepolia
- Chain ID：`5003`
- 合约地址：`0xa303d2a671f5c453150b27dc1d88d6454cc9e132`
- Explorer：<https://explorer.testnet.mantle.xyz/address/0xa303d2a671f5c453150b27dc1d88d6454cc9e132>
- 部署账户：`0x5efD252c2f151Da3593Bac37E68f4cB32095E682`
- 部署交易：`0x409ba9f83522ba608eb33617b9b3cc24494c153ed85a841bb29b8ceb6d15cd9d`

### Phase 3 证据记录

- Agent ID：`3`
- Intent ID：`3`
- Decision ID：`3`
- Benchmark ID：`3`
- `registerAgent`：`0xb2874f6fc0d497d6723af056beec4d610f88185ede3777deaec5cd41506842b5`
- `createIntent`：`0x77dc34a30ae2ed6351ccf47a14f16eb30cf4f832d946fcb3b07f56a8cf9d6505`
- `recordDecision`：`0x78132addee84d8936237b8f83356014bc7a671e655f8e5dcc9a7027141c61ee6`
- `recordBenchmark`：`0x8fc337198ed00c7e9bcbf4da787d7e63203244051a9d1bb2ffa1c6f943a03b20`

Phase 3 使用同一个已部署 registry，记录了包含真实 Byreal 工具证据的 Agent 决策闭环。

## 技术架构

```text
用户场景
  -> Python Runway Agent
  -> OpenAI-compatible planner
  -> Byreal CLI tools
       - wallet balance
       - pool lookup
       - swap dry-run
  -> Policy judge
  -> 滑点超限后自动降档
  -> Evidence JSON + SHA-256 / keccak hashes
  -> Mantle RunwayPolicyRegistry
  -> Next.js dashboard
```

## 目录结构

```text
contracts/      Solidity registry contract
deployments/    Mantle Testnet deployment and flow records
docs/           Public submission notes and final checklist
scripts/        Contract compile, deploy, evidence write, verification scripts
src/agent/      Python agent, policy, Byreal executor, evidence builder
src/frontend/   Next.js dashboard
tests/          Unit tests and scenario fixtures
```

## 快速开始

### 1. 安装 Python 依赖

```powershell
cd runway-agent-cfo
D:\anaconda3\envs\mantle-tt-2026\Scripts\pip.exe install -r requirements.txt
```

### 2. 安装 Node 依赖

```powershell
npm.cmd install
npm.cmd --prefix src/frontend install
```

### 3. 配置环境变量

```powershell
copy .env.example .env
```

需要在 `.env` 中填写服务端配置。不要提交 `.env`。

关键字段：

```env
MANTLE_RPC_URL=https://rpc.testnet.mantle.xyz
MANTLE_CHAIN_ID=5003
PRIVATE_KEY=
OPENAI_API_KEY=
OPENAI_API_BASE_URL=
BYREAL_CLI_PATH=
BYREAL_TOKEN_MINTS=
```

### 4. 启动本地前端

```powershell
npm.cmd run dev:frontend
```

打开 <http://localhost:3000>。

### 5. 本地运行 Agent

Mock 工具：

```powershell
$env:PYTHONPATH='src/agent'
D:\anaconda3\envs\mantle-tt-2026\python.exe -m runway_agent.main `
  --scenario tests\scenarios\ai_team_runway_1500.json `
  --executor mock `
  --json-only
```

真实 Byreal CLI dry-run：

```powershell
$env:PYTHONPATH='src/agent'
D:\anaconda3\envs\mantle-tt-2026\python.exe -m runway_agent.main `
  --scenario tests\scenarios\ai_team_runway_1500.json `
  --evidence-out reports\evidence\phase3_ai_team_runway_1500.json `
  --executor byreal_cli `
  --planner openai `
  --json-only
```

### 6. 验证 Mantle 证据

```powershell
npm.cmd run phase3:verify
```

## 质量检查

```powershell
D:\anaconda3\envs\mantle-tt-2026\python.exe -m ruff check --no-cache src/agent tests
$env:PYTHONPATH='src/agent'
D:\anaconda3\envs\mantle-tt-2026\python.exe -m pytest -q -p no:cacheprovider
npm.cmd exec -- tsc --noEmit --incremental false --prefix src/frontend
npm.cmd run compile:contracts
```

## 安全说明

- Agent 不会要求用户在前端粘贴私钥。
- `.env` 已被忽略，不能提交。
- `.env.example` 只保留占位符。
- 默认 `BYREAL_ENABLE_EXECUTION=false`，不会执行真实 swap。
- 当前 demo 是 dry-run only，没有移动真实资金。

## 提交材料文档

- [Submission notes](docs/submission-notes.en.md)
- [Final submission checklist](docs/SUBMISSION.en.md)

## License

MIT
