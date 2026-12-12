"use client";

import { useSyncExternalStore } from "react";
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY, type Theme } from "./theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function storedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
}

// Abonnement : changement de l'attribut sur <html> (ce bouton, autre
// onglet) et du thème système (suivi seulement sans choix mémorisé).
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [THEME_ATTRIBUTE] });

  const media = window.matchMedia(DARK_QUERY);
  const onSystemChange = () => {
    if (!storedTheme()) applyTheme(media.matches ? "dark" : "light");
  };
  media.addEventListener("change", onSystemChange);

  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    applyTheme(storedTheme() ?? (media.matches ? "dark" : "light"));
  };
  window.addEventListener("storage", onStorage);

  return () => {
    observer.disconnect();
    media.removeEventListener("change", onSystemChange);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = (): Theme =>
  document.documentElement.getAttribute(THEME_ATTRIBUTE) === "dark" ? "dark" : "light";

// Le serveur ne connaît pas le thème : rien de spécifique au premier rendu.
const getServerSnapshot = (): Theme | null => null;

type ThemeToggleProps = {
  className?: string;
};

/**
 * Bouton de bascule thème clair / sombre de l'en-tête. Le thème initial
 * est posé avant l'affichage par THEME_INIT_SCRIPT (layout) ; ce bouton
 * le change et mémorise le choix.
 */
export default function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isDark = theme === "dark";
  const label = isDark ? "Passer en thème clair" : "Passer en thème sombre";

  const toggle = () => {
    const next: Theme = isDark ? "light" : "dark";
    applyTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Stockage indisponible : le thème s'applique pour la page en cours.
    }
  };

  return (
    <button
      type="button"
      className={className}
      onClick={toggle}
      aria-label={label}
      aria-pressed={theme === null ? undefined : isDark}
      title={label}
    >
      <i className={`bi ${theme === null ? "bi-circle-half" : isDark ? "bi-sun" : "bi-moon-stars"}`} aria-hidden="true" />
      <span className="d-none d-xl-inline">{isDark ? "Clair" : "Sombre"}</span>
    </button>
  );
}
