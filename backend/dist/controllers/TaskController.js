"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskController = void 0;
const TaskRepository_1 = require("../repositories/TaskRepository");
const ApiResponse_1 = require("../utils/ApiResponse");
const uuid_1 = require("uuid");
class TaskController {
    constructor(dataSource) {
        this.dataSource = dataSource;
        this.taskRepository = new TaskRepository_1.TaskRepository(dataSource);
    }
    async getTasksByProjectId(req, res) {
        try {
            const { projectId } = req.params;
            const tasks = await this.taskRepository.findByProjectId(projectId);
            res.json(ApiResponse_1.ResponseHelper.success(tasks));
        }
        catch (error) {
            console.error('Error fetching tasks:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async getTaskById(req, res) {
        try {
            const { id } = req.params;
            const task = await this.taskRepository.findById(id);
            if (!task) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('Task'));
            }
            res.json(ApiResponse_1.ResponseHelper.success(task));
        }
        catch (error) {
            console.error('Error fetching task:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async createTask(req, res) {
        try {
            const { projectId } = req.params;
            const taskData = {
                id: (0, uuid_1.v4)(),
                projectId,
                ...req.body,
                createdAt: new Date()
            };
            const task = await this.taskRepository.create(taskData);
            res.status(201).json(ApiResponse_1.ResponseHelper.created(task));
        }
        catch (error) {
            console.error('Error creating task:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async updateTask(req, res) {
        try {
            const { id } = req.params;
            const task = await this.taskRepository.update(id, req.body);
            if (!task) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('Task'));
            }
            res.json(ApiResponse_1.ResponseHelper.updated(task));
        }
        catch (error) {
            console.error('Error updating task:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async deleteTask(req, res) {
        try {
            const { id } = req.params;
            const deleted = await this.taskRepository.delete(id);
            if (!deleted) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('Task'));
            }
            res.json(ApiResponse_1.ResponseHelper.deleted());
        }
        catch (error) {
            console.error('Error deleting task:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async updateTaskStatus(req, res) {
        try {
            const { id } = req.params;
            const { status } = req.body;
            await this.taskRepository.updateStatus(id, status);
            const task = await this.taskRepository.findById(id);
            if (!task) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('Task'));
            }
            res.json(ApiResponse_1.ResponseHelper.updated(task, 'Status updated successfully'));
        }
        catch (error) {
            console.error('Error updating task status:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
}
exports.TaskController = TaskController;
