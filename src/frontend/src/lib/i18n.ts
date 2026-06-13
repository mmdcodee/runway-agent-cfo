/**
 * Internationalization (i18n) support for Runway Agent CFO.
 * Provides type-safe translations and language switching.
 */

/** Supported languages. */
export type Locale = "en" | "zh";

/** Language metadata for display. */
export type LanguageOption = {
  readonly code: Locale;
  readonly label: string;
  readonly nativeLabel: string;
  readonly flag: string;
};

/** Available languages. */
export const LANGUAGES: readonly LanguageOption[] = [
  { code: "en", label: "English", nativeLabel: "English", flag: "US" },
  { code: "zh", label: "Chinese", nativeLabel: "中文", flag: "CN" },
] as const;

/** Translation keys structure. */
export type Translations = {
  readonly common: {
    readonly loading: string;
    readonly error: string;
    readonly success: string;
    readonly pending: string;
    readonly running: string;
    readonly blocked: string;
    readonly confirmation: string;
    readonly viewOnExplorer: string;
    readonly copyToClipboard: string;
    readonly copied: string;
    readonly before: string;
    readonly after: string;
    readonly months: string;
    readonly currency: string;
  };
  readonly header: {
    readonly track: string;
    readonly network: string;
    readonly title: string;
    readonly description: string;
    readonly runMockPlan: string;
    readonly runRealByreal: string;
    readonly running: string;
    readonly agentRunFailed: string;
  };
  readonly scenario: {
    readonly selectScenario: string;
    readonly aiTeamRunway: string;
    readonly aiTeamRunwayDesc: string;
    readonly hackathonGrant: string;
    readonly hackathonGrantDesc: string;
    readonly aiStartup: string;
    readonly aiStartupDesc: string;
  };
  readonly runway: {
    readonly currentRunway: string;
    readonly monthlyBurn: string;
    readonly operatingReserve: string;
    readonly actionCap: string;
    readonly target: string;
    readonly coverage: string;
    readonly manualApprovalAbove: string;
  };
  readonly decisionStream: {
    readonly title: string;
    readonly subtitle: string;
    readonly processing: string;
    readonly intentReceived: string;
    readonly intentReceivedDesc: string;
    readonly treasuryInspected: string;
    readonly treasuryInspectedDesc: string;
    readonly poolChecked: string;
    readonly poolCheckedDesc: string;
    readonly swapPreviewed: string;
    readonly swapPreviewedDesc: string;
    readonly policyEvaluated: string;
    readonly policyEvaluatedDesc: string;
    readonly evidenceHashed: string;
    readonly evidenceHashedDesc: string;
    readonly mantleUpdated: string;
    readonly mantleUpdatedDesc: string;
    readonly completedIn: string;
    readonly riskScore: string;
  };
  readonly policy: {
    readonly title: string;
    readonly subtitle: string;
    readonly safetyRules: string;
    readonly policyMode: string;
    readonly riskScore: string;
    readonly reasons: string;
    readonly maxActionAmount: string;
    readonly maxActionAmountDesc: string;
    readonly manualConfirmation: string;
    readonly manualConfirmationDesc: string;
    readonly allowedAssets: string;
    readonly allowedAssetsDesc: string;
    readonly maxSlippage: string;
    readonly maxSlippageDesc: string;
    readonly dryRunSuccess: string;
    readonly dryRunSuccessDesc: string;
    readonly exceededLimit: string;
    readonly confirmationRequired: string;
    readonly allow: string;
    readonly requireConfirmation: string;
    readonly block: string;
  };
  readonly toolTrace: {
    readonly title: string;
    readonly subtitle: string;
    readonly executing: string;
    readonly provider: string;
    readonly decisionImpact: string;
    readonly command: string;
    readonly request: string;
    readonly response: string;
    readonly normalizedSignals: string;
    readonly error: string;
    readonly totalCalls: string;
    readonly successful: string;
    readonly runToSeeTraces: string;
    readonly balanceCheckStep: string;
    readonly routeLookupStep: string;
    readonly dryRunStep: string;
  };
  readonly dryRun: {
    readonly title: string;
    readonly subtitle: string;
    readonly impactPreview: string;
    readonly dryRunOnly: string;
    readonly dryRunOnlyDesc: string;
    readonly proposedAction: string;
    readonly amount: string;
    readonly mode: string;
    readonly runwayMonths: string;
    readonly liquidReserve: string;
    readonly monthlyBurnCoverage: string;
    readonly reservePreserved: string;
    readonly reduced: string;
    readonly blockedByPolicy: string;
    readonly humanConfirmationRequired: string;
    readonly humanConfirmationDesc: string;
  };
  readonly onChain: {
    readonly title: string;
    readonly subtitle: string;
    readonly loading: string;
    readonly noDeployment: string;
    readonly runDeployScript: string;
    readonly contract: string;
    readonly agentId: string;
    readonly intentId: string;
    readonly phase2Title: string;
    readonly phase2Desc: string;
    readonly phase3Title: string;
    readonly phase3Desc: string;
    readonly pending: string;
    readonly runPhase3Script: string;
    readonly phase3EvidenceRecorded: string;
    readonly writeAndVerify: string;
    readonly writingAndVerifying: string;
    readonly writeLatestTitle: string;
    readonly runAgentFirstTitle: string;
    readonly currentRunRecorded: string;
    readonly currentRunPending: string;
    readonly currentRunPendingDesc: string;
    readonly historicalPhase3Record: string;
    readonly writeFailed: string;
  };
  readonly benchmark: {
    readonly title: string;
    readonly subtitle: string;
    readonly benchmarkType: string;
    readonly measuresHowWell: string;
    readonly predictedScore: string;
    readonly confidenceScore: string;
    readonly scoreDetails: string;
    readonly predicted: string;
    readonly confidence: string;
    readonly savingsEstimate: string;
    readonly benchmarkPending: string;
    readonly benchmarkPendingDesc: string;
    readonly evidenceUri: string;
    readonly view: string;
    readonly evidenceRecorded: string;
    readonly evidenceRecordedDesc: string;
    readonly evidencePending: string;
    readonly evidencePendingDesc: string;
  };
  readonly footer: {
    readonly copyright: string;
  };
};

/** English translations. */
export const en: Translations = {
  common: {
    loading: "Loading...",
    error: "Error",
    success: "Success",
    pending: "Pending",
    running: "Running",
    blocked: "Blocked",
    confirmation: "Confirmation",
    viewOnExplorer: "View on Explorer",
    copyToClipboard: "Copy to clipboard",
    copied: "Copied!",
    before: "Before",
    after: "After",
    months: "mo",
    currency: "$",
  },
  header: {
    track: "Agentic Wallets & Economy",
    network: "Mantle Testnet",
    title: "Runway Agent CFO",
    description:
      "A policy-controlled treasury agent for AI teams managing compute budgets, operating reserves, and on-chain evidence on Mantle.",
    runMockPlan: "Run mock plan",
    runRealByreal: "Run real Byreal",
    running: "Running...",
    agentRunFailed:
      "Agent run failed. Check that the Python service and model settings are available.",
  },
  scenario: {
    selectScenario: "Select scenario",
    aiTeamRunway: "AI Team Runway",
    aiTeamRunwayDesc: "Three-person AI team with $1,500/mo compute budget",
    hackathonGrant: "Hackathon Grant",
    hackathonGrantDesc: "Hackathon team managing a $5,000 grant",
    aiStartup: "AI Startup",
    aiStartupDesc: "Small AI startup with 3-month runway pressure",
  },
  runway: {
    currentRunway: "Current runway",
    monthlyBurn: "Monthly burn",
    operatingReserve: "Operating reserve",
    actionCap: "Action cap",
    target: "Target",
    coverage: "coverage",
    manualApprovalAbove: "Manual approval above",
  },
  decisionStream: {
    title: "Live Decision Stream",
    subtitle: "Agent decision timeline",
    processing: "Processing",
    intentReceived: "Intent received",
    intentReceivedDesc: "Agent receives treasury management request",
    treasuryInspected: "Treasury balance inspected",
    treasuryInspectedDesc: "Read current wallet balances and compute runway",
    poolChecked: "Byreal pool / route checked",
    poolCheckedDesc: "Find policy-compatible liquidity routes",
    swapPreviewed: "Swap dry-run previewed",
    swapPreviewedDesc: "Preview slippage and estimated output",
    policyEvaluated: "Policy evaluated",
    policyEvaluatedDesc: "Check action against safety rules",
    evidenceHashed: "Evidence hash prepared",
    evidenceHashedDesc: "Generate SHA-256 hash of decision evidence",
    mantleUpdated: "Mantle registry updated",
    mantleUpdatedDesc: "Record decision on-chain for verification",
    completedIn: "Completed in",
    riskScore: "Risk score",
  },
  policy: {
    title: "Policy Dashboard",
    subtitle: "Safety rules and enforcement status",
    safetyRules: "Safety rules",
    policyMode: "Policy mode:",
    riskScore: "Risk score:",
    reasons: "Reasons:",
    maxActionAmount: "Maximum action amount",
    maxActionAmountDesc: "Single action cannot exceed",
    manualConfirmation: "Manual confirmation threshold",
    manualConfirmationDesc: "Actions above require human confirmation",
    allowedAssets: "Allowed assets",
    allowedAssetsDesc: "Trading limited to:",
    maxSlippage: "Maximum slippage",
    maxSlippageDesc: "Slippage tolerance:",
    dryRunSuccess: "Dry-run success",
    dryRunSuccessDesc: "All actions must pass dry-run simulation first",
    exceededLimit: "Exceeded limit",
    confirmationRequired: "Confirmation required",
    allow: "allow",
    requireConfirmation: "require confirmation",
    block: "block",
  },
  toolTrace: {
    title: "Tool Call Trace",
    subtitle: "Byreal / RealClaw tool execution details",
    executing: "Executing",
    provider: "Provider",
    decisionImpact: "Decision Impact",
    command: "Command",
    request: "Request",
    response: "Response",
    normalizedSignals: "Normalized Signals",
    error: "Error",
    totalCalls: "Total calls:",
    successful: "Successful:",
    runToSeeTraces: "Run an agent plan to see tool call traces",
    balanceCheckStep: "1. Balance check",
    routeLookupStep: "2. Pool / route lookup",
    dryRunStep: "3. Swap dry-run",
  },
  dryRun: {
    title: "Dry-run Comparison",
    subtitle: "Impact preview of proposed action",
    impactPreview: "Impact preview",
    dryRunOnly: "Dry-run only - not executed on-chain",
    dryRunOnlyDesc:
      "This comparison shows the projected impact of the proposed action. No real funds have been moved.",
    proposedAction: "Proposed Action",
    amount: "Amount:",
    mode: "Mode:",
    runwayMonths: "Runway months",
    liquidReserve: "Liquid reserve",
    monthlyBurnCoverage: "Monthly burn coverage",
    reservePreserved: "Reserve preserved",
    reduced: "Reduced",
    blockedByPolicy: "Blocked by policy",
    humanConfirmationRequired: "Human confirmation required",
    humanConfirmationDesc:
      "This action exceeds the automatic approval threshold. A human operator must confirm before execution.",
  },
  onChain: {
    title: "On-chain Evidence",
    subtitle: "Mantle Testnet verification records",
    loading: "Loading...",
    noDeployment: "No deployment found",
    runDeployScript: "Run the deploy script to populate on-chain data:",
    contract: "Contract",
    agentId: "Agent ID",
    intentId: "Intent ID",
    phase2Title: "Phase 2: Mantle minimum closed loop",
    phase2Desc: "Agent registration, intent, decision, and benchmark",
    phase3Title: "Phase 3: Real Byreal tool evidence",
    phase3Desc: "Tool execution evidence with real or fallback data",
    pending: "Pending",
    runPhase3Script: "Run the Phase 3 flow to populate this section:",
    phase3EvidenceRecorded: "Phase 3 evidence recorded on Mantle Testnet",
    writeAndVerify: "Write to Mantle & verify",
    writingAndVerifying: "Writing & verifying",
    writeLatestTitle: "Write the latest Phase 3 evidence to Mantle and verify it.",
    runAgentFirstTitle: "Run the agent first to generate current Phase 3 evidence.",
    currentRunRecorded:
      "The current agent run has been written to Mantle and passed read-back verification.",
    currentRunPending:
      "The current agent run has generated evidence but has not been written to Mantle yet.",
    currentRunPendingDesc:
      "The button runs phase3:write and phase3:verify on the server, then refreshes the transaction hashes after success.",
    historicalPhase3Record:
      "Historical Phase 3 on-chain records found. Run the agent to write and verify the latest evidence.",
    writeFailed: "Mantle write or verification failed",
  },
  benchmark: {
    title: "Benchmark Scorecard",
    subtitle: "Agent decision quality metrics",
    benchmarkType: "Benchmark type:",
    measuresHowWell:
      "Measures how well the agent preserves runway and manages risk",
    predictedScore: "Predicted score",
    confidenceScore: "Confidence score",
    scoreDetails: "Score Details",
    predicted: "Predicted",
    confidence: "Confidence",
    savingsEstimate: "Savings estimate",
    benchmarkPending: "Benchmark pending",
    benchmarkPendingDesc:
      "Run an agent plan to generate benchmark estimates for this scenario.",
    evidenceUri: "Evidence URI",
    view: "View",
    evidenceRecorded: "Evidence recorded",
    evidenceRecordedDesc:
      "Benchmark evidence has been hashed and recorded on Mantle for independent verification.",
    evidencePending: "On-chain benchmark pending",
    evidencePendingDesc:
      "Run the agent plan, then run phase3:write and phase3:verify before presenting this as a Mantle record.",
  },
  footer: {
    copyright:
      "Runway Agent CFO - Policy-controlled AI treasury agent for the Turing Test Hackathon 2026",
  },
};

/** Chinese translations. */
export const zh: Translations = {
  common: {
    loading: "加载中...",
    error: "错误",
    success: "成功",
    pending: "待处理",
    running: "运行中",
    blocked: "已阻止",
    confirmation: "需要确认",
    viewOnExplorer: "在浏览器中查看",
    copyToClipboard: "复制到剪贴板",
    copied: "已复制",
    before: "执行前",
    after: "执行后",
    months: "个月",
    currency: "$",
  },
  header: {
    track: "Agentic Wallets & Economy",
    network: "Mantle 测试网",
    title: "Runway Agent CFO",
    description:
      "面向 AI 团队的策略控制型财务代理，用于管理计算预算、运营储备，并在 Mantle 上留下可验证证据。",
    runMockPlan: "运行稳定模拟",
    runRealByreal: "运行真实 Byreal",
    running: "运行中...",
    agentRunFailed: "代理运行失败，请检查 Python 服务、Byreal CLI 或模型配置。",
  },
  scenario: {
    selectScenario: "选择场景",
    aiTeamRunway: "AI 团队 Runway",
    aiTeamRunwayDesc: "三人 AI 团队，每月 1,500 美元计算预算",
    hackathonGrant: "黑客松 Grant",
    hackathonGrantDesc: "管理 5,000 美元资助的黑客松团队",
    aiStartup: "AI 初创团队",
    aiStartupDesc: "面临 3 个月 runway 压力的小型 AI 初创团队",
  },
  runway: {
    currentRunway: "当前 runway",
    monthlyBurn: "每月支出",
    operatingReserve: "运营储备",
    actionCap: "操作上限",
    target: "目标",
    coverage: "覆盖",
    manualApprovalAbove: "超过需人工确认",
  },
  decisionStream: {
    title: "实时决策流",
    subtitle: "代理决策时间线",
    processing: "处理中",
    intentReceived: "收到意图",
    intentReceivedDesc: "代理收到财务管理请求",
    treasuryInspected: "已检查金库余额",
    treasuryInspectedDesc: "读取钱包余额并计算 runway",
    poolChecked: "已检查 Byreal 池 / 路由",
    poolCheckedDesc: "寻找符合策略的流动性路线",
    swapPreviewed: "已预演交换",
    swapPreviewedDesc: "预估滑点和输出金额",
    policyEvaluated: "已评估策略",
    policyEvaluatedDesc: "根据安全规则检查操作",
    evidenceHashed: "已生成证据哈希",
    evidenceHashedDesc: "为决策证据生成 SHA-256 哈希",
    mantleUpdated: "已更新 Mantle 注册表",
    mantleUpdatedDesc: "在链上记录决策用于验证",
    completedIn: "完成于",
    riskScore: "风险分数",
  },
  policy: {
    title: "策略控制台",
    subtitle: "安全规则与执行状态",
    safetyRules: "安全规则",
    policyMode: "策略模式：",
    riskScore: "风险分数：",
    reasons: "原因：",
    maxActionAmount: "单次操作上限",
    maxActionAmountDesc: "单次操作不能超过",
    manualConfirmation: "人工确认阈值",
    manualConfirmationDesc: "超过该金额需要人工确认",
    allowedAssets: "允许资产",
    allowedAssetsDesc: "交易限制为：",
    maxSlippage: "最大滑点",
    maxSlippageDesc: "滑点容忍度：",
    dryRunSuccess: "Dry-run 成功",
    dryRunSuccessDesc: "所有操作必须先通过模拟执行",
    exceededLimit: "超过限制",
    confirmationRequired: "需要确认",
    allow: "允许",
    requireConfirmation: "需要确认",
    block: "阻止",
  },
  toolTrace: {
    title: "工具调用轨迹",
    subtitle: "Byreal / RealClaw 工具执行详情",
    executing: "执行中",
    provider: "提供方",
    decisionImpact: "决策影响",
    command: "命令",
    request: "请求",
    response: "响应",
    normalizedSignals: "标准化信号",
    error: "错误",
    totalCalls: "总调用数：",
    successful: "成功：",
    runToSeeTraces: "运行代理计划后查看工具调用轨迹",
    balanceCheckStep: "1. 检查余额",
    routeLookupStep: "2. 查询池 / 路由",
    dryRunStep: "3. 交换 dry-run",
  },
  dryRun: {
    title: "Dry-run 对比",
    subtitle: "拟议操作的影响预览",
    impactPreview: "影响预览",
    dryRunOnly: "仅 dry-run - 未在链上执行",
    dryRunOnlyDesc:
      "该对比展示拟议操作的预估影响，没有真实资金被移动。",
    proposedAction: "拟议操作",
    amount: "金额：",
    mode: "模式：",
    runwayMonths: "Runway 月数",
    liquidReserve: "流动储备",
    monthlyBurnCoverage: "月支出覆盖",
    reservePreserved: "储备保留",
    reduced: "减少",
    blockedByPolicy: "被策略阻止",
    humanConfirmationRequired: "需要人工确认",
    humanConfirmationDesc:
      "该操作超过自动批准阈值，必须由人工操作员确认后才能执行。",
  },
  onChain: {
    title: "链上证据",
    subtitle: "Mantle 测试网验证记录",
    loading: "加载中...",
    noDeployment: "未找到部署信息",
    runDeployScript: "运行部署脚本以填充链上数据：",
    contract: "合约",
    agentId: "代理 ID",
    intentId: "意图 ID",
    phase2Title: "Phase 2：Mantle 最小闭环",
    phase2Desc: "代理注册、意图、决策与基准记录",
    phase3Title: "Phase 3：真实 Byreal 工具证据",
    phase3Desc: "使用真实或 fallback 数据的工具执行证据",
    pending: "待处理",
    runPhase3Script: "运行 Phase 3 流程以填充该部分：",
    phase3EvidenceRecorded: "Phase 3 证据已记录到 Mantle 测试网",
    writeAndVerify: "写入 Mantle 并验证",
    writingAndVerifying: "写入并验证中",
    writeLatestTitle: "将最新 Phase 3 证据写入 Mantle 并验证。",
    runAgentFirstTitle: "请先运行代理以生成当前 Phase 3 证据。",
    currentRunRecorded: "当前 Agent 运行已写入 Mantle，并已通过 read-back 验证。",
    currentRunPending: "当前 Agent 运行已生成 evidence，但尚未写入 Mantle。",
    currentRunPendingDesc:
      "点击按钮会在服务端顺序执行 phase3:write 和 phase3:verify，成功后页面会刷新交易哈希。",
    historicalPhase3Record:
      "已检测到历史 Phase 3 链上记录。运行 Agent 后可将最新 evidence 重新写入并验证。",
    writeFailed: "写入 Mantle 或验证失败",
  },
  benchmark: {
    title: "Benchmark 记分卡",
    subtitle: "代理决策质量指标",
    benchmarkType: "基准类型：",
    measuresHowWell: "衡量代理保持 runway 与管理风险的能力",
    predictedScore: "预测分数",
    confidenceScore: "置信分数",
    scoreDetails: "分数详情",
    predicted: "预测",
    confidence: "置信度",
    savingsEstimate: "节省估计",
    benchmarkPending: "Benchmark 待生成",
    benchmarkPendingDesc:
      "运行代理计划后，会为当前场景生成 benchmark 估计。",
    evidenceUri: "证据 URI",
    view: "查看",
    evidenceRecorded: "证据已记录",
    evidenceRecordedDesc:
      "Benchmark 证据已哈希并记录到 Mantle，用于独立验证。",
    evidencePending: "链上 benchmark 待记录",
    evidencePendingDesc:
      "先运行代理计划，再执行 phase3:write 和 phase3:verify，之后再把它作为 Mantle 记录展示。",
  },
  footer: {
    copyright:
      "Runway Agent CFO - Turing Test Hackathon 2026 策略控制型 AI 财务代理",
  },
};

/** Translation map. */
const translations: Record<Locale, Translations> = {
  en,
  zh,
};

/** Get translations for a locale. */
export function getTranslations(locale: Locale): Translations {
  return translations[locale] ?? translations.en;
}

/** Get default locale for first-time visitors. */
export function getDefaultLocale(): Locale {
  return "en";
}
