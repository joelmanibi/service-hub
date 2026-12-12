import type { PublicReferenceItem, ServiceCriticality } from "@/lib/publicApi";

// Ordre d'affichage des criticités (de la plus forte à la plus faible).
export const CRITICALITIES: ServiceCriticality[] = ["HIGH", "MEDIUM", "LOW"];

export const CRITICALITY_STYLE: Record<ServiceCriticality, { background: string; color: string }> = {
  HIGH: { background: "var(--sh-crit-high)", color: "#fff" },
  MEDIUM: { background: "var(--sh-crit-medium)", color: "#000" },
  LOW: { background: "var(--sh-crit-low)", color: "#000" },
};

export const CRITICALITY_LABEL: Record<ServiceCriticality, string> = {
  HIGH: "Haute",
  MEDIUM: "Moyenne",
  LOW: "Basse",
};

export const UNKNOWN_LABEL = "Non renseigné";

// Texte sans accents ni casse, pour comparer des libellés de référentiels
// saisis librement côté administration.
export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();
}

// Périmètre d'exploitation : le référentiel est en texte libre ; on en
// déduit le niveau d'engagement GOS pour l'étiquette courte
// ("infrastructure uniquement" -> INFRA, sinon L1/L2 application + infra).
export type PerimetreKind = "app" | "infra";

export function perimetreKind(perimetre: PublicReferenceItem | null): PerimetreKind | null {
  if (!perimetre) return null;
  return normalize(perimetre.name).includes("uniquement") ? "infra" : "app";
}

export const PERIMETRE_SHORT_LABEL: Record<PerimetreKind, string> = {
  app: "L1/L2 · Appli + infra",
  infra: "Infra uniquement",
};

export const PERIMETRE_STYLE: Record<PerimetreKind, { background: string; color: string }> = {
  app: { background: "var(--sh-orange)", color: "#000" },
  infra: { background: "var(--sh-black)", color: "#fff" },
};

// Statut d'instance (référentiel StatutInstance, texte libre) -> couleur
// du point de statut.
export function statusColor(statusName: string | null | undefined): string {
  if (!statusName) return "#fff";
  const normalized = normalize(statusName);
  if (normalized === "en service") return "var(--sh-crit-low)";
  if (normalized.startsWith("decommission") || normalized.startsWith("arret")) return "var(--sh-crit-high)";
  if (normalized.startsWith("en cours")) return "var(--sh-crit-medium)";
  return "#fff";
}

export function isInService(statusName: string | null | undefined): boolean {
  return !!statusName && normalize(statusName) === "en service";
}

// Icône Bootstrap Icons par type de service (référentiel en texte libre :
// correspondance par mots-clés, icône générique sinon).
export function serviceTypeIcon(typeName: string | null | undefined): string {
  const normalized = normalize(typeName ?? "");
  if (normalized.includes("enabler")) return "bi-plug";
  if (normalized.includes("business")) return "bi-briefcase";
  if (normalized.includes("managed")) return "bi-gear-wide-connected";
  if (normalized.includes("infra")) return "bi-hdd-stack";
  if (normalized.includes("data")) return "bi-database";
  if (normalized.includes("secur")) return "bi-shield-lock";
  if (normalized.includes("cloud") || normalized.includes("iaas") || normalized.includes("paas")) return "bi-cloud";
  if (normalized.includes("fra") || normalized.includes("compliance")) return "bi-patch-check";
  if (normalized.includes("tvaas") || normalized.includes("tv")) return "bi-tv";
  if (normalized.includes("itsm")) return "bi-ticket-detailed";
  if (normalized === "vas" || normalized.includes("value added")) return "bi-chat-dots";
  return "bi-grid";
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count > 1 ? pluralForm : singular}`;
}
