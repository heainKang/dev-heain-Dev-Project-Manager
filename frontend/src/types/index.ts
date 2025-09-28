export interface Project {
  id: string;
  title: string;
  description?: string;
  type: 'company' | 'personal';
  status: 'planning' | 'in_progress' | 'completed' | 'on_hold';
  created_at: string;
  updated_at: string;
  requirements?: string;
  api_design?: string;
  progress: number;
  images?: string | null; // JSON string of image data
  git_settings?: string | null; // JSON string of git configuration data
}

export interface ApiEndpoint {
  id: string;
  project_id: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  description?: string;
  request_body?: string;
  response_body?: string;
  status: 'planned' | 'developing' | 'testing' | 'completed';
  created_at: string;
  isFromAI?: boolean;
}

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  created_at: string;
  completed_at?: string;
}

export interface LLMAnalysis {
  summary: string;
  complexity: 'low' | 'medium' | 'high';
  estimatedTime: string;
  suggestedApis: Array<{
    method: string;
    path: string;
    description: string;
  }>;
  suggestedTasks: Array<{
    title: string;
    priority: 'low' | 'medium' | 'high';
  }>;
  techStack: string[];
  mainFeatures?: string[]; // 주요 기능 리스트
  projectDescription?: string; // AI가 생성한 프로젝트 설명
  detailedRequirements?: string; // AI가 분석한 상세 요구사항
}

export interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date | string;
}

export interface GitSettings {
  companyRepoUrl: string;
  personalRepoUrl: string;
  branchName: string;
  commitTemplate: string;
  autoCommit: boolean;
}