import { useEffect, useState } from "react";
import type { ApertureId, Point, ViewMode } from "@/shared/types";
import {
  addEvidence,
  currentRun,
  freshRun,
  getPlate,
  hasEvidence,
  isOpen,
  loadGame,
  saveGame,
  updateRun,
} from "@/features/progress";
import { collectEvidence } from "@/features/clues";
import { makeShot } from "@/features/controls";

export function useGame() {
  const [game, setGame] = useState(loadGame);
  const [saved, setSaved] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const plate = getPlate(game.active);
  const run = currentRun(game);
  const collected = hasEvidence(game, plate.id);

  useEffect(() => {
    setSaved(saveGame(game));
  }, [game]);

  useEffect(() => {
    if (!error) return;
    const t = window.setTimeout(() => setError(null), 4200);
    return () => window.clearTimeout(t);
  }, [error]);

  const select = (id: string) => {
    if (!isOpen(game, id)) return;
    setGame((prev) => ({ ...prev, active: id }));
    setError(null);
  };
  const patch = (p: Parameters<typeof updateRun>[1]) =>
    setGame((prev) => updateRun(prev, p));

  const onCollect = (point?: Point) =>
    setGame((prev) => {
      const active = getPlate(prev.active);
      const result = collectEvidence(active, currentRun(prev), point);
      if ("error" in result) {
        setError(result.error);
        return prev;
      }
      setError(null);
      return addEvidence(prev, result);
    });

  return {
    game,
    saved,
    error,
    plate,
    run,
    collected,
    select,
    setFocus: (focus: number) => patch({ focus }),
    setAperture: (aperture: ApertureId) => patch({ aperture }),
    setMode: (mode: ViewMode) => patch({ mode }),
    setZoom: (zoom: number) => patch({ zoom }),
    addShot: () =>
      setGame((prev) =>
        updateRun(prev, {
          shots: [...currentRun(prev).shots, makeShot(plate, currentRun(prev))],
        }),
      ),
    clearShots: () => patch({ shots: [] }),
    reset: () =>
      setGame((prev) =>
        updateRun(prev, { ...freshRun(prev.active), hints: currentRun(prev).hints }),
      ),
    hint: () =>
      setGame((prev) =>
        updateRun(prev, { hints: Math.min(3, currentRun(prev).hints + 1) }),
      ),
    onCollect,
  };
}
