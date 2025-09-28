import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Project } from './Project';

@Entity('api_endpoints')
export class ApiEndpoint {
  @PrimaryColumn()
  id: string;

  @Column({ name: 'project_id', type: 'text' })
  projectId: string;

  @Column({ type: 'text' })
  method: string;

  @Column({ type: 'text' })
  path: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ name: 'request_body', type: 'text', nullable: true })
  requestBody?: string;

  @Column({ name: 'response_body', type: 'text', nullable: true })
  responseBody?: string;

  @Column({ type: 'text', default: 'planned' })
  status: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Project, project => project.apiEndpoints)
  @JoinColumn({ name: 'project_id' })
  project: Project;
}