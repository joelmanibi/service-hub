// Univers : le nom officiel porte l'acronyme entre parenthèses
// (« Infrastructure Management (IM) »). On l'en extrait pour l'affichage.
const ACRONYM_PATTERN = /\(([^)]+)\)\s*$/;

export function universAcronym(name: string): string | null {
  return ACRONYM_PATTERN.exec(name)?.[1]?.trim() ?? null;
}

// Nom sans l'acronyme, avec une majuscule initiale (le référentiel
// contient « hardware and platform management (HPM) »).
export function universTitle(name: string): string {
  const title = name.replace(ACRONYM_PATTERN, "").trim();
  return title.charAt(0).toUpperCase() + title.slice(1);
}

const ICONS: Record<string, string> = {
  ASM: "bi-window-stack",
  IM: "bi-hdd-network",
  HPM: "bi-building",
  NSM: "bi-shield-lock",
};

export function universIcon(name: string): string {
  return ICONS[universAcronym(name)?.toUpperCase() ?? ""] ?? "bi-grid-3x3-gap";
}
