import { DataSource } from 'typeorm';
import path from 'path';
import { Project } from '../entities/Project';
import { ApiEndpoint } from '../entities/ApiEndpoint';
import { Task } from '../entities/Task';

export const AppDataSource = new DataSource({
  type: 'sqlite',
  database: path.join(__dirname, '../../database.sqlite'),
  synchronize: false, // 기존 데이터 보호를 위해 false로 설정
  logging: false,
  entities: [Project, ApiEndpoint, Task],
  migrations: [],
  subscribers: [],
});

export const initializeDatabase = async () => {
  try {
    await AppDataSource.initialize();
    console.log('📁 Database connected successfully');
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    throw error;
  }
};