import type { GlyphName, Point } from "@/shared/types";

/** 钥纹的硬边判定（用于测试与锚点提示），坐标为相对钥纹中心的局部坐标 */
export function glyphInk(glyph: GlyphName, p: Point): boolean {
  const x = p.x;
  const y = p.y;
  if (glyph === "diamond") {
    const d = Math.abs(x) + Math.abs(y) * 1.18;
    return (d > 55 && d < 79) || (Math.abs(x) < 8 && Math.abs(y) < 8);
  }
  if (glyph === "arrow") {
    const r = Math.hypot(x, y);
    return (
      (r > 42 && r < 61 && (x < 26 || y > 2)) ||
      (x > 20 &&
        x < 78 &&
        y > -24 &&
        y < 25 &&
        Math.abs(y + 8) < (x - 17) * 0.56)
    );
  }
  if (glyph === "gate") {
    return (
      (Math.abs(x) > 44 && Math.abs(x) < 62 && Math.abs(y) < 53) ||
      (Math.abs(x) < 62 && y > -54 && y < -37) ||
      (Math.abs(x) < 14 && Math.abs(y - 22) < 14)
    );
  }
  // phantom：焦外由差频粗纹拼出的环形假钥纹
  const r = Math.hypot(x, y);
  return (r > 36 && r < 57) || (Math.abs(x) < 7 && Math.abs(y) < 7);
}

const GRID = 128;
const BOX = 220; // 局部坐标 -110..110
const cache = new Map<GlyphName, Float32Array>();

function rawMask(glyph: GlyphName): Float32Array {
  const hit = cache.get(glyph);
  if (hit) return hit;
  const mask = new Float32Array(GRID * GRID);
  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      const p = {
        x: ((col + 0.5) / GRID - 0.5) * BOX,
        y: ((row + 0.5) / GRID - 0.5) * BOX,
      };
      mask[row * GRID + col] = glyphInk(glyph, p) ? 1 : 0;
    }
  }
  cache.set(glyph, mask);
  return mask;
}

function boxBlurOnce(src: Float32Array, radius: number): Float32Array {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  const span = 2 * radius + 1;
  for (let row = 0; row < GRID; row++) {
    let acc = 0;
    for (let col = -radius; col <= radius; col++) {
      acc += src[row * GRID + Math.min(GRID - 1, Math.max(0, col))];
    }
    for (let col = 0; col < GRID; col++) {
      tmp[row * GRID + col] = acc / span;
      const leave = Math.min(GRID - 1, Math.max(0, col - radius));
      const enter = Math.min(GRID - 1, Math.max(0, col + radius + 1));
      acc += src[row * GRID + enter] - src[row * GRID + leave];
    }
  }
  for (let col = 0; col < GRID; col++) {
    let acc = 0;
    for (let row = -radius; row <= radius; row++) {
      acc += tmp[Math.min(GRID - 1, Math.max(0, row)) * GRID + col];
    }
    for (let row = 0; row < GRID; row++) {
      out[row * GRID + col] = acc / span;
      const leave = Math.min(GRID - 1, Math.max(0, row - radius));
      const enter = Math.min(GRID - 1, Math.max(0, row + radius + 1));
      acc += tmp[enter * GRID + col] - tmp[leave * GRID + col];
    }
  }
  return out;
}

/**
 * 软钥纹掩膜：盒模糊两遍近似高斯，返回双线性采样函数。
 * scale 为钥纹相对标准尺寸的缩放，sigmaPx 为当前失焦半径（掩膜随失焦一起软化）。
 */
export function makeGlyphSampler(
  glyph: GlyphName,
  scale: number,
  sigmaPx: number,
) {
  let mask = rawMask(glyph);
  const cell = (BOX * scale) / GRID;
  const radius = Math.max(0, Math.round(sigmaPx / cell));
  if (radius > 0) {
    const r = Math.min(14, radius);
    mask = boxBlurOnce(boxBlurOnce(mask, r), r);
  }
  return (p: Point): number => {
    const gx = ((p.x / scale + BOX / 2) / BOX) * (GRID - 1);
    const gy = ((p.y / scale + BOX / 2) / BOX) * (GRID - 1);
    if (gx < 0 || gy < 0 || gx > GRID - 1 || gy > GRID - 1) return 0;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const x1 = Math.min(GRID - 1, x0 + 1);
    const y1 = Math.min(GRID - 1, y0 + 1);
    const tx = gx - x0;
    const ty = gy - y0;
    const a = mask[y0 * GRID + x0] * (1 - tx) + mask[y0 * GRID + x1] * tx;
    const b = mask[y1 * GRID + x0] * (1 - tx) + mask[y1 * GRID + x1] * tx;
    return a * (1 - ty) + b * ty;
  };
}
