import { Repository, DataSource } from 'typeorm';
import { Project } from '../entities/Project';

export class ProjectRepository {
  private repository: Repository<Project>;

  constructor(private dataSource: DataSource) {
    this.repository = this.dataSource.getRepository(Project);
  }

  async findAll(type?: 'company' | 'personal'): Promise<Project[]> {
    const queryBuilder = this.repository.createQueryBuilder('project')
      .leftJoinAndSelect('project.apiEndpoints', 'apiEndpoint')
      .leftJoinAndSelect('project.tasks', 'task');

    if (type) {
      queryBuilder.where('project.type = :type', { type });
    }

    return await queryBuilder.getMany();
  }

  async findById(id: string): Promise<Project | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['apiEndpoints', 'tasks']
    });
  }

  async create(projectData: Partial<Project>): Promise<Project> {
    const project = this.repository.create(projectData);
    return await this.repository.save(project);
  }

  async update(id: string, projectData: Partial<Project>): Promise<Project | null> {
    await this.repository.update(id, projectData);
    return await this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return result.affected ? result.affected > 0 : false;
  }

  async updateProgress(id: string, progress: number): Promise<void> {
    await this.repository.update(id, { progress, updatedAt: new Date() });
  }
}