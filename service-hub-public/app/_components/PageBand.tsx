import type { ReactNode } from "react";

type PageBandProps = {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
};

// Bandeau gris de tête des pages de liste : titre, description, actions
// à droite (exports...) puis, dessous, la recherche.
export default function PageBand({ title, description, actions, children }: PageBandProps) {
  return (
    <section style={{ backgroundColor: "var(--sh-band)", borderBottom: "1px solid var(--sh-line)" }}>
      <div className="sh-container py-4 py-lg-5 d-flex flex-column gap-4">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
          <div style={{ maxWidth: "48rem" }}>
            <h1 className="fw-bold mb-2" style={{ fontSize: "2.5rem", lineHeight: 1.1 }}>
              {title}
            </h1>
            {description && <p className="mb-0 fs-6">{description}</p>}
          </div>
          {actions}
        </div>
        {children}
      </div>
    </section>
  );
}
