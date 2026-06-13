import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const artifactPath = path.join(rootDir, "artifacts", "contracts", "RunwayPolicyRegistry.json");
const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));

const abiDir = path.join(rootDir, "src", "contracts");
fs.mkdirSync(abiDir, { recursive: true });
fs.writeFileSync(
  path.join(abiDir, "registry-abi.json"),
  JSON.stringify(artifact.abi, null, 2) + "\n"
);

console.log(`Exported ABI to src/contracts/registry-abi.json (${artifact.abi.length} entries)`);
