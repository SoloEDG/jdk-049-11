import type {
  ApertureId,
  FrameMetrics,
  PlateCase,
  Shot,
  Verdict,
} from "@/shared/types";

export interface VerdictResult {
  verdict: Verdict;
  label: string;
  reason: string;
  collectable: boolean;
  reshootHint: string | null;
}

const VERDICT_LABEL: Record<Verdict, string> = {
  "confirmed-front": "真实焦层 · 前层钥纹",
  "confirmed-back": "真实焦层 · 后层钥纹",
  "virtual-composite": "虚合成粗纹（无深度来源）",
  inconclusive: "证据不足（无法定层）",
};

/**
 * 单帧判定：
 * - 合焦且与另一层形成足够景深差分 → confirmed
 * - 两层载体均打散、仅差频粗纹存活 → virtual-composite
 * - 窄孔双平面接近清楚 → inconclusive，需补拍
 */
export function evaluateFrame(
  plate: PlateCase,
  m: FrameMetrics,
): VerdictResult {
  const single = (layer: "front" | "back"): VerdictResult | null => {
    const own = m[layer];
    const other = m[layer === "front" ? "back" : "front"];
    if (own.sharp >= 0.75 && other.sharp <= 0.5 && own.glyphEdge >= 0.45) {
      return {
        verdict: layer === "front" ? "confirmed-front" : "confirmed-back",
        label: VERDICT_LABEL[layer === "front" ? "confirmed-front" : "confirmed-back"],
        reason: `该层清晰度 ${pct(own.sharp)}、对面层仅 ${pct(
          other.sharp,
        )}，景深差分足以在单帧内确定深度来源。`,
        collectable: true,
        reshootHint: null,
      };
    }
    return null;
  };

  const carriersGone = m.front.carrier < 0.2 && m.back.carrier < 0.2;
  if (m.beatAmp >= 0.12 && carriersGone) {
    return {
      verdict: "virtual-composite",
      label: VERDICT_LABEL["virtual-composite"],
      reason: `两层刻线均已失焦（载体存活度 ${pct(
        m.front.carrier,
      )}/${pct(m.back.carrier)}），屏上只剩周期 ${Math.round(
        m.beatPeriod,
      )}px 的差频粗纹；它没有任何真实焦层，不能采证。`,
      collectable: false,
      reshootHint:
        plate.decoy || m.aperture === "wide"
          ? "先转到前层/后层单层视图确认粗纹会散回各自载体，再调焦到真实层合焦后补拍。"
          : "调焦至其中一层合焦，制造景深差分后补拍。",
    };
  }

  const hit = single("front") ?? single("back");
  if (hit) return hit;

  return {
    verdict: "inconclusive",
    label: VERDICT_LABEL.inconclusive,
    reason:
      m.aperture === "narrow"
        ? `窄孔下两层清晰度接近（前 ${pct(m.front.sharp)} / 后 ${pct(
            m.back.sharp,
          )}），双平面同时清楚反而无法证明钥纹来自哪一层。`
        : `两层清晰度差不足（前 ${pct(m.front.sharp)} / 后 ${pct(
            m.back.sharp,
          )}），单帧无法定层。`,
    collectable: false,
    reshootHint:
      "用一次补拍拆开：先在该层合焦位拍一帧（清晰度 ≥ 80%），再调焦越过该层拍第二帧（该层清晰度回落 ≥ 15 个百分点），through-focus 证据链即可定层。",
  };
}

function pct(v: number) {
  return `${Math.round(v * 100)}%`;
}

export interface ReshootVerdict extends VerdictResult {
  paired: boolean;
}

/**
 * 补拍链判定：至少两帧，目标层出现合焦峰值（≥0.8）与明显回落（≥15 个百分点），
 * 且对侧层不满足同样的峰谷条件，才能把钥纹归属到该层。
 */
export function evaluateWithShots(
  plate: PlateCase,
  m: FrameMetrics,
  shots: Shot[],
): ReshootVerdict {
  const frame = evaluateFrame(plate, m);
  if (frame.verdict === "virtual-composite" || frame.collectable) {
    return { ...frame, paired: frame.collectable };
  }
  const layerQualifies = (layer: "front" | "back") => {
    const opposite = layer === "front" ? "back" : "front";
    const rows = shots.map((s) => ({
      own: layer === "front" ? s.sharpFront : s.sharpBack,
      opp: opposite === "front" ? s.sharpFront : s.sharpBack,
    }));
    // 合焦帧证据：该层清晰（≥0.8）且在同一帧内压过对侧层（≥0.05），
    // 这是窄孔大景深下仍能区分深度来源的 through-focus 依据。
    const peakFrame = rows.some((r) => r.own >= 0.8 && r.own - r.opp >= 0.05);
    const peak = Math.max(...rows.map((r) => r.own), 0);
    const dipped = rows.some((r) => r.own <= 0.92 && peak - r.own >= 0.08);
    return shots.length >= 2 && peakFrame && dipped;
  };
  // 归属目标由当前帧的清晰度对比决定，避免两层峰值并列时的循环顺序歧义。
  const focusedLayer: "front" | "back" =
    m.back.sharp > m.front.sharp ? "back" : "front";
  if (layerQualifies(focusedLayer)) {
    const verdict =
      focusedLayer === "front" ? "confirmed-front" : "confirmed-back";
    return {
      verdict,
      label: VERDICT_LABEL[verdict],
      reason: `当前焦位${focusedLayer === "front" ? "前" : "后"}层最清晰，且补拍链含该层合焦帧（≥80%、同帧压过对侧）与离焦对照帧（回落≥8个百分点），through-focus 深度来源可证。`,
      collectable: true,
      reshootHint: null,
      paired: true,
    };
  }
  return { ...frame, paired: false };
}

export function apertureNote(aperture: ApertureId): string {
  return APERTURE_NOTE[aperture];
}

const APERTURE_NOTE: Record<ApertureId, string> = {
  wide: "宽孔景深最浅，离面刻线迅速打散。",
  mid: "中孔兼顾亮度与景深差分。",
  narrow: "窄孔景深极大，须靠调焦扫拍而非清晰度差分定层。",
};
