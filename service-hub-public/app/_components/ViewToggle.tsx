export type ListView = "cards" | "table";

type ViewToggleProps = {
  view: ListView;
  onChange: (view: ListView) => void;
};

// Bascule cartes / tableau d'une liste.
export default function ViewToggle({ view, onChange }: ViewToggleProps) {
  return (
    <div className="d-inline-flex" role="group" aria-label="Affichage">
      <button
        type="button"
        className="sh-toggle px-3 d-inline-flex align-items-center gap-2"
        aria-pressed={view === "cards"}
        onClick={() => onChange("cards")}
      >
        <i className="bi bi-grid-3x2-gap" aria-hidden="true" />
        Cartes
      </button>
      <button
        type="button"
        className="sh-toggle px-3 d-inline-flex align-items-center gap-2"
        style={{ marginLeft: -2 }}
        aria-pressed={view === "table"}
        onClick={() => onChange("table")}
      >
        <i className="bi bi-list-ul" aria-hidden="true" />
        Tableau
      </button>
    </div>
  );
}
