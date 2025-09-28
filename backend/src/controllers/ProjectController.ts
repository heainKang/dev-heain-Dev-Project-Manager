import { Request, Response } from 'express';
import { DataSource } from 'typeorm';
import { ProjectRepository } from '../repositories/ProjectRepository';
import { ApiEndpointRepository } from '../repositories/ApiEndpointRepository';
import { TaskRepository } from '../repositories/TaskRepository';
import { ResponseHelper } from '../utils/ApiResponse';
import { v4 as uuidv4 } from 'uuid';

export class ProjectController {
  private projectRepository: ProjectRepository;
  private apiEndpointRepository: ApiEndpointRepository;
  private taskRepository: TaskRepository;

  constructor(private dataSource: DataSource) {
    this.projectRepository = new ProjectRepository(dataSource);
    this.apiEndpointRepository = new ApiEndpointRepository(dataSource);
    this.taskRepository = new TaskRepository(dataSource);
  }

  async getAllProjects(req: Request, res: Response) {
    try {
      const { type } = req.query;
      const validType = type === 'company' || type === 'personal' ? type : undefined;
      
      const projects = await this.projectRepository.findAll(validType);
      
      res.json(ResponseHelper.success(projects));
    } catch (error) {
      console.error('Error fetching projects:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async getProjectById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const project = await this.projectRepository.findById(id);

      if (!project) {
        return res.status(404).json(ResponseHelper.notFound('Project'));
      }

      res.json(ResponseHelper.success(project));
    } catch (error) {
      console.error('Error fetching project:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async createProject(req: Request, res: Response) {
    try {
      const projectData = {
        id: uuidv4(),
        ...req.body,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const project = await this.projectRepository.create(projectData);
      res.status(201).json(ResponseHelper.created(project));
    } catch (error) {
      console.error('Error creating project:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async updateProject(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const updateData = {
        ...req.body,
        updatedAt: new Date()
      };

      const project = await this.projectRepository.update(id, updateData);

      if (!project) {
        return res.status(404).json(ResponseHelper.notFound('Project'));
      }

      res.json(ResponseHelper.updated(project));
    } catch (error) {
      console.error('Error updating project:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async deleteProject(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const deleted = await this.projectRepository.delete(id);

      if (!deleted) {
        return res.status(404).json(ResponseHelper.notFound('Project'));
      }

      res.json(ResponseHelper.deleted());
    } catch (error) {
      console.error('Error deleting project:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async getProjectProgress(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      const project = await this.projectRepository.findById(id);
      if (!project) {
        return res.status(404).json(ResponseHelper.notFound('Project'));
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
      } else if (totalEndpoints === 0) {
        overallProgress = taskProgressPercentage;
      } else if (totalTasks === 0) {
        overallProgress = apiProgressPercentage;
      } else {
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

      res.json(ResponseHelper.success(progressData));
    } catch (error) {
      console.error('Error calculating project progress:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }
}