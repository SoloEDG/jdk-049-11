import { PLATES } from "@/features/plates/model/cases";
import { renderFrame } from "@/features/optics";

// 无 DOM 环境下的最小 canvas stub，用于驱动像素生成逻辑
class StubImageData {
  width: number;
  height: number;
  data: Uint8ClampedArray;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }
}
class StubCanvas {
  width: number;
  height: number;
  last: StubImageData | null = null;
  constructor(width = 300, height = 150) {
    this.width = width;
    this.height = height;
  }
  getContext() {
    const self = this;
    return {
      createImageData: (w: number, h: number) => new StubImageData(w, h),
      putImageData: (img: StubImageData) => {
        self.last = img;
      },
    };
  }
}
(globalThis as unknown as { document: unknown }).document = {
  createElement: () => new StubCanvas(768, 480),
};

let failures = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) console.log(`  PASS  ${name} ${extra}`);
  else {
    failures++;
    console.error(`  FAIL  ${name} ${extra}`);
  }
}

function luminance(canvas: StubCanvas) {
  const img = canvas.last!;
  let sum = 0;
  let n = 0;
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] === 0) continue;
    sum += 0.3 * img.data[i] + 0.59 * img.data[i + 1] + 0.11 * img.data[i + 2];
    n++;
  }
  return { mean: sum / n, img };
}

function contrastOf(img: StubImageData) {
  let min = 255;
  let max = 0;
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] === 0) continue;
    const v = img.data[i + 1];
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return max - min;
}

for (const plate of PLATES) {
  console.log(`\n=== 渲染冒烟 ${plate.name} ===`);
  const f = plate.layers.front.depth;
  const b = plate.layers.back.depth;
  const mid = (f + b) / 2;

  const midWide = renderFrame(plate, mid, "wide", "combined") as unknown as StubCanvas;
  const focusFront = renderFrame(plate, f, "wide", "combined") as unknown as StubCanvas;
  const singleFront = renderFrame(plate, f, "wide", "front") as unknown as StubCanvas;

  const a = luminance(midWide);
  const c = luminance(focusFront);
  check("所有像素在合法 0..255 区间", a.img.data.every((v, i) => i % 4 === 3 || v <= 255));
  check(
    "合焦帧对比度高于中间虚合成帧（载体细节出现）",
    contrastOf(c.img) > contrastOf(a.img),
    `focus=${contrastOf(c.img)} vs mid=${contrastOf(a.img)}`,
  );
  check(
    "单层视图与叠合视图生成不同画面",
    contrastOf(luminance(singleFront).img) !== contrastOf(a.img),
  );
}

console.log(failures === 0 ? "\n渲染冒烟全部通过" : `\n${failures} 条失败`);
if (failures > 0) process.exit(1);
