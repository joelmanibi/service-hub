const publicService = require('./service');
const exportService = require('./export');
const logger = require('../../config/logger');
const asyncHandler = require('../../shared/utils/asyncHandler');
const ApiResponse = require('../../shared/utils/ApiResponse');
const { HTTP_STATUS } = require('../../shared/constants');

/**
 * Couche contrôleur du module Public.
 * Responsabilité : recevoir les requêtes HTTP (req/res), déléguer au
 * service (service.js) puis formater la réponse via
 * shared/utils/ApiResponse.js. Ne contient aucune logique métier.
 */

const getCatalogMeta = asyncHandler(async (req, res) => {
  const meta = await publicService.getCatalogMeta();
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Informations sur le catalogue', meta));
});

const listUnivers = asyncHandler(async (req, res) => {
  const univers = await publicService.listUnivers();
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Liste des univers', univers));
});

const listServices = asyncHandler(async (req, res) => {
  const services = await publicService.listServices();
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Liste des services', services));
});

const getServiceById = asyncHandler(async (req, res) => {
  const service = await publicService.getServiceById(req.params.id);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Service récupéré', service));
});

const listServiceInstances = asyncHandler(async (req, res) => {
  const instances = await publicService.listServiceInstances(req.params.id);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Liste des instances du service', instances));
});

const listInstances = asyncHandler(async (req, res) => {
  const instances = await publicService.listInstances();
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Liste des instances', instances));
});

const getServiceInstanceById =asyncHandler(async (req, res) => {
  const instance = await publicService.getServiceInstanceById(req.params.id, req.params.instanceId);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, "Fiche de l'instance", instance));
});

const getServiceInstanceSensitive = asyncHandler(async (req, res) => {
  const data = await publicService.getServiceInstanceSensitive(req.params.id, req.params.instanceId);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, "Informations sensibles de l'instance", data));
});

const searchInstancesByIp = asyncHandler(async (req, res) => {
  const result = await publicService.searchInstancesByIp(req.query.q);
  res.set('Cache-Control', 'no-store');
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Recherche par adresse IP', result));
});

// Fichier Excel ou PDF des instances exportées (utilisateurs connectés) ;
// export journalisé (qui, combien, quel format).
const exportInstances = asyncHandler(async (req, res) => {
  const file = await exportService.exportInstances(req.body, req.user);
  logger.info(`Export instances : ${req.user?.email ?? '?'} — ${file.count} instance(s) en ${req.body.format}`);

  res.set({
    'Content-Type': file.contentType,
    'Content-Disposition': `attachment; filename="${file.filename}"`,
    'Cache-Control': 'no-store',
  });
  res.status(HTTP_STATUS.OK).send(file.buffer);
});

module.exports = {
  getCatalogMeta,
  listUnivers,
  exportInstances,
  searchInstancesByIp,
  getServiceInstanceSensitive,
  listServices,
  getServiceById,
  listServiceInstances,
  listInstances,
  getServiceInstanceById,
};
