"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProjectController = void 0;
const ProjectRepository_1 = require("../repositories/ProjectRepository");
const ApiEndpointRepository_1 = require("../repositories/ApiEndpointRepository");
const TaskRepository_1 = require("../repositories/TaskRepository");
const ApiResponse_1 = require("../utils/ApiResponse");
const uuid_1 = require("uuid");
class ProjectController {
    constructor(dataSource) {
        this.dataSource = dataSource;
        this.projectRepository = new ProjectRepository_1.ProjectRepository(dataSource);
        this.apiEndpointRepository = new ApiEndpointRepository_1.ApiEndpointRepository(dataSource);
        this.taskRepository = new TaskRepository_1.TaskRepository(dataSource);
    }
    async getAllProjects(req, res) {
        try {
            const { type } = req.query;
            const validType = type === 'company' || type === 'personal' ? type : undefined;
            const projects = await this.projectRepository.findAll(validType);
            res.json(ApiResponse_1.ResponseHelper.success(projects));
        }
        catch (error) {
            console.error('Error fetching projects:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async getProjectById(req, res) {
        try {
            const { id } = req.params;
            const project = await this.projectRepository.findById(id);
            if (!project) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('Project'));
            }
            res.json(ApiResponse_1.ResponseHelper.success(project));
        }
        catch (error) {
            console.error('Error fetching project:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async createProject(req, res) {
        try {
            const projectData = {
                id: (0, uuid_1.v4)(),
                ...req.body,
                createdAt: new Date(),
                updatedAt: new Date()
            };
            const project = await this.projectRepository.create(projectData);
            res.status(201).json(ApiResponse_1.ResponseHelper.created(project));
        }
        catch (error) {
            console.error('Error creating project:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async updateProject(req, res) {
        try {
            const { id } = req.params;
            const updateData = {
                ...req.body,
                updatedAt: new Date()
            };
            const project = await this.projectRepository.update(id, updateData);
            if (!project) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('Project'));
            }
            res.json(ApiResponse_1.ResponseHelper.updated(project));
        }
        catch (error) {
            console.error('Error updating project:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async deleteProject(req, res) {
        try {
            const { id } = req.params;
            const deleted = await this.projectRepository.delete(id);
            if (!deleted) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('Project'));
            }
            res.json(ApiResponse_1.ResponseHelper.deleted());
        }
        catch (error) {
            console.error('Error deleting project:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async getProjectProgress(req, res) {
        try {
            const { id } = req.params;
            const project = await this.projectRepository.findById(id);
            if (!project) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('Project'));
            }
            const totalTasks = await this.taskRepository.countByProjectId(id);
            const completedTasks = await this.taskRepository.countByStatus(id, 'completed');
            const totalEndpoints = await this.apiEndpointRepository.countByProjectId(id);
            const completedEndpoints = await this.apiEndpointRepository.countByStatus(id, 'completed');
            const taskProgressPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
            const apiProgressPercentage = totalEndpoints > 0 ? Math.round((completedEndpoints / totalEndpoints) * 100) : 0;
            let overallProgress = 0;
            if (totalEndpoints === 0 && totalTasks === 0) {
                overallProgress = 0;
            }
            else if (totalEndpoints === 0) {
                overallProgress = taskProgressPercentage;
            }
            else if (totalTasks === 0) {
                overallProgress = apiProgressPercentage;
            }
            else {
                overallProgress = Math.round(apiProgressPercentage * 0.7 + taskProgressPercentage * 0.3);
            }
            const progressData = {
                totalTasks,
                completedTasks,
                totalEndpoints,
                completedEndpoints,
                taskProgressPercentage,
                apiProgressPercentage,
                overallProgress
            };
            res.json(ApiResponse_1.ResponseHelper.success(progressData));
        }
        catch (error) {
            console.error('Error calculating project progress:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
}
exports.ProjectController = ProjectController;
