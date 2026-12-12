"use client";

import { useMemo, useState, type ReactNode } from "react";

export type FilterOption = {
  label: string;
  count: number;
};

export type Facet<T> = {
  key: string;
  title: string;
  // Valeurs de l'élément pour ce filtre (plusieurs possibles : un service
  // peut avoir plusieurs hébergements, etc.).
  labelsOf: (item: T) => string[];
  // "checks" : lignes avec case carrée (multi-sélection) ;
  // "rows" : lignes encadrées pleine largeur, avec une option « Tous » ;
  // "toggles" : grille de boutons carrés (petits ensembles : POD).
  variant?: FacetVariant;
  // Élément visuel placé devant le libellé (icône, pastille, étiquette).
  decorate?: (label: string) => ReactNode;
  // Remplace le libellé affiché (ex. étiquette colorée de criticité).
  renderLabel?: (label: string) => ReactNode;
  // Variante "checks" sans case : la ligne active passe en noir (types).
  filled?: boolean;
  // Ordre imposé des options (sinon ordre alphabétique).
  order?: string[];
  defaultOpen?: boolean;
};

export type ActiveFilterChip = {
  key: string;
  label: string;
  onRemove: () => void;
};

export type FacetVariant = "checks" | "rows" | "toggles";

export type FacetGroup = {
  key: string;
  title: string;
  variant: FacetVariant;
  decorate?: (label: string) => ReactNode;
  renderLabel?: (label: string) => ReactNode;
  filled: boolean;
  defaultOpen: boolean;
  options: FilterOption[];
  // Nombre total d'éléments de la liste (ligne « Tous »).
  total: number;
  selected: string[];
  onToggle: (label: string) => void;
  onClear: () => void;
};

function countBy<T>(items: T[], labelsOf: (item: T) => string[], order?: string[]): FilterOption[] {
  const counts = new Map<string, number>();

  for (const item of items) {
    for (const label of labelsOf(item)) {
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }

  const options = Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
  if (order) {
    const rank = (label: string) => {
      const index = order.indexOf(label);
      return index === -1 ? order.length : index;
    };
    return options.sort((a, b) => rank(a.label) - rank(b.label) || a.label.localeCompare(b.label));
  }
  return options.sort((a, b) => a.label.localeCompare(b.label));
}

function toggleValue(current: string[], label: string): string[] {
  return current.includes(label) ? current.filter((item) => item !== label) : [...current, label];
}

type UseFacetFilterOptions<T> = {
  items: T[];
  facets: Facet<T>[];
  matchesSearch: (item: T, query: string) => boolean;
  initialSearch?: string;
  initialSelected?: Record<string, string[]>;
  pageSize: number;
};

/**
 * Recherche + filtres à facettes + pagination, entièrement en mémoire
 * côté client (les listes publiques sont chargées une fois côté serveur).
 * Dans une même facette les valeurs se cumulent (OU), entre facettes
 * elles se combinent (ET). Les compteurs portent sur la liste complète.
 */
export function useFacetFilter<T>({
  items,
  facets,
  matchesSearch,
  initialSearch = "",
  initialSelected = {},
  pageSize,
}: UseFacetFilterOptions<T>) {
  const [search, setSearchState] = useState(initialSearch);
  const [selected, setSelected] = useState<Record<string, string[]>>(initialSelected);
  const [page, setPage] = useState(1);

  const setSearch = (value: string) => {
    setSearchState(value);
    setPage(1);
  };

  const toggle = (key: string, label: string) => {
    setSelected((current) => ({ ...current, [key]: toggleValue(current[key] ?? [], label) }));
    setPage(1);
  };

  const reset = () => {
    setSearchState("");
    setSelected({});
    setPage(1);
  };

  const optionsByFacet = useMemo(
    () => Object.fromEntries(facets.map((facet) => [facet.key, countBy(items, facet.labelsOf, facet.order)])),
    [items, facets]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return items.filter((item) => {
      for (const facet of facets) {
        const values = selected[facet.key] ?? [];
        if (values.length > 0 && !facet.labelsOf(item).some((label) => values.includes(label))) {
          return false;
        }
      }
      return query.length === 0 || matchesSearch(item, query);
    });
  }, [items, facets, selected, search, matchesSearch]);

  const groups: FacetGroup[] = facets.map((facet) => ({
    key: facet.key,
    title: facet.title,
    variant: facet.variant ?? "checks",
    decorate: facet.decorate,
    renderLabel: facet.renderLabel,
    filled: facet.filled ?? false,
    defaultOpen: facet.defaultOpen ?? true,
    options: optionsByFacet[facet.key] ?? [],
    total: items.length,
    selected: selected[facet.key] ?? [],
    onToggle: (label: string) => toggle(facet.key, label),
    onClear: () => {
      setSelected((current) => ({ ...current, [facet.key]: [] }));
      setPage(1);
    },
  }));

  const chips: ActiveFilterChip[] = facets.flatMap((facet) =>
    (selected[facet.key] ?? []).map((label) => ({
      key: `${facet.key}-${label}`,
      label: `${facet.title} : ${label}`,
      onRemove: () => toggle(facet.key, label),
    }))
  );

  const activeCount = chips.length;
  const hasActiveFilters = activeCount > 0 || search.trim() !== "";
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return {
    search,
    setSearch,
    selected,
    groups,
    chips,
    activeCount,
    hasActiveFilters,
    reset,
    filtered,
    paginated,
    page: currentPage,
    totalPages,
    setPage,
  };
}
