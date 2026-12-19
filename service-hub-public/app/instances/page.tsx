import type { Metadata } from "next";
import { getPublicInstances, getPublicServices } from "@/lib/publicApi";
import InstanceListView from "../_components/InstanceListView";

export const metadata: Metadata = {
  title: "Instances — ServiceHub",
};

// Filtres pré-appliqués depuis l'URL (liens de la vue d'ensemble) :
// ?statut=&preprod=&criticite=&univers=, une valeur par paramètre.
const URL_FILTERS = ["statut", "preprod", "criticite", "univers", "pod", "pays"] as const;

export default async function InstancesPage({ searchParams }: PageProps<"/instances">) {
  const params = await searchParams;
  const initialSelected: Record<string, string[]> = {};
  for (const key of URL_FILTERS) {
    const value = params[key];
    const first = Array.isArray(value) ? value[0] : value;
    if (first) initialSelected[key] = [first];
  }

  let instances: Awaited<ReturnType<typeof getPublicInstances>> = [];
  let services: Awaited<ReturnType<typeof getPublicServices>> = [];
  let loadError = false;

  try {
    [instances, services] = await Promise.all([getPublicInstances(), getPublicServices()]);
  } catch {
    loadError = true;
  }

  // `key` : remonte la vue quand l'URL change, pour réappliquer les filtres.
  return (
    <InstanceListView
      key={JSON.stringify(initialSelected)}
      instances={instances}
      services={services}
      loadError={loadError}
      initialSelected={initialSelected}
    />
  );
}
