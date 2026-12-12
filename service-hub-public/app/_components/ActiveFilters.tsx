import type { ActiveFilterChip } from "./useFacetFilter";

type ActiveFiltersProps = {
  chips: ActiveFilterChip[];
};

// Puces des filtres actifs, chacune retire son filtre.
export default function ActiveFilters({ chips }: ActiveFiltersProps) {
  if (chips.length === 0) {
    return null;
  }

  return (
    <div className="d-flex flex-wrap align-items-center gap-2">
      <span className="small fw-bold">Filtres actifs :</span>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
          onClick={chip.onRemove}
          aria-label={`Retirer le filtre ${chip.label}`}
        >
          {chip.label}
          <i className="bi bi-x" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
