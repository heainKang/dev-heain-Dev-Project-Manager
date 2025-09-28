import { Repository, DataSource } from 'typeorm';
import { ApiEndpoint } from '../entities/ApiEndpoint';

export class ApiEndpointRepository {
  private repository: Repository<ApiEndpoint>;

  constructor(private dataSource: DataSource) {
    this.repository = this.dataSource.getRepository(ApiEndpoint);
  }

  async findByProjectId(projectId: string): Promise<ApiEndpoint[]> {
    return await this.repository.find({
      where: { projectId },
      relations: ['project']
    });
  }

  async findById(id: string): Promise<ApiEndpoint | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['project']
    });
  }

  async create(endpointData: Partial<ApiEndpoint>): Promise<ApiEndpoint> {
    const endpoint = this.repository.create(endpointData);
    return await this.repository.save(endpoint);
  }

  async update(id: string, endpointData: Partial<ApiEndpoint>): Promise<ApiEndpoint | null> {
    await this.repository.update(id, endpointData);
    return await this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return result.affected ? result.affected > 0 : false;
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.repository.update(id, { status });
  }

  async countByStatus(projectId: string, status: string): Promise<number> {
    return await this.repository.count({
      where: { projectId, status }
    });
  }

  async countByProjectId(projectId: string): Promise<number> {
    return await this.repository.count({
      where: { projectId }
    });
  }
}