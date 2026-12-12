type SearchFieldProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
};

// Champ de recherche large (bordure noire), libellé accessible masqué.
export default function SearchField({ id, label, placeholder, value, onChange }: SearchFieldProps) {
  return (
    <div className="flex-grow-1">
      <label htmlFor={id} className="visually-hidden">
        {label}
      </label>
      <div
        className="d-flex align-items-center gap-2 px-3 border border-2"
        style={{ minHeight: "3.25rem", backgroundColor: "var(--sh-surface)", borderColor: "var(--sh-ink)" }}
      >
        <i className="bi bi-search fs-5" aria-hidden="true" />
        <input
          id={id}
          type="search"
          className="form-control border-0 shadow-none px-1 fs-6 bg-transparent"
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  );
}
