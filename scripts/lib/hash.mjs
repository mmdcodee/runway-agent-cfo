import { keccak256, toBytes } from "viem";

/** Recursively sort all object keys for canonical JSON. */
export function sortDeep(value) {
  if (Array.isArray(value)) {
    return value.map(sortDeep);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, sortDeep(value[key])])
    );
  }
  return value;
}

/** Canonical JSON string with recursively sorted keys. */
export function canonicalJson(value) {
  return JSON.stringify(sortDeep(value));
}

/** Keccak256 hash of canonical JSON, returned as bytes32 hex. */
export function bytes32Hash(value) {
  return keccak256(toBytes(canonicalJson(value)));
}
