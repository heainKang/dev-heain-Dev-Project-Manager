import { Router } from 'express';
import { DataSource } from 'typeorm';
import { ProjectController } from '../controllers/ProjectController';

export function createProjectRoutes(dataSource: DataSource): Router {
  const router = Router();
  const projectController = new ProjectController(dataSource);

  // Project routes
  router.get('/', projectController.getAllProjects.bind(projectController));
  router.get('/:id', projectController.getProjectById.bind(projectController));
  router.post('/', projectController.createProject.bind(projectController));
  router.put('/:id', projectController.updateProject.bind(projectController));
  router.delete('/:id', projectController.deleteProject.bind(projectController));
  router.get('/:id/progress', projectController.getProjectProgress.bind(projectController));

  return router;
}