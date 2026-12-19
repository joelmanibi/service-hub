"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PublicService } from "@/lib/publicApi";
import ServiceCard from "./ServiceCard";
import Pagination from "./Pagination";
import ListLayout from "./ListLayout";
import ActiveFilters from "./ActiveFilters";
import PageBand from "./PageBand";
import SearchField from "./SearchField";
import ViewToggle, { type ListView } from "./ViewToggle";
import CriticalityBadge from "./CriticalityBadge";
import PerimetreTag from "./PerimetreTag";
import EmptyResults from "./EmptyResults";
import { CRITICALITIES } from "./serviceMeta";
import { decorateServiceType, renderCriticalityLabel } from "./facetDecorations";
import { useFacetFilter, type Facet } from "./useFacetFilter";
import styles from "./CatalogView.module.scss";

export type CatalogInitialFilters = {
  search?: string;
  perimetre?: string;
  criticite?: string;
  type?: string;
  univers?: string;
};

type CatalogViewProps = {
  services: PublicService[];
  // Nombre d'instances par id de service.
  instanceCounts: Record<number, number>;
  loadError: boolean;
  initialFilters: CatalogInitialFilters;
};

const PAGE_SIZE = 12;
const UNCATEGORIZED_LABEL = "Non catégorisé";

const FACETS: Facet<PublicService>[] = [
  {
    key: "perimetre",
    title: "Périmètre d'exploitation",
    variant: "rows",
    labelsOf: (service) => (service.perimetreExploitation ? [service.perimetreExploitation.name] : []),
  },
  {
    key: "criticite",
    title: "Criticité",
    order: CRITICALITIES,
    renderLabel: renderCriticalityLabel,
    labelsOf: (service) => [service.criticality],
  },
  {
    key: "type",
    title: "Type de service",
    filled: true,
    decorate: decorateServiceType,
    labelsOf: (service) => [service.serviceType?.name ?? UNCATEGORIZED_LABEL],
  },
  {
    key: "univers",
    title: "Univers",
    labelsOf: (service) => (service.univers ? [service.univers.name] : []),
  },
  {
    key: "client",
    title: "Client",
    defaultOpen: false,
    labelsOf: (service) => service.clients.map((client) => client.name),
  },
  {
    key: "hebergement",
    title: "Hébergement",
    defaultOpen: false,
    labelsOf: (service) => service.hostings.map((hosting) => hosting.name),
  },
  {
    key: "plateforme",
    title: "Plateforme",
    defaultOpen: false,
    labelsOf: (service) => service.platforms.map((platform) => platform.name),
  },
];

function matchesSearch(service: PublicService, query: string): boolean {
  return (
    service.name.toLowerCase().includes(query) ||
    service.code.toLowerCase().includes(query) ||
    (service.description ?? "").toLowerCase().includes(query)
  );
}

function initialSelectedFrom(filters: CatalogInitialFilters): Record<string, string[]> {
  const selected: Record<string, string[]> = {};
  if (filters.perimetre) selected.perimetre = [filters.perimetre];
  if (filters.criticite) selected.criticite = [filters.criticite];
  if (filters.type) selected.type = [filters.type];
  if (filters.univers) selected.univers = [filters.univers];
  return selected;
}

/**
 * Catalogue des services : bandeau (titre + recherche), colonne de
 * filtres (périmètre, criticité, type, univers, client, hébergement,
 * plateforme), puis la liste en cartes ou en tableau. Les filtres
 * peuvent être pré-remplis depuis l'URL (liens de la vue d'ensemble).
 */
export default function CatalogView({ services, instanceCounts, loadError, initialFilters }: CatalogViewProps) {
  const [view, setView] = useState<ListView>("cards");
  const initialSelected = useMemo(() => initialSelectedFrom(initialFilters), [initialFilters]);
  const filter = useFacetFilter({
    items: services,
    facets: FACETS,
    matchesSearch,
    initialSearch: initialFilters.search ?? "",
    initialSelected,
    pageSize: PAGE_SIZE,
  });

  return (
    <main className="flex-fill">
      <PageBand
        title="Catalogue des services"
        description={`${services.length} services exploités par le GOS. Filtrez par périmètre, criticité ou type, ou cherchez par nom.`}
      >
        <SearchField
          id="catalog-search"
          label="Rechercher un service"
          placeholder="Nom, code ou description : MAXIT, SIEM, Orange Money…"
          value={filter.search}
          onChange={filter.setSearch}
        />
      </PageBand>

      <div className="sh-container py-4 py-lg-5">
        <ListLayout
          groups={filter.groups}
          hasActiveFilters={filter.hasActiveFilters}
          activeCount={filter.activeCount}
          onReset={filter.reset}
        >
          {(filtersButton) => (
            <div className="d-flex flex-column gap-3">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <p className="mb-0" aria-live="polite">
                  <strong className="fs-4">{filter.filtered.length}</strong>{" "}
                  {filter.filtered.length > 1 ? "services affichés" : "service affiché"} sur {services.length}
                </p>
                <div className="d-flex gap-2">
                  {filtersButton}
                  <ViewToggle view={view} onChange={setView} />
                </div>
              </div>

              <ActiveFilters chips={filter.chips} />

              {loadError ? (
                <div className="alert alert-danger" role="alert">
                  Le catalogue de services est momentanément indisponible. Merci de réessayer plus tard.
                </div>
              ) : services.length === 0 ? (
                <p className="text-body-secondary">Aucun service disponible pour le moment.</p>
              ) : filter.filtered.length === 0 ? (
                <EmptyResults label="Aucun service trouvé" onReset={filter.reset} />
              ) : view === "cards" ? (
                <div className={styles.cardsGrid}>
                  {filter.paginated.map((service) => (
                    <ServiceCard service={service} instanceCount={instanceCounts[service.id] ?? 0} key={service.id} />
                  ))}
                </div>
              ) : (
                <div className="table-responsive border">
                  <table className="table sh-table align-middle">
                    <thead>
                      <tr>
                        <th scope="col">Service</th>
                        <th scope="col">Type</th>
                        <th scope="col">Périmètre</th>
                        <th scope="col">Criticité</th>
                        <th scope="col" className="text-end">
                          Instances
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filter.paginated.map((service) => (
                        <tr key={service.id}>
                          <td className="fw-bold">
                            <Link href={`/services/${service.id}`}>{service.name}</Link>
                          </td>
                          <td>{service.serviceType?.name ?? UNCATEGORIZED_LABEL}</td>
                          <td>
                            <PerimetreTag perimetre={service.perimetreExploitation} size="sm" />
                            {!service.perimetreExploitation && <span className="text-body-secondary">—</span>}
                          </td>
                          <td>
                            <CriticalityBadge criticality={service.criticality} size="sm" />
                          </td>
                          <td className="text-end fw-bold">{instanceCounts[service.id] ?? 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {!loadError && filter.filtered.length > 0 && (
                <Pagination page={filter.page} totalPages={filter.totalPages} onPageChange={filter.setPage} />
              )}
            </div>
          )}
        </ListLayout>
      </div>
    </main>
  );
}
