/**
 * Contenu de référence des 4 univers du modèle opérationnel GOS (RaaB),
 * repris des slides 6 et 7 du portfolio « GOS-ICT Services Portfolio ».
 * Utilisé à la création des univers (referenceData.js) et par la
 * migration qui ajoute `summary` / `offers`. Modifiable ensuite depuis
 * l'administration : ces valeurs ne sont jamais réappliquées.
 */

const UNIVERS_CONTENT = [
  {
    acronym: 'ASM',
    name: 'Applications and services management (ASM)',
    description:
      'For the run dedicated to the operation of business applications and interfaced services (microservices API, etc.) Its scope covers continuous availability, performance and the upgrade of functionalities and versions',
    summary:
      "Exploitation des applications métier et des services interfacés (API, microservices) : disponibilité, performance et montées de version.",
    offers: [
      'Stratégie de migration',
      'Métrologie',
      'Conseil en architecture de solution',
      'Software as a Service (SaaS)',
      'Storage as a Service',
      'Backup as a Service (BaaS)',
      'Gestion de projet',
      'Intégration applicative',
      'Supervision applicative',
      'Exploitation applicative',
      'Gestion de la QoS',
    ],
  },
  {
    acronym: 'IM',
    name: 'Infrastructure Management (IM)',
    description:
      'For the run dedicated to delegated management of IT infrastructures. The IM mainly takes care of the management of the systems, its network and storage. The scope covered is continuous availability and performance',
    summary:
      'Gestion déléguée des infrastructures IT (systèmes, réseau, stockage) : disponibilité continue et performance.',
    offers: [
      'Stratégie de migration',
      'Conseil en architecture ITN',
      'Métrologie',
      'Infrastructure as a Service (IaaS)',
      'Platform as a Service (PaaS)',
      'Container as a Service (CaaS)',
      'Plan de reprise d’activité (DRP)',
      'Gestion de projet',
      'Intégration',
      'Supervision',
      'Exploitation',
      'Migration de plateformes',
    ],
  },
  {
    acronym: 'HPM',
    name: 'hardware and platform management (HPM)',
    description:
      'HPM is essentially dedicated to the activities of hosting equipment belonging to third parties in our Data center. It is also specialized in the provision of Datacenter Facilities services.',
    summary:
      'Hébergement d’équipements de tiers dans nos datacenters et fourniture de services Datacenter Facilities.',
    offers: [
      'Audit d’infrastructure',
      'Conseil environnement datacenter',
      'Colocation',
      'Bare Metal',
      'Maîtrise d’œuvre (MOE)',
    ],
  },
  {
    acronym: 'NSM',
    name: 'Network and Security management (NSM)',
    description:
      'To maintain, administer and secure local network infrastructures. it specializes in the E2E management of network services ranging from IP Fabric to the provision of network resources to applications and users in an efficient, continuous and fast manner.',
    summary:
      'Maintien, administration et sécurisation des réseaux, de l’IP Fabric à la mise à disposition des ressources réseau.',
    offers: [
      'IP Fabric',
      'Intégration ITN',
      'Gestion de projet',
      'Exploitation ITN et datacenter',
      'Surveillance de la sécurité IT',
      'Gestion d’inventaire',
      'Correction des vulnérabilités',
    ],
  },
];

module.exports = { UNIVERS_CONTENT };
