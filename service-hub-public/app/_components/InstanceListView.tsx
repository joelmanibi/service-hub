"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PublicInstance, PublicService } from "@/lib/publicApi";
import InstanceCard from "./InstanceCard";
import Pagination from "./Pagination";
import ListLayout from "./ListLayout";
import ActiveFilters from "./ActiveFilters";
import PageBand from "./PageBand";
import SearchField from "./SearchField";
import ViewToggle, { type ListView } from "./ViewToggle";
import CriticalityBadge from "./CriticalityBadge";
import PerimetreTag from "./PerimetreTag";
import StatusLabel from "./StatusLabel";
import EmptyResults from "./EmptyResults";
import ExportInstancesButton, { type ExportFilter } from "./ExportInstancesButton";
import { CRITICALITIES, UNKNOWN_LABEL, isInService, plural } from "./serviceMeta";
import { useFacetFilter, type Facet } from "./useFacetFilter";
import { decorateStatus, renderCriticalityLabel } from "./facetDecorations";
import { hasPreproduction } from "./environments";
import styles from "./CatalogView.module.scss";

type InstanceListViewProps = {
  instances: PublicInstance[];
  // Services du catalogue (criticité, périmètre de chaque instance).
  services: PublicService[];
  // Présent sur la fiche d'un service : la liste y est intégrée sous le
  // bandeau du service (pas de bandeau propre, ni de colonne/filtre Service).
  service?: PublicService;
  loadError: boolean;
  // Filtres appliqués à l'ouverture (liens « À surveiller » de la vue
  // d'ensemble), par clé de filtre : statut, preprod, criticite, univers...
  initialSelected?: Record<string, string[]>;
};

export const PREPROD_LABELS = { with: "Avec préproduction", without: "Sans préproduction" } as const;

const PAGE_SIZE = 20;

const joinNames = (items: { name: string }[]) => (items.length > 0 ? items.map((item) => item.name).join(", ") : "—");
const orUnknown = (items: { name: string }[]) => (items.length > 0 ? items.map((item) => item.name) : [UNKNOWN_LABEL]);

function buildFacets(servicesById: Map<number, PublicService>, isGlobal: boolean): Facet<PublicInstance>[] {
  const serviceOf = (instance: PublicInstance) =>
    instance.service ? servicesById.get(instance.service.id) : undefined;

  // Ordre de la maquette : statut, POD, périmètre et criticité du service,
  // pays ; puis les filtres secondaires repliés.
  const facets: Facet<PublicInstance>[] = [
    {
      key: "statut",
      title: "Statut",
      decorate: decorateStatus,
      labelsOf: (instance) => [instance.statutInstance?.name ?? UNKNOWN_LABEL],
    },
    { key: "pod", title: "POD", variant: "toggles", labelsOf: (instance) => [instance.pod?.name ?? UNKNOWN_LABEL] },
  ];

  if (isGlobal) {
    facets.push(
      {
        key: "perimetre",
        title: "Périmètre du service",
        variant: "rows",
        labelsOf: (instance) => {
          const perimetre = serviceOf(instance)?.perimetreExploitation;
          return perimetre ? [perimetre.name] : [];
        },
      },
      {
        key: "criticite",
        title: "Criticité du service",
        order: CRITICALITIES,
        renderLabel: renderCriticalityLabel,
        labelsOf: (instance) => {
          const service = serviceOf(instance);
          return service ? [service.criticality] : [];
        },
      },
    );
  }

  facets.push({ key: "pays", title: "Pays", labelsOf: (instance) => [instance.country?.name ?? UNKNOWN_LABEL] });

  if (isGlobal) {
    facets.push({
      key: "service",
      title: "Service",
      defaultOpen: false,
      labelsOf: (instance) => [instance.service?.name ?? UNKNOWN_LABEL],
    });
  }

  if (isGlobal) {
    facets.push({
      key: "univers",
      title: "Univers du service",
      defaultOpen: false,
      labelsOf: (instance) => {
        const univers = serviceOf(instance)?.univers;
        return univers ? [univers.name] : [];
      },
    });
  }

  facets.push(
    {
      key: "preprod",
      title: "Préproduction",
      variant: "rows",
      defaultOpen: false,
      labelsOf: (instance) => [hasPreproduction(instance.environments) ? PREPROD_LABELS.with : PREPROD_LABELS.without],
    },
    {
      key: "environnement",
      title: "Environnement",
      defaultOpen: false,
      labelsOf: (instance) => orUnknown(instance.environments),
    },
    {
      key: "hebergement",
      title: "Hébergement",
      defaultOpen: false,
      labelsOf: (instance) => orUnknown(instance.hostings),
    },
    {
      key: "plateforme",
      title: "Plateforme",
      defaultOpen: false,
      labelsOf: (instance) => orUnknown(instance.platforms),
    },
  );

  return facets;
}

function matchesSearch(instance: PublicInstance, query: string): boolean {
  return (
    instance.name.toLowerCase().includes(query) ||
    (instance.service?.name ?? "").toLowerCase().includes(query) ||
    (instance.country?.name ?? "").toLowerCase().includes(query)
  );
}

/**
 * Liste d'instances (un service déployé dans un pays) : page "Instances"
 * (toutes les instances, avec criticité et périmètre de leur service) ou
 * section de la fiche d'un service. Tableau par défaut, cartes en option ;
 * recherche et filtres en mémoire ; export réservé aux utilisateurs connectés.
 */
export default function InstanceListView({
  instances,
  services,
  service,
  loadError,
  initialSelected,
}: InstanceListViewProps) {
  const isGlobal = !service;
  const [view, setView] = useState<ListView>("table");
  const servicesById = useMemo(() => new Map(services.map((item) => [item.id, item])), [services]);
  const facets = useMemo(() => buildFacets(servicesById, isGlobal), [servicesById, isGlobal]);
  const filter = useFacetFilter({ items: instances, facets, matchesSearch, pageSize: PAGE_SIZE, initialSelected });

  const inServiceCount = instances.filter((instance) => isInService(instance.statutInstance?.name)).length;
  const countryCount = new Set(instances.map((instance) => instance.country?.id).filter(Boolean)).size;

  // Résumé des filtres repris dans le fichier exporté (informatif : ce
  // sont les ids des instances affichées qui déterminent le contenu).
  const exportFilters: ExportFilter[] = [
    ...(service ? [{ label: "Service", values: [service.name] }] : []),
    ...filter.groups.map((group) => ({ label: group.title, values: group.selected })),
  ];

  const exportButton =
    !loadError && instances.length > 0 ? (
      <ExportInstancesButton
        instanceIds={filter.filtered.map((instance) => instance.id)}
        search={filter.search.trim()}
        filters={exportFilters}
      />
    ) : null;

  const search = (
    <SearchField
      id="instance-search"
      label="Rechercher une instance"
      placeholder={isGlobal ? "Service ou pays : MAXIT, Sénégal…" : "Nom de l'instance ou pays…"}
      value={filter.search}
      onChange={filter.setSearch}
    />
  );

  const list = (
    <ListLayout
      groups={filter.groups}
      hasActiveFilters={filter.hasActiveFilters}
      activeCount={filter.activeCount}
      onReset={filter.reset}
    >
      {(filtersButton) => (
        <div className="d-flex flex-column gap-3">
          {!isGlobal && search}

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <p className="mb-0" aria-live="polite">
              <strong className="fs-4">{filter.filtered.length}</strong>{" "}
              {filter.filtered.length > 1 ? "instances affichées" : "instance affichée"} sur {instances.length}
            </p>
            <div className="d-flex flex-wrap gap-2">
              {filtersButton}
              {!isGlobal && exportButton}
              <ViewToggle view={view} onChange={setView} />
            </div>
          </div>

          <ActiveFilters chips={filter.chips} />

          {loadError ? (
            <div className="alert alert-danger" role="alert">
              La liste des instances est momentanément indisponible. Merci de réessayer plus tard.
            </div>
          ) : instances.length === 0 ? (
            <p className="text-body-secondary">
              {isGlobal ? "Aucune instance disponible pour le moment." : "Aucune instance déclarée pour ce service."}
            </p>
          ) : filter.filtered.length === 0 ? (
            <EmptyResults label="Aucune instance trouvée" onReset={filter.reset} />
          ) : view === "table" ? (
            <div className="table-responsive border">
              <table className="table sh-table align-middle">
                <thead>
                  <tr>
                    <th scope="col">Instance</th>
                    {isGlobal && <th scope="col">Service</th>}
                    <th scope="col">Pays</th>
                    <th scope="col">POD</th>
                    <th scope="col" className="d-none d-xxl-table-cell">
                      Environnements
                    </th>
                    <th scope="col">Hébergement</th>
                    <th scope="col">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {filter.paginated.map((instance) => {
                    const instanceService = instance.service ? servicesById.get(instance.service.id) : undefined;
                    const href = instance.service ? `/services/${instance.service.id}/instances/${instance.id}` : null;

                    return (
                      <tr key={instance.id}>
                        <td className="fw-bold" style={{ minWidth: "9rem" }}>
                          {href ? <Link href={href}>{instance.name}</Link> : instance.name}
                        </td>
                        {isGlobal && (
                          <td style={{ minWidth: "12rem" }}>
                            <div className="d-flex flex-wrap align-items-center gap-2">
                              {instance.service ? (
                                <Link href={`/services/${instance.service.id}`} className="text-reset">
                                  {instance.service.name}
                                </Link>
                              ) : (
                                "—"
                              )}
                              {instanceService && (
                                <CriticalityBadge criticality={instanceService.criticality} size="sm" />
                              )}
                              {instanceService && (
                                <PerimetreTag perimetre={instanceService.perimetreExploitation} size="sm" />
                              )}
                            </div>
                          </td>
                        )}
                        <td>{instance.country?.name ?? "—"}</td>
                        <td className="fw-bold">{instance.pod?.name ?? "—"}</td>
                        <td className="small d-none d-xxl-table-cell">{joinNames(instance.environments)}</td>
                        <td className="small">{joinNames(instance.hostings)}</td>
                        <td>
                          <StatusLabel status={instance.statutInstance?.name} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={styles.cardsGrid}>
              {filter.paginated.map((instance) => (
                <InstanceCard
                  key={instance.id}
                  instance={instance}
                  showService={isGlobal}
                  service={instance.service ? servicesById.get(instance.service.id) : undefined}
                />
              ))}
            </div>
          )}

          {!loadError && filter.filtered.length > 0 && (
            <Pagination page={filter.page} totalPages={filter.totalPages} onPageChange={filter.setPage} />
          )}
        </div>
      )}
    </ListLayout>
  );

  if (!isGlobal) {
    return list;
  }

  return (
    <main className="flex-fill">
      <PageBand
        title="Instances"
        description={`Chaque instance est un service déployé dans un pays. ${plural(inServiceCount, "instance")} en service dans ${plural(countryCount, "pays", "pays")}.`}
        actions={exportButton}
      >
        {search}
      </PageBand>
      <div className="sh-container py-4 py-lg-5">{list}</div>
    </main>
  );
}
