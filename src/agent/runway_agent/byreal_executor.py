"""Byreal CLI tool executor for real on-chain queries."""

from __future__ import annotations

import json
import subprocess
import time
import uuid
from pathlib import Path

from runway_agent.config import AgentConfig
from runway_agent.models import (
    BudgetAnalysis,
    Scenario,
    ToolCallStatus,
    ToolCallTrace,
)


class ByrealCommandError(Exception):
    """Raised when a byreal-cli command fails."""


class ByrealCommandRunner:
    """Runs allowlisted byreal-cli commands and parses JSON output."""

    def __init__(self, cli_path: str, timeout_seconds: int) -> None:
        """Initialize the command runner.

        Args:
            cli_path: Path to the byreal-cli binary.
            timeout_seconds: Maximum seconds to wait for a command.
        """
        self._cli_path = cli_path
        self._timeout = timeout_seconds

    def run_json(self, args: list[str]) -> dict[str, object]:
        """Run byreal-cli with fixed args and parse JSON output.

        Args:
            args: Command arguments (excluding -o json).

        Returns:
            Parsed JSON response from the CLI.

        Raises:
            ByrealCommandError: If the command fails or returns invalid JSON.
        """
        command = [self._cli_path, *args, "-o", "json"]
        try:
            result = subprocess.run(
                command,
                capture_output=True,
                check=False,
                encoding="utf-8",
                shell=False,
                timeout=self._timeout,
            )
        except subprocess.TimeoutExpired as exc:
            raise ByrealCommandError(
                f"Command timed out after {self._timeout}s: {' '.join(args)}"
            ) from exc
        except FileNotFoundError as exc:
            raise ByrealCommandError(
                f"CLI not found: {self._cli_path}"
            ) from exc

        try:
            parsed = self._parse_json_output(result.stdout)
        except json.JSONDecodeError as exc:
            if result.returncode != 0:
                stderr_snippet = result.stderr[:500] if result.stderr else "no stderr"
                raise ByrealCommandError(
                    f"Command failed (rc={result.returncode}): {stderr_snippet}"
                ) from exc
            raise ByrealCommandError(
                f"Invalid JSON output: {result.stdout[:200]}"
            ) from exc

        if result.returncode != 0 and parsed.get("success") is not True:
            message = self._extract_error_message(parsed)
            stderr_snippet = result.stderr[:500] if result.stderr else message
            raise ByrealCommandError(
                f"Command failed (rc={result.returncode}): {stderr_snippet}"
            )
        return parsed

    def _extract_error_message(self, raw: dict[str, object]) -> str:
        """Extract a concise CLI error message."""
        error = raw.get("error")
        if isinstance(error, dict):
            message = error.get("message")
            if message:
                return str(message)
        return "no stderr"

    def _parse_json_output(self, stdout: str) -> dict[str, object]:
        """Parse JSON output while tolerating CLI status lines."""
        text = stdout.strip()
        try:
            parsed = json.loads(text)
        except json.JSONDecodeError:
            start = text.find("{")
            end = text.rfind("}")
            if start == -1 or end == -1 or end <= start:
                raise
            parsed = json.loads(text[start : end + 1])

        if not isinstance(parsed, dict):
            raise json.JSONDecodeError("Expected JSON object", text, 0)
        return parsed


class ByrealCliExecutor:
    """Executes real Byreal CLI commands for wallet, pools, and swap dry-run."""

    def __init__(self, config: AgentConfig) -> None:
        """Initialize with agent configuration.

        Args:
            config: Agent configuration with CLI path, timeout, and fallback settings.
        """
        self._config = config
        self._runner = ByrealCommandRunner(
            config.byreal_cli_path, config.byreal_timeout_seconds
        )
        self._run_id = uuid.uuid4().hex[:12]

    def inspect(
        self,
        scenario: Scenario,
        analysis: BudgetAnalysis,
        action_amount_usd: float,
    ) -> list[ToolCallTrace]:
        """Run the 3-step Byreal CLI tool chain.

        Args:
            scenario: Scenario being evaluated.
            analysis: Budget analysis from the planner.
            action_amount_usd: Proposed action amount.

        Returns:
            List of tool call traces from real CLI calls, or fallback mock traces.
        """
        traces: list[ToolCallTrace] = []

        # Step 1: wallet balance
        traces.append(self._check_wallet_balance(scenario, analysis))

        # Step 2: pools list
        traces.append(self._lookup_pools(scenario))

        # Step 3: swap dry-run
        traces.append(self._swap_dry_run(scenario, action_amount_usd))

        return traces

    def _check_wallet_balance(
        self, scenario: Scenario, analysis: BudgetAnalysis
    ) -> ToolCallTrace:
        """Run wallet balance check via byreal-cli."""
        start = time.monotonic()
        try:
            raw = self._runner.run_json(["wallet", "balance"])
            latency = int((time.monotonic() - start) * 1000)
            normalized = self._normalize_balance(raw, analysis)
            raw_path = self._save_raw("wallet_balance", raw)
            return ToolCallTrace(
                tool_name="byreal.wallet.balance_check",
                provider="byreal_cli",
                purpose="Read current treasury assets before planning.",
                command=[self._config.byreal_cli_path, "wallet", "balance", "-o", "json"],
                request={"symbols": [a.symbol for a in scenario.treasury]},
                response=self._safe_summary(raw),
                normalized=normalized,
                status=ToolCallStatus.SUCCESS,
                latency_ms=latency,
                raw_output_path=raw_path,
                decision_impact="Confirms the treasury can support a runway calculation.",
            )
        except ByrealCommandError as exc:
            latency = int((time.monotonic() - start) * 1000)
            if self._config.byreal_allow_fallback:
                return self._fallback_trace(
                    "byreal.wallet.balance_check",
                    "Read current treasury assets before planning.",
                    scenario,
                    analysis,
                    latency,
                    str(exc),
                )
            return self._error_trace(
                "byreal.wallet.balance_check", latency, str(exc)
            )

    def _lookup_pools(self, scenario: Scenario) -> ToolCallTrace:
        """Run pools list via byreal-cli."""
        start = time.monotonic()
        try:
            raw = self._runner.run_json([
                "pools", "list", "--sort-field", "apr24h"
            ])
            latency = int((time.monotonic() - start) * 1000)
            normalized = self._normalize_pools(raw, scenario)
            raw_path = self._save_raw("pools_list", raw)
            return ToolCallTrace(
                tool_name="byreal.pool.lookup",
                provider="byreal_cli",
                purpose="Find policy-allowed liquidity routes for idle treasury.",
                command=[
                    self._config.byreal_cli_path,
                    "pools", "list", "--sort-field", "apr24h", "-o", "json",
                ],
                request={
                    "allowed_assets": scenario.policy.allowed_assets,
                    "max_slippage_bps": scenario.policy.max_slippage_bps,
                },
                response=self._safe_summary(raw),
                normalized=normalized,
                status=ToolCallStatus.SUCCESS,
                latency_ms=latency,
                raw_output_path=raw_path,
                decision_impact="Limits recommendations to assets allowed by the user policy.",
            )
        except ByrealCommandError as exc:
            latency = int((time.monotonic() - start) * 1000)
            if self._config.byreal_allow_fallback:
                return self._fallback_trace(
                    "byreal.pool.lookup",
                    "Find policy-allowed liquidity routes for idle treasury.",
                    scenario,
                    None,
                    latency,
                    str(exc),
                )
            return self._error_trace("byreal.pool.lookup", latency, str(exc))

    def _swap_dry_run(
        self, scenario: Scenario, action_amount_usd: float
    ) -> ToolCallTrace:
        """Run swap dry-run via byreal-cli."""
        start = time.monotonic()
        if action_amount_usd <= 0:
            latency = int((time.monotonic() - start) * 1000)
            return self._no_action_swap_trace(scenario, action_amount_usd, latency)

        try:
            # Use first allowed asset pair for dry-run
            input_asset = (
                scenario.policy.allowed_assets[0]
                if scenario.policy.allowed_assets
                else "USDC"
            )
            output_asset = (
                scenario.policy.allowed_assets[1]
                if len(scenario.policy.allowed_assets) > 1
                else "SOL"
            )
            input_mint = self._resolve_mint(input_asset)
            output_mint = self._resolve_mint(output_asset)
            amount = self._format_cli_amount(action_amount_usd)

            raw = self._runner.run_json([
                "swap", "execute",
                "--input-mint", input_mint,
                "--output-mint", output_mint,
                "--amount", amount,
                "--dry-run",
            ])
            latency = int((time.monotonic() - start) * 1000)
            normalized = self._normalize_swap(raw, scenario)
            raw_path = self._save_raw("swap_dry_run", raw)
            return ToolCallTrace(
                tool_name="byreal.swap.dry_run",
                provider="byreal_cli",
                purpose="Preview the proposed action before any on-chain execution.",
                command=[
                    self._config.byreal_cli_path,
                    "swap", "execute",
                    "--input-mint", input_mint,
                    "--output-mint", output_mint,
                    "--amount", amount,
                    "--dry-run", "-o", "json",
                ],
                request={
                    "input_asset": input_asset,
                    "output_asset": output_asset,
                    "input_mint": input_mint,
                    "output_mint": output_mint,
                    "notional_usd": action_amount_usd,
                    "mode": "preview_only",
                },
                response=self._safe_summary(raw),
                normalized=normalized,
                status=ToolCallStatus.SUCCESS,
                latency_ms=latency,
                raw_output_path=raw_path,
                decision_impact=(
                    "Allows the policy judge to require confirmation or block unsafe actions."
                ),
            )
        except ByrealCommandError as exc:
            latency = int((time.monotonic() - start) * 1000)
            if self._config.byreal_allow_fallback:
                return self._fallback_trace(
                    "byreal.swap.dry_run",
                    "Preview the proposed action before any on-chain execution.",
                    scenario,
                    None,
                    latency,
                    str(exc),
                    action_amount_usd=action_amount_usd,
                )
            return self._error_trace("byreal.swap.dry_run", latency, str(exc))

    def _no_action_swap_trace(
        self,
        scenario: Scenario,
        action_amount_usd: float,
        latency_ms: int,
    ) -> ToolCallTrace:
        """Return a successful no-op trace when the planner chooses to hold."""
        input_asset = (
            scenario.policy.allowed_assets[0]
            if scenario.policy.allowed_assets
            else "USDC"
        )
        output_asset = (
            scenario.policy.allowed_assets[1]
            if len(scenario.policy.allowed_assets) > 1
            else "SOL"
        )
        return ToolCallTrace(
            tool_name="byreal.swap.dry_run",
            provider="byreal_cli",
            purpose="Preview the proposed action before any on-chain execution.",
            command=None,
            request={
                "input_asset": input_asset,
                "output_asset": output_asset,
                "notional_usd": action_amount_usd,
                "mode": "no_action",
            },
            response={
                "dry_run_success": True,
                "reason": "Planner selected hold; no swap route is required.",
            },
            normalized={
                "expected_slippage_bps": 0,
                "price_impact_bps": 0,
                "estimated_output_usd": 0,
                "dry_run_success": True,
                "execution_required_confirmation": False,
                "source": "no_action",
            },
            status=ToolCallStatus.SUCCESS,
            latency_ms=latency_ms,
            raw_output_path=None,
            decision_impact=(
                "No Byreal swap was needed because the planner selected a hold action."
            ),
        )

    def _payload(self, raw: dict[str, object]) -> dict[str, object]:
        """Return nested data payload when the CLI wraps responses."""
        data = raw.get("data")
        return data if isinstance(data, dict) else raw

    def _normalize_balance(
        self, raw: dict[str, object], analysis: BudgetAnalysis
    ) -> dict[str, object]:
        """Normalize wallet balance response."""
        payload = self._payload(raw)
        balance = payload.get("balance")
        balance_payload = balance if isinstance(balance, dict) else {}
        token_list = payload.get("tokens", balance_payload.get("tokens", []))
        asset_count = len(token_list) if isinstance(token_list, list) else 0
        wallet_total = payload.get(
            "totalUsd", payload.get("total_usd", payload.get("total"))
        )
        return {
            "wallet_total_usd": (
                self._parse_usd(wallet_total)
                if wallet_total is not None
                else analysis.total_treasury_usd
            ),
            "asset_count": asset_count,
            "source": "byreal_cli" if wallet_total is not None else "scenario_fallback",
        }

    def _normalize_pools(
        self, raw: dict[str, object], scenario: Scenario
    ) -> dict[str, object]:
        """Normalize pools list response."""
        payload = self._payload(raw)
        pools = payload.get("pools", [])
        if not isinstance(pools, list):
            pools = []
        allowed_assets = {asset.upper() for asset in scenario.policy.allowed_assets}
        candidate_routes: list[str] = []
        route_assets: list[list[str]] = []
        best_apr: float | None = None
        for pool in pools:
            if isinstance(pool, dict):
                name = pool.get("name", pool.get("pair", "unknown"))
                assets = self._extract_pool_assets(pool)
                if allowed_assets and not self._route_is_allowed(assets, allowed_assets):
                    continue

                candidate_routes.append(str(name))
                if assets:
                    route_assets.append(assets)
                apr = pool.get("total_apr") or pool.get("apr24h") or pool.get("apr")
                if apr is not None and (
                    best_apr is None or float(apr) > best_apr
                ):
                    best_apr = float(apr)
                if len(candidate_routes) >= 5:
                    break
        return {
            "candidate_routes": candidate_routes,
            "route_assets": route_assets,
            "best_route": candidate_routes[0] if candidate_routes else None,
            "estimated_apr_bps": (
                int(best_apr * 100) if best_apr is not None else None
            ),
            "policy_compatible": True,
            "source": "byreal_cli",
        }

    def _route_is_allowed(
        self, assets: list[str], allowed_assets: set[str]
    ) -> bool:
        """Return whether all route assets are explicitly policy-allowed."""
        return bool(assets) and all(
            asset.upper() in allowed_assets for asset in assets
        )

    def _extract_pool_assets(self, pool: dict[str, object]) -> list[str]:
        """Extract token symbols from a pool response when available."""
        for key in ("tokens", "assets"):
            value = pool.get(key)
            if isinstance(value, list):
                assets: list[str] = []
                for token in value:
                    if isinstance(token, str):
                        assets.append(token)
                    elif isinstance(token, dict):
                        symbol = token.get("symbol") or token.get("ticker")
                        if symbol:
                            assets.append(str(symbol))
                if assets:
                    return assets

        token_a = pool.get("token_a")
        token_b = pool.get("token_b")
        if isinstance(token_a, dict) and isinstance(token_b, dict):
            symbols = [token_a.get("symbol"), token_b.get("symbol")]
            return [str(symbol) for symbol in symbols if symbol]

        pair = pool.get("pair")
        if isinstance(pair, str):
            return self._split_pair(pair)
        name = pool.get("name")
        if isinstance(name, str) and "/" in name:
            return self._split_pair(name)
        return []

    def _split_pair(self, pair: str) -> list[str]:
        """Split a pair-like string and keep the first two asset symbols."""
        parts = pair.replace("-", "/").split("/")
        return [part.strip() for part in parts if part.strip()][:2]

    def _normalize_swap(
        self, raw: dict[str, object], scenario: Scenario
    ) -> dict[str, object]:
        """Normalize swap dry-run response."""
        payload = self._payload(raw)
        success_value = raw.get(
            "dryRunSuccess",
            raw.get(
                "dry_run_success",
                raw.get("success", payload.get("success")),
            ),
        )
        dry_run_success = self._normalize_bool(success_value)
        price_impact_bps = self._percent_to_bps(payload.get("priceImpactPct"))
        return {
            "expected_slippage_bps": payload.get(
                "slippageBps",
                payload.get("slippage", price_impact_bps),
            ),
            "price_impact_bps": payload.get(
                "priceImpactBps",
                payload.get("priceImpact", price_impact_bps),
            ),
            "estimated_output_usd": self._parse_usd(
                payload.get("outAmountUsd")
            ),
            "ui_input_amount": payload.get("uiInAmount"),
            "ui_output_amount": payload.get("uiOutAmount"),
            "router_type": payload.get("routerType"),
            "pool_addresses": payload.get("poolAddresses", []),
            "dry_run_success": dry_run_success or payload.get("mode") == "dry-run",
            "execution_required_confirmation": True,
            "source": "byreal_cli",
        }

    def _format_cli_amount(self, amount: float) -> str:
        """Format a human-readable CLI amount without base-unit conversion."""
        return f"{amount:.6f}".rstrip("0").rstrip(".")

    def _parse_usd(self, value: object) -> float | object:
        """Parse Byreal USD strings like `$1.08K` into float values."""
        if isinstance(value, int | float):
            return float(value)
        if not isinstance(value, str):
            return value

        normalized = value.strip().replace("$", "").replace(",", "")
        multiplier = 1.0
        if normalized.endswith("K"):
            multiplier = 1_000.0
            normalized = normalized[:-1]
        elif normalized.endswith("M"):
            multiplier = 1_000_000.0
            normalized = normalized[:-1]
        try:
            return float(normalized) * multiplier
        except ValueError:
            return value

    def _percent_to_bps(self, value: object) -> int | None:
        """Convert a percentage value into basis points."""
        if value is None:
            return None
        try:
            return int(round(float(value) * 100))
        except (TypeError, ValueError):
            return None

    def _normalize_bool(self, value: object) -> bool:
        """Normalize common CLI boolean representations.

        Args:
            value: Raw boolean-like value from CLI JSON.

        Returns:
            Parsed boolean. Missing or unknown values are treated as unsafe.
        """
        if isinstance(value, bool):
            return value
        if isinstance(value, str):
            normalized = value.strip().lower()
            if normalized in {"true", "1", "yes"}:
                return True
            if normalized in {"false", "0", "no"}:
                return False
        if isinstance(value, int):
            return value == 1
        return False

    def _resolve_mint(self, symbol: str) -> str:
        """Resolve a token symbol into a Byreal/Solana mint address.

        Args:
            symbol: Human-readable token symbol from the scenario policy.

        Returns:
            Mint address for the CLI.

        Raises:
            ByrealCommandError: If no mint mapping is configured.
        """
        mint = self._config.byreal_token_mints.get(symbol.upper())
        if not mint:
            raise ByrealCommandError(
                f"Missing mint mapping for {symbol}. Configure BYREAL_TOKEN_MINTS."
            )
        return mint

    def _safe_summary(self, raw: dict[str, object]) -> dict[str, object]:
        """Create a safe summary of raw output (no secrets)."""
        payload = self._payload(raw)
        keys_to_include = [
            "tokens", "pools", "pair", "name", "amount",
            "slippage", "slippageBps", "priceImpact", "priceImpactBps",
            "outputAmount", "estimatedOutput", "success", "error",
            "balance", "balances", "total", "apr", "apr24h", "tvl",
            "totalUsd", "uiInAmount", "uiOutAmount", "inAmountUsd",
            "outAmountUsd", "priceImpactPct", "routerType", "poolAddresses",
        ]
        summary: dict[str, object] = {"success": raw["success"]} if "success" in raw else {}
        for key in keys_to_include:
            if key in payload:
                summary[key] = self._trim_summary_value(key, payload[key])
        if not summary:
            summary["raw_keys"] = list(payload.keys())[:10]
        return summary

    def _trim_summary_value(self, key: str, value: object) -> object:
        """Keep frontend trace summaries compact."""
        if key == "pools" and isinstance(value, list):
            return [self._summarize_pool(pool) for pool in value[:5]]
        if isinstance(value, list):
            return value[:5]
        return value

    def _summarize_pool(self, pool: object) -> object:
        """Summarize a Byreal pool without large token metadata blobs."""
        if not isinstance(pool, dict):
            return pool

        token_a = pool.get("token_a")
        token_b = pool.get("token_b")
        return {
            "id": pool.get("id"),
            "pair": pool.get("pair", pool.get("name")),
            "token_a": self._token_symbol(token_a),
            "token_b": self._token_symbol(token_b),
            "tvl_usd": pool.get("tvl_usd", pool.get("tvl")),
            "volume_24h_usd": pool.get("volume_24h_usd"),
            "fee_rate_bps": pool.get("fee_rate_bps"),
            "apr": pool.get("apr"),
            "total_apr": pool.get("total_apr"),
        }

    def _token_symbol(self, token: object) -> object:
        """Extract a compact token symbol for trace summaries."""
        if isinstance(token, dict):
            return token.get("symbol", token.get("ticker"))
        return token

    def _save_raw(self, step: str, raw: dict[str, object]) -> str | None:
        """Save raw output to disk if configured."""
        if not self._config.byreal_raw_output_dir:
            return None
        output_dir = Path(self._config.byreal_raw_output_dir) / self._run_id
        output_dir.mkdir(parents=True, exist_ok=True)
        output_path = output_dir / f"{step}.json"
        output_path.write_text(
            json.dumps(raw, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
        return str(output_path)

    def _fallback_trace(
        self,
        tool_name: str,
        purpose: str,
        scenario: Scenario,
        analysis: BudgetAnalysis | None,
        latency_ms: int,
        error: str,
        action_amount_usd: float | None = None,
    ) -> ToolCallTrace:
        """Create a fallback mock trace when CLI fails."""
        from runway_agent.tool_executor import MockByrealToolExecutor

        mock = MockByrealToolExecutor()
        action_amount = action_amount_usd if action_amount_usd is not None else 0.0
        if analysis is None:
            from runway_agent.planner import RunwayPlanner

            planner = RunwayPlanner()
            analysis = planner.analyze(scenario)
            if action_amount_usd is None:
                action_amount = planner.recommend_action_amount(scenario, analysis)

        mock_traces = mock.inspect(scenario, analysis, action_amount)
        for trace in mock_traces:
            if trace.tool_name == tool_name:
                trace.provider = "mock"
                trace.status = ToolCallStatus.FALLBACK
                trace.latency_ms = latency_ms
                trace.error = error
                return trace

        return ToolCallTrace(
            tool_name=tool_name,
            provider="mock",
            purpose=purpose,
            command=None,
            request={},
            response={"fallback": True},
            normalized={},
            status=ToolCallStatus.FALLBACK,
            latency_ms=latency_ms,
            error=error,
            decision_impact=f"Fallback used: {error}",
        )

    def _error_trace(
        self, tool_name: str, latency_ms: int, error: str
    ) -> ToolCallTrace:
        """Create an error trace when fallback is disabled."""
        return ToolCallTrace(
            tool_name=tool_name,
            provider="byreal_cli",
            purpose="Tool call failed.",
            command=None,
            request={},
            response={},
            normalized={},
            status=ToolCallStatus.FAILED,
            latency_ms=latency_ms,
            error=error,
            decision_impact="Tool call failed and fallback is disabled.",
        )
