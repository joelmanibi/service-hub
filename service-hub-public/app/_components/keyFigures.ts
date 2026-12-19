import type { PublicInstance, PublicService } from "@/lib/publicApi";
import { hasPreproduction } from "./environments";
import { isInService, normalize, perimetreKind } from "./serviceMeta";

// Règle unique pour toute la vue d'ensemble : le groupe « CSP & B2B »
// (POD B2B) n'est pas un POD géographique. Il est exclu des comptes et
// graphiques par POD et signalé à part.
export const CSP_B2B_LABEL = "groupe CSP & B2B";

export function isCspB2bPod(name: string | null | undefined): boolean {
  return normalize(name ?? "").includes("b2b");
}

// Couleur fixe par POD, dans l'ordre de la slide. Palette volontairement
// distincte de la criticité (rouge / jaune / vert) et de l'orange de la
// marque : une couleur garde le même sens sur toute la page.
const POD_PALETTE: Record<string, { background: string; color: string }> = {
  mena: { background: "#4bb4e6", color: "#000" },
  wea: { background: "#a885d8", color: "#000" },
  ace: { background: "#ffb4e6", color: "#000" },
  weca: { background: "#595959", color: "#fff" },
};
const OTHER_POD_STYLE = { background: "#b5b5b5", color: "#000" };
const POD_ORDER = Object.keys(POD_PALETTE);

export function podStyle(name: string): { background: string; color: string } {
  return POD_PALETTE[normalize(name)] ?? OTHER_POD_STYLE;
}

export function comparePods(a: string, b: string): number {
  const ia = POD_ORDER.indexOf(normalize(a));
  const ib = POD_ORDER.indexOf(normalize(b));
  return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.localeCompare(b);
}

export const percent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

export type KeyFigures = {
  serviceCount: number;
  appServiceCount: number;
  infraServiceCount: number;
  inServiceCount: number;
  instancesPerService: number;
  countryCount: number;
  // POD géographiques (hors groupe CSP & B2B), dans l'ordre de la slide.
  podNames: string[];
  cspB2bInstanceCount: number;
  highServiceCount: number;
  inProgressCount: number;
  stoppedCount: number;
  servicesWithPreprodCount: number;
  inServiceWithoutPreprodCount: number;
};

/**
 * Chiffres clés de la vue d'ensemble, calculés une seule fois à partir
 * des services et de toutes leurs instances (tous statuts).
 */
export function computeKeyFigures(services: PublicService[], instances: PublicInstance[]): KeyFigures {
  const inService = instances.filter((instance) => isInService(instance.statutInstance?.name));
  const status = (instance: PublicInstance) => normalize(instance.statutInstance?.name ?? "");

  return {
    serviceCount: services.length,
    appServiceCount: services.filter((service) => perimetreKind(service.perimetreExploitation) === "app").length,
    infraServiceCount: services.filter((service) => perimetreKind(service.perimetreExploitation) === "infra").length,
    inServiceCount: inService.length,
    instancesPerService: services.length ? inService.length / services.length : 0,
    countryCount: new Set(inService.map((instance) => instance.country?.id).filter(Boolean)).size,
    podNames: Array.from(
      new Set(
        inService.map((instance) => instance.pod?.name).filter((name): name is string => !!name && !isCspB2bPod(name))
      )
    ).sort(comparePods),
    cspB2bInstanceCount: inService.filter((instance) => isCspB2bPod(instance.pod?.name)).length,
    highServiceCount: services.filter((service) => service.criticality === "HIGH").length,
    inProgressCount: instances.filter((instance) => status(instance).startsWith("en cours")).length,
    stoppedCount: instances.filter((instance) => /^(arret|decommission)/.test(status(instance))).length,
    servicesWithPreprodCount: new Set(
      inService
        .filter((instance) => instance.service && hasPreproduction(instance.environments))
        .map((instance) => instance.service!.id)
    ).size,
    inServiceWithoutPreprodCount: inService.filter((instance) => !hasPreproduction(instance.environments)).length,
  };
}
