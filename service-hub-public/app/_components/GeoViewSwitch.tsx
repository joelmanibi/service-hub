"use client";

import { useState, type ReactNode } from "react";
import styles from "./CountrySynthesis.module.scss";

type GeoView = "list" | "map";

type GeoViewSwitchProps = {
  list: ReactNode;
  map: ReactNode;
};

const VIEWS: { key: GeoView; label: string; icon: string }[] = [
  { key: "map", label: "Carte", icon: "bi-geo-alt" },
  { key: "list", label: "Classement", icon: "bi-bar-chart-steps" },
];

/** Bascule entre le classement des pays et la carte (même données). */
export default function GeoViewSwitch({ list, map }: GeoViewSwitchProps) {
  const [view, setView] = useState<GeoView>("map");

  return (
    <div className={styles.panel}>
      <div className={styles.switch} role="group" aria-label="Affichage des pays">
        {VIEWS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={styles.switchButton}
            aria-pressed={view === item.key}
            onClick={() => setView(item.key)}
          >
            <i className={`bi ${item.icon}`} aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>
      <div key={view} className="sh-swap">
        {view === "list" ? list : map}
      </div>
    </div>
  );
}
