# 双层刻线调焦取证系统 — 实施计划

## 目标
把现有“莫尔滤片拼图”骨架重构为：可调焦观察筒对**前后两层刻线板**成像，通过
焦位 × 孔径 × 屏幕可分辨细节的组合验证，区分“真实焦层钥纹 / 虚合成粗纹 / 证据不足”，
只有能确定实际深度来源的印记才能采证入档，档案可回溯每次采证/补拍的对焦条件。

## 物理模型（src/features/optics）
- 两层刻线：各自指定 深度 depth(mm)、刻线间距 spacing(px)、透光对比度 contrast、
  载体角度、钥纹几何（glyph）。
- 失焦：高斯模糊半径 σ_L = k(孔径)·|focus − depth_L|（px，物方）。
  k：宽孔 1.5 / 中孔 0.75 / 窄孔 0.26 px/mm。
- 高斯 MTF：载体对比度 A_L = exp(−2π²σ_L² / spacing_L²)；
  莫尔差频项 A_beat 按差频 f_beat=|1/p_f−1/p_b|+角度项 衰减（低频，失焦后存活）。
- 叠合像 = 两载体衰减项 + 差频粗纹项（闭式逐像素，无需卷积）。
- 钥纹区相位翻转 π；软掩膜用低分辨率网格 + 盒模糊近似。
- 屏幕分辨判据：A≥0.2 载体刻线可辨；A≥0.45 钥纹边缘可辨；
  A_beat≥0.35 且两层 A<0.2 → 仅虚合成粗纹（假钥纹）。

## 判定规则（src/features/clues/model/read.ts）
- confirmed-front/back：该层清晰度 S=exp(−(σ/0.6p)²) ≥0.75，另一层 ≤0.5。
  - 宽/中孔：单帧强景深差分，可直接采证。
  - 窄孔：双平面接近清楚，单帧 inconclusive，必须有 ≥2 条补拍
    （一帧该层 S≥0.8、另一帧该层 S≤0.55）证明 through-focus 归属。
- virtual-composite：中间焦位 + 宽孔，两层载体均打散、仅差频粗纹存活 → 禁止采证。
- inconclusive：窄孔双清等情形，提示补拍方案。
- 采证点击须落在真实层钥纹锚点附近。

## 三个档案室（src/features/plates + progress/model/rooms.ts）
1. 棱镜室：层距 10mm，真钥纹在前层；宽孔景深差分典型案例。
2. 逆转廊：层距 14mm，真钥纹在后层；斜纹、间距差更小。
3. 幻影库（假钥纹板 decoy）：中间焦位宽孔下差频粗纹构成清晰假钥纹；
   缩小窗口/放大复看只改屏幕采样，物方失焦半径与差频周期不变（读数同步解释取景变化）。

## 交互与档案
- 调焦滑杆（带前/中/后焦位快捷挡）、孔径三段（f/2.8、f/5.6、f/16）、
  视图三段（叠合/前层/后层，单层视图即“一次补拍拆开”）、
  补拍帧记录（含焦位、孔径、两层清晰度、自动注解）、缩放与局部取景窗口。
- Readout：两层清晰度条、当前屏幕可分辨细节、虚合成警示、补拍建议、光路侧视图。
- Archive 证据卡：verdict、焦位/孔径、S_f/S_b、可分辨细节、全部补拍记录，
  保证每条证据回到当时对焦条件；仅 confirmed 证据可入档并解锁下一关。
- localStorage 版本号升级，旧存档失效后回退新档。

## 验证
- `npm run typecheck`、`npm run build`。
- 用 esbuild 打包纯函数光学模块到 node 脚本，扫描 焦位×孔径 网格，
  断言：宽孔合焦→confirmed、中间宽孔→virtual、窄孔中间→inconclusive、
  窄孔+补拍对→confirmed。
- 启动 dev/preview 服务做 HTTP 冒烟检查。

## 文件变动
- 重写 shared/types.ts、shared/space.ts；新增 features/{plates,optics,controls}，
  重写 features/{clues,progress}、app/*、styles.css、README.md；
  删除旧 features/{filter,mechanism,patterns}。

## 完成状态（已交付）
- typecheck / build 通过；`npm test` 共 44 条断言全部通过
  （光学判定网格 + 无 DOM 渲染冒烟）。
- 关键修正：差频项按自身低频独立计算 MTF（载体打散后粗纹仍存活）；
  窄孔补拍采用同帧清晰度差分 + 帧间回落的 through-focus 判据；
  幻影库参数调到差频周期 104px、宽孔中焦假钥纹幅度 0.30。
- 预览服务 HTTP 200 冒烟通过。
