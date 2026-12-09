import type { CSSProperties } from "react";
import type { ImagePlacement } from "./types";

// Size and alignment of a picture inside its area (the text column or the wide area).
export function placementStyle(p: ImagePlacement): CSSProperties | undefined {
  if (!p.width || p.width >= 100) return undefined;
  const a = p.align ?? "center";
  return { maxWidth: `${Math.max(20, p.width)}%`, marginLeft: a === "left" ? 0 : "auto", marginRight: a === "right" ? 0 : "auto" };
}
