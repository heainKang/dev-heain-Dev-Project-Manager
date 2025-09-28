"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProjectRepository = void 0;
const Project_1 = require("../entities/Project");
class ProjectRepository {
    constructor(dataSource) {
        this.dataSource = dataSource;
        this.repository = this.dataSource.getRepository(Project_1.Project);
    }
    async findAll(type) {
        const queryBuilder = this.repository.createQueryBuilder('project')
            .leftJoinAndSelect('project.apiEndpoints', 'apiEndpoint')
            .leftJoinAndSelect('project.tasks', 'task');
        if (type) {
            queryBuilder.where('project.type = :type', { type });
        }
        return await queryBuilder.getMany();
    }
    async findById(id) {
        return await this.repository.findOne({
            where: { id },
            relations: ['apiEndpoints', 'tasks']
        });
    }
    async create(projectData) {
        const project = this.repository.create(projectData);
        return await this.repository.save(project);
    }
    async update(id, projectData) {
        await this.repository.update(id, projectData);
        return await this.findById(id);
    }
    async delete(id) {
        const result = await this.repository.delete(id);
        return result.affected ? result.affected > 0 : false;
    }
    async updateProgress(id, progress) {
        await this.repository.update(id, { progress, updatedAt: new Date() });
    }
}
exports.ProjectRepository = ProjectRepository;
