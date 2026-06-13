"""FastAPI entrypoint for the Runway Agent CFO service."""

# ruff: noqa: E402,I001

from __future__ import annotations

import os
import sys
from pathlib import Path

_AGENT_SRC = Path(__file__).resolve().parents[1]
if str(_AGENT_SRC) not in sys.path:
    sys.path.insert(0, str(_AGENT_SRC))
os.environ.setdefault("PYTHONPATH", str(_AGENT_SRC))

from fastapi import FastAPI
import uvicorn

from runway_agent.models import AgentResponse, Scenario
from runway_agent.orchestrator import RunwayAgent

app = FastAPI(
    title="Runway Agent CFO",
    description="Mock Phase 1 agent service for runway planning and policy-controlled actions.",
    version="0.1.0",
)

agent = RunwayAgent()


@app.get("/health")
def health() -> dict[str, str]:
    """Return service health metadata."""
    return {"status": "ok", "service": "runway-agent-cfo"}


@app.post("/agent/run", response_model=AgentResponse)
def run_agent(scenario: Scenario) -> AgentResponse:
    """Run the mock agent flow for a submitted scenario.

    Args:
        scenario: Scenario payload with treasury, expenses, and policy settings.

    Returns:
        Structured agent response containing budget analysis, tool trace, and policy result.
    """
    return agent.run(scenario)


def main() -> None:
    """Run the FastAPI development server.

    Environment variables:
        RUNWAY_API_HOST: Host interface to bind. Defaults to 127.0.0.1.
        RUNWAY_API_PORT: Port to bind. Defaults to 9100.
        RUNWAY_API_RELOAD: Enable uvicorn reload when set to "true".
    """
    host = os.getenv("RUNWAY_API_HOST", "127.0.0.1")
    port = int(os.getenv("RUNWAY_API_PORT", "9100"))
    reload = os.getenv("RUNWAY_API_RELOAD", "false").lower() == "true"

    uvicorn.run(
        "runway_agent.app:app",
        host=host,
        port=port,
        reload=reload,
    )


if __name__ == "__main__":
    main()
