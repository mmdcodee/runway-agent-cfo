import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const rootDir = process.cwd();
const contractPath = path.join(rootDir, "contracts", "RunwayPolicyRegistry.sol");
const source = fs.readFileSync(contractPath, "utf8");
const require = createRequire(import.meta.url);

let solc;
try {
  solc = require("solc");
} catch {
  console.error(
    "solc is not installed yet. Run `npm install solc --save-dev` or add a local compiler."
  );
  process.exit(1);
}

const input = {
  language: "Solidity",
  sources: {
    "RunwayPolicyRegistry.sol": {
      content: source
    }
  },
  settings: {
    optimizer: {
      enabled: true,
      runs: 200
    },
    outputSelection: {
      "*": {
        "*": ["abi", "evm.bytecode", "evm.deployedBytecode"]
      }
    }
  }
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = output.errors ?? [];

for (const error of errors) {
  const label = error.severity === "error" ? "ERROR" : "WARN";
  console.error(`[${label}] ${error.formattedMessage}`);
}

if (errors.some((error) => error.severity === "error")) {
  process.exit(1);
}

const artifactDir = path.join(rootDir, "artifacts", "contracts");
fs.mkdirSync(artifactDir, { recursive: true });
fs.writeFileSync(
  path.join(artifactDir, "RunwayPolicyRegistry.json"),
  JSON.stringify(output.contracts["RunwayPolicyRegistry.sol"].RunwayPolicyRegistry, null, 2)
);

console.log("Compiled contracts/RunwayPolicyRegistry.sol");
