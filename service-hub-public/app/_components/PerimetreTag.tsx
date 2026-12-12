import type { PublicReferenceItem } from "@/lib/publicApi";
import { PERIMETRE_SHORT_LABEL, PERIMETRE_STYLE, perimetreKind } from "./serviceMeta";

type PerimetreTagProps = {
  perimetre: PublicReferenceItem | null;
  size?: "sm" | "md";
  // Libellé complet du référentiel plutôt que l'étiquette courte.
  full?: boolean;
  className?: string;
};

// Étiquette du périmètre d'exploitation d'un service : orange quand GOS
// exploite l'application et l'infrastructure (L1/L2), noire quand GOS
// n'exploite que l'infrastructure. Rien n'est affiché sans périmètre.
export default function PerimetreTag({ perimetre, size = "md", full = false, className = "" }: PerimetreTagProps) {
  const kind = perimetreKind(perimetre);
  if (!perimetre || !kind) return null;

  return (
    <span
      className={`sh-label ${size === "sm" ? "sh-label-sm" : ""} ${className}`}
      style={PERIMETRE_STYLE[kind]}
      title={perimetre.name}
    >
      {full ? perimetre.name : PERIMETRE_SHORT_LABEL[kind]}
    </span>
  );
}
