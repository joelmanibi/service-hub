// Thème clair / sombre du site public (Boosted : attribut data-bs-theme
// sur <html>). Le choix de l'utilisateur est mémorisé dans localStorage ;
// sans choix, le thème suit le réglage du système.

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "sh-theme";
export const THEME_ATTRIBUTE = "data-bs-theme";

// Exécuté de façon synchrone dans <head>, avant le premier affichage, pour
// éviter un flash du mauvais thème (cf. guide Next « Preventing Flash »).
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("${THEME_ATTRIBUTE}",t)}catch(e){}})()`;
