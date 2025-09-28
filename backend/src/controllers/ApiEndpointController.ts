import { Request, Response } from 'express';
import { DataSource } from 'typeorm';
import { ApiEndpointRepository } from '../repositories/ApiEndpointRepository';
import { ResponseHelper } from '../utils/ApiResponse';
import { v4 as uuidv4 } from 'uuid';

export class ApiEndpointController {
  private apiEndpointRepository: ApiEndpointRepository;

  constructor(private dataSource: DataSource) {
    this.apiEndpointRepository = new ApiEndpointRepository(dataSource);
  }

  async getEndpointsByProjectId(req: Request, res: Response) {
    try {
      const { projectId } = req.params;
      const endpoints = await this.apiEndpointRepository.findByProjectId(projectId);
      
      res.json(ResponseHelper.success(endpoints));
    } catch (error) {
      console.error('Error fetching endpoints:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async getEndpointById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const endpoint = await this.apiEndpointRepository.findById(id);

      if (!endpoint) {
        return res.status(404).json(ResponseHelper.notFound('API Endpoint'));
      }

      res.json(ResponseHelper.success(endpoint));
    } catch (error) {
      console.error('Error fetching endpoint:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async createEndpoint(req: Request, res: Response) {
    try {
      const { projectId } = req.params;
      const endpointData = {
        id: uuidv4(),
        projectId,
        ...req.body,
        createdAt: new Date()
      };

      const endpoint = await this.apiEndpointRepository.create(endpointData);
      res.status(201).json(ResponseHelper.created(endpoint));
    } catch (error) {
      console.error('Error creating endpoint:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async updateEndpoint(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      // Get existing endpoint first
      const existingEndpoint = await this.apiEndpointRepository.findById(id);
      if (!existingEndpoint) {
        return res.status(404).json(ResponseHelper.notFound('API Endpoint'));
      }

      // Merge existing data with new data for partial updates
      const updateData = {
        method: req.body.method || existingEndpoint.method,
        path: req.body.path || existingEndpoint.path,
        description: req.body.description !== undefined ? req.body.description : existingEndpoint.description,
        requestBody: req.body.requestBody !== undefined ? req.body.requestBody : existingEndpoint.requestBody,
        responseBody: req.body.responseBody !== undefined ? req.body.responseBody : existingEndpoint.responseBody,
        status: req.body.status || existingEndpoint.status
      };

      const endpoint = await this.apiEndpointRepository.update(id, updateData);

      if (!endpoint) {
        return res.status(404).json(ResponseHelper.notFound('API Endpoint'));
      }

      res.json(ResponseHelper.updated(endpoint));
    } catch (error) {
      console.error('Error updating endpoint:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async deleteEndpoint(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const deleted = await this.apiEndpointRepository.delete(id);

      if (!deleted) {
        return res.status(404).json(ResponseHelper.notFound('API Endpoint'));
      }

      res.json(ResponseHelper.deleted());
    } catch (error) {
      console.error('Error deleting endpoint:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }

  async updateEndpointStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      await this.apiEndpointRepository.updateStatus(id, status);
      const endpoint = await this.apiEndpointRepository.findById(id);

      if (!endpoint) {
        return res.status(404).json(ResponseHelper.notFound('API Endpoint'));
      }

      res.json(ResponseHelper.updated(endpoint, 'Status updated successfully'));
    } catch (error) {
      console.error('Error updating endpoint status:', error);
      res.status(500).json(ResponseHelper.serverError(error));
    }
  }
}