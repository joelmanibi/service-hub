import type { ServiceCriticality } from "@/lib/publicApi";
import { CRITICALITY_LABEL, CRITICALITY_STYLE } from "./serviceMeta";

type CriticalityBadgeProps = {
  criticality: ServiceCriticality;
  size?: "sm" | "md";
  // Préfixe "Criticité" (en-têtes de fiche) plutôt que la valeur seule.
  withPrefix?: boolean;
  className?: string;
};

// Étiquette rectangulaire de criticité d'un service (HIGH / MEDIUM / LOW).
// La valeur est toujours écrite : la couleur n'est jamais seule porteuse
// de l'information.
export default function CriticalityBadge({
  criticality,
  size = "md",
  withPrefix = false,
  className = "",
}: CriticalityBadgeProps) {
  return (
    <span
      className={`sh-label ${size === "sm" ? "sh-label-sm" : ""} ${className}`}
      style={CRITICALITY_STYLE[criticality]}
      title={`Criticité ${CRITICALITY_LABEL[criticality].toLowerCase()}`}
    >
      {withPrefix ? `CRITICITÉ ${criticality}` : criticality}
    </span>
  );
}
