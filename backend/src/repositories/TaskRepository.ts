import { Repository, DataSource } from 'typeorm';
import { Task } from '../entities/Task';

export class TaskRepository {
  private repository: Repository<Task>;

  constructor(private dataSource: DataSource) {
    this.repository = this.dataSource.getRepository(Task);
  }

  async findByProjectId(projectId: string): Promise<Task[]> {
    return await this.repository.find({
      where: { projectId },
      relations: ['project'],
      order: { createdAt: 'DESC' }
    });
  }

  async findById(id: string): Promise<Task | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ['project']
    });
  }

  async create(taskData: Partial<Task>): Promise<Task> {
    const task = this.repository.create(taskData);
    return await this.repository.save(task);
  }

  async update(id: string, taskData: Partial<Task>): Promise<Task | null> {
    await this.repository.update(id, taskData);
    return await this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return result.affected ? result.affected > 0 : false;
  }

  async updateStatus(id: string, status: string): Promise<void> {
    const updateData: Partial<Task> = { status };
    
    if (status === 'completed') {
      updateData.completedAt = new Date();
    } else if (status === 'todo' || status === 'in_progress') {
      updateData.completedAt = undefined;
    }

    await this.repository.update(id, updateData);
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