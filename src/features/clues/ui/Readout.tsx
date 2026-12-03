import { CircleHelp, Crosshair, ScanSearch } from "lucide-react";
import type { PlateCase, RunState } from "@/shared/types";
import { APERTURES } from "@/features/optics";
import { framingNote, hintFor, liveVerdict } from "@/features/clues";

export function Readout({
  plate,
  run,
  collected,
  onCollect,
  onHint,
}: {
  plate: PlateCase;
  run: RunState;
  collected: boolean;
  onCollect: () => void;
  onHint: () => void;
}) {
  const { m, withShots, details } = liveVerdict(plate, run);
  const hint = hintFor(plate, run.hints);
  const verdictClass =
    withShots.verdict === "virtual-composite"
      ? "bad"
      : withShots.collectable
        ? "good"
        : "warn";
  return (
    <section className="control-section readout">
      <div className="section-heading">
        <h2>
          <ScanSearch size={17} /> 实时验证
        </h2>
        <span>{APERTURES[run.aperture].fStop}</span>
      </div>

      <div className={`verdict-badge ${verdictClass}`}>
        <Crosshair size={15} /> {withShots.label}
      </div>
      <p className="verdict-reason">{withShots.reason}</p>

      <div className="sharp-bars">
        {(
          [
            { name: "前层", value: m.front.sharp, depth: plate.layers.front.depth },
            { name: "后层", value: m.back.sharp, depth: plate.layers.back.depth },
          ] as const
        ).map((b) => (
          <div className="sharp-row" key={b.name}>
            <span>
              {b.name}
              <small>{b.depth}mm</small>
            </span>
            <div className="bar">
              <i style={{ width: `${Math.round(b.value * 100)}%` }} />
            </div>
            <output>{Math.round(b.value * 100)}%</output>
          </div>
        ))}
      </div>

      <DepthTrack plate={plate} focus={run.focus} />

      <ul className="detail-list">
        {details.map((d) => (
          <li key={d.key} data-level={d.level}>
            {d.text}
          </li>
        ))}
      </ul>

      <p className="framing-note">{framingNote(run.zoom)}</p>
      {withShots.reshootHint && (
        <p className="reshoot-hint" role="status">
          补拍建议：{withShots.reshootHint}
        </p>
      )}

      <div className="scan-actions">
        <button
          className="scan-button"
          onClick={onCollect}
          disabled={collected || !withShots.collectable}
        >
          <Crosshair size={16} />{" "}
          {collected ? "证据已入档" : "采集定层印记"}
        </button>
        <button
          className="icon-button"
          onClick={onHint}
          title="查看提示"
          aria-label="查看提示"
          disabled={run.hints >= 3}
        >
          <CircleHelp size={20} />
        </button>
      </div>
      {hint && (
        <p className="hint" role="status">
          {hint}
        </p>
      )}
    </section>
  );
}

function DepthTrack({
  plate,
  focus,
}: {
  plate: PlateCase;
  focus: number;
}) {
  const min = plate.focus.min;
  const max = plate.focus.max;
  const pos = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  return (
    <div className="depth-track" aria-label="光路侧视">
      <div className="depth-line" />
      <span className="depth-layer front" style={{ left: pos(plate.layers.front.depth) }}>
        前
      </span>
      <span className="depth-layer back" style={{ left: pos(plate.layers.back.depth) }}>
        后
      </span>
      <span className="depth-focus" style={{ left: pos(focus) }} title="当前焦位" />
    </div>
  );
}
