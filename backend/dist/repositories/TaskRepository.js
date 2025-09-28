"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskRepository = void 0;
const Task_1 = require("../entities/Task");
class TaskRepository {
    constructor(dataSource) {
        this.dataSource = dataSource;
        this.repository = this.dataSource.getRepository(Task_1.Task);
    }
    async findByProjectId(projectId) {
        return await this.repository.find({
            where: { projectId },
            relations: ['project'],
            order: { createdAt: 'DESC' }
        });
    }
    async findById(id) {
        return await this.repository.findOne({
            where: { id },
            relations: ['project']
        });
    }
    async create(taskData) {
        const task = this.repository.create(taskData);
        return await this.repository.save(task);
    }
    async update(id, taskData) {
        await this.repository.update(id, taskData);
        return await this.findById(id);
    }
    async delete(id) {
        const result = await this.repository.delete(id);
        return result.affected ? result.affected > 0 : false;
    }
    async updateStatus(id, status) {
        const updateData = { status };
        if (status === 'completed') {
            updateData.completedAt = new Date();
        }
        else if (status === 'todo' || status === 'in_progress') {
            updateData.completedAt = undefined;
        }
        await this.repository.update(id, updateData);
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
exports.TaskRepository = TaskRepository;
