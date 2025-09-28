import { Router } from 'express';
import { DataSource } from 'typeorm';
import { TaskController } from '../controllers/TaskController';

export function createTaskRoutes(dataSource: DataSource): Router {
  const router = Router();
  const taskController = new TaskController(dataSource);

  // Task routes
  router.get('/project/:projectId', taskController.getTasksByProjectId.bind(taskController));
  router.get('/:id', taskController.getTaskById.bind(taskController));
  router.post('/project/:projectId', taskController.createTask.bind(taskController));
  router.put('/:id', taskController.updateTask.bind(taskController));
  router.delete('/:id', taskController.deleteTask.bind(taskController));
  router.patch('/:id/status', taskController.updateTaskStatus.bind(taskController));

  return router;
}