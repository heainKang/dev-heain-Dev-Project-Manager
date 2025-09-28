"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApiEndpointRoutes = createApiEndpointRoutes;
const express_1 = require("express");
const ApiEndpointController_1 = require("../controllers/ApiEndpointController");
function createApiEndpointRoutes(dataSource) {
    const router = (0, express_1.Router)();
    const apiEndpointController = new ApiEndpointController_1.ApiEndpointController(dataSource);
    router.get('/project/:projectId', apiEndpointController.getEndpointsByProjectId.bind(apiEndpointController));
    router.get('/:id', apiEndpointController.getEndpointById.bind(apiEndpointController));
    router.post('/project/:projectId', apiEndpointController.createEndpoint.bind(apiEndpointController));
    router.put('/:id', apiEndpointController.updateEndpoint.bind(apiEndpointController));
    router.delete('/:id', apiEndpointController.deleteEndpoint.bind(apiEndpointController));
    router.patch('/:id/status', apiEndpointController.updateEndpointStatus.bind(apiEndpointController));
    return router;
}
