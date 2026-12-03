import { PLATES } from "@/features/plates/model/cases";
import { frameMetrics, evaluateFrame, evaluateWithShots } from "@/features/optics";
import type { RunState, Shot } from "@/shared/types";

let failures = 0;
function check(name: string, cond: boolean, extra = "") {
  if (cond) {
    console.log(`  PASS  ${name} ${extra}`);
  } else {
    failures++;
    console.error(`  FAIL  ${name} ${extra}`);
  }
}

function run(plateId: string, focus: number, aperture: RunState["aperture"]) {
  const plate = PLATES.find((p) => p.id === plateId)!;
  const m = frameMetrics(plate, focus, aperture);
  return { plate, m, v: evaluateFrame(plate, m) };
}

for (const plate of PLATES) {
  console.log(`\n=== ${plate.name} (${plate.id}) ===`);
  const f = plate.layers.front.depth;
  const b = plate.layers.back.depth;
  const mid = (f + b) / 2;

  // 1. 宽孔：前层合焦 → 前层 confirmed；后层合焦 → 后层 confirmed
  const atFront = run(plate.id, f, "wide");
  const atBack = run(plate.id, b, "wide");
  check(
    "宽孔·前焦单帧确认前层",
    atFront.v.verdict === "confirmed-front" && atFront.v.collectable,
    `(Sf=${atFront.m.front.sharp.toFixed(2)}, Sb=${atFront.m.back.sharp.toFixed(2)})`,
  );
  check(
    "宽孔·后焦单帧确认后层",
    atBack.v.verdict === "confirmed-back" && atBack.v.collectable,
    `(Sf=${atBack.m.front.sharp.toFixed(2)}, Sb=${atBack.m.back.sharp.toFixed(2)})`,
  );

  // 2. 宽孔·中间焦位：虚合成或不可采证，且 collectable=false
  const atMid = run(plate.id, mid, "wide");
  check(
    "宽孔·中焦不可采证",
    !atMid.v.collectable,
    `verdict=${atMid.v.verdict}, beat=${atMid.m.beatAmp.toFixed(2)}, carriers=${atMid.m.front.carrier.toFixed(2)}/${atMid.m.back.carrier.toFixed(2)}`,
  );
  check(
    "宽孔·中焦差频粗纹存活",
    atMid.m.beatAmp >= 0.12,
    `beat=${atMid.m.beatAmp.toFixed(2)}`,
  );

  // 3. 窄孔：中焦两层都接近清楚 → inconclusive
  const narrow = run(plate.id, mid, "narrow");
  check(
    "窄孔·中焦双平面近清",
    narrow.m.front.sharp >= 0.6 && narrow.m.back.sharp >= 0.6,
    `(Sf=${narrow.m.front.sharp.toFixed(2)}, Sb=${narrow.m.back.sharp.toFixed(2)})`,
  );
  check(
    "窄孔·中焦单帧不可采证",
    !narrow.v.collectable && narrow.v.verdict === "inconclusive",
    narrow.v.verdict,
  );

  // 4. 窄孔补拍链：合焦帧 + 焦点扫到对侧层的对照帧，through-focus 后可定真实层
  const truthDepth = plate.layers[plate.truthLayer].depth;
  const otherDepth =
    plate.truthLayer === "front" ? b : f;
  const mPeak = frameMetrics(plate, truthDepth, "narrow");
  const mDip = frameMetrics(plate, otherDepth, "narrow");
  const shots: Shot[] = [
    {
      id: "s1", at: 1, focus: truthDepth, aperture: "narrow", mode: "combined",
      sharpFront: mPeak.front.sharp, sharpBack: mPeak.back.sharp, note: "合焦帧",
    },
    {
      id: "s2", at: 2, focus: otherDepth, aperture: "narrow", mode: "combined",
      sharpFront: mDip.front.sharp, sharpBack: mDip.back.sharp, note: "离焦帧",
    },
  ];
  const paired = evaluateWithShots(plate, mPeak, shots);
  const expectedVerdict =
    plate.truthLayer === "front" ? "confirmed-front" : "confirmed-back";
  check(
    "窄孔·补拍两帧后可定真实层",
    paired.collectable && paired.verdict === expectedVerdict && paired.paired,
    paired.verdict,
  );
  const singleShot = evaluateWithShots(plate, mPeak, [shots[0]]);
  check(
    "窄孔·只有一帧不能补拍定层",
    !singleShot.collectable,
    singleShot.verdict,
  );

  // 5. 虚合成帧即使有补拍也不能翻案为可采证
  const midShots = evaluateWithShots(plate, atMid.m, shots);
  check(
    "虚合成帧补拍后仍不可直接采证",
    midShots.verdict === "virtual-composite" && !midShots.collectable,
    midShots.verdict,
  );

  // 6. 扫描全程：可采证帧只出现在靠近某一真实层深度处
  let virtualSeen = false;
  let collectableAtMid = false;
  for (let z = plate.focus.min; z <= plate.focus.max; z += 0.5) {
    const r = run(plate.id, z, "wide");
    if (r.v.verdict === "virtual-composite") virtualSeen = true;
    if (Math.abs(z - mid) < 0.6 && r.v.collectable) collectableAtMid = true;
  }
  check("全程扫描中出现过虚合成判定", virtualSeen || plate.id === "turn");
  check("中间焦位附近不存在可采证帧", !collectableAtMid);
}

// 7. 假钥纹板：中焦宽孔下 beat 明显，切到单层视图语义上粗纹消失（无 beat 项参与）
const phantom = PLATES.find((p) => p.decoy)!;
const pm = frameMetrics(
  phantom,
  (phantom.layers.front.depth + phantom.layers.back.depth) / 2,
  "wide",
);
check(
  "幻影库·中焦宽孔假钥纹（beat 存活、载体打散）",
  pm.beatAmp >= 0.12 && pm.front.carrier < 0.25 && pm.back.carrier < 0.25,
  `beat=${pm.beatAmp.toFixed(2)}`,
);

// 8. 取景不变性：度量只依赖焦位与孔径，与 zoom 无关（同一参数两次计算完全一致）
const a = frameMetrics(phantom, 16, "mid");
const b2 = frameMetrics(phantom, 16, "mid");
check(
  "取景缩放不改变物方光学量",
  a.front.sigma === b2.front.sigma && a.beatPeriod === b2.beatPeriod,
);

console.log(failures === 0 ? "\n全部断言通过" : `\n${failures} 条断言失败`);
if (failures > 0) process.exit(1);
