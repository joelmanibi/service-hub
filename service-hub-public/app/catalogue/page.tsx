import type { Metadata } from "next";
import { getPublicInstances, getPublicServices } from "@/lib/publicApi";
import CatalogView, { type CatalogInitialFilters } from "../_components/CatalogView";

export const metadata: Metadata = {
  title: "Catalogue des services — ServiceHub",
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function CataloguePage({ searchParams }: PageProps<"/catalogue">) {
  const params = await searchParams;
  const initialFilters: CatalogInitialFilters = {
    search: firstValue(params.q),
    perimetre: firstValue(params.perimetre),
    criticite: firstValue(params.criticite),
    type: firstValue(params.type),
    univers: firstValue(params.univers),
  };

  let services: Awaited<ReturnType<typeof getPublicServices>> = [];
  let instanceCounts: Record<number, number> = {};
  let loadError = false;

  try {
    const [loadedServices, instances] = await Promise.all([getPublicServices(), getPublicInstances()]);
    services = loadedServices;
    instanceCounts = instances.reduce<Record<number, number>>((counts, instance) => {
      if (instance.service) counts[instance.service.id] = (counts[instance.service.id] ?? 0) + 1;
      return counts;
    }, {});
  } catch {
    loadError = true;
  }

  // `key` : remonte la vue quand l'URL change (liens de la vue
  // d'ensemble), pour réappliquer les filtres initiaux.
  return (
    <CatalogView
      key={JSON.stringify(initialFilters)}
      services={services}
      instanceCounts={instanceCounts}
      loadError={loadError}
      initialFilters={initialFilters}
    />
  );
}
