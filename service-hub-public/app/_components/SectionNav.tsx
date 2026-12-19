"use client";

import { useEffect, useState } from "react";
import styles from "./SectionNav.module.scss";

type SectionNavProps = {
  sections: { id: string; label: string }[];
};

/**
 * Sous-menu de la vue d'ensemble, fixé sous l'en-tête : liens d'ancrage
 * vers chaque section, la section visible étant mise en évidence.
 */
export default function SectionNav({ sections }: SectionNavProps) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const elements = sections
      .map((section) => document.getElementById(section.id))
      .filter((element): element is HTMLElement => element !== null);
    if (elements.length === 0) return;

    // Section « active » : la dernière dont le haut a passé la bande
    // située juste sous l'en-tête et le sous-menu.
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        const first = sections.find((section) => visible.has(section.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-140px 0px -55% 0px" }
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav className={styles.nav} aria-label="Sections de la vue d'ensemble">
      <div className="sh-container">
        <ul>
          {sections.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`} aria-current={active === section.id ? "location" : undefined}>
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
