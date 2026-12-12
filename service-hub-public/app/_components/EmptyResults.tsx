type EmptyResultsProps = {
  label: string;
  onReset: () => void;
};

// État vide d'une liste filtrée.
export default function EmptyResults({ label, onReset }: EmptyResultsProps) {
  return (
    <div className="text-center py-5 border">
      <i className="bi bi-search fs-2" aria-hidden="true" />
      <p className="fw-bold mb-1 mt-3">{label}</p>
      <p className="text-body-secondary small mb-3">Modifiez votre recherche ou réinitialisez les filtres.</p>
      <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onReset}>
        Réinitialiser les filtres
      </button>
    </div>
  );
}
