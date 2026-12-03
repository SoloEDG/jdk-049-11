export type Point = { x: number; y: number };
export type GlyphName = "diamond" | "arrow" | "gate" | "phantom";
export type LayerId = "front" | "back";
export type ApertureId = "wide" | "mid" | "narrow";
export type ViewMode = "combined" | "front" | "back";
export type Verdict =
  | "confirmed-front"
  | "confirmed-back"
  | "virtual-composite"
  | "inconclusive";

export interface LayerSpec {
  id: LayerId;
  /** 深度，单位 mm，自板前缘起算 */
  depth: number;
  /** 刻线（载体）间距，物方像素 */
  spacing: number;
  /** 透光对比度 0..1 */
  contrast: number;
  /** 载体角度，度 */
  angleDeg: number;
  /** 该层携带的钥纹 */
  glyph: GlyphName;
  glyphScale: number;
  /** 钥纹中心，世界坐标 */
  anchor: Point;
  /** 载体初相，物方像素 */
  phaseOffset: number;
}

export interface PlateCase {
  id: string;
  name: string;
  code: string;
  material: string;
  token: string;
  brief: string;
  /** 真正承载通关印记的层 */
  truthLayer: LayerId;
  /** 焦外会出现清晰假钥纹的板 */
  decoy: boolean;
  focus: { min: number; max: number; default: number };
  layers: Record<LayerId, LayerSpec>;
}

export interface ApertureSpec {
  id: ApertureId;
  label: string;
  fStop: string;
  /** 失焦系数：σ(px) = k · |focus − depth|(mm) */
  k: number;
  note: string;
}

export interface LayerMetric {
  sigma: number;
  /** 载体刻线 MTF（0..1） */
  carrier: number;
  /** 钥纹边缘 MTF（0..1，按钥纹特征波长折算） */
  glyphEdge: number;
  /** 调焦清晰度评分 0..1 */
  sharp: number;
}

export interface FrameMetrics {
  focus: number;
  aperture: ApertureId;
  front: LayerMetric;
  back: LayerMetric;
  beatFreq: number;
  beatPeriod: number;
  /** 差频粗纹（莫尔项）存活幅度 0..1 */
  beatAmp: number;
}

export interface Shot {
  id: string;
  at: number;
  focus: number;
  aperture: ApertureId;
  mode: ViewMode;
  sharpFront: number;
  sharpBack: number;
  note: string;
}

export interface RunState {
  focus: number;
  aperture: ApertureId;
  mode: ViewMode;
  zoom: number;
  hints: number;
  shots: Shot[];
}

export interface Evidence {
  caseId: string;
  token: string;
  verdict: Verdict;
  layer: LayerId;
  focus: number;
  aperture: ApertureId;
  sharpFront: number;
  sharpBack: number;
  details: string[];
  shots: Shot[];
  at: number;
}

export interface GameSave {
  active: string;
  runs: Record<string, RunState>;
  evidence: Evidence[];
}

export interface Viewport {
  width: number;
  height: number;
  scale: number;
  x: number;
  y: number;
}
