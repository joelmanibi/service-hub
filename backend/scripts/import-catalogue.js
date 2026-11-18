/**
 * Import du catalogue GOS en base (idempotent).
 *
 * Usage (depuis backend/, après `npm run migrate`) :
 *   node scripts/import-catalogue.js              # import réel
 *   node scripts/import-catalogue.js --dry-run    # exécute tout puis annule (rollback)
 *   node scripts/import-catalogue.js --file=autre.json
 *
 * Source : scripts/data/catalogue.json, généré depuis l'Excel par
 * scripts/extract-catalogue.js. Aucune modification du schéma ni du code
 * applicatif : le script ne fait que créer des lignes via les modèles.
 *
 * Idempotence — politique « créer si absent, ne jamais écraser » :
 *  - référentiels (pays, hébergements, pods, statuts…) : retrouvés par code
 *    puis par nom (insensible à la casse et aux accents), créés sinon ;
 *  - service : retrouvé par nom ; s'il existe, il n'est pas modifié ;
 *  - instance : retrouvée par (service, client, pod) ; si elle existe, elle
 *    n'est pas modifiée (les saisies faites depuis l'interface sont donc
 *    préservées). Relancer le script ne crée jamais de doublon.
 * Tout se déroule dans une seule transaction : en cas d'erreur, rien n'est
 * écrit.
 */

const path = require('path');

const db = require('../src/database');

const { sequelize } = db;

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const fileArg = args.find((a) => a.startsWith('--file='));
const DATA_FILE = fileArg
  ? path.resolve(process.cwd(), fileArg.slice('--file='.length))
  : path.join(__dirname, 'data', 'catalogue.json');

// --- Utilitaires ----------------------------------------------------------

const fold = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const toCode = (text) =>
  fold(text)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();

const toSlug = (text) =>
  fold(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const stats = {};
const count = (label, kind) => {
  stats[label] = stats[label] || { created: 0, existing: 0 };
  stats[label][kind] += 1;
};

let tmpCounter = 0;
const tmpCode = () => {
  tmpCounter += 1;
  return `TMP-${Date.now()}-${tmpCounter}`;
};

// Référentiel générique (name/code) : cache en mémoire, retrouvé par code
// puis par nom normalisé, créé si absent.
const makeRefResolver = async (Model, label, t) => {
  const rows = await Model.findAll({ transaction: t });
  const byCode = new Map(rows.map((r) => [fold(r.code), r]));
  const byName = new Map(rows.map((r) => [fold(r.name), r]));

  return async ({ name, code, extra = {} }) => {
    const found = byCode.get(fold(code)) || byName.get(fold(name));
    if (found) {
      count(label, 'existing');
      return found;
    }
    const created = await Model.create({ name, code, ...extra }, { transaction: t });
    byCode.set(fold(code), created);
    byName.set(fold(name), created);
    count(label, 'created');
    return created;
  };
};

const STATUS_LABELS = {
  ok: { name: 'En service', code: 'EN_SERVICE' },
  stop: { name: 'Arrêté', code: 'ARRETE' },
  'on-going': { name: 'En cours de déploiement', code: 'EN_COURS_DEPLOIEMENT' },
};

const SUPPORT_LEVELS = {
  app: { name: 'Support applicatif', code: 'SUPPORT_APPLICATIF', field: 'supportApp' },
  infra: { name: 'Support infra', code: 'SUPPORT_INFRA', field: 'supportInfra' },
  n3: { name: 'Support niveau 3', code: 'SUPPORT_N3', field: 'vendor' },
};

const buildServiceDescription = (service) => {
  const lines = [];
  if (service.infraTypes.length > 0) lines.push(`Infrastructure : ${service.infraTypes.join(' ; ')}`);
  if (service.dr === true) {
    const where = service.drCountries.length > 0 ? ` — ${service.drCountries.join(' ; ')}` : '';
    lines.push(`Site de secours (DR) : OUI${where}`);
  } else if (service.dr === false) {
    lines.push('Site de secours (DR) : NON');
  }
  const base = service.description || '';
  return [base, lines.join('\n')].filter(Boolean).join('\n\n') || null;
};

// --- Import ---------------------------------------------------------------

const run = async (catalogue, t) => {
  const { Country, TypeClient, Client, Hosting, Environment, Pod, StatutInstance, SupportLevel } = db;
  const { ServiceType, Service, Tag, Instance, InstanceSupportLevel } = db;

  const countries = await makeRefResolver(Country, 'Pays', t);
  const typeClients = await makeRefResolver(TypeClient, 'Types de client', t);
  const hostings = await makeRefResolver(Hosting, 'Hébergements', t);
  const environments = await makeRefResolver(Environment, 'Environnements', t);
  const pods = await makeRefResolver(Pod, 'Pods', t);
  const statuts = await makeRefResolver(StatutInstance, 'Statuts d\'instance', t);
  const supportLevels = await makeRefResolver(SupportLevel, 'Niveaux de support', t);
  const serviceTypes = await makeRefResolver(ServiceType, 'Types de service', t);

  // Clients : référentiel non générique (porte typeClientId / countryId).
  const clientRows = await Client.findAll({ transaction: t });
  const clientByCode = new Map(clientRows.map((c) => [fold(c.code), c]));
  const clientByName = new Map(clientRows.map((c) => [fold(c.name), c]));
  const resolveClient = async (client) => {
    const found = clientByCode.get(fold(client.code)) || clientByName.get(fold(client.name));
    if (found) {
      count('Clients', 'existing');
      return found;
    }
    const isCountry = client.kind === 'country';
    const typeClient = await typeClients(
      isCountry
        ? { name: 'Opérateur', code: 'OPERATEUR' }
        : { name: 'Entité interne', code: 'ENTITE_INTERNE' }
    );
    const country = isCountry ? await countries(client.country) : null;
    const created = await Client.create(
      {
        name: client.name,
        code: client.code,
        typeClientId: typeClient.id,
        countryId: country ? country.id : null,
      },
      { transaction: t }
    );
    clientByCode.set(fold(client.code), created);
    clientByName.set(fold(client.name), created);
    count('Clients', 'created');
    return created;
  };

  // Tags : unicité par slug.
  const tagRows = await Tag.findAll({ transaction: t });
  const tagBySlug = new Map(tagRows.map((tag) => [tag.slug, tag]));
  const resolveTag = async (name) => {
    const slug = toSlug(name);
    const found = tagBySlug.get(slug);
    if (found) {
      count('Tags', 'existing');
      return found;
    }
    const created = await Tag.create({ name, slug }, { transaction: t });
    tagBySlug.set(slug, created);
    count('Tags', 'created');
    return created;
  };

  // Services : retrouvés par nom ; jamais modifiés s'ils existent.
  const serviceRows = await Service.findAll({ transaction: t });
  const serviceByName = new Map(serviceRows.map((s) => [fold(s.name), s]));

  for (const entry of catalogue.services) {
    if (serviceByName.has(fold(entry.name))) {
      count('Services', 'existing');
      continue;
    }

    const serviceType = await serviceTypes({
      name: entry.family || 'Autre',
      code: toCode(entry.family || 'Autre'),
    });

    const service = await Service.create(
      {
        name: entry.name,
        serviceTypeId: serviceType.id,
        description: buildServiceDescription(entry),
        code: tmpCode(),
      },
      { transaction: t }
    );
    service.code = `SRV-${String(service.id).padStart(6, '0')}`;
    await service.save({ transaction: t });

    const tagNames = [];
    if (entry.family) tagNames.push(`Famille: ${entry.family}`);
    if (entry.criticality) tagNames.push(`Criticité: ${entry.criticality}`);
    const tags = [];
    for (const name of tagNames) tags.push(await resolveTag(name));
    if (tags.length > 0) await service.setTags(tags, { transaction: t });

    serviceByName.set(fold(entry.name), service);
    count('Services', 'created');
  }

  // Instances : une par (service, client, pod).
  for (const item of catalogue.instances) {
    const service = serviceByName.get(fold(item.serviceName));
    if (!service) throw new Error(`Service introuvable pour l'instance : ${item.serviceName}`);

    const client = await resolveClient(item.client);
    const pod = await pods({ name: item.pod, code: toCode(item.pod) });

    const existing = await Instance.findOne({
      where: { serviceId: service.id, clientId: client.id, podId: pod.id },
      transaction: t,
    });
    if (existing) {
      count('Instances', 'existing');
      continue;
    }

    const statut = await statuts(STATUS_LABELS[item.status]);
    const instance = await Instance.create(
      {
        name: `${item.serviceName} - ${client.name}`.slice(0, 150),
        serviceId: service.id,
        clientId: client.id,
        podId: pod.id,
        statutInstanceId: statut.id,
        comments: `Importé depuis le catalogue GOS (${catalogue.generatedFrom})`,
        code: tmpCode(),
      },
      { transaction: t }
    );
    instance.code = `INST-${String(instance.id).padStart(6, '0')}`;
    await instance.save({ transaction: t });

    const envs = [await environments({ name: 'Production', code: 'PROD' })];
    if (item.preprod) envs.push(await environments({ name: 'Pré-production', code: 'PREPROD' }));
    await instance.setEnvironments(envs, { transaction: t });

    const hostingRows = [];
    for (const name of item.hostings) hostingRows.push(await hostings({ name, code: toCode(name) }));
    if (hostingRows.length > 0) await instance.setHostings(hostingRows, { transaction: t });

    for (const level of Object.values(SUPPORT_LEVELS)) {
      const responsable = item[level.field];
      if (!responsable) continue;
      const supportLevel = await supportLevels({ name: level.name, code: level.code });
      await InstanceSupportLevel.create(
        { instanceId: instance.id, supportLevelId: supportLevel.id, responsable },
        { transaction: t }
      );
    }

    count('Instances', 'created');
  }
};

const main = async () => {
  // eslint-disable-next-line import/no-dynamic-require, global-require
  const catalogue = require(DATA_FILE);

  const t = await sequelize.transaction();
  try {
    await run(catalogue, t);
    if (DRY_RUN) {
      await t.rollback();
    } else {
      await t.commit();
    }
  } catch (error) {
    await t.rollback();
    throw error;
  }

  console.log(DRY_RUN ? '--- DRY RUN (rien n\'a été écrit) ---' : '--- Import terminé ---');
  Object.entries(stats).forEach(([label, { created, existing }]) => {
    console.log(`${label.padEnd(22)} créés : ${String(created).padStart(4)}   déjà présents : ${existing}`);
  });
};

main()
  .then(() => sequelize.close())
  .catch(async (error) => {
    const detail = error.message || (error.errors && error.errors.map((e) => e.message).join(' ; ')) || error.code || error;
    console.error(`Échec de l'import (aucune donnée écrite) : ${detail}`);
    await sequelize.close().catch(() => {});
    process.exitCode = 1;
  });
