"""Command-line runner for the Runway Agent CFO flow."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from runway_agent.config import PlannerMode, ToolExecutorMode, load_config
from runway_agent.evidence import EvidenceBuilder
from runway_agent.hashing import sha256_hex
from runway_agent.models import Scenario
from runway_agent.orchestrator import RunwayAgent


def parse_args() -> argparse.Namespace:
    """Parse command-line arguments.

    Returns:
        Parsed CLI arguments.
    """
    parser = argparse.ArgumentParser(description="Run the Runway Agent CFO flow.")
    parser.add_argument(
        "--scenario",
        required=True,
        type=Path,
        help="Path to a scenario JSON file.",
    )
    parser.add_argument(
        "--evidence-out",
        type=Path,
        default=None,
        help="Path to write the canonical evidence JSON.",
    )
    parser.add_argument(
        "--executor",
        choices=["mock", "byreal_cli"],
        default="mock",
        help="Tool executor backend to use (default: mock).",
    )
    parser.add_argument(
        "--planner",
        choices=["deterministic", "openai"],
        default=None,
        help="Planner backend to use. Defaults to PLANNER_MODE env var.",
    )
    parser.add_argument(
        "--json-only",
        action="store_true",
        help="Print only the agent response JSON to stdout.",
    )
    return parser.parse_args()


def main() -> None:
    """Load a scenario and print the structured agent response."""
    args = parse_args()
    scenario = Scenario.model_validate_json(
        args.scenario.read_text(encoding="utf-8")
    )

    config = load_config()
    config.tool_executor = ToolExecutorMode(args.executor)
    if args.planner:
        config.planner_mode = PlannerMode(args.planner)
        config.openai_planner_enabled = args.planner == "openai"

    response = RunwayAgent(config=config).run(scenario)
    response_payload = response.model_dump(mode="json")

    if args.evidence_out:
        evidence = EvidenceBuilder().build(
            scenario,
            response,
            executor_mode=args.executor,
            agent_version=config.agent_version,
        )
        args.evidence_out.parent.mkdir(parents=True, exist_ok=True)
        args.evidence_out.write_text(
            json.dumps(evidence, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        response_payload["evidence_path"] = str(args.evidence_out)
        response_payload["evidence_sha256"] = sha256_hex(evidence)

        if not args.json_only:
            print(f"\nEvidence written to: {args.evidence_out}", file=sys.stderr)
            print(f"Evidence SHA-256: {sha256_hex(evidence)}", file=sys.stderr)

    if args.json_only:
        print(json.dumps(response_payload, ensure_ascii=False))
    else:
        print(json.dumps(response_payload, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
