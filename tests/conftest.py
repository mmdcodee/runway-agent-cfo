"""Test configuration for Runway Agent CFO."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
AGENT_SRC_DIR = ROOT_DIR / "src" / "agent"

if str(AGENT_SRC_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_SRC_DIR))
