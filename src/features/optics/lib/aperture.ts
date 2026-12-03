import type { ApertureId, ApertureSpec } from "@/shared/types";

export const APERTURES: Record<ApertureId, ApertureSpec> = {
  wide: {
    id: "wide",
    label: "宽孔",
    fStop: "f/2.8",
    k: 1.0,
    note: "景深浅：焦层与离面层的失焦差最大，但差频粗纹也最易存活",
  },
  mid: {
    id: "mid",
    label: "中孔",
    fStop: "f/5.6",
    k: 0.75,
    note: "折中孔径，景深差分仍足以单帧定层",
  },
  narrow: {
    id: "narrow",
    label: "窄孔",
    fStop: "f/16",
    k: 0.26,
    note: "大景深：两个平面都接近清楚，单帧无法证明钥纹来自哪一层",
  },
};

export const APERTURE_ORDER: ApertureId[] = ["wide", "mid", "narrow"];
