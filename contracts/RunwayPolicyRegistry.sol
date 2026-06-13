// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title RunwayPolicyRegistry
/// @notice Minimal on-chain evidence registry for Runway Agent CFO decisions.
contract RunwayPolicyRegistry {
    enum IntentStatus {
        Active,
        Paused,
        Executed,
        Failed
    }

    struct Agent {
        address owner;
        bytes32 metadataHash;
        string versionTag;
        string identityURI;
        uint256 createdAt;
        uint256 decisionCount;
        uint256 successfulExecutionCount;
        bool active;
    }

    struct Intent {
        address owner;
        uint256 agentId;
        bytes32 goalHash;
        bytes32 policyHash;
        uint256 budgetCap;
        IntentStatus status;
        uint256 createdAt;
        uint256 updatedAt;
    }

    struct Decision {
        uint256 intentId;
        bytes32 decisionHash;
        uint8 riskScore;
        string actionType;
        string evidenceURI;
        bytes32 toolTraceHash;
        uint256 createdAt;
    }

    struct Benchmark {
        uint256 intentId;
        uint8 predictedScore;
        uint8 actualScore;
        uint8 benchmarkType;
        uint8 confidenceScore;
        uint16 savingsBps;
        uint256 createdAt;
    }

    error AgentNotFound(uint256 agentId);
    error IntentNotFound(uint256 intentId);
    error Unauthorized(address caller);
    error InvalidRiskScore(uint8 riskScore);
    error InvalidBenchmarkScore(uint8 score);
    error IntentNotActive(uint256 intentId);

    event AgentRegistered(
        uint256 indexed agentId,
        address indexed owner,
        bytes32 metadataHash,
        string versionTag,
        string identityURI
    );
    event IntentCreated(
        uint256 indexed intentId,
        uint256 indexed agentId,
        address indexed owner,
        bytes32 goalHash,
        bytes32 policyHash,
        uint256 budgetCap
    );
    event DecisionRecorded(
        uint256 indexed decisionId,
        uint256 indexed intentId,
        bytes32 decisionHash,
        uint8 riskScore,
        string actionType,
        string evidenceURI,
        bytes32 toolTraceHash
    );
    event ExecutionRecorded(
        uint256 indexed intentId,
        string txRef,
        bool success,
        string resultURI
    );
    event BenchmarkRecorded(
        uint256 indexed benchmarkId,
        uint256 indexed intentId,
        uint8 predictedScore,
        uint8 actualScore,
        uint8 benchmarkType,
        uint8 confidenceScore,
        uint16 savingsBps
    );
    event IntentPaused(uint256 indexed intentId, address indexed caller);

    uint256 public nextAgentId = 1;
    uint256 public nextIntentId = 1;
    uint256 public nextDecisionId = 1;
    uint256 public nextBenchmarkId = 1;

    mapping(uint256 => Agent) public agents;
    mapping(uint256 => Intent) public intents;
    mapping(uint256 => Decision) public decisions;
    mapping(uint256 => Benchmark) public benchmarks;

    function registerAgent(
        bytes32 agentMetadataHash,
        string calldata versionTag,
        string calldata identityURI
    ) external returns (uint256 agentId) {
        agentId = nextAgentId++;

        agents[agentId] = Agent({
            owner: msg.sender,
            metadataHash: agentMetadataHash,
            versionTag: versionTag,
            identityURI: identityURI,
            createdAt: block.timestamp,
            decisionCount: 0,
            successfulExecutionCount: 0,
            active: true
        });

        emit AgentRegistered(agentId, msg.sender, agentMetadataHash, versionTag, identityURI);
    }

    function createIntent(
        uint256 agentId,
        bytes32 goalHash,
        bytes32 policyHash,
        uint256 budgetCap
    ) external returns (uint256 intentId) {
        Agent storage agent = agents[agentId];
        if (!agent.active) {
            revert AgentNotFound(agentId);
        }
        if (agent.owner != msg.sender) {
            revert Unauthorized(msg.sender);
        }

        intentId = nextIntentId++;

        intents[intentId] = Intent({
            owner: msg.sender,
            agentId: agentId,
            goalHash: goalHash,
            policyHash: policyHash,
            budgetCap: budgetCap,
            status: IntentStatus.Active,
            createdAt: block.timestamp,
            updatedAt: block.timestamp
        });

        emit IntentCreated(intentId, agentId, msg.sender, goalHash, policyHash, budgetCap);
    }

    function recordDecision(
        uint256 intentId,
        bytes32 decisionHash,
        uint8 riskScore,
        string calldata actionType,
        string calldata evidenceURI,
        bytes32 toolTraceHash
    ) external returns (uint256 decisionId) {
        Intent storage intent = _requireIntentOwner(intentId);
        if (intent.status != IntentStatus.Active) {
            revert IntentNotActive(intentId);
        }
        if (riskScore > 100) {
            revert InvalidRiskScore(riskScore);
        }

        decisionId = nextDecisionId++;
        decisions[decisionId] = Decision({
            intentId: intentId,
            decisionHash: decisionHash,
            riskScore: riskScore,
            actionType: actionType,
            evidenceURI: evidenceURI,
            toolTraceHash: toolTraceHash,
            createdAt: block.timestamp
        });

        agents[intent.agentId].decisionCount += 1;
        intent.updatedAt = block.timestamp;

        emit DecisionRecorded(
            decisionId,
            intentId,
            decisionHash,
            riskScore,
            actionType,
            evidenceURI,
            toolTraceHash
        );
    }

    function recordExecution(
        uint256 intentId,
        string calldata txRef,
        bool success,
        string calldata resultURI
    ) external {
        Intent storage intent = _requireIntentOwner(intentId);
        intent.status = success ? IntentStatus.Executed : IntentStatus.Failed;
        intent.updatedAt = block.timestamp;

        if (success) {
            agents[intent.agentId].successfulExecutionCount += 1;
        }

        emit ExecutionRecorded(intentId, txRef, success, resultURI);
    }

    function recordBenchmark(
        uint256 intentId,
        uint8 predictedScore,
        uint8 actualScore,
        uint8 benchmarkType,
        uint8 confidenceScore,
        uint16 savingsBps
    ) external returns (uint256 benchmarkId) {
        _requireIntentOwner(intentId);
        _validateBenchmarkScore(predictedScore);
        _validateBenchmarkScore(actualScore);
        _validateBenchmarkScore(confidenceScore);

        benchmarkId = nextBenchmarkId++;
        benchmarks[benchmarkId] = Benchmark({
            intentId: intentId,
            predictedScore: predictedScore,
            actualScore: actualScore,
            benchmarkType: benchmarkType,
            confidenceScore: confidenceScore,
            savingsBps: savingsBps,
            createdAt: block.timestamp
        });

        emit BenchmarkRecorded(
            benchmarkId,
            intentId,
            predictedScore,
            actualScore,
            benchmarkType,
            confidenceScore,
            savingsBps
        );
    }

    function pauseIntent(uint256 intentId) external {
        Intent storage intent = _requireIntentOwner(intentId);
        intent.status = IntentStatus.Paused;
        intent.updatedAt = block.timestamp;

        emit IntentPaused(intentId, msg.sender);
    }

    function _requireIntentOwner(uint256 intentId) internal view returns (Intent storage intent) {
        intent = intents[intentId];
        if (intent.owner == address(0)) {
            revert IntentNotFound(intentId);
        }
        if (intent.owner != msg.sender) {
            revert Unauthorized(msg.sender);
        }
    }

    function _validateBenchmarkScore(uint8 score) internal pure {
        if (score > 100) {
            revert InvalidBenchmarkScore(score);
        }
    }
}
