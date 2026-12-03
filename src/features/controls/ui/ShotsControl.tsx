import { Camera, Trash2 } from "lucide-react";
import type { PlateCase, RunState, Shot } from "@/shared/types";
import { frameMetrics } from "@/features/optics";

function noteFor(plate: PlateCase, run: RunState): string {
  const m = frameMetrics(plate, run.focus, run.aperture);
  const modeText =
    run.mode === "combined"
      ? "叠合"
      : run.mode === "front"
        ? "前层单看"
        : "后层单看";
  if (m.front.sharp >= 0.8 && m.back.sharp < 0.55) return "前层合焦对照帧";
  if (m.back.sharp >= 0.8 && m.front.sharp < 0.55) return "后层合焦对照帧";
  if (m.front.carrier < 0.2 && m.back.carrier < 0.2)
    return `${modeText}：仅差频粗纹`;
  if (m.front.sharp >= 0.6 && m.back.sharp >= 0.6)
    return `${modeText}：双平面近清（窄孔）`;
  return `${modeText}：过渡焦位`;
}

export function makeShot(plate: PlateCase, run: RunState): Shot {
  const m = frameMetrics(plate, run.focus, run.aperture);
  return {
    id: `${Date.now()}-${Math.round(Math.random() * 1e4)}`,
    at: Date.now(),
    focus: run.focus,
    aperture: run.aperture,
    mode: run.mode,
    sharpFront: m.front.sharp,
    sharpBack: m.back.sharp,
    note: noteFor(plate, run),
  };
}

export function ShotsControl({
  run,
  onAdd,
  onClear,
}: {
  plate: PlateCase;
  run: RunState;
  onAdd: () => void;
  onClear: () => void;
}) {
  return (
    <section className="control-section">
      <div className="section-heading">
        <h2>
          <Camera size={17} /> 补拍帧
        </h2>
        <span>{run.shots.length} 帧在档</span>
      </div>
      <div className="shot-actions">
        <button className="shot-add" onClick={onAdd}>
          <Camera size={15} /> 记录当前帧
        </button>
        <button
          className="icon-button"
          onClick={onClear}
          disabled={run.shots.length === 0}
          aria-label="清空补拍帧"
          title="清空补拍帧"
        >
          <Trash2 size={16} />
        </button>
      </div>
      {run.shots.length > 0 && (
        <ul className="shot-list">
          {run.shots.map((s) => (
            <li key={s.id}>
              <span className="shot-dot" data-aperture={s.aperture} />
              <div>
                <strong>{s.note}</strong>
                <small>
                  {s.focus.toFixed(1)}mm · {s.aperture} · 前
                  {Math.round(s.sharpFront * 100)}% / 后
                  {Math.round(s.sharpBack * 100)}%
                </small>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
