/**
 * Extraction du catalogue GOS (Excel) vers un JSON normalisé.
 *
 * Usage (depuis backend/) :
 *   node scripts/extract-catalogue.js <fichier.xlsx> [sortie.json]
 *
 * Lit les onglets « Services APP » et « Services INFRA » (l'onglet masqué
 * « PTFs Centralisées » est volontairement ignoré). Le JSON produit
 * (scripts/data/catalogue.json par défaut) est ensuite chargé en base par
 * scripts/import-catalogue.js — l'Excel n'est donc pas nécessaire en
 * production.
 *
 * Structure source (identique sur les deux onglets) : un service par
 * colonne (à partir de C), des attributs en lignes 2 à 13, puis une ligne
 * par pays (ligne 15 jusqu'à la ligne « GOS (#countries) »). Plusieurs
 * colonnes consécutives peuvent former UN service (cellule de nom fusionnée
 * ou nom répété) : chaque colonne est alors une variante d'hébergement.
 */

const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');

const SHEETS = [
  { sheet: 'Services APP', pod: 'GOS APP' },
  { sheet: 'Services INFRA', pod: 'GOS INFRA' },
];

const ROW = {
  name: 2,
  description: 3,
  hosting: 4,
  dr: 5,
  drCountries: 6,
  family: 7,
  criticality: 8,
  supportApp: 9,
  supportInfra: 10,
  vendor: 11,
  infraType: 12,
  preprod: 13,
  firstCountry: 15,
};

const FIRST_COLUMN = 3; // C

// --- Normalisation -------------------------------------------------------

const clean = (value) => {
  if (value === null || value === undefined) return null;
  const text = String(value.richText ? value.richText.map((r) => r.text).join('') : value)
    .replace(/\s+/g, ' ')
    .trim();
  return text === '' ? null : text;
};

const fold = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const normalizeHosting = (raw) => {
  const key = fold(raw).replace(/^dc\s+/, '').trim();
  if (key === 'vitib') return 'VITIB';
  if (key === 'orange infra') return 'Orange Infra';
  if (key === 'pays') return 'DC Pays';
  return raw;
};

// « Orange infra+VITIB » => deux hébergements.
const splitHostings = (raw) => (raw ? raw.split('+').map((h) => normalizeHosting(h.trim())) : []);

const normalizeFamily = (raw) => {
  if (!raw) return null;
  const key = fold(raw);
  if (key === 'business apps' || key === 'business app') return 'Business App';
  if (key === 'iass' || key === 'iaas') return 'IaaS';
  if (key === 'paas') return 'PaaS';
  if (key === 'enabler') return 'Enabler';
  if (key === 'data ia') return 'DATA IA';
  return raw;
};

const normalizeBool = (raw) => {
  if (!raw) return null;
  const key = fold(raw);
  if (['oui', 'ok', 'yes'].includes(key)) return true;
  if (['non', 'no'].includes(key)) return false;
  return null;
};

// « NA » / « ? » => absence de valeur.
const normalizeOptional = (raw) => {
  if (!raw) return null;
  return ['na', 'n/a', '?'].includes(fold(raw)) ? null : raw;
};

const COUNTRY_CODES = {
  egypte: { name: 'Égypte', code: 'EG' },
  maroc: { name: 'Maroc', code: 'MA' },
  tunisie: { name: 'Tunisie', code: 'TN' },
  jordanie: { name: 'Jordanie', code: 'JO' },
  senegal: { name: 'Sénégal', code: 'SN' },
  mali: { name: 'Mali', code: 'ML' },
  'guinee conakry': { name: 'Guinée Conakry', code: 'GN' },
  'guinee bissau': { name: 'Guinée Bissau', code: 'GW' },
  'sierra leone': { name: 'Sierra Leone', code: 'SL' },
  centrafrique: { name: 'Centrafrique', code: 'CF' },
  botswana: { name: 'Botswana', code: 'BW' },
  cameroun: { name: 'Cameroun', code: 'CM' },
  madagascar: { name: 'Madagascar', code: 'MG' },
  "cote d'ivoire": { name: "Côte d'Ivoire", code: 'CI' },
  'congo democratique': { name: 'Congo Démocratique', code: 'CD' },
  liberia: { name: 'Liberia', code: 'LR' },
  'burkina faso': { name: 'Burkina Faso', code: 'BF' },
};

// Lignes « pays » qui ne sont pas des pays (entités internes).
const INTERNAL_ENTITIES = {
  b2b: { name: 'B2B', code: 'B2B' },
  'csp fr&a': { name: 'CSP FR&A', code: 'CSP_FRA' },
};

const parseCell = (raw) => {
  const text = clean(raw);
  if (!text) return null;
  const [state, ...rest] = text.split(/[,;]/);
  const key = fold(state);
  let status = null;
  if (key === 'ok') status = 'ok';
  else if (key === 'stop') status = 'stop';
  else if (key === 'on-going') status = 'on-going';
  if (!status) return null;
  const precision = rest.join(',').trim();
  return { status, hosting: precision ? normalizeHosting(precision) : null };
};

// --- Extraction ----------------------------------------------------------

const readSheet = (ws, pod) => {
  const columns = [];
  const lastColumn = ws.columnCount;

  for (let c = FIRST_COLUMN; c <= lastColumn; c += 1) {
    const name = clean(ws.getCell(ROW.name, c).value);
    const hosting = clean(ws.getCell(ROW.hosting, c).value);
    // Colonnes de totaux ou vides : pas de DC d'hébergement.
    if (!name || !hosting || fold(name) === 'total instances') continue;

    columns.push({
      index: c,
      name,
      description: clean(ws.getCell(ROW.description, c).value),
      hostings: splitHostings(hosting),
      dr: normalizeBool(clean(ws.getCell(ROW.dr, c).value)),
      drCountries: normalizeOptional(clean(ws.getCell(ROW.drCountries, c).value)),
      family: normalizeFamily(clean(ws.getCell(ROW.family, c).value)),
      criticality: (clean(ws.getCell(ROW.criticality, c).value) || '').toLowerCase() || null,
      supportApp: clean(ws.getCell(ROW.supportApp, c).value),
      supportInfra: clean(ws.getCell(ROW.supportInfra, c).value),
      vendor: clean(ws.getCell(ROW.vendor, c).value),
      infraType: clean(ws.getCell(ROW.infraType, c).value),
      preprod: normalizeBool(clean(ws.getCell(ROW.preprod, c).value)),
    });
  }

  const rows = [];
  for (let r = ROW.firstCountry; r <= ws.rowCount; r += 1) {
    const label = clean(ws.getCell(r, 2).value);
    if (!label) continue;
    if (fold(label).startsWith('gos')) break; // ligne de total
    rows.push({ r, label });
  }

  const instances = [];
  rows.forEach(({ r, label }) => {
    const key = fold(label);
    const country = COUNTRY_CODES[key] || null;
    const entity = INTERNAL_ENTITIES[key] || null;
    if (!country && !entity) {
      throw new Error(`Pays/entité inconnu(e) « ${label} » (onglet ${ws.name}, ligne ${r})`);
    }

    columns.forEach((col) => {
      const cell = parseCell(ws.getCell(r, col.index).value);
      if (!cell) return;
      instances.push({
        pod,
        serviceName: col.name,
        column: col.index,
        client: country
          ? { kind: 'country', name: `Orange ${country.name}`, code: `ORANGE_${country.code}`, country }
          : { kind: 'internal', name: entity.name, code: entity.code },
        status: cell.status,
        hostings: cell.hosting ? [cell.hosting] : col.hostings,
        preprod: col.preprod,
        supportApp: col.supportApp,
        supportInfra: col.supportInfra,
        vendor: col.vendor,
      });
    });
  });

  return { columns, instances };
};

const STATUS_RANK = { ok: 3, 'on-going': 2, stop: 1 };
const union = (a, b) => [...new Set([...a, ...b])];
const combine = (a, b) => (a && b && a !== b ? `${a} + ${b}` : a || b);

// Règle métier : un service × un pays (ou entité) = UNE instance par pod.
// Si plusieurs colonnes (variantes d'hébergement) la déclarent, on fusionne :
// hébergements en union, supports combinés (« GOS + PAYS »), meilleur statut.
const mergeVariantInstances = (instances) => {
  const merged = new Map();

  instances.forEach((inst) => {
    const key = [inst.pod, inst.serviceName, inst.client.code].join('|');
    const current = merged.get(key);
    if (!current) {
      merged.set(key, { ...inst, hostings: [...inst.hostings] });
      return;
    }
    current.hostings = union(current.hostings, inst.hostings);
    current.supportApp = combine(current.supportApp, inst.supportApp);
    current.supportInfra = combine(current.supportInfra, inst.supportInfra);
    current.vendor = combine(current.vendor, inst.vendor);
    current.preprod = current.preprod || inst.preprod;
    if (STATUS_RANK[inst.status] > STATUS_RANK[current.status]) current.status = inst.status;
  });

  return [...merged.values()];
};

const mergeServices = (parts) => {
  // Un service = un nom (colonnes multiples = variantes d'hébergement ;
  // même nom sur les deux onglets = même service, pods différents).
  const services = new Map();

  parts.forEach(({ columns }) => {
    columns.forEach((col) => {
      const entry = services.get(col.name) || {
        name: col.name,
        description: col.description,
        family: col.family,
        criticality: col.criticality,
        infraTypes: [],
        dr: null,
        drCountries: [],
      };
      if (!entry.description) entry.description = col.description;
      if (!entry.family) entry.family = col.family;
      if (!entry.criticality) entry.criticality = col.criticality;
      if (col.infraType && !entry.infraTypes.includes(col.infraType)) entry.infraTypes.push(col.infraType);
      if (col.dr !== null && entry.dr !== true) entry.dr = col.dr;
      if (col.drCountries && !entry.drCountries.includes(col.drCountries)) entry.drCountries.push(col.drCountries);
      services.set(col.name, entry);
    });
  });

  return [...services.values()];
};

const main = async () => {
  const [, , input, output] = process.argv;
  if (!input) {
    console.error('Usage: node scripts/extract-catalogue.js <fichier.xlsx> [sortie.json]');
    process.exit(1);
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(input);

  const parts = SHEETS.map(({ sheet, pod }) => {
    const ws = workbook.getWorksheet(sheet);
    if (!ws) throw new Error(`Onglet « ${sheet} » introuvable`);
    return readSheet(ws, pod);
  });

  const instances = mergeVariantInstances(parts.flatMap((p) => p.instances).map(({ column, ...rest }) => rest));
  const catalogue = {
    generatedFrom: path.basename(input),
    services: mergeServices(parts),
    instances,
  };

  const target = output || path.join(__dirname, 'data', 'catalogue.json');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(catalogue, null, 2)}\n`, 'utf8');

  console.log(`Services : ${catalogue.services.length} — instances : ${instances.length} → ${target}`);
};

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
