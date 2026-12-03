import { PLATE, WORLD } from "@/shared/space";
import type {
  FrameMetrics,
  PlateCase,
  ViewMode,
} from "@/shared/types";
import { frameMetrics } from "./metrics";
import { makeGlyphSampler } from "./glyph";

const TEX_W = 768;
const TEX_H = 480;

/**
 * 闭式光学成像：
 * 每个载频按高斯 MTF 衰减，差频（莫尔）项因空间频率低而在失焦后存活，
 * 钥纹区内相位翻转 π；不做逐帧卷积，全部在像素循环内解析计算。
 */
export function renderFrame(
  plate: PlateCase,
  focus: number,
  aperture: FrameMetrics["aperture"],
  mode: ViewMode,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const m = frameMetrics(plate, focus, aperture);
  const data = ctx.createImageData(TEX_W, TEX_H);

  const layers = [
    { spec: plate.layers.front, metric: m.front, tag: "front" as const },
    { spec: plate.layers.back, metric: m.back, tag: "back" as const },
  ];
  const prepared = layers.map(({ spec, metric }) => {
    const theta = (spec.angleDeg * Math.PI) / 180;
    const sampler = makeGlyphSampler(
      spec.glyph,
      spec.glyphScale,
      metric.sigma,
    );
    return { spec, metric, theta, sampler };
  });

  for (let row = 0; row < TEX_H; row++) {
    const y = ((row + 0.5) * WORLD.height) / TEX_H;
    for (let col = 0; col < TEX_W; col++) {
      const x = ((col + 0.5) * WORLD.width) / TEX_W;
      const onPlate =
        x >= PLATE.x &&
        x <= PLATE.x + PLATE.width &&
        y >= PLATE.y &&
        y <= PLATE.y + PLATE.height;
      const i = (row * TEX_W + col) * 4;
      if (!onPlate) {
        data.data[i + 3] = 0;
        continue;
      }

      const states = prepared.map(({ spec, metric, theta, sampler }) => {
        const dx = x - spec.anchor.x;
        const dy = y - spec.anchor.y;
        const along = dx * Math.cos(theta) + dy * Math.sin(theta);
        const g = sampler({ x: dx, y: dy });
        const phase =
          ((along + spec.phaseOffset) * 2 * Math.PI) / spec.spacing +
          Math.PI * g;
        return { spec, metric, phase, g };
      });

      let shade: number;
      if (mode === "combined") {
        const [f, b] = [prepared[0], prepared[1]];
        const pf = states[0].phase;
        const pb = states[1].phase;
        shade =
          0.52 +
          0.26 *
            (f.metric.carrier * f.spec.contrast * Math.cos(pf) +
              b.metric.carrier * b.spec.contrast * Math.cos(pb)) +
          0.42 *
            m.beatAmp *
            Math.cos(pf - pb + Math.PI * (states[0].g - states[1].g));
      } else {
        const idx = mode === "front" ? 0 : 1;
        const { spec, metric } = prepared[idx];
        shade =
          0.54 +
          0.36 *
            metric.carrier *
            spec.contrast *
            Math.cos(states[idx].phase);
      }
      const light = Math.min(1, Math.max(0, shade));
      data.data[i] = 28 + 126 * light;
      data.data[i + 1] = 37 + 144 * light;
      data.data[i + 2] = 27 + 97 * light;
      data.data[i + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}
