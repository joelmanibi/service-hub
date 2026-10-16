const integrationService = require('./service');
const asyncHandler = require('../../shared/utils/asyncHandler');
const ApiResponse = require('../../shared/utils/ApiResponse');
const { HTTP_STATUS } = require('../../shared/constants');

/**
 * Couche contrôleur du module Integration.
 * Responsabilité : recevoir les requêtes HTTP (req/res), déléguer au
 * service (service.js) puis formater la réponse via
 * shared/utils/ApiResponse.js. Ne contient aucune logique métier.
 */

const listInstances = asyncHandler(async (req, res) => {
  const result = await integrationService.listInstances(req.query);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Liste des instances', result));
});

const getInstanceById = asyncHandler(async (req, res) => {
  const instance = await integrationService.getInstanceById(req.params.id);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, "Fiche de l'instance", instance));
});

const listPodInstances = asyncHandler(async (req, res) => {
  const result = await integrationService.listPodInstances(req.params.pod, req.query);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Liste des instances du POD', result));
});

const listDeletedInstances = asyncHandler(async (req, res) => {
  const instances = await integrationService.listDeletedInstances(req.query);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Liste des instances supprimées', instances));
});

const listCountries = asyncHandler(async (req, res) => {
  const countries = await integrationService.listCountries();
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Liste des pays', countries));
});

const listClients = asyncHandler(async (req, res) => {
  const clients = await integrationService.listClients();
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Liste des clients', clients));
});

const listServices = asyncHandler(async (req, res) => {
  const services = await integrationService.listServices();
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Liste des services', services));
});

const listEnvironments = asyncHandler(async (req, res) => {
  const environments = await integrationService.listEnvironments();
  res.status(HTTP_STATUS.OK).json(new ApiResponse(true, 'Liste des environnements', environments));
});

module.exports = {
  listInstances,
  getInstanceById,
  listPodInstances,
  listDeletedInstances,
  listCountries,
  listClients,
  listServices,
  listEnvironments,
};
