const { Op } = require('sequelize');

const {
  Service,
  ServiceType,
  Univers,
  PerimetreExploitation,
  Instance,
  StatutInstance,
  Environment,
  Hosting,
  Client,
  Country,
  Composant,
  Platform,
  Pod,
  Network,
  SupportLevel,
  InstanceSupportLevel,
  Inventaire,
} = require('../../database');
const escalationService = require('../escalation/service');
const ApiError = require('../../shared/utils/ApiError');
const { HTTP_STATUS } = require('../../shared/constants');

/**
 * Couche service du module Public.
 * Responsabilité : projection en lecture seule, sans authentification, du
 * catalogue de Services (module catalog) et des Instances qui s'y
 * rattachent (module instance), pour le site public
 * (service-hub-public) — champs volontairement limités à ce qui est
 * présentable publiquement. Pour les Instances (`listServiceInstances`),
 * jamais de Client, de Composant/Inventaire (IP, nom de serveur) ni de
 * niveau de support (responsable, téléphone) : uniquement le nom de
 * l'instance, son statut, ses environnements/hébergements, son Pod (filtre
 * de la page détail) et le pays du client (filtre géographique) — un
 * résumé anonymisé, jamais la fiche complète exposée côté administration.
 *
 * `getServiceInstanceById` (fiche détaillée d'une instance) ajoute les
 * informations descriptives (code, commentaires, produit Océane, schéma
 * d'architecture, réseaux) mais jamais le client, les composants (et leur
 * inventaire IP/serveurs) ni les contacts de support : ces informations
 * sensibles ne sont renvoyées que par `getServiceInstanceSensitive`, route
 * réservée aux utilisateurs authentifiés.
 *
 * `listServices` fait exception, par décision explicite (les filtres
 * Client/Plateforme/Hébergement de la home page publique doivent
 * fonctionner comme côté admin) : chaque service porte désormais
 * `clients`/`platforms`/`hostings`, les listes dédupliquées des
 * Clients/Plateformes/Hébergements de ses Instances — jamais le détail
 * par instance (pas d'association instance -> client visible ici), mais
 * le nom du client est, lui, public dès qu'il a au moins une instance
 * sur ce service.
 */

function dedupeById(items) {
  const seen = new Map();
  for (const item of items) {
    if (item && !seen.has(item.id)) {
      seen.set(item.id, item);
    }
  }
  return Array.from(seen.values());
}

const SERVICE_INSTANCES_INCLUDE = {
  model: Instance,
  as: 'instances',
  attributes: ['id'],
  include: [
    { model: Client, as: 'client', attributes: ['id', 'name'] },
    { model: Hosting, as: 'hostings', attributes: ['id', 'name'], through: { attributes: [] } },
    {
      model: Composant,
      as: 'composants',
      attributes: ['id'],
      include: [{ model: Platform, as: 'platform', attributes: ['id', 'name'] }],
    },
  ],
};

function withRelationalFilters(service) {
  const instances = service.instances ?? [];
  const clients = dedupeById(instances.map((instance) => instance.client).filter(Boolean));
  const hostings = dedupeById(instances.flatMap((instance) => instance.hostings ?? []));
  const platforms = dedupeById(
    instances.flatMap((instance) => (instance.composants ?? []).map((composant) => composant.platform))
  );

  return {
    id: service.id,
    code: service.code,
    name: service.name,
    description: service.description,
    logoUrl: service.logoUrl,
    criticality: service.criticality,
    serviceType: service.serviceType ? { id: service.serviceType.id, name: service.serviceType.name } : null,
    univers: service.univers ? { id: service.univers.id, name: service.univers.name } : null,
    perimetreExploitation: service.perimetreExploitation
      ? { id: service.perimetreExploitation.id, name: service.perimetreExploitation.name }
      : null,
    clients: clients.map((client) => ({ id: client.id, name: client.name })),
    hostings: hostings.map((hosting) => ({ id: hosting.id, name: hosting.name })),
    platforms: platforms.map((platform) => ({ id: platform.id, name: platform.name })),
  };
}

async function listServices() {
  const services = await Service.findAll({
    attributes: ['id', 'code', 'name', 'description', 'logoUrl', 'criticality'],
    include: [
      { model: ServiceType, as: 'serviceType', attributes: ['id', 'name'] },
      { model: Univers, as: 'univers', attributes: ['id', 'name'] },
      { model: PerimetreExploitation, as: 'perimetreExploitation', attributes: ['id', 'name'] },
      SERVICE_INSTANCES_INCLUDE,
    ],
    order: [['name', 'ASC']],
  });

  return services.map(withRelationalFilters);
}

async function getServiceById(id) {
  const service = await Service.findByPk(id, {
    attributes: ['id', 'code', 'name', 'description', 'logoUrl', 'criticality'],
    include: [
      { model: ServiceType, as: 'serviceType', attributes: ['id', 'name'] },
      { model: Univers, as: 'univers', attributes: ['id', 'name'] },
      { model: PerimetreExploitation, as: 'perimetreExploitation', attributes: ['id', 'name'] },
    ],
  });

  if (!service) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Service introuvable');
  }

  return service;
}

// Résumé d'instance commun à la liste d'un service et à la liste globale
// (page "Instances" du site public, tous services confondus).
async function findInstanceSummaries(where) {
  const instances = await Instance.findAll({
    where,
    attributes: ['id', 'name'],
    include: [
      { model: Service, as: 'service', attributes: ['id', 'name'] },
      { model: StatutInstance, as: 'statutInstance', attributes: ['id', 'name'] },
      { model: Environment, as: 'environments', attributes: ['id', 'name'], through: { attributes: [] } },
      { model: Hosting, as: 'hostings', attributes: ['id', 'name'], through: { attributes: [] } },
      { model: Pod, as: 'pod', attributes: ['id', 'name'] },
      {
        // Composants chargés uniquement pour en extraire les plateformes
        // (filtre Plateforme) — jamais renvoyés tels quels ici.
        model: Composant,
        as: 'composants',
        attributes: ['id'],
        include: [{ model: Platform, as: 'platform', attributes: ['id', 'name'] }],
      },
      {
        // `attributes: []` seul casse la jointure imbriquée vers Country
        // (Sequelize a besoin de la FK `countryId` pour construire le
        // JOIN) — `countryId` reste ici uniquement pour ça : le mapping
        // ci-dessous ne renvoie jamais `client` tel quel, seulement
        // `client.country`.
        model: Client,
        as: 'client',
        attributes: ['countryId'],
        include: [{ model: Country, as: 'country', attributes: ['id', 'name'] }],
      },
    ],
    order: [['name', 'ASC']],
  });

  // Reconstruit un objet propre : jamais de clé `client`, même vide —
  // seul le pays qu'il porte est extrait.
  return instances.map((instance) => ({
    id: instance.id,
    name: instance.name,
    service: instance.service ? { id: instance.service.id, name: instance.service.name } : null,
    statutInstance: instance.statutInstance
      ? { id: instance.statutInstance.id, name: instance.statutInstance.name }
      : null,
    environments: instance.environments.map((environment) => ({ id: environment.id, name: environment.name })),
    hostings: instance.hostings.map((hosting) => ({ id: hosting.id, name: hosting.name })),
    pod: instance.pod ? { id: instance.pod.id, name: instance.pod.name } : null,
    platforms: dedupeById(instance.composants.map((composant) => composant.platform)).map((platform) => ({
      id: platform.id,
      name: platform.name,
    })),
    country: instance.client?.country ? { id: instance.client.country.id, name: instance.client.country.name } : null,
  }));
}

async function listServiceInstances(serviceId) {
  // Lève une 404 si le service n'existe pas, avant même de chercher ses
  // instances (évite de renvoyer silencieusement une liste vide).
  await getServiceById(serviceId);

  return findInstanceSummaries({ serviceId });
}

async function listInstances() {
  return findInstanceSummaries({});
}

function toReference(item) {
  return item ? { id: item.id, name: item.name } : null;
}

async function getServiceInstanceById(serviceId, instanceId) {
  const service = await getServiceById(serviceId);

  const instance = await Instance.findOne({
    where: { id: instanceId, serviceId },
    attributes: ['id', 'code', 'name', 'comments', 'produitOceane', 'architectureImageUrl', 'createdAt', 'updatedAt'],
    include: [
      { model: StatutInstance, as: 'statutInstance', attributes: ['id', 'name'] },
      { model: Pod, as: 'pod', attributes: ['id', 'name'] },
      {
        // Seul le pays du client est public — `countryId` est requis par
        // Sequelize pour la jointure, le client lui-même n'est jamais renvoyé.
        model: Client,
        as: 'client',
        attributes: ['countryId'],
        include: [{ model: Country, as: 'country', attributes: ['id', 'name'] }],
      },
      { model: Environment, as: 'environments', attributes: ['id', 'name'], through: { attributes: [] } },
      { model: Hosting, as: 'hostings', attributes: ['id', 'name'], through: { attributes: [] } },
      { model: Network, as: 'networks', attributes: ['id', 'name'], through: { attributes: [] } },
    ],
  });

  if (!instance) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Instance introuvable');
  }

  return {
    id: instance.id,
    code: instance.code,
    name: instance.name,
    comments: instance.comments,
    produitOceane: instance.produitOceane,
    architectureImageUrl: instance.architectureImageUrl,
    createdAt: instance.createdAt,
    updatedAt: instance.updatedAt,
    service: {
      id: service.id,
      name: service.name,
      logoUrl: service.logoUrl,
      serviceType: toReference(service.serviceType),
    },
    statutInstance: toReference(instance.statutInstance),
    pod: toReference(instance.pod),
    country: toReference(instance.client?.country),
    environments: instance.environments.map(toReference),
    hostings: instance.hostings.map(toReference),
    networks: instance.networks.map(toReference),
  };
}

/**
 * Informations sensibles d'une instance (client, composants avec leur
 * inventaire IP/serveurs, contacts de support) — réservées aux
 * utilisateurs authentifiés (route protégée par authGuard, cf. routes.js) :
 * le site public ne les affiche qu'après connexion.
 */
async function getServiceInstanceSensitive(serviceId, instanceId) {
  const instance = await Instance.findOne({
    where: { id: instanceId, serviceId },
    attributes: ['id', 'podId'],
    include: [
      { model: Client, as: 'client', attributes: ['id', 'name'] },
      {
        model: Composant,
        as: 'composants',
        attributes: ['id', 'name', 'description'],
        include: [
          { model: Platform, as: 'platform', attributes: ['id', 'name'] },
          {
            model: Inventaire,
            as: 'inventaires',
            attributes: ['id', 'ip', 'nomServeur'],
            include: [{ model: Environment, as: 'environment', attributes: ['id', 'name'] }],
          },
        ],
      },
      {
        model: InstanceSupportLevel,
        as: 'instanceSupportLevels',
        attributes: ['id', 'responsable', 'telephone'],
        include: [{ model: SupportLevel, as: 'supportLevel', attributes: ['id', 'name'] }],
      },
    ],
    order: [
      [{ model: Composant, as: 'composants' }, 'name', 'ASC'],
      [{ model: Composant, as: 'composants' }, { model: Inventaire, as: 'inventaires' }, 'id', 'ASC'],
      [{ model: InstanceSupportLevel, as: 'instanceSupportLevels' }, { model: SupportLevel, as: 'supportLevel' }, 'name', 'ASC'],
    ],
  });

  if (!instance) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Instance introuvable');
  }

  return {
    // Matrice d'escalade GOS : managériale (commune) + technique (POD de l'instance).
    escalation: await escalationService.getMatrixForPod(instance.podId),
    client: toReference(instance.client),
    composants: instance.composants.map((composant) => ({
      id: composant.id,
      name: composant.name,
      description: composant.description,
      platform: toReference(composant.platform),
      inventaires: composant.inventaires.map((inventaire) => ({
        id: inventaire.id,
        ip: inventaire.ip,
        nomServeur: inventaire.nomServeur,
        environment: toReference(inventaire.environment),
      })),
    })),
    supportLevels: instance.instanceSupportLevels.map((assignment) => ({
      id: assignment.id,
      supportLevel: toReference(assignment.supportLevel),
      responsable: assignment.responsable,
      telephone: assignment.telephone,
    })),
  };
}

const IP_SEARCH_MAX_RESULTS = 100;

/**
 * Recherche d'instances par adresse IP (réservée aux utilisateurs connectés,
 * comme l'inventaire lui-même — route protégée par authGuard). `query` est
 * une adresse IP complète ou partielle (ex. "10.25.2" ou "10.25.2.62"),
 * IPv4 ou IPv6 : chiffres hexadécimaux, points et deux-points uniquement.
 * Renvoie les instances dont un serveur de l'inventaire correspond, avec
 * les serveurs trouvés (IP exacte en tête).
 */
async function searchInstancesByIp(query) {
  const term = String(query ?? '').trim();

  const inventaires = await Inventaire.findAll({
    where: { ip: { [Op.like]: `%${term}%` } },
    attributes: ['id', 'ip', 'nomServeur'],
    include: [
      {
        model: Composant,
        attributes: ['id', 'name'],
        required: true,
        include: [
          {
            model: Instance,
            required: true,
            attributes: ['id', 'code', 'name', 'serviceId'],
            include: [
              { model: Service, as: 'service', attributes: ['id', 'name'] },
              { model: StatutInstance, as: 'statutInstance', attributes: ['id', 'name'] },
              { model: Pod, as: 'pod', attributes: ['id', 'name'] },
              { model: Client, as: 'client', attributes: ['id', 'name'] },
            ],
          },
        ],
      },
    ],
    order: [['ip', 'ASC']],
    limit: IP_SEARCH_MAX_RESULTS + 1,
  });

  const truncated = inventaires.length > IP_SEARCH_MAX_RESULTS;
  const byInstance = new Map();

  for (const inventaire of inventaires.slice(0, IP_SEARCH_MAX_RESULTS)) {
    const composant = inventaire.Composant;
    const instance = composant.Instance;

    if (!byInstance.has(instance.id)) {
      byInstance.set(instance.id, {
        id: instance.id,
        code: instance.code,
        name: instance.name,
        service: toReference(instance.service),
        statutInstance: toReference(instance.statutInstance),
        pod: toReference(instance.pod),
        client: toReference(instance.client),
        exactMatch: false,
        matches: [],
      });
    }

    const entry = byInstance.get(instance.id);
    const exact = inventaire.ip === term;
    entry.exactMatch = entry.exactMatch || exact;
    entry.matches.push({ ip: inventaire.ip, nomServeur: inventaire.nomServeur, composant: composant.name, exact });
  }

  const instances = Array.from(byInstance.values()).sort(
    (a, b) => Number(b.exactMatch) - Number(a.exactMatch) || a.name.localeCompare(b.name)
  );

  return { query: term, total: instances.length, truncated, instances };
}

// Univers (page d'accueil du site public) : description courte, offres
// et nombre de services rattachés. Ordre d'affichage : celui de création
// (ASM, IM, HPM, NSM), pas l'ordre alphabétique.
async function listUnivers() {
  const [univers, services] = await Promise.all([
    Univers.findAll({ attributes: ['id', 'name', 'description', 'summary', 'offers'], order: [['id', 'ASC']] }),
    Service.findAll({ attributes: ['universId'] }),
  ]);

  const counts = services.reduce((acc, { universId }) => {
    if (universId != null) acc.set(universId, (acc.get(universId) ?? 0) + 1);
    return acc;
  }, new Map());

  return univers.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    summary: item.summary,
    offers: item.offers,
    serviceCount: counts.get(item.id) ?? 0,
  }));
}

// Date de la dernière modification d'un service ou d'une instance
// (affichée « Données au … » sur le site public). `null` si le catalogue
// est vide.
async function getCatalogMeta() {
  const [servicesUpdatedAt, instancesUpdatedAt] = await Promise.all([
    Service.max('updatedAt'),
    Instance.max('updatedAt'),
  ]);
  const dates = [servicesUpdatedAt, instancesUpdatedAt].filter(Boolean).map((value) => new Date(value));
  const lastUpdatedAt = dates.length ? new Date(Math.max(...dates.map((date) => date.getTime()))) : null;

  return { lastUpdatedAt: lastUpdatedAt ? lastUpdatedAt.toISOString() : null };
}

module.exports = {
  getCatalogMeta,
  listUnivers,
  listServices,
  getServiceById,
  listServiceInstances,
  listInstances,
  getServiceInstanceById,
  getServiceInstanceSensitive,
  searchInstancesByIp,
};
