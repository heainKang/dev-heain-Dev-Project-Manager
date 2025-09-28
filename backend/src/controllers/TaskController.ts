import { Request, Response } from 'express';
import { DataSource } from 'typeorm';
import { TaskRepository } from '../repositories/TaskRepository';
import { ResponseHelper } from '../utils/ApiResponse';
import { v4 as uuidv4 } from 'uuid';

export class TaskController {
  private taskRepository: TaskRepository;

  constructor(private dataSource: DataSource) {
    this.taskRepository = new TaskRepository(dataSource);
  }

  async getTasksByProjectId(req: Request, res: Response) {
    try {
      const { projectId } = req.params;
      const tasks = await this.taskRepository.findByProjectId(projectId);
      
      res.json(ResponseHelper.success(tasks));
    } catch (error) {
      console.error('Error fetching tasks:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async getTaskById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const task = await this.taskRepository.findById(id);

      if (!task) {
        return res.status(404).json(ResponseHelper.notFound('Task'));
      }

      res.json(ResponseHelper.success(task));
    } catch (error) {
      console.error('Error fetching task:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async createTask(req: Request, res: Response) {
    try {
      const { projectId } = req.params;
      const taskData = {
        id: uuidv4(),
        projectId,
        ...req.body,
        createdAt: new Date()
      };

      const task = await this.taskRepository.create(taskData);
      res.status(201).json(ResponseHelper.created(task));
    } catch (error) {
      console.error('Error creating task:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async updateTask(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const task = await this.taskRepository.update(id, req.body);

      if (!task) {
        return res.status(404).json(ResponseHelper.notFound('Task'));
      }

      res.json(ResponseHelper.updated(task));
    } catch (error) {
      console.error('Error updating task:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async deleteTask(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const deleted = await this.taskRepository.delete(id);

      if (!deleted) {
        return res.status(404).json(ResponseHelper.notFound('Task'));
      }

      res.json(ResponseHelper.deleted());
    } catch (error) {
      console.error('Error deleting task:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async updateTaskStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      await this.taskRepository.updateStatus(id, status);
      const task = await this.taskRepository.findById(id);

      if (!task) {
        return res.status(404).json(ResponseHelper.notFound('Task'));
      }

      res.json(ResponseHelper.updated(task, 'Status updated successfully'));
    } catch (error) {
      console.error('Error updating task status:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }
}