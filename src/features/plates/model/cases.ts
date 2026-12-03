import type { PlateCase } from "@/shared/types";

/**
 * 三块双层刻线板。每层显式指定：深度（mm）、刻线间距（物方 px）、
 * 透光对比度、载体角度与携带钥纹。
 */
export const PLATES: PlateCase[] = [
  {
    id: "prism",
    name: "棱镜室",
    code: "01",
    material: "青绿双层栅板 · 层距 10mm",
    token: "菱形印记",
    brief:
      "前层承载菱形钥纹。宽孔下前层合焦、后层失焦，景深差分最典型；停在中间焦位只会得到差频粗纹。",
    truthLayer: "front",
    decoy: false,
    focus: { min: 0, max: 20, default: 10 },
    layers: {
      front: {
        id: "front",
        depth: 5,
        spacing: 11,
        contrast: 0.82,
        angleDeg: 0,
        glyph: "diamond",
        glyphScale: 1,
        anchor: { x: 480, y: 292 },
        phaseOffset: 0,
      },
      back: {
        id: "back",
        depth: 15,
        spacing: 13,
        contrast: 0.7,
        angleDeg: 6,
        glyph: "gate",
        glyphScale: 0.9,
        anchor: { x: 505, y: 305 },
        phaseOffset: 3.2,
      },
    },
  },
  {
    id: "turn",
    name: "逆转廊",
    code: "02",
    material: "斜向双层栅板 · 层距 14mm",
    token: "回转箭纹",
    brief:
      "真钥纹藏在后层，两层间距差更小、斜角更大。中孔单帧即可定层；窄孔必须靠补拍扫描。",
    truthLayer: "back",
    decoy: false,
    focus: { min: 4, max: 30, default: 17 },
    layers: {
      front: {
        id: "front",
        depth: 10,
        spacing: 12,
        contrast: 0.78,
        angleDeg: -8,
        glyph: "diamond",
        glyphScale: 0.85,
        anchor: { x: 455, y: 278 },
        phaseOffset: 1.4,
      },
      back: {
        id: "back",
        depth: 24,
        spacing: 14,
        contrast: 0.86,
        angleDeg: -18,
        glyph: "arrow",
        glyphScale: 1,
        anchor: { x: 519, y: 300 },
        phaseOffset: 4.1,
      },
    },
  },
  {
    id: "phantom",
    name: "幻影库",
    code: "03",
    material: "假钥纹板 · 层距 12mm",
    token: "封库印纹",
    brief:
      "焦外会出现比任何单层都像钥纹的环形粗纹。它只存在于叠合视图，切单层即散；缩小窗口与放大复看只改屏幕采样，物方失焦半径与差频周期不变。",
    truthLayer: "back",
    decoy: true,
    focus: { min: 6, max: 26, default: 16 },
    layers: {
      front: {
        id: "front",
        depth: 10,
        spacing: 14,
        contrast: 0.8,
        angleDeg: 0,
        glyph: "gate",
        glyphScale: 0.8,
        anchor: { x: 448, y: 272 },
        phaseOffset: 2.2,
      },
      back: {
        id: "back",
        depth: 22,
        spacing: 16,
        contrast: 0.8,
        angleDeg: -3,
        glyph: "phantom",
        glyphScale: 1.05,
        anchor: { x: 500, y: 300 },
        phaseOffset: 3.6,
      },
    },
  },
];

export function getPlate(id: string): PlateCase {
  return PLATES.find((p) => p.id === id) ?? PLATES[0];
}
