import type { Evidence, GameSave, RunState } from "@/shared/types";
import { PLATES, getPlate } from "@/features/plates/model/cases";

export function freshRun(id: string): RunState {
  const plate = getPlate(id);
  return {
    focus: plate.focus.default,
    aperture: "wide",
    mode: "combined",
    zoom: 1,
    hints: 0,
    shots: [],
  };
}

export function freshGame(): GameSave {
  return { active: PLATES[0].id, runs: {}, evidence: [] };
}

export function hasEvidence(game: GameSave, id: string): boolean {
  return game.evidence.some((e) => e.caseId === id);
}

export function isOpen(game: GameSave, id: string): boolean {
  const index = PLATES.findIndex((p) => p.id === id);
  return index === 0 || (index > 0 && hasEvidence(game, PLATES[index - 1].id));
}

export function currentRun(game: GameSave): RunState {
  return game.runs[game.active] ?? freshRun(game.active);
}

export function updateRun(game: GameSave, patch: Partial<RunState>): GameSave {
  return {
    ...game,
    runs: {
      ...game.runs,
      [game.active]: { ...currentRun(game), ...patch },
    },
  };
}

export function addEvidence(game: GameSave, evidence: Evidence): GameSave {
  if (
    evidence.caseId !== game.active ||
    hasEvidence(game, evidence.caseId)
  ) {
    return game;
  }
  return { ...game, evidence: [...game.evidence, evidence] };
}
