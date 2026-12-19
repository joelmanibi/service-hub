import type { Metadata } from "next";
import { getPublicCatalogMeta, getPublicInstances, getPublicServices, getPublicUnivers } from "@/lib/publicApi";
import OverviewView from "../_components/OverviewView";

export const metadata: Metadata = {
  title: "Vue d'ensemble — ServiceHub",
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

// `?univers=<id>` : vue d'ensemble restreinte aux services de cet univers
// (et à leurs instances). Un identifiant inconnu affiche tous les univers.
export default async function VueEnsemblePage({ searchParams }: PageProps<"/vue-ensemble">) {
  const universParam = Number(firstValue((await searchParams).univers));

  let services: Awaited<ReturnType<typeof getPublicServices>> = [];
  let instances: Awaited<ReturnType<typeof getPublicInstances>> = [];
  let universList: Awaited<ReturnType<typeof getPublicUnivers>> = [];
  let loadError = false;

  try {
    [services, instances, universList] = await Promise.all([
      getPublicServices(),
      getPublicInstances(),
      getPublicUnivers(),
    ]);
  } catch {
    loadError = true;
  }

  // Date des données : facultative, la page s'affiche sans.
  const lastUpdatedAt = await getPublicCatalogMeta()
    .then((meta) => meta.lastUpdatedAt)
    .catch(() => null);

  const selectedUnivers = universList.find((univers) => univers.id === universParam) ?? null;
  if (selectedUnivers) {
    services = services.filter((service) => service.univers?.id === selectedUnivers.id);
    const serviceIds = new Set(services.map((service) => service.id));
    instances = instances.filter((instance) => instance.service && serviceIds.has(instance.service.id));
  }

  return (
    <OverviewView
      services={services}
      instances={instances}
      loadError={loadError}
      universList={universList}
      selectedUnivers={selectedUnivers}
      lastUpdatedAt={lastUpdatedAt}
    />
  );
}
