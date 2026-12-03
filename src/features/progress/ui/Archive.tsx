import { Bookmark, Check, Camera, Layers } from "lucide-react";
import type { Evidence } from "@/shared/types";
import { APERTURES } from "@/features/optics";
import { getPlate, PLATES } from "@/features/plates/model/cases";

const VERDICT_TEXT = {
  "confirmed-front": "确认 · 前层真实焦层",
  "confirmed-back": "确认 · 后层真实焦层",
  "virtual-composite": "虚合成",
  inconclusive: "证据不足",
} as const;

export function Archive({ evidence }: { evidence: Evidence[] }) {
  return (
    <section className="archive" aria-label="线索档案">
      <div className="section-heading">
        <h2>
          <Bookmark size={16} /> 证据档案
        </h2>
        {evidence.length === PLATES.length && <span>已通关</span>}
      </div>
      {evidence.length === 0 ? (
        <p>尚未收录可定层的印记；虚合成粗纹不会进入档案。</p>
      ) : (
        <ul>
          {evidence.map((e) => (
            <li key={e.caseId} className="evidence-card">
              <div className="evidence-head">
                <Check size={14} />
                <strong>{e.token}</strong>
                <span>{getPlate(e.caseId).name}</span>
              </div>
              <div className="evidence-verdict">
                <Layers size={13} /> {VERDICT_TEXT[e.verdict]}
              </div>
              <dl className="evidence-conditions">
                <div>
                  <dt>焦位</dt>
                  <dd>{e.focus.toFixed(1)}mm</dd>
                </div>
                <div>
                  <dt>孔径</dt>
                  <dd>{APERTURES[e.aperture].fStop}</dd>
                </div>
                <div>
                  <dt>前/后清晰度</dt>
                  <dd>
                    {Math.round(e.sharpFront * 100)}% /{" "}
                    {Math.round(e.sharpBack * 100)}%
                  </dd>
                </div>
              </dl>
              <ul className="evidence-details">
                {e.details.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
              {e.shots.length > 0 && (
                <div className="evidence-shots">
                  <Camera size={13} /> 补拍链 {e.shots.length} 帧
                  <ul>
                    {e.shots.map((s) => (
                      <li key={s.id}>
                        {s.aperture} · {s.focus.toFixed(1)}mm · 前
                        {Math.round(s.sharpFront * 100)}% / 后
                        {Math.round(s.sharpBack * 100)}% — {s.note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
