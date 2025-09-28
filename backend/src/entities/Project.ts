import { Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { ApiEndpoint } from './ApiEndpoint';
import { Task } from './Task';

@Entity('projects')
export class Project {
  @PrimaryColumn()
  id: string;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'text' })
  type: 'company' | 'personal';

  @Column({ type: 'text', default: 'planning' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ type: 'text', nullable: true })
  requirements?: string;

  @Column({ name: 'api_design', type: 'text', nullable: true })
  apiDesign?: string;

  @Column({ type: 'integer', default: 0, nullable: true })
  progress: number;

  @Column({ type: 'text', nullable: true })
  images?: string;

  @Column({ name: 'git_settings', type: 'text', nullable: true })
  gitSettings?: string;

  @OneToMany(() => ApiEndpoint, apiEndpoint => apiEndpoint.project)
  apiEndpoints: ApiEndpoint[];

  @OneToMany(() => Task, task => task.project)
  tasks: Task[];
}