import FilterSection from "./FilterSection";
import type { FacetGroup } from "./useFacetFilter";
import sectionStyles from "./FilterSection.module.scss";
import styles from "./FacetFilters.module.scss";

type FacetFiltersProps = {
  idScope: string;
  groups: FacetGroup[];
  hasActiveFilters: boolean;
  onReset: () => void;
};

// Panneau de filtres (colonne desktop ou tiroir mobile) — `idScope` garde
// des id HTML uniques quand les deux existent dans le DOM.
export default function FacetFilters({ idScope, groups, hasActiveFilters, onReset }: FacetFiltersProps) {
  const primary = groups.filter((group) => group.defaultOpen);
  const secondary = groups.filter((group) => !group.defaultOpen);
  const activeCount = groups.reduce((sum, group) => sum + group.selected.length, 0);

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <i className="bi bi-funnel-fill" style={{ color: "var(--sh-orange)" }} aria-hidden="true" />
        <h2 className={styles.headerTitle}>Filtrer</h2>
        {activeCount > 0 && (
          <span className={styles.activeBadge} aria-label={`${activeCount} filtres actifs`}>
            {activeCount}
          </span>
        )}
        {hasActiveFilters && (
          <button type="button" className={styles.reset} onClick={onReset}>
            Réinitialiser
          </button>
        )}
      </div>

      <div className={styles.body}>
        {primary.map((group) => (
          <FilterSection key={group.key} group={group} idPrefix={`${idScope}-${group.key}`} />
        ))}

        {secondary.length > 0 && (
          <div className={styles.secondary}>
            <h3 className={sectionStyles.title}>Plus de filtres</h3>
            {secondary.map((group) => (
              <FilterSection key={group.key} group={group} idPrefix={`${idScope}-${group.key}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
