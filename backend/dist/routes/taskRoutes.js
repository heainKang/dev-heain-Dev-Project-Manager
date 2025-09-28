"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTaskRoutes = createTaskRoutes;
const express_1 = require("express");
const TaskController_1 = require("../controllers/TaskController");
function createTaskRoutes(dataSource) {
    const router = (0, express_1.Router)();
    const taskController = new TaskController_1.TaskController(dataSource);
    router.get('/project/:projectId', taskController.getTasksByProjectId.bind(taskController));
    router.get('/:id', taskController.getTaskById.bind(taskController));
    router.post('/project/:projectId', taskController.createTask.bind(taskController));
    router.put('/:id', taskController.updateTask.bind(taskController));
    router.delete('/:id', taskController.deleteTask.bind(taskController));
    router.patch('/:id/status', taskController.updateTaskStatus.bind(taskController));
    return router;
}
