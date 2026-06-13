"""Canonical JSON and hashing utilities for on-chain evidence."""

from __future__ import annotations

import hashlib
import json
from typing import Any


def canonical_json(payload: Any) -> str:
    """Produce a deterministic JSON string with recursively sorted keys.

    Args:
        payload: Any JSON-serializable value.

    Returns:
        Canonical JSON string with no extra whitespace.
    """
    return json.dumps(_sort_deep(payload), ensure_ascii=False, separators=(",", ":"))


def sha256_hex(payload: Any) -> str:
    """Compute the SHA-256 hex digest of a canonical JSON payload.

    Args:
        payload: Any JSON-serializable value.

    Returns:
        Lowercase hex-encoded SHA-256 digest.
    """
    return hashlib.sha256(canonical_json(payload).encode("utf-8")).hexdigest()


def sha256_bytes32(payload: Any) -> bytes:
    """Compute the raw 32-byte SHA-256 of a canonical JSON payload.

    Args:
        payload: Any JSON-serializable value.

    Returns:
        32-byte digest suitable for on-chain bytes32 fields.
    """
    return hashlib.sha256(canonical_json(payload).encode("utf-8")).digest()


def _sort_deep(value: Any) -> Any:
    """Recursively sort all dict keys for deterministic serialization.

    Args:
        value: Any JSON-serializable value.

    Returns:
        Value with all dict keys sorted at every nesting level.
    """
    if isinstance(value, list):
        return [_sort_deep(item) for item in value]
    if isinstance(value, dict):
        return {k: _sort_deep(value[k]) for k in sorted(value)}
    return value
