import type { GameSave } from "@/shared/types";
import { PLATES } from "@/features/plates/model/cases";
import { freshGame, isOpen } from "../model/game";

const key = "jdk-049-fringe-archive-v2";

export function loadGame(): GameSave {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return freshGame();
    const data = JSON.parse(raw) as GameSave;
    if (
      !data.runs ||
      !Array.isArray(data.evidence) ||
      !PLATES.some((p) => p.id === data.active)
    ) {
      return freshGame();
    }
    if (
      !data.evidence.every(
        (e) =>
          typeof e.caseId === "string" &&
          ["confirmed-front", "confirmed-back"].includes(e.verdict) &&
          Number.isFinite(e.focus) &&
          Array.isArray(e.shots),
      )
    ) {
      return freshGame();
    }
    for (const run of Object.values(data.runs)) {
      if (
        !Number.isFinite(run.focus) ||
        !["wide", "mid", "narrow"].includes(run.aperture) ||
        !["combined", "front", "back"].includes(run.mode) ||
        !Array.isArray(run.shots)
      ) {
        return freshGame();
      }
    }
    return isOpen(data, data.active) ? data : { ...data, active: PLATES[0].id };
  } catch {
    return freshGame();
  }
}

export function saveGame(game: GameSave): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(game));
    return true;
  } catch {
    return false;
  }
}
