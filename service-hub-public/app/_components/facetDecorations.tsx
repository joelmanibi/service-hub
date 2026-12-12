import type { ServiceCriticality } from "@/lib/publicApi";
import CriticalityBadge from "./CriticalityBadge";
import { CRITICALITIES, serviceTypeIcon, statusColor } from "./serviceMeta";

// Décors des lignes de filtres (cf. Facet.decorate / Facet.renderLabel).

export function renderCriticalityLabel(label: string) {
  return CRITICALITIES.includes(label as ServiceCriticality) ? (
    <CriticalityBadge criticality={label as ServiceCriticality} />
  ) : (
    label
  );
}

export function decorateStatus(label: string) {
  return <span className="sh-status-dot" style={{ backgroundColor: statusColor(label) }} aria-hidden="true" />;
}

export function decorateServiceType(label: string) {
  return <i className={`bi ${serviceTypeIcon(label)}`} style={{ fontSize: "1.125rem" }} aria-hidden="true" />;
}
