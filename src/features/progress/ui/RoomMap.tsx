import { ArrowUpRight, Check, Lock } from "lucide-react";
import type { GameSave } from "@/shared/types";
import { PLATES } from "@/features/plates/model/cases";
import { hasEvidence, isOpen } from "../model/game";

export function RoomMap({
  game,
  onSelect,
}: {
  game: GameSave;
  onSelect: (id: string) => void;
}) {
  return (
    <nav className="room-map" aria-label="关卡进度">
      <div className="section-heading">
        <h2>档案室</h2>
        <span>
          {game.evidence.length} / {PLATES.length} 枚印记
        </span>
      </div>
      {PLATES.map((plate) => {
        const open = isOpen(game, plate.id);
        const done = hasEvidence(game, plate.id);
        return (
          <button
            key={plate.id}
            onClick={() => onSelect(plate.id)}
            disabled={!open}
            aria-current={plate.id === game.active ? "step" : undefined}
            className="room-row"
          >
            <span className="room-no">{plate.code}</span>
            <span className="room-text">
              <strong>{plate.name}</strong>
              <small>{plate.material}</small>
            </span>
            {done ? (
              <Check size={17} aria-label="已采证" />
            ) : open ? (
              <ArrowUpRight size={17} />
            ) : (
              <Lock size={14} aria-label="未开启" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
