"""Agent configuration loaded from environment variables."""

from __future__ import annotations

import os
from enum import StrEnum
from pathlib import Path

from dotenv import load_dotenv
from pydantic import BaseModel, Field


class ToolExecutorMode(StrEnum):
    """Available tool executor backends."""

    MOCK = "mock"
    BYREAL_CLI = "byreal_cli"
    REALCLAW = "realclaw"


class PlannerMode(StrEnum):
    """Available planning backends."""

    DETERMINISTIC = "deterministic"
    OPENAI = "openai"


class OpenAIApiMode(StrEnum):
    """Supported OpenAI-compatible API styles."""

    RESPONSES = "responses"
    CHAT_COMPLETIONS = "chat_completions"


class AgentConfig(BaseModel):
    """Runtime configuration for the Runway Agent."""

    tool_executor: ToolExecutorMode = ToolExecutorMode.MOCK
    planner_mode: PlannerMode = PlannerMode.DETERMINISTIC
    byreal_cli_path: str = "byreal-cli"
    byreal_timeout_seconds: int = 20
    byreal_enable_execution: bool = False
    byreal_allow_fallback: bool = True
    byreal_raw_output_dir: str = "reports/byreal"
    agent_version: str = "0.3.0"
    byreal_token_mints: dict[str, str] = Field(default_factory=dict)
    openai_api_key: str = ""
    openai_api_base_url: str = "https://api.openai.com/v1"
    openai_api_mode: OpenAIApiMode = OpenAIApiMode.RESPONSES
    openai_model: str = "gpt-5.2"
    openai_planner_enabled: bool = False
    openai_planner_timeout_seconds: int = 30
    openai_prompt_version: str = "runway-planner-v1"


def load_config() -> AgentConfig:
    """Load agent configuration from environment variables.

    Returns:
        AgentConfig populated from environment with sensible defaults.
    """
    _load_project_dotenv()
    return AgentConfig(
        tool_executor=ToolExecutorMode(
            os.getenv("TOOL_EXECUTOR", "mock")
        ),
        planner_mode=PlannerMode(os.getenv("PLANNER_MODE", "deterministic")),
        byreal_cli_path=os.getenv("BYREAL_CLI_PATH", "byreal-cli"),
        byreal_timeout_seconds=int(os.getenv("BYREAL_TIMEOUT_SECONDS", "20")),
        byreal_enable_execution=os.getenv(
            "BYREAL_ENABLE_EXECUTION", "false"
        ).lower() == "true",
        byreal_allow_fallback=os.getenv(
            "BYREAL_ALLOW_FALLBACK", "true"
        ).lower() == "true",
        byreal_raw_output_dir=os.getenv(
            "BYREAL_RAW_OUTPUT_DIR", "reports/byreal"
        ),
        agent_version=os.getenv("AGENT_VERSION", "0.3.0"),
        byreal_token_mints=_parse_token_mints(os.getenv("BYREAL_TOKEN_MINTS", "")),
        openai_api_key=os.getenv("OPENAI_API_KEY", ""),
        openai_api_base_url=os.getenv(
            "OPENAI_API_BASE_URL", "https://api.openai.com/v1"
        ).rstrip("/"),
        openai_api_mode=OpenAIApiMode(
            os.getenv("OPENAI_API_MODE", "responses")
        ),
        openai_model=os.getenv("OPENAI_MODEL", "gpt-5.2"),
        openai_planner_enabled=os.getenv(
            "OPENAI_PLANNER_ENABLED", "false"
        ).lower() == "true",
        openai_planner_timeout_seconds=int(
            os.getenv("OPENAI_PLANNER_TIMEOUT_SECONDS", "30")
        ),
        openai_prompt_version=os.getenv(
            "OPENAI_PROMPT_VERSION", "runway-planner-v1"
        ),
    )


def _parse_token_mints(raw_value: str) -> dict[str, str]:
    """Parse SYMBOL=mint comma-separated token mint config.

    Args:
        raw_value: Comma-separated token mint mapping.

    Returns:
        Mapping from upper-case token symbol to mint address.
    """
    result: dict[str, str] = {}
    for item in raw_value.split(","):
        if not item.strip() or "=" not in item:
            continue
        symbol, mint = item.split("=", 1)
        result[symbol.strip().upper()] = mint.strip()
    return result


def _load_project_dotenv() -> None:
    """Load the nearest project .env without overriding process env vars."""
    candidates = [
        Path.cwd() / ".env",
        Path(__file__).resolve().parents[3] / ".env",
    ]
    for dotenv_path in candidates:
        if dotenv_path.exists():
            load_dotenv(dotenv_path=dotenv_path, override=False)
