import { AudioLines, BookOpen, CircleCheck, ChevronRight, TriangleAlert } from "lucide-react";
import {
  ApertureControl,
  FocusControl,
  ShotsControl,
  ViewControl,
} from "@/features/controls";
import { Readout } from "@/features/clues";
import { Archive, RoomMap, PLATES } from "@/features/progress";
import { useGame } from "./useGame";
import { Stage } from "./Stage";

export function App() {
  const s = useGame();
  const next = PLATES[PLATES.findIndex((p: (typeof PLATES)[number]) => p.id === s.plate.id) + 1];
  return (
    <>
      <header className="topbar">
        <div className="identity">
          <span className="mark">
            <AudioLines size={25} />
          </span>
          <div>
            <h1>条纹档案</h1>
            <p>FRINGE ARCHIVE · 双层刻线调焦取证</p>
          </div>
        </div>
        <span className="save-state">
          <CircleCheck size={15} />{" "}
          {s.saved ? "本地进度已保存" : "本地进度保存失败"}
        </span>
      </header>
      <main className="layout">
        <aside className="left-rail">
          <RoomMap game={s.game} onSelect={s.select} />
          <Archive evidence={s.game.evidence} />
        </aside>
        <section className="work">
          <header className="room-title">
            <div>
              <p>
                档案室 <ChevronRight size={12} /> {s.plate.code}
              </p>
              <h2>{s.plate.name}</h2>
            </div>
            <span className="material">
              <BookOpen size={15} /> {s.plate.material}
            </span>
          </header>
          <p className="case-brief">{s.plate.brief}</p>
          <Stage
            key={s.plate.id}
            plate={s.plate}
            run={s.run}
            onZoom={s.setZoom}
            onCollect={s.onCollect}
          />
          {s.error && (
            <p className="stage-error" role="alert">
              <TriangleAlert size={15} /> {s.error}
            </p>
          )}
          <footer className="stage-footer">
            <span>
              <i className={s.collected ? "ready-dot" : ""} />
              {s.collected
                ? "定层印记已入档"
                : "只有确认深度来源的印记才能采证"}
            </span>
            {s.collected && next && (
              <button className="next" onClick={() => s.select(next.id)}>
                进入{next.name}
                <ChevronRight size={16} />
              </button>
            )}
            {s.game.evidence.length === PLATES.length && (
              <strong>全部档案室已解锁</strong>
            )}
          </footer>
        </section>
        <aside className="instrument" aria-label="操作面板">
          <FocusControl plate={s.plate} run={s.run} onFocus={s.setFocus} />
          <ApertureControl aperture={s.run.aperture} onAperture={s.setAperture} />
          <ViewControl mode={s.run.mode} onMode={s.setMode} />
          <ShotsControl
            plate={s.plate}
            run={s.run}
            onAdd={s.addShot}
            onClear={s.clearShots}
          />
          <Readout
            plate={s.plate}
            run={s.run}
            collected={s.collected}
            onCollect={() => s.onCollect()}
            onHint={s.hint}
          />
        </aside>
      </main>
    </>
  );
}
