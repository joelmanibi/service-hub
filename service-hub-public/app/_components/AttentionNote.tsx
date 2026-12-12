import type { ReactNode } from "react";

// Encadré d'avertissement (filet jaune à gauche) — icône + texte, jamais
// la couleur seule.
export default function AttentionNote({ children }: { children: ReactNode }) {
  return (
    <div role="note" className="d-flex gap-3 align-items-start p-3" style={{ borderLeft: "6px solid var(--sh-crit-medium)", backgroundColor: "var(--sh-note-bg)" }}>
      <i className="bi bi-exclamation-triangle-fill fs-5" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
