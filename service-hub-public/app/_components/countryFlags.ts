import { normalize } from "./serviceMeta";

// Drapeaux disponibles dans /public/flags (repris de la présentation
// « Catalogue services GOS »), indexés par nom de pays normalisé — le
// référentiel Pays est en texte libre, d'où les variantes.
const FLAG_BY_COUNTRY: Record<string, string> = {
  "cote d'ivoire": "ci",
  cameroun: "cm",
  senegal: "sn",
  "guinee conakry": "gn",
  guinee: "gn",
  madagascar: "mg",
  "burkina faso": "bf",
  centrafrique: "cf",
  centrafique: "cf",
  "republique centrafricaine": "cf",
  "republique democratique du congo": "cd",
  "congo democratique": "cd",
  rdc: "cd",
  mali: "ml",
  botswana: "bw",
  "guinee bissau": "gw",
  "guinee-bissau": "gw",
  "guinee bissao": "gw",
  "sierra leone": "sl",
  liberia: "lr",
  jordanie: "jo",
  maroc: "ma",
  egypte: "eg",
  tunisie: "tn",
};

export function flagSrc(countryName: string): string | null {
  const code = FLAG_BY_COUNTRY[normalize(countryName).replace(/’/g, "'")];
  return code ? `/flags/${code}.png` : null;
}

/** Code ISO 3166 alpha-2 (minuscules) du pays, ou null s'il est inconnu. */
export function countryIso2(countryName: string): string | null {
  return FLAG_BY_COUNTRY[normalize(countryName).replace(/’/g, "'")] ?? null;
}
