import axios from 'axios';
import { Project, ApiEndpoint, Task, LLMAnalysis } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Projects API
export const projectsApi = {
  getAll: (type?: 'company' | 'personal') => 
    api.get<Project[]>('/projects', { params: type ? { type } : {} }),
  
  getById: (id: string) => 
    api.get<Project>(`/projects/${id}`),
  
  create: (data: Omit<Project, 'id' | 'created_at' | 'updated_at' | 'status' | 'progress'>) => 
    api.post<Project>('/projects', data),
  
  update: (id: string, data: Partial<Project>) => 
    api.put(`/projects/${id}`, data),
  
  delete: (id: string) => 
    api.delete(`/projects/${id}`),
};

// API Endpoints API
export const endpointsApi = {
  getByProject: (projectId: string) => 
    api.get<ApiEndpoint[]>(`/projects/${projectId}/endpoints`),
  
  create: (projectId: string, data: Omit<ApiEndpoint, 'id' | 'project_id' | 'created_at' | 'status'>) => 
    api.post<ApiEndpoint>(`/projects/${projectId}/endpoints`, data),
  
  update: (id: string, data: Partial<ApiEndpoint>) => 
    api.put<ApiEndpoint>(`/endpoints/${id}`, data),
  
  delete: (id: string) => 
    api.delete(`/endpoints/${id}`),
};

// Tasks API
export const tasksApi = {
  getByProject: (projectId: string) => 
    api.get<Task[]>(`/projects/${projectId}/tasks`),
  
  create: (projectId: string, data: Omit<Task, 'id' | 'project_id' | 'created_at' | 'status'>) => 
    api.post<Task>(`/projects/${projectId}/tasks`, data),
};

// LLM Analysis API
export const llmApi = {
  analyzeRequirements: (data: {
    requirements?: string;
    projectTitle?: string;
    projectDescription?: string;
    images?: Array<{
      id: string;
      name: string;
      base64: string;
      size: number;
    }>;
  }) => 
    api.post<LLMAnalysis>('/analyze-requirements', data),
};

// Chat API
export const chatApi = {
  sendMessage: (message: string, context?: any) => 
    api.post<{ response: string }>('/chat', { message, context }),
};

// Code Generation API
export const codeGenApi = {
  generateCode: (endpoint: any, projectContext?: any) => 
    api.post<{ code: string; language: string; framework: string }>('/generate-code', { 
      endpoint, 
      projectContext 
    }),
  
  applyCode: (projectId: string, endpoint: any, code: string, targetPath?: string) => 
    api.post<{ success: boolean; filePath: string; fileName: string; message: string }>('/apply-code', { 
      projectId, 
      endpoint, 
      code, 
      targetPath 
    }),
  
  getGeneratedFiles: (projectId: string) => 
    api.get<any[]>(`/projects/${projectId}/generated-files`),
};

// API Testing API
export const testApi = {
  testEndpoint: (testData: { method: string; url: string; headers?: any; body?: any; params?: any }) => 
    api.post<any>('/test-endpoint', testData),
  
  saveTestHistory: (projectId: string, endpointId: string, testResult: any) => 
    api.post<{ success: boolean; history: any[] }>(`/projects/${projectId}/test-history`, { 
      endpointId, 
      testResult 
    }),
  
  getTestHistory: (projectId: string, endpointId: string) => 
    api.get<any[]>(`/projects/${projectId}/test-history/${endpointId}`),
  
  exportPostmanCollection: (projectId: string) => 
    api.post<any>(`/projects/${projectId}/export-postman`),
};

// Health check
export const healthApi = {
  check: () => api.get('/health'),
};

export default api;