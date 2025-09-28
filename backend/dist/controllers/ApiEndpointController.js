"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiEndpointController = void 0;
const ApiEndpointRepository_1 = require("../repositories/ApiEndpointRepository");
const ApiResponse_1 = require("../utils/ApiResponse");
const uuid_1 = require("uuid");
class ApiEndpointController {
    constructor(dataSource) {
        this.dataSource = dataSource;
        this.apiEndpointRepository = new ApiEndpointRepository_1.ApiEndpointRepository(dataSource);
    }
    async getEndpointsByProjectId(req, res) {
        try {
            const { projectId } = req.params;
            const endpoints = await this.apiEndpointRepository.findByProjectId(projectId);
            res.json(ApiResponse_1.ResponseHelper.success(endpoints));
        }
        catch (error) {
            console.error('Error fetching endpoints:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async getEndpointById(req, res) {
        try {
            const { id } = req.params;
            const endpoint = await this.apiEndpointRepository.findById(id);
            if (!endpoint) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('API Endpoint'));
            }
            res.json(ApiResponse_1.ResponseHelper.success(endpoint));
        }
        catch (error) {
            console.error('Error fetching endpoint:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async createEndpoint(req, res) {
        try {
            const { projectId } = req.params;
            const endpointData = {
                id: (0, uuid_1.v4)(),
                projectId,
                ...req.body,
                createdAt: new Date()
            };
            const endpoint = await this.apiEndpointRepository.create(endpointData);
            res.status(201).json(ApiResponse_1.ResponseHelper.created(endpoint));
        }
        catch (error) {
            console.error('Error creating endpoint:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async updateEndpoint(req, res) {
        try {
            const { id } = req.params;
            const existingEndpoint = await this.apiEndpointRepository.findById(id);
            if (!existingEndpoint) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('API Endpoint'));
            }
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
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('API Endpoint'));
            }
            res.json(ApiResponse_1.ResponseHelper.updated(endpoint));
        }
        catch (error) {
            console.error('Error updating endpoint:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async deleteEndpoint(req, res) {
        try {
            const { id } = req.params;
            const deleted = await this.apiEndpointRepository.delete(id);
            if (!deleted) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('API Endpoint'));
            }
            res.json(ApiResponse_1.ResponseHelper.deleted());
        }
        catch (error) {
            console.error('Error deleting endpoint:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
    async updateEndpointStatus(req, res) {
        try {
            const { id } = req.params;
            const { status } = req.body;
            await this.apiEndpointRepository.updateStatus(id, status);
            const endpoint = await this.apiEndpointRepository.findById(id);
            if (!endpoint) {
                return res.status(404).json(ApiResponse_1.ResponseHelper.notFound('API Endpoint'));
            }
            res.json(ApiResponse_1.ResponseHelper.updated(endpoint, 'Status updated successfully'));
        }
        catch (error) {
            console.error('Error updating endpoint status:', error);
            res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
        }
    }
}
exports.ApiEndpointController = ApiEndpointController;
