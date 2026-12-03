import type {
  Evidence,
  FrameMetrics,
  PlateCase,
  Point,
  RunState,
} from "@/shared/types";
import {
  evaluateFrame,
  evaluateWithShots,
  frameMetrics,
} from "@/features/optics";
import { describeDetails } from "../lib/details";

export function liveMetrics(plate: PlateCase, run: RunState): FrameMetrics {
  return frameMetrics(plate, run.focus, run.aperture);
}

export function liveVerdict(plate: PlateCase, run: RunState) {
  const m = liveMetrics(plate, run);
  const frame = evaluateFrame(plate, m);
  const withShots = evaluateWithShots(plate, m, run.shots);
  return { m, frame, withShots, details: describeDetails(plate, m) };
}

/**
 * 采证：只有 verdict 为 confirmed 且点击落在真实层钥纹锚点附近才入档。
 * 虚合成帧一律拒绝，并给出原因，保证“能确定实际深度来源的印记才能推动关卡”。
 */
export function collectEvidence(
  plate: PlateCase,
  run: RunState,
  point?: Point,
): Evidence | { error: string } {
  const m = liveMetrics(plate, run);
  const result = evaluateWithShots(plate, m, run.shots);
  if (!result.collectable) {
    return {
      error:
        result.verdict === "virtual-composite"
          ? "拒绝采证：屏上粗纹为两层失焦后的虚合成，没有任何真实焦层。"
          : "拒绝采证：当前证据无法确定钥纹的实际深度来源，请按提示补拍。",
    };
  }
  const layer = result.verdict === "confirmed-front" ? "front" : "back";
  const anchor = plate.layers[layer].anchor;
  if (
    point &&
    Math.hypot(point.x - anchor.x, point.y - anchor.y) > 95
  ) {
    return { error: "采证点未落在已确认焦层的钥纹锚点上，请对准该层钥纹再点。" };
  }
  return {
    caseId: plate.id,
    token: plate.token,
    verdict: result.verdict,
    layer,
    focus: run.focus,
    aperture: run.aperture,
    sharpFront: m.front.sharp,
    sharpBack: m.back.sharp,
    details: describeDetails(plate, m).map((d) => d.text),
    shots: run.shots.map((s) => ({ ...s })),
    at: Date.now(),
  };
}
