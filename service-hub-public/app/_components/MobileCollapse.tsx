"use client";

import { useId, useState, type ReactNode } from "react";
import styles from "./MobileCollapse.module.scss";

type MobileCollapseProps = {
  children: ReactNode;
};

/**
 * Contenu replié par défaut sur mobile (< 768 px), avec un bouton pour
 * l'afficher ; toujours visible à partir de la tablette (le bouton n'y
 * apparaît pas).
 */
export default function MobileCollapse({ children }: MobileCollapseProps) {
  const [open, setOpen] = useState(false);
  const contentId = useId();

  return (
    <>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
      >
        <i className={`bi ${open ? "bi-chevron-up" : "bi-chevron-down"}`} aria-hidden="true" />
        {open ? "Masquer le détail" : "Afficher le détail"}
      </button>
      <div id={contentId} className={open ? undefined : styles.collapsed}>
        {children}
      </div>
    </>
  );
}
