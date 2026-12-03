import type {
  ApertureId,
  FrameMetrics,
  LayerMetric,
  LayerSpec,
  PlateCase,
} from "@/shared/types";
import { APERTURES } from "./aperture";

/** 失焦半径（物方像素）：σ = k(孔径) · |焦位 − 层深| */
export function defocusSigma(
  layer: LayerSpec,
  focus: number,
  aperture: ApertureId,
): number {
  return APERTURES[aperture].k * Math.abs(focus - layer.depth);
}

/** 高斯 MTF：空间频率 f（1/px）经过失焦 σ 后的存活幅度 */
export function gaussianMTF(sigma: number, f: number): number {
  return Math.exp(-2 * Math.PI ** 2 * sigma ** 2 * f ** 2);
}

export function layerMetric(
  layer: LayerSpec,
  focus: number,
  aperture: ApertureId,
): LayerMetric {
  const sigma = defocusSigma(layer, focus, aperture);
  const carrier = gaussianMTF(sigma, 1 / layer.spacing);
  // 钥纹特征波长取 2.4 倍刻线间距（粗于载体，因此失焦后存活更久）
  const glyphEdge = gaussianMTF(sigma, 1 / (layer.spacing * 2.4));
  const sharp = Math.exp(-((sigma / (0.6 * layer.spacing)) ** 2));
  return { sigma, carrier, glyphEdge, sharp };
}

/** 两层刻线叠加后的差频（1/px）与粗纹周期（px） */
export function beatFrequency(plate: PlateCase): {
  beatFreq: number;
  beatPeriod: number;
} {
  const f = plate.layers.front;
  const b = plate.layers.back;
  const th =
    ((f.angleDeg - b.angleDeg) * Math.PI) / 180;
  const fx = 1 / f.spacing;
  const bx = 1 / b.spacing;
  const beatFreq = Math.hypot(fx - bx * Math.cos(th), bx * Math.sin(th));
  return { beatFreq, beatPeriod: beatFreq > 0 ? 1 / beatFreq : Infinity };
}

export function frameMetrics(
  plate: PlateCase,
  focus: number,
  aperture: ApertureId,
): FrameMetrics {
  const front = layerMetric(plate.layers.front, focus, aperture);
  const back = layerMetric(plate.layers.back, focus, aperture);
  const { beatFreq, beatPeriod } = beatFrequency(plate);
  // 差频（莫尔）项是两透过率相乘的产物，其空间频率远低于载体，
  // 因此按自身频率独立计算 MTF——载体被失焦打散后，差频粗纹仍可存活。
  const beatMTF = gaussianMTF(
    Math.max(front.sigma, back.sigma),
    beatFreq,
  );
  const beatAmp =
    plate.layers.front.contrast *
    plate.layers.back.contrast *
    0.5 *
    beatMTF;
  return { focus, aperture, front, back, beatFreq, beatPeriod, beatAmp };
}
