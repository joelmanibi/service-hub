import type { PublicReferenceItem } from "@/lib/publicApi";
import { normalize } from "./serviceMeta";

// Le référentiel Environnement est en texte libre ("Pré-production",
// "Preprod"...) : détection par mot-clé.
export function hasPreproduction(environments: PublicReferenceItem[]): boolean {
  return environments.some((environment) => {
    const name = normalize(environment.name);
    return name.includes("preprod") || name.includes("pre-prod") || name.includes("pre prod");
  });
}
