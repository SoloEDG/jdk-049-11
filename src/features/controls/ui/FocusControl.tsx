import { Focus } from "lucide-react";
import type { PlateCase, RunState } from "@/shared/types";

const PRESETS = [
  { id: "front", label: "前焦" },
  { id: "mid", label: "中焦" },
  { id: "back", label: "后焦" },
] as const;

export function FocusControl({
  plate,
  run,
  onFocus,
}: {
  plate: PlateCase;
  run: RunState;
  onFocus: (focus: number) => void;
}) {
  const mid = (plate.layers.front.depth + plate.layers.back.depth) / 2;
  const targets = {
    front: plate.layers.front.depth,
    mid,
    back: plate.layers.back.depth,
  };
  return (
    <section className="control-section">
      <div className="section-heading">
        <h2>
          <Focus size={17} /> 调焦观察筒
        </h2>
        <span>焦位 {run.focus.toFixed(1)}mm</span>
      </div>
      <input
        type="range"
        min={plate.focus.min}
        max={plate.focus.max}
        step={0.1}
        value={run.focus}
        aria-label="焦位"
        onChange={(e) => onFocus(Number(e.currentTarget.value))}
      />
      <div className="focus-scale">
        <span>{plate.focus.min}</span>
        <span>深度 mm</span>
        <span>{plate.focus.max}</span>
      </div>
      <div className="segmented three" role="group" aria-label="焦位快捷挡">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => onFocus(targets[p.id])}
            aria-pressed={Math.abs(run.focus - targets[p.id]) < 0.05}
          >
            {p.label}
            <small>{targets[p.id].toFixed(0)}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
