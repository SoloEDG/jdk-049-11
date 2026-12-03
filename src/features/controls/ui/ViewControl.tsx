import { Layers3 } from "lucide-react";
import type { ViewMode } from "@/shared/types";

const MODES: { id: ViewMode; text: string; sub: string }[] = [
  { id: "combined", text: "叠合", sub: "两层同看" },
  { id: "front", text: "前层", sub: "补拍拆开" },
  { id: "back", text: "后层", sub: "补拍拆开" },
];

export function ViewControl({
  mode,
  onMode,
}: {
  mode: ViewMode;
  onMode: (mode: ViewMode) => void;
}) {
  return (
    <section className="control-section">
      <div className="section-heading">
        <h2>
          <Layers3 size={17} /> 成像视图
        </h2>
        <span>单层视图即一次补拍拆开</span>
      </div>
      <div className="segmented three" role="group" aria-label="成像视图">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => onMode(m.id)}
            aria-pressed={mode === m.id}
          >
            {m.text}
            <small>{m.sub}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
