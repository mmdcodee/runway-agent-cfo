/**
 * Scenario Switcher component.
 * Allows users to switch between different treasury management scenarios.
 */

"use client";

import { ChevronDown, Users, Trophy, Rocket } from "lucide-react";
import { useState } from "react";

import type { ScenarioId, ScenarioMeta } from "../lib/scenarios";
import { SCENARIO_OPTIONS } from "../lib/scenarios";
import { useTranslations } from "../contexts/LanguageContext";

/** Props for the ScenarioSwitcher component. */
type ScenarioSwitcherProps = {
  readonly selectedId: ScenarioId;
  readonly onSelect: (id: ScenarioId) => void;
  readonly disabled?: boolean;
};

/** Get icon for scenario team type. */
function getScenarioIcon(teamType: string) {
  switch (teamType) {
    case "AI builder team":
      return <Users className="h-4 w-4" />;
    case "Hackathon team":
      return <Trophy className="h-4 w-4" />;
    case "Small AI startup":
      return <Rocket className="h-4 w-4" />;
    default:
      return <Users className="h-4 w-4" />;
  }
}

/** Get scenario label based on locale. */
function getScenarioLabel(scenario: ScenarioMeta, t: ReturnType<typeof useTranslations>) {
  switch (scenario.id) {
    case "ai_team_runway_1500":
      return t.scenario.aiTeamRunway;
    case "hackathon_team_grant_5000":
      return t.scenario.hackathonGrant;
    case "small_ai_startup_3m_runway":
      return t.scenario.aiStartup;
    default:
      return scenario.label;
  }
}

/** Get scenario description based on locale. */
function getScenarioDescription(scenario: ScenarioMeta, t: ReturnType<typeof useTranslations>) {
  switch (scenario.id) {
    case "ai_team_runway_1500":
      return t.scenario.aiTeamRunwayDesc;
    case "hackathon_team_grant_5000":
      return t.scenario.hackathonGrantDesc;
    case "small_ai_startup_3m_runway":
      return t.scenario.aiStartupDesc;
    default:
      return scenario.description;
  }
}

export function ScenarioSwitcher({
  selectedId,
  onSelect,
  disabled = false,
}: ScenarioSwitcherProps) {
  const t = useTranslations();
  const [isOpen, setIsOpen] = useState(false);
  const selectedScenario = SCENARIO_OPTIONS.find((s) => s.id === selectedId);

  return (
    <div className="relative">
      <button
        className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium shadow-sm transition-colors hover:border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        type="button"
      >
        {selectedScenario && getScenarioIcon(selectedScenario.teamType)}
        <span className="text-gray-900">
          {selectedScenario
            ? getScenarioLabel(selectedScenario, t)
            : t.scenario.selectScenario}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-gray-500 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-50 mt-2 w-80 rounded-lg border border-gray-200 bg-white p-1.5 shadow-lg">
          {SCENARIO_OPTIONS.map((scenario) => (
            <button
              key={scenario.id}
              className={`flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                scenario.id === selectedId
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
              onClick={() => {
                onSelect(scenario.id);
                setIsOpen(false);
              }}
              type="button"
            >
              <span className="mt-0.5">{getScenarioIcon(scenario.teamType)}</span>
              <div className="flex-1">
                <p className="font-medium">{getScenarioLabel(scenario, t)}</p>
                <p className="mt-0.5 text-xs text-gray-500">
                  {getScenarioDescription(scenario, t)}
                </p>
              </div>
              {scenario.id === selectedId && (
                <span className="mt-1 h-2 w-2 rounded-full bg-blue-600" />
              )}
            </button>
          ))}
        </div>
      )}

      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
