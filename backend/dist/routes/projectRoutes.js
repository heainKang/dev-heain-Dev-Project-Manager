"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createProjectRoutes = createProjectRoutes;
const express_1 = require("express");
const ProjectController_1 = require("../controllers/ProjectController");
function createProjectRoutes(dataSource) {
    const router = (0, express_1.Router)();
    const projectController = new ProjectController_1.ProjectController(dataSource);
    router.get('/', projectController.getAllProjects.bind(projectController));
    router.get('/:id', projectController.getProjectById.bind(projectController));
    router.post('/', projectController.createProject.bind(projectController));
    router.put('/:id', projectController.updateProject.bind(projectController));
    router.delete('/:id', projectController.deleteProject.bind(projectController));
    router.get('/:id/progress', projectController.getProjectProgress.bind(projectController));
    return router;
}
