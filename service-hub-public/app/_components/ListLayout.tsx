"use client";

import { useEffect, useState, type ReactNode } from "react";
import FacetFilters from "./FacetFilters";
import type { FacetGroup } from "./useFacetFilter";
import styles from "./ListLayout.module.scss";

type ListLayoutProps = {
  groups: FacetGroup[];
  hasActiveFilters: boolean;
  activeCount: number;
  onReset: () => void;
  // Rendu du contenu principal ; reçoit le bouton "Filtres" (mobile) à
  // placer à côté de la recherche.
  children: (filtersButton: ReactNode) => ReactNode;
};

/**
 * Disposition commune des listes (catalogue, instances) : colonne de
 * filtres collante en desktop, tiroir modal en dessous de lg (fermeture
 * par le bouton ×, "Voir les résultats" ou Échap).
 */
export default function ListLayout({ groups, hasActiveFilters, activeCount, onReset, children }: ListLayoutProps) {
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  useEffect(() => {
    if (!isFiltersOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsFiltersOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFiltersOpen]);

  const filtersButton = (
    <button
      type="button"
      className="btn btn-outline-secondary d-lg-none d-inline-flex align-items-center justify-content-center gap-2"
      onClick={() => setIsFiltersOpen(true)}
    >
      <i className="bi bi-funnel" aria-hidden="true" />
      Filtres
      {activeCount > 0 && <span className="badge text-bg-primary">{activeCount}</span>}
    </button>
  );

  return (
    <div className={styles.layout}>
      <aside className={`d-none d-lg-block ${styles.sidebar}`} aria-label="Filtres">
        <FacetFilters idScope="desktop" groups={groups} hasActiveFilters={hasActiveFilters} onReset={onReset} />
      </aside>

      <div className={styles.main}>{children(filtersButton)}</div>

      {isFiltersOpen && (
        <>
          <div className={styles.drawerBackdrop} aria-hidden="true" />
          <div className={`p-3 ${styles.drawerPanel}`} role="dialog" aria-modal="true" aria-label="Filtres">
            <div className="d-flex justify-content-end mb-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                onClick={() => setIsFiltersOpen(false)}
              >
                <i className="bi bi-x-lg" aria-hidden="true" />
                Fermer
              </button>
            </div>

            <FacetFilters idScope="mobile" groups={groups} hasActiveFilters={hasActiveFilters} onReset={onReset} />

            <button type="button" className="btn btn-primary w-100 mt-3" onClick={() => setIsFiltersOpen(false)}>
              Voir les résultats
            </button>
          </div>
        </>
      )}
    </div>
  );
}
