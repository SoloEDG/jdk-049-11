import type { FrameMetrics, PlateCase } from "@/shared/types";

export interface DetailItem {
  key: string;
  text: string;
  level: "clear" | "faint" | "gone";
}

/** 把当前 焦位×孔径 下屏幕实际可区分的细节翻译成文字证据 */
export function describeDetails(plate: PlateCase, m: FrameMetrics): DetailItem[] {
  const items: DetailItem[] = [];
  for (const layer of [
    { spec: plate.layers.front, metric: m.front, name: "前层" },
    { spec: plate.layers.back, metric: m.back, name: "后层" },
  ]) {
    const carrierLevel =
      layer.metric.carrier >= 0.2
        ? layer.metric.carrier >= 0.45
          ? "clear"
          : "faint"
        : "gone";
    items.push({
      key: `${layer.spec.id}-carrier`,
      text:
        carrierLevel === "gone"
          ? `${layer.name}刻线（间距 ${layer.spec.spacing}px）已打散，屏上无法分辨单条刻线`
          : `${layer.name}刻线（间距 ${layer.spec.spacing}px）${
              carrierLevel === "clear" ? "清晰可辨" : "勉强可辨"
            }，存活对比度 ${Math.round(layer.metric.carrier * 100)}%`,
      level: carrierLevel,
    });
    const glyphLevel =
      layer.metric.glyphEdge >= 0.45
        ? "clear"
        : layer.metric.glyphEdge >= 0.2
          ? "faint"
          : "gone";
    items.push({
      key: `${layer.spec.id}-glyph`,
      text:
        glyphLevel === "gone"
          ? `${layer.name}钥纹边缘已完全柔化（失焦 σ=${layer.metric.sigma.toFixed(1)}px）`
          : `${layer.name}钥纹边缘${
              glyphLevel === "clear" ? "锐利" : "发虚"
            }，清晰度 ${Math.round(layer.metric.sharp * 100)}%`,
      level: glyphLevel,
    });
  }
  const beatVisible = m.beatAmp >= 0.12;
  items.push({
    key: "beat",
    text: beatVisible
      ? `差频粗纹存活，周期约 ${Math.round(m.beatPeriod)}px，幅度 ${Math.round(
          m.beatAmp * 100,
        )}%${
          m.front.carrier < 0.2 && m.back.carrier < 0.2
            ? "（两层载体均已消失，屏上只有这一项）"
          : ""
        }`
      : "差频粗纹低于可辨阈值，未形成独立粗纹",
    level: beatVisible ? (m.beatAmp >= 0.3 ? "clear" : "faint") : "gone",
  });
  return items;
}

/** 取景（缩放/窗口）对读数的解释：屏幕采样变化不改变物方光学量 */
export function framingNote(zoom: number): string {
  return `取景 ×${zoom.toFixed(
    2,
  )} 只改变每像素覆盖的物方尺寸；失焦半径、差频周期均以物方像素计，缩窗口或放大复看不会让虚合成纹获得深度来源。`;
}
