const logger = require('../config/logger');
const { UNIVERS_CONTENT } = require('./universContent');

/**
 * Données de référence garanties au démarrage du serveur.
 * Responsabilité : créer, si elles n'existent pas encore, toutes les
 * valeurs de référentiel dont le catalogue GOS a besoin (univers,
 * périmètres d'exploitation, types de service, statuts d'instance, pods,
 * environnements, pays, types de client, clients, sites d'hébergement),
 * aussi bien en local qu'en production, sans passer par les seeders.
 * Les fichiers d'import du catalogue (dossier imports/) ne référencent
 * que des valeurs listées ici.
 *
 * Idempotent : une valeur est considérée comme déjà présente dès qu'une
 * ligne porte le même nom OU le même code (comparaison insensible à la
 * casse, aux accents, aux espaces et à la ponctuation ; nom seul pour
 * les référentiels sans code). Les lignes supprimées (soft delete)
 * comptent aussi : une valeur retirée volontairement depuis
 * l'administration n'est pas recréée à chaque redémarrage. Les valeurs
 * existantes ne sont jamais modifiées.
 */

// Les 4 domaines d'activité du modèle opérationnel GOS (RaaB).
const UNIVERS = UNIVERS_CONTENT.map(({ name, description, summary, offers }) => ({
  name,
  description,
  summary,
  offers,
}));

const PERIMETRES_EXPLOITATION = [
  {
    name: 'GOS : application et infrastructure',
    description: 'GOS assure le niveau L1 et L2 sur l’application.',
  },
  {
    name: 'GOS : infrastructure uniquement',
    description: 'GOS exploite uniquement l’infrastructure système.',
  },
];

const SERVICE_TYPES = [
  { name: 'Enabler', code: 'Enabler' },
  { name: 'Business App', code: 'BusinessApp' },
  { name: 'VAS', code: 'VAS' },
  { name: 'FRA & Compliance', code: 'FRA_COMPLIANCE' },
  { name: 'Security tools', code: 'SECURITY_TOOLS' },
  { name: 'TVaaS', code: 'TVAAS' },
  { name: 'ITSM', code: 'ITSM' },
  { name: 'DATA IA', code: 'DATA_IA' },
  { name: 'IaaS', code: 'IAAS' },
  { name: 'PaaS', code: 'PAAS' },
];

const INSTANCE_STATUSES = [
  { name: 'EN SERVICE', code: 'RUN' },
  { name: 'EN COURS', code: 'EN_COURS' },
  { name: 'ARRÊTÉ', code: 'ARRETE' },
];

const PODS = [
  { name: 'WECA', code: 'WECA' },
  { name: 'MENA', code: 'MENA' },
  { name: 'WEA', code: 'WEA' },
  { name: 'ACE', code: 'ACE' },
  { name: 'MS', code: 'MS' },
  { name: 'B2B', code: 'B2B' },
];

const ENVIRONMENTS = [
  { name: 'Développement', code: 'DEV' },
  { name: 'Pré-production', code: 'PREPROD' },
  { name: 'Production', code: 'PROD' },
];

const COUNTRIES = [
  { name: "Cote d'Ivoire", code: 'CI' },
  { name: 'République Démocratique du Congo', code: 'RDC' },
  { name: 'Mali', code: 'ML' },
  { name: 'Burkina Faso', code: 'BF' },
  { name: 'Sierra Leone', code: 'SL' },
  { name: 'Sénégal', code: 'SN' },
  { name: 'Botswana', code: 'BW' },
  { name: 'Centrafrique', code: 'CF' },
  { name: 'Jordanie', code: 'JO' },
  { name: 'Liberia', code: 'LR' },
  { name: 'Guinée Conakry', code: 'GN' },
  { name: 'Guinée Bissau', code: 'GB' },
  { name: 'Madagascar', code: 'MD' },
  { name: 'Maroc', code: 'MROC' },
  { name: 'Tunisie', code: 'TN' },
  { name: 'Cameroun', code: 'CMR' },
  { name: 'Egypte', code: 'EG' },
];

const TYPE_CLIENTS = [
  { name: 'Internal Customer', code: 'Interne' },
  { name: 'B2B Partener', code: 'B2B' },
];

// `typeClient` et `country` désignent le code (ou le nom) d'une valeur
// des listes ci-dessus, résolu en id au moment de la création.
const CLIENTS = [
  { name: "Orange Cote d'Ivoire", code: 'OCI', typeClient: 'Interne', country: 'CI' },
  { name: 'Orange RDC', code: 'OCD', typeClient: 'Interne', country: 'RDC' },
  { name: 'Orange Sierra Leone', code: 'OSL', typeClient: 'Interne', country: 'SL' },
  { name: 'GOS Sénégal', code: 'GOS SN', typeClient: 'B2B', country: 'SN' },
  { name: 'Orange Liberia', code: 'OLR', typeClient: 'Interne', country: 'LR' },
  { name: 'Orange Madagascar', code: 'OMADA', typeClient: 'Interne', country: 'MD' },
  { name: 'Orange Tunisie', code: 'OTN', typeClient: 'Interne', country: 'TN' },
  { name: 'Orange Botswana', code: 'OBW', typeClient: 'Interne', country: 'BW' },
  { name: 'Orange Cameroun', code: 'OCM', typeClient: 'Interne', country: 'CMR' },
  { name: 'Orange Burkina', code: 'OBF', typeClient: 'Interne', country: 'BF' },
  { name: 'Orange Centrafrique', code: 'OCF', typeClient: 'Interne', country: 'CF' },
  { name: 'Orange Guinée Bissau', code: 'OGB', typeClient: 'Interne', country: 'GB' },
  { name: 'Orange Guinée Conakry', code: 'OGC', typeClient: 'Interne', country: 'GN' },
  { name: 'Orange Mali', code: 'OML', typeClient: 'Interne', country: 'ML' },
  { name: 'Orange Maroc', code: 'OMROC', typeClient: 'Interne', country: 'MROC' },
  { name: 'Orange Money Groupe', code: 'CECOM', typeClient: 'B2B', country: 'CI' },
  { name: 'Orange Senegal', code: 'OSN', typeClient: 'Interne', country: 'SN' },
  { name: 'Orange Jordanie', code: 'OJO', typeClient: 'Interne', country: 'JO' },
  { name: 'Orange Egypte', code: 'OEG', typeClient: 'Interne', country: 'EG' },
  { name: 'CSP DATA IA', code: 'CSP_DATA_IA', typeClient: 'Interne' },
  { name: 'CSP FR&A', code: 'CSP_FRA', typeClient: 'Interne' },
  { name: 'B2B', code: 'B2B', typeClient: 'B2B' },
];

const HOSTINGS = [
  { name: 'Orange Infra', code: 'OI' },
  { name: 'DC VITIB', code: 'VITIB' },
  { name: 'MTC RDC', code: 'MTC_RDC' },
  { name: 'UTEX RDC', code: 'UTEX_RDC' },
  { name: 'PIGEON RDC', code: 'PGN_RDC' },
  { name: 'DC BOTSWANA', code: 'DC BW' },
  { name: 'DC CENTRAFRIQUE', code: 'DC OCF' },
  { name: 'DC Liberia', code: 'DC OLR' },
  { name: 'DC Guinée Conakry', code: 'DC OGC' },
  { name: 'DC Burkina', code: 'DC OBF' },
  { name: 'DC Cameroun', code: 'DC OCM' },
  { name: 'DC Jordanie', code: 'DC OJO' },
  { name: 'DC Guinée Bissau', code: 'DC OGB' },
  { name: 'DC Madagascar', code: 'DC OMADA' },
  { name: 'DC Mali', code: 'DC OML' },
  { name: 'DC Sierra Leone', code: 'DC OSL' },
  { name: 'DC Tunisie', code: 'DC OTN' },
  { name: 'DC Maroc', code: 'DC OMROC' },
  { name: 'DC Senegal', code: 'DC OSN' },
  { name: "DC Cote d'Ivoire", code: 'DC OCI' },
];

const normalizeKey = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const hasCode = (Model) => Boolean(Model.rawAttributes.code);

async function ensureValues(Model, label, values, resolve = async ({ name, code, description }) => ({ name, code, description })) {
  const withCode = hasCode(Model);
  const existing = await Model.findAll({ attributes: withCode ? ['name', 'code'] : ['name'], paranoid: false });
  const known = new Set();
  existing.forEach((row) => {
    known.add(normalizeKey(row.name));
    if (withCode && row.code) known.add(normalizeKey(row.code));
  });

  const missing = values.filter(
    ({ name, code }) => !known.has(normalizeKey(name)) && !(withCode && known.has(normalizeKey(code)))
  );

  const created = [];
  for (const value of missing) {
    const data = await resolve(value);
    if (!data) continue;
    await Model.create(data);
    created.push(value.name);
  }

  if (created.length > 0) {
    logger.info(`${label} : ${created.length} valeur(s) créée(s) — ${created.join(', ')}`);
  }
}

// Recherche une ligne active d'un référentiel par code ou nom.
async function findReference(Model, label) {
  const wanted = normalizeKey(label);
  const rows = await Model.findAll({ attributes: ['id', 'name', 'code'] });
  return (
    rows.find((row) => normalizeKey(row.code) === wanted) ??
    rows.find((row) => normalizeKey(row.name) === wanted) ??
    null
  );
}

async function resolveClient(db, { name, code, typeClient, country }) {
  const type = await findReference(db.TypeClient, typeClient);
  if (!type) {
    logger.warn(`Client « ${name} » non créé : type de client « ${typeClient} » introuvable`);
    return null;
  }
  let countryId = null;
  if (country) {
    const found = await findReference(db.Country, country);
    if (!found) {
      logger.warn(`Client « ${name} » non créé : pays « ${country} » introuvable`);
      return null;
    }
    countryId = found.id;
  }
  return { name, code, typeClientId: type.id, countryId };
}

async function ensureReferenceData(db) {
  await ensureValues(db.Univers, 'Univers', UNIVERS, async ({ name, description, summary, offers }) => ({
    name,
    description,
    summary,
    offers,
  }));
  await ensureValues(db.PerimetreExploitation, "Périmètres d'exploitation", PERIMETRES_EXPLOITATION);
  await ensureValues(db.ServiceType, 'Types de service', SERVICE_TYPES);
  await ensureValues(db.StatutInstance, "Statuts d'instance", INSTANCE_STATUSES);
  await ensureValues(db.Pod, 'Pods', PODS);
  await ensureValues(db.Environment, 'Environnements', ENVIRONMENTS);
  await ensureValues(db.Country, 'Pays', COUNTRIES);
  await ensureValues(db.TypeClient, 'Types de client', TYPE_CLIENTS);
  await ensureValues(db.Client, 'Clients', CLIENTS, (client) => resolveClient(db, client));
  await ensureValues(db.Hosting, "Sites d'hébergement", HOSTINGS);
}

module.exports = {
  ensureReferenceData,
  UNIVERS,
  PERIMETRES_EXPLOITATION,
  SERVICE_TYPES,
  INSTANCE_STATUSES,
  PODS,
  ENVIRONMENTS,
  COUNTRIES,
  TYPE_CLIENTS,
  CLIENTS,
  HOSTINGS,
};
