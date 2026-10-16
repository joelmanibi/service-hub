const Joi = require('joi');

/**
 * Schémas de validation du module Public.
 * Responsabilité : valider les paramètres des routes publiques en
 * lecture seule (aucun payload d'écriture dans ce module).
 */

const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const instanceParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
  instanceId: Joi.number().integer().positive().required(),
});

// Recherche par IP : adresse complète ou partielle, IPv4 ou IPv6 —
// chiffres hexadécimaux, points et deux-points uniquement (aucun joker SQL
// possible), 2 caractères minimum.
const ipSearchQuerySchema = Joi.object({
  q: Joi.string()
    .trim()
    .min(2)
    .max(45)
    .pattern(/^[0-9a-fA-F.:]+$/)
    .required()
    .messages({ 'string.pattern.base': 'Saisissez une adresse IP (chiffres, points ou deux-points).' }),
});

// Export des instances affichées par le site public (après filtrage) :
// format, ids des instances, et résumé des filtres repris dans le fichier.
const MAX_EXPORT_INSTANCES = 2000;

const exportInstancesBodySchema = Joi.object({
  format: Joi.string().valid('xlsx', 'pdf').required(),
  instanceIds: Joi.array()
    .items(Joi.number().integer().positive())
    .min(1)
    .max(MAX_EXPORT_INSTANCES)
    .unique()
    .required(),
  search: Joi.string().trim().max(150).allow(''),
  filters: Joi.array()
    .items(
      Joi.object({
        label: Joi.string().trim().max(50).required(),
        values: Joi.array().items(Joi.string().trim().max(150)).max(200).required(),
      })
    )
    .max(20),
});

module.exports = {
  exportInstancesBodySchema,
  ipSearchQuerySchema,
  idParamSchema,
  instanceParamSchema,
};
