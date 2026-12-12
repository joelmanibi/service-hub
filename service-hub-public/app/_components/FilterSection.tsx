"use client";

import { useState } from "react";
import type { FacetGroup } from "./useFacetFilter";
import styles from "./FilterSection.module.scss";

type FilterSectionProps = {
  group: FacetGroup;
  idPrefix: string;
};

// Au-delà, la liste est repliée derrière « Afficher tout ».
const VISIBLE_OPTIONS = 6;

/**
 * Une facette de la colonne de filtres, dans le style de la maquette :
 *  - "rows"    : lignes encadrées pleine largeur + « Tous » (périmètre) ;
 *  - "checks"  : lignes avec case carrée et décor optionnel (pastille de
 *                statut, étiquette de criticité) ; `filled` : sans case,
 *                la ligne active passe en noir (types de service) ;
 *  - "toggles" : grille de carrés (POD).
 * Les facettes secondaires (defaultOpen: false) sont repliables.
 */
export default function FilterSection({ group, idPrefix }: FilterSectionProps) {
  const [isOpen, setIsOpen] = useState(group.defaultOpen);
  const [showAll, setShowAll] = useState(false);

  if (group.options.length === 0) {
    return null;
  }

  const listId = `${idPrefix}-filter-list`;
  const collapsible = !group.defaultOpen;
  const options =
    showAll || group.variant === "toggles" ? group.options : group.options.slice(0, VISIBLE_OPTIONS);
  const hiddenCount = group.options.length - options.length;
  const selectedCount = group.selected.length;

  const title = collapsible ? (
    <button
      type="button"
      className={styles.titleButton}
      onClick={() => setIsOpen((open) => !open)}
      aria-expanded={isOpen}
      aria-controls={listId}
    >
      <span>
        {group.title}
        {selectedCount > 0 && <span style={{ color: "var(--sh-orange-text)" }}> ({selectedCount})</span>}
      </span>
      <i className={`bi ${isOpen ? "bi-chevron-up" : "bi-chevron-down"}`} aria-hidden="true" />
    </button>
  ) : (
    <h3 className={styles.title}>{group.title}</h3>
  );

  if (collapsible && !isOpen) {
    return <div className={styles.section}>{title}</div>;
  }

  let content;
  if (group.variant === "toggles") {
    content = (
      <div id={listId} className={styles.toggles}>
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            className="sh-toggle px-2 text-truncate"
            aria-pressed={group.selected.includes(option.label)}
            onClick={() => group.onToggle(option.label)}
            title={`${option.label} (${option.count})`}
          >
            {option.label}
          </button>
        ))}
      </div>
    );
  } else if (group.variant === "rows") {
    content = (
      <div id={listId} className="d-flex flex-column gap-2">
        <button type="button" className={styles.row} aria-pressed={selectedCount === 0} onClick={group.onClear}>
          <span>Tous</span>
          <span className={styles.count}>{group.total}</span>
        </button>
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            className={styles.row}
            aria-pressed={group.selected.includes(option.label)}
            onClick={() => group.onToggle(option.label)}
          >
            <span className={styles.label}>{group.renderLabel ? group.renderLabel(option.label) : option.label}</span>
            <span className={styles.count}>{option.count}</span>
          </button>
        ))}
      </div>
    );
  } else {
    const withBox = !group.filled;
    content = (
      <div id={listId} className={styles.list}>
        {options.map((option) => {
          const active = group.selected.includes(option.label);
          return (
            <button
              key={option.label}
              type="button"
              className={`${styles.check} ${withBox ? "" : styles.checkFilled}`}
              aria-pressed={active}
              onClick={() => group.onToggle(option.label)}
            >
              {withBox && (
                <span className={styles.box} aria-hidden="true">
                  {active && <i className="bi bi-check-lg" />}
                </span>
              )}
              {group.decorate && <span className={styles.icon}>{group.decorate(option.label)}</span>}
              <span className={styles.label}>{group.renderLabel ? group.renderLabel(option.label) : option.label}</span>
              <span className={styles.count}>{option.count}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={styles.section}>
      {title}
      {content}
      {hiddenCount > 0 && (
        <button type="button" className={styles.more} onClick={() => setShowAll(true)}>
          Afficher tout ({group.options.length})
        </button>
      )}
      {showAll && group.options.length > VISIBLE_OPTIONS && group.variant !== "toggles" && (
        <button type="button" className={styles.more} onClick={() => setShowAll(false)}>
          Afficher moins
        </button>
      )}
    </div>
  );
}
