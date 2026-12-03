import { CircleDot } from "lucide-react";
import { APERTURES, APERTURE_ORDER } from "@/features/optics";
import type { ApertureId } from "@/shared/types";

export function ApertureControl({
  aperture,
  onAperture,
}: {
  aperture: ApertureId;
  onAperture: (id: ApertureId) => void;
}) {
  return (
    <section className="control-section">
      <div className="section-heading">
        <h2>
          <CircleDot size={17} /> 孔径
        </h2>
        <span>{APERTURES[aperture].note}</span>
      </div>
      <div className="segmented three" role="group" aria-label="孔径选择">
        {APERTURE_ORDER.map((id) => (
          <button
            key={id}
            onClick={() => onAperture(id)}
            aria-pressed={aperture === id}
          >
            {APERTURES[id].label}
            <small>{APERTURES[id].fStop}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
