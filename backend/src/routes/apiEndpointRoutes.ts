import { Router } from 'express';
import { DataSource } from 'typeorm';
import { ApiEndpointController } from '../controllers/ApiEndpointController';

export function createApiEndpointRoutes(dataSource: DataSource): Router {
  const router = Router();
  const apiEndpointController = new ApiEndpointController(dataSource);

  // API Endpoint routes
  router.get('/project/:projectId', apiEndpointController.getEndpointsByProjectId.bind(apiEndpointController));
  router.get('/:id', apiEndpointController.getEndpointById.bind(apiEndpointController));
  router.post('/project/:projectId', apiEndpointController.createEndpoint.bind(apiEndpointController));
  router.put('/:id', apiEndpointController.updateEndpoint.bind(apiEndpointController));
  router.delete('/:id', apiEndpointController.deleteEndpoint.bind(apiEndpointController));
  router.patch('/:id/status', apiEndpointController.updateEndpointStatus.bind(apiEndpointController));

  return router;
}