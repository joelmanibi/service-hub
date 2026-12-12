const logger = require('../config/logger');

/**
 * Données de référence garanties au démarrage du serveur.
 * Responsabilité : créer, si elles n'existent pas encore, les valeurs
 * de référentiel dont le catalogue GOS a besoin (les dix types de
 * service, les statuts d'instance, les pays et clients absents du
 * référentiel initial), aussi bien en local qu'en production, sans
 * passer par les seeders.
 *
 * Idempotent : une valeur est considérée comme déjà présente dès qu'une
 * ligne porte le même nom OU le même code (comparaison insensible à la
 * casse, aux accents, aux espaces et à la ponctuation). Les lignes
 * supprimées (soft delete) comptent aussi : une valeur retirée
 * volontairement depuis l'administration n'est pas recréée à chaque
 * redémarrage. Les valeurs existantes ne sont jamais modifiées.
 */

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

const COUNTRIES = [{ name: 'Egypte', code: 'EG' }];

// Clients : `typeClient` et `country` sont résolus par nom ou code
// (plusieurs libellés acceptés, le référentiel pouvant différer d'un
// environnement à l'autre). Si une référence est introuvable, le client
// n'est pas créé et un avertissement est journalisé.
const CLIENTS = [
  { name: 'Orange Egypte', code: 'OEG', typeClient: ['Internal Customer', 'Interne'], country: 'Egypte' },
  { name: 'CSP DATA IA', code: 'CSP_DATA_IA', typeClient: ['Internal Customer', 'Interne'] },
  { name: 'CSP FR&A', code: 'CSP_FRA', typeClient: ['Internal Customer', 'Interne'] },
  { name: 'B2B', code: 'B2B', typeClient: ['B2B Partener', 'B2B Partner', 'B2B'] },
];

const normalizeKey = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

async function ensureValues(Model, label, values, resolve = async (value) => value) {
  const existing = await Model.findAll({ attributes: ['name', 'code'], paranoid: false });
  const known = new Set();
  existing.forEach((row) => {
    known.add(normalizeKey(row.name));
    if (row.code) known.add(normalizeKey(row.code));
  });

  const missing = values.filter(
    ({ name, code }) => !known.has(normalizeKey(name)) && !known.has(normalizeKey(code))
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

// Recherche une ligne active d'un référentiel par nom ou code.
async function findReference(Model, labels) {
  const wanted = new Set(labels.map(normalizeKey));
  const rows = await Model.findAll({ attributes: ['id', 'name', 'code'] });
  return rows.find((row) => wanted.has(normalizeKey(row.name)) || wanted.has(normalizeKey(row.code))) ?? null;
}

async function resolveClient(db, { name, code, typeClient, country }) {
  const type = await findReference(db.TypeClient, typeClient);
  if (!type) {
    logger.warn(`Client « ${name} » non créé : type de client introuvable (${typeClient.join(' / ')})`);
    return null;
  }
  let countryId = null;
  if (country) {
    const found = await findReference(db.Country, [country]);
    if (!found) {
      logger.warn(`Client « ${name} » non créé : pays « ${country} » introuvable`);
      return null;
    }
    countryId = found.id;
  }
  return { name, code, typeClientId: type.id, countryId };
}

async function ensureReferenceData(db) {
  await ensureValues(db.ServiceType, 'Types de service', SERVICE_TYPES);
  await ensureValues(db.StatutInstance, "Statuts d'instance", INSTANCE_STATUSES);
  await ensureValues(db.Country, 'Pays', COUNTRIES);
  await ensureValues(db.Client, 'Clients', CLIENTS, (client) => resolveClient(db, client));
}

module.exports = { ensureReferenceData, SERVICE_TYPES, INSTANCE_STATUSES, COUNTRIES, CLIENTS };
