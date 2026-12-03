import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Minus, Plus, ScanLine } from "lucide-react";
import { PLATE, clamp, toWorld, viewport } from "@/shared/space";
import type { PlateCase, Point, RunState } from "@/shared/types";
import { renderFrame } from "@/features/optics";

interface Props {
  plate: PlateCase;
  run: RunState;
  onZoom: (zoom: number) => void;
  onCollect: (point: Point) => void;
}

export function Stage({ plate, run, onZoom, onCollect }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const downAt = useRef<Point | null>(null);
  const [size, setSize] = useState({ width: 960, height: 600 });
  const view = viewport(size.width, size.height, run.zoom);
  const texture = useMemo(
    () => renderFrame(plate, run.focus, run.aperture, run.mode),
    [plate, run.focus, run.aperture, run.mode],
  );

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    node.width = Math.max(1, Math.round(size.width * dpr));
    node.height = Math.max(1, Math.round(size.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#242a24";
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.translate(view.x, view.y);
    ctx.scale(view.scale, view.scale);

    ctx.fillStyle = "#111a12";
    ctx.shadowColor = "#101710";
    ctx.shadowBlur = 32;
    ctx.fillRect(PLATE.x - 14, PLATE.y - 14, PLATE.width + 28, PLATE.height + 28);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#91a27c";
    ctx.lineWidth = 2 / view.scale;
    ctx.strokeRect(
      PLATE.x - 14,
      PLATE.y - 14,
      PLATE.width + 28,
      PLATE.height + 28,
    );
    ctx.drawImage(texture, 0, 0, 960, 600);

    // 两层钥纹锚点：前层空心方、后层空心圆，提示深度位置
    drawAnchor(ctx, plate.layers.front.anchor, "#9fd0c9", "square", view.scale);
    drawAnchor(ctx, plate.layers.back.anchor, "#d8b58f", "circle", view.scale);

    ctx.font = `${12 / view.scale}px monospace`;
    ctx.fillStyle = "#bcc8a4";
    ctx.fillText(
      `焦位 ${run.focus.toFixed(1)}mm · ${run.aperture} · ${run.mode}`,
      150,
      540,
    );
  }, [size, view, texture, plate, run.focus, run.aperture, run.mode]);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return toWorld(
      { x: event.clientX - rect.left, y: event.clientY - rect.top },
      view,
    );
  }

  return (
    <section className="stage" aria-label="光学观察台">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="双层刻线调焦成像画布，点击真实层钥纹采证"
        onPointerDown={(e) => {
          downAt.current = point(e);
        }}
        onPointerUp={(e) => {
          const start = downAt.current;
          downAt.current = null;
          if (!start) return;
          const p = point(e);
          if (Math.hypot(p.x - start.x, p.y - start.y) > 4) return;
          onCollect(p);
        }}
      />
      <div className="stage-label">
        <ScanLine size={16} />
        <span>观察台 / {plate.code} · {plate.name}</span>
      </div>
      <div className="zoom-control" aria-label="画面缩放（取景窗口）">
        <button
          onClick={() => onZoom(clamp(Number((run.zoom - 0.25).toFixed(2)), 1, 2))}
          disabled={run.zoom <= 1}
          aria-label="缩小窗口"
          title="缩小窗口"
        >
          <Minus size={17} />
        </button>
        <output>{Math.round(run.zoom * 100)}%</output>
        <button
          onClick={() => onZoom(clamp(Number((run.zoom + 0.25).toFixed(2)), 1, 2))}
          disabled={run.zoom >= 2}
          aria-label="放大复看"
          title="放大复看"
        >
          <Plus size={17} />
        </button>
      </div>
    </section>
  );
}

function drawAnchor(
  ctx: CanvasRenderingContext2D,
  p: Point,
  color: string,
  shape: "square" | "circle",
  scale: number,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2 / scale;
  const r = 12;
  ctx.beginPath();
  if (shape === "square") {
    ctx.rect(p.x - r, p.y - r, r * 2, r * 2);
  } else {
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.x - r - 5, p.y);
  ctx.lineTo(p.x + r + 5, p.y);
  ctx.moveTo(p.x, p.y - r - 5);
  ctx.lineTo(p.x, p.y + r + 5);
  ctx.stroke();
  ctx.restore();
}
