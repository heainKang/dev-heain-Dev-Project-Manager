"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiEndpointRepository = void 0;
const ApiEndpoint_1 = require("../entities/ApiEndpoint");
class ApiEndpointRepository {
    constructor(dataSource) {
        this.dataSource = dataSource;
        this.repository = this.dataSource.getRepository(ApiEndpoint_1.ApiEndpoint);
    }
    async findByProjectId(projectId) {
        return await this.repository.find({
            where: { projectId },
            relations: ['project']
        });
    }
    async findById(id) {
        return await this.repository.findOne({
            where: { id },
            relations: ['project']
        });
    }
    async create(endpointData) {
        const endpoint = this.repository.create(endpointData);
        return await this.repository.save(endpoint);
    }
    async update(id, endpointData) {
        await this.repository.update(id, endpointData);
        return await this.findById(id);
    }
    async delete(id) {
        const result = await this.repository.delete(id);
        return result.affected ? result.affected > 0 : false;
    }
    async updateStatus(id, status) {
        await this.repository.update(id, { status });
    }
    async countByStatus(projectId, status) {
        return await this.repository.count({
            where: { projectId, status }
        });
    }
    async countByProjectId(projectId) {
        return await this.repository.count({
            where: { projectId }
        });
    }
}
exports.ApiEndpointRepository = ApiEndpointRepository;
