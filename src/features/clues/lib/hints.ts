import type { PlateCase } from "@/shared/types";

export function hintFor(plate: PlateCase, count: number): string | null {
  if (count < 1) return null;
  const truth = plate.truthLayer === "front" ? "前层" : "后层";
  const depth = plate.layers[plate.truthLayer].depth;
  if (count === 1) {
    return plate.decoy
      ? "先在叠合视图观察粗纹，再切到单层视图：假钥纹会散回各自的刻线载体。"
      : "先切宽孔并前后调焦，观察哪一层的刻线与钥纹边缘随调焦变清晰。";
  }
  if (count === 2) {
    return `把焦位扫到 ${depth}mm（${truth}深度）；宽/中孔下单帧清晰度差分即可定层，窄孔需再拍一帧离焦对照。`;
  }
  return `真实印记在${truth}（深度 ${depth}mm）。窄孔时补拍两帧：合焦帧清晰度≥80%、对照帧回落≥15个百分点，再在该层锚点采证。`;
}
