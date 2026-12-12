/**
 * Squelette affiché pendant le chargement serveur d'une page (l'en-tête
 * et le pied de page viennent du layout). Utilitaires `.placeholder` de
 * Boosted, sans nouvelle librairie.
 */
export default function Loading() {
  return (
    <main className="flex-fill" aria-busy="true" aria-label="Chargement">
      <div style={{ backgroundColor: "var(--sh-band)", borderBottom: "1px solid var(--sh-line)" }}>
        <div className="sh-container py-5 placeholder-glow">
          <span className="placeholder col-5 mb-3" style={{ height: "2.5rem", display: "block" }} />
          <span className="placeholder col-12" style={{ height: "3.25rem", display: "block" }} />
        </div>
      </div>
      <div className="sh-container py-5">
        <div className="d-grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
          {Array.from({ length: 8 }).map((_, index) => (
            <div className="sh-tile p-4 placeholder-glow" key={index}>
              <span className="placeholder col-4 mb-3" style={{ height: "1.25rem", display: "block" }} />
              <span className="placeholder col-8 mb-3" style={{ height: "1.25rem", display: "block" }} />
              <span className="placeholder col-12 mb-2" style={{ display: "block" }} />
              <span className="placeholder col-10" style={{ display: "block" }} />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
