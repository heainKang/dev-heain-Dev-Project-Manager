import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { 
  FiArrowLeft, FiEdit, FiTrash2, FiPlus, FiCode, 
  FiList, FiBarChart, FiCheck, FiSave, FiX, FiImage,
  FiPlay, FiDownload, FiClock, FiSettings, FiGitBranch,
  FiGithub, FiLink, FiCheckCircle
} from 'react-icons/fi';

import { Project, ApiEndpoint, Task, GitSettings } from '../types';
import { projectsApi, endpointsApi, tasksApi, codeGenApi, testApi, chatApi } from '../services/api';
import ImageUpload from '../components/ImageUpload';
import ChatInterface from '../components/ChatInterface';

const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [project, setProject] = useState<Project | null>(null);
  const [endpoints, setEndpoints] = useState<ApiEndpoint[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'api' | 'tasks' | 'git'>('overview');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // 코드 생성 모달 상태
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<{
    code: string;
    language: string;
    framework: string;
    endpoint?: any;
  } | null>(null);
  const [generatingCode, setGeneratingCode] = useState(false);
  
  // 엔드포인트 추가 모달 상태
  const [addEndpointModalOpen, setAddEndpointModalOpen] = useState(false);
  const [addingEndpoint, setAddingEndpoint] = useState(false);
  const [newEndpoint, setNewEndpoint] = useState({
    method: 'GET' as 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
    path: '',
    description: '',
    request_body: '',
    response_body: ''
  });
  
  // 엔드포인트 편집 모달 상태
  const [editEndpointModalOpen, setEditEndpointModalOpen] = useState(false);
  const [editingEndpoint, setEditingEndpoint] = useState(false);
  const [currentEndpoint, setCurrentEndpoint] = useState<ApiEndpoint | null>(null);
  const [editEndpointData, setEditEndpointData] = useState({
    method: 'GET' as 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
    path: '',
    description: '',
    request_body: '',
    response_body: '',
    status: 'planned' as 'planned' | 'developing' | 'testing' | 'completed'
  });
  
  // API 테스트 모달 상태
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [currentTestEndpoint, setCurrentTestEndpoint] = useState<ApiEndpoint | null>(null);
  const [testing, setTesting] = useState(false);
  const [testData, setTestData] = useState({
    baseUrl: 'http://localhost:3001',
    headers: '{}',
    body: '{}',
    params: '{}'
  });
  const [testResult, setTestResult] = useState<any>(null);
  const [testHistory, setTestHistory] = useState<any[]>([]);
  
  // 편집 폼 데이터
  const [editFormData, setEditFormData] = useState({
    title: '',
    description: '',
    requirements: '',
    status: 'planning' as Project['status']
  });

  const [editImages, setEditImages] = useState<Array<{
    id: string;
    name: string;
    base64: string;
    size: number;
  }>>([]);

  // Git 설정 상태
  const [gitSettings, setGitSettings] = useState<GitSettings>({
    companyRepoUrl: '',
    personalRepoUrl: '',
    branchName: 'main',
    commitTemplate: 'feat: {feature_name}\n\n{description}\n\n- {changes}',
    autoCommit: false
  });
  const [testingConnection, setTestingConnection] = useState(false);

  const fetchProjectData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const [projectRes, endpointsRes, tasksRes] = await Promise.all([
        projectsApi.getById(id),
        endpointsApi.getByProject(id),
        tasksApi.getByProject(id)
      ]);
      
      setProject(projectRes.data);
      setEndpoints(endpointsRes.data);
      setTasks(tasksRes.data);
      
      // AI 분석 결과에서 엔드포인트 추출하고 기존 엔드포인트와 병합
      const projectData = projectRes.data;
      let aiEndpoints: any[] = [];
      
      if (projectData.api_design) {
        try {
          const apiDesign = JSON.parse(projectData.api_design);
          if (apiDesign.suggestedApis && Array.isArray(apiDesign.suggestedApis)) {
            aiEndpoints = apiDesign.suggestedApis.map((api: any, index: number) => ({
              id: `ai-${index}`,
              project_id: id,
              method: api.method,
              path: api.path,
              description: api.description,
              status: 'planned',
              created_at: new Date().toISOString(),
              isFromAI: true
            }));
          }
        } catch (error) {
          console.error('Failed to parse API design:', error);
        }
      }
      
      // AI 엔드포인트와 기존 엔드포인트 병합 (중복 제거)
      const existingPaths = endpointsRes.data.map((ep: any) => `${ep.method}:${ep.path}`);
      const uniqueAiEndpoints = aiEndpoints.filter((aiEp: any) => 
        !existingPaths.includes(`${aiEp.method}:${aiEp.path}`)
      );
      
      setEndpoints([...endpointsRes.data, ...uniqueAiEndpoints]);
      
      // 편집 폼 초기화
      setEditFormData({
        title: projectData.title || '',
        description: projectData.description || '',
        requirements: projectData.requirements || '',
        status: projectData.status || 'planning'
      });
      
      // 이미지 데이터 파싱
      if (projectData.images) {
        try {
          const parsedImages = JSON.parse(projectData.images);
          setEditImages(Array.isArray(parsedImages) ? parsedImages : []);
        } catch (error) {
          console.error('Error parsing images:', error);
          setEditImages([]);
        }
      } else {
        setEditImages([]);
      }
      
      // Git 설정 데이터 파싱
      if (projectData.git_settings) {
        try {
          const parsedGitSettings = JSON.parse(projectData.git_settings);
          setGitSettings({
            companyRepoUrl: parsedGitSettings.companyRepoUrl || '',
            personalRepoUrl: parsedGitSettings.personalRepoUrl || '',
            branchName: parsedGitSettings.branchName || 'main',
            commitTemplate: parsedGitSettings.commitTemplate || 'feat: {feature_name}\n\n{description}\n\n- {changes}',
            autoCommit: parsedGitSettings.autoCommit || false
          });
        } catch (error) {
          console.error('Error parsing git settings:', error);
        }
      }
    } catch (error) {
      toast.error('프로젝트 정보를 불러오는데 실패했습니다.');
      console.error('Error fetching project data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectData();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDeleteProject = async () => {
    if (!project || !window.confirm('정말로 이 프로젝트를 삭제하시겠습니까?')) return;
    
    try {
      await projectsApi.delete(project.id);
      toast.success('프로젝트가 삭제되었습니다.');
      navigate('/');
    } catch (error) {
      toast.error('프로젝트 삭제에 실패했습니다.');
    }
  };

  const handleEditClick = () => {
    setIsEditing(true);
    setActiveTab('overview'); // 편집 시 개요 탭으로 이동
  };

  const handleCancelEdit = () => {
    if (!project) return;
    
    // 원래 데이터로 되돌리기
    setEditFormData({
      title: project.title || '',
      description: project.description || '',
      requirements: project.requirements || '',
      status: project.status || 'planning'
    });
    
    // 이미지도 원래대로 되돌리기
    if (project.images) {
      try {
        const parsedImages = JSON.parse(project.images);
        setEditImages(Array.isArray(parsedImages) ? parsedImages : []);
      } catch (error) {
        setEditImages([]);
      }
    } else {
      setEditImages([]);
    }
    
    setIsEditing(false);
  };

  const handleSaveEdit = async () => {
    if (!project || !editFormData.title.trim()) {
      toast.error('프로젝트 제목을 입력해주세요.');
      return;
    }

    try {
      setSaving(true);
      
      // 이미지 데이터 크기 체크
      const imagesJson = editImages.length > 0 ? JSON.stringify(editImages) : null;
      if (imagesJson && imagesJson.length > 20 * 1024 * 1024) { // 20MB 제한
        toast.error('이미지 데이터가 너무 큽니다. 이미지 개수를 줄이거나 크기를 조정해주세요.');
        return;
      }
      
      const updateData = {
        ...editFormData,
        images: imagesJson
      };
      
      console.log('Updating project with data:', {
        ...updateData,
        images: updateData.images ? `${updateData.images.length} characters` : 'null'
      });
      
      await projectsApi.update(project.id, updateData);
      toast.success('프로젝트가 수정되었습니다.');
      setIsEditing(false);
      
      // 데이터 다시 불러오기
      await fetchProjectData();
    } catch (error) {
      console.error('Update project error:', error);
      
      let errorMessage = '프로젝트 수정에 실패했습니다.';
      if (error && typeof error === 'object') {
        if ('response' in error && error.response && typeof error.response === 'object') {
          const response = error.response as any;
          if (response.status === 413) {
            errorMessage = '이미지 데이터가 너무 큽니다. 이미지 개수를 줄이거나 크기를 조정해주세요.';
          } else if (response.data?.error) {
            errorMessage = `수정 실패: ${response.data.error}`;
          }
        } else if ('message' in error && typeof error.message === 'string') {
          errorMessage = `수정 실패: ${error.message}`;
        }
      }
      
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEndpointStatusChange = async (endpointId: string, newStatus: 'planned' | 'developing' | 'testing' | 'completed') => {
    try {
      console.log('Updating endpoint status:', { endpointId, newStatus });
      
      // 백엔드 업데이트 먼저
      const response = await endpointsApi.update(endpointId, { status: newStatus });
      console.log('Update response:', response);
      
      // 성공 시 프론트엔드 상태 업데이트
      setEndpoints(prev => prev.map(endpoint => 
        endpoint.id === endpointId 
          ? { ...endpoint, status: newStatus }
          : endpoint
      ));
      
      toast.success('상태가 변경되었습니다.');
    } catch (error) {
      console.error('Status update error:', error);
      
      let errorMessage = '알 수 없는 오류';
      
      if (error && typeof error === 'object') {
        // Axios 에러인 경우
        if ('response' in error && error.response && typeof error.response === 'object') {
          const response = error.response as any;
          console.error('Error details:', response.data);
          errorMessage = response.data?.error || response.statusText || '서버 오류';
        } 
        // 일반 Error 객체인 경우
        else if ('message' in error && typeof error.message === 'string') {
          console.error('Error details:', error.message);
          errorMessage = error.message;
        }
      }
      
      toast.error(`상태 변경에 실패했습니다: ${errorMessage}`);
    }
  };

  const handleGenerateCode = async (endpoint: any) => {
    try {
      setGeneratingCode(true);
      
      const projectContext = project ? {
        title: project.title,
        description: project.description,
        requirements: project.requirements,
        type: project.type
      } : null;
      
      const response = await codeGenApi.generateCode(endpoint, projectContext);
      
      setGeneratedCode({
        ...response.data,
        endpoint
      });
      setCodeModalOpen(true);
      
      toast.success('코드가 성공적으로 생성되었습니다!');
    } catch (error) {
      console.error('Code generation error:', error);
      toast.error('코드 생성에 실패했습니다.');
    } finally {
      setGeneratingCode(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planning': return 'bg-yellow-100 text-yellow-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'on_hold': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'planning': return '계획중';
      case 'in_progress': return '진행중';
      case 'completed': return '완료';
      case 'on_hold': return '보류';
      default: return status;
    }
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET': return 'bg-green-500 text-white';
      case 'POST': return 'bg-blue-500 text-white';
      case 'PUT': return 'bg-orange-500 text-white';
      case 'DELETE': return 'bg-red-500 text-white';
      case 'PATCH': return 'bg-purple-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getEndpointStatusColor = (status: string) => {
    switch (status) {
      case 'planned': return 'bg-gray-100 text-gray-800';
      case 'developing': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'testing': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getEndpointStatusText = (status: string) => {
    switch (status) {
      case 'planned': return '대기중';
      case 'developing': return '개발중';
      case 'completed': return '완료';
      case 'testing': return '테스트중';
      default: return status;
    }
  };

  // 태스크 기준 진행률
  const completedTasks = tasks.filter(task => task.status === 'completed').length;
  const taskProgressPercentage = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
  
  // API 엔드포인트 기준 진행률 
  const completedEndpoints = endpoints.filter(ep => ep.status === 'completed').length;
  const apiProgressPercentage = endpoints.length > 0 ? Math.round((completedEndpoints / endpoints.length) * 100) : 0;
  
  // 전체 프로젝트 진행률 (가중 평균: API 70%, 태스크 30%)
  const overallProgress = endpoints.length === 0 && tasks.length === 0 
    ? 0 
    : endpoints.length === 0 
      ? taskProgressPercentage
      : tasks.length === 0
        ? apiProgressPercentage
        : Math.round(apiProgressPercentage * 0.7 + taskProgressPercentage * 0.3);

  const handleCopyCode = () => {
    if (generatedCode?.code) {
      navigator.clipboard.writeText(generatedCode.code);
      toast.success('코드가 클립보드에 복사되었습니다!');
    }
  };

  const handleApplyCode = async () => {
    if (!generatedCode || !project) {
      toast.error('생성된 코드와 프로젝트 정보가 필요합니다.');
      return;
    }

    const targetPath = prompt(
      '코드를 저장할 파일명을 입력하세요 (예: routes/users.js)',
      `routes/${generatedCode.endpoint.method.toLowerCase()}_${generatedCode.endpoint.path.replace(/[^a-zA-Z0-9]/g, '_')}.js`
    );

    if (!targetPath) return;

    try {
      const response = await codeGenApi.applyCode(
        project.id,
        generatedCode.endpoint,
        generatedCode.code,
        targetPath
      );

      toast.success(response.data.message);
      handleCloseCodeModal();
      
    } catch (error) {
      console.error('Apply code error:', error);
      toast.error('코드 적용에 실패했습니다.');
    }
  };

  const handleCloseCodeModal = () => {
    setCodeModalOpen(false);
    setGeneratedCode(null);
  };

  const handleOpenAddEndpointModal = () => {
    setNewEndpoint({
      method: 'GET',
      path: '',
      description: '',
      request_body: '',
      response_body: ''
    });
    setAddEndpointModalOpen(true);
  };

  const handleCloseAddEndpointModal = () => {
    setAddEndpointModalOpen(false);
    setNewEndpoint({
      method: 'GET',
      path: '',
      description: '',
      request_body: '',
      response_body: ''
    });
  };

  const handleNewEndpointChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewEndpoint(prev => ({ ...prev, [name]: value }));
  };

  const handleAddEndpoint = async () => {
    if (!project || !newEndpoint.method || !newEndpoint.path.trim()) {
      toast.error('HTTP 메소드와 경로는 필수입니다.');
      return;
    }

    try {
      setAddingEndpoint(true);
      
      const endpointData = {
        method: newEndpoint.method,
        path: newEndpoint.path.trim(),
        description: newEndpoint.description.trim() || undefined,
        request_body: newEndpoint.request_body.trim() || undefined,
        response_body: newEndpoint.response_body.trim() || undefined
      };

      const response = await endpointsApi.create(project.id, endpointData);
      
      // 새 엔드포인트를 목록에 추가
      setEndpoints(prev => [...prev, response.data]);
      
      toast.success('엔드포인트가 추가되었습니다!');
      handleCloseAddEndpointModal();
      
    } catch (error) {
      console.error('Add endpoint error:', error);
      toast.error('엔드포인트 추가에 실패했습니다.');
    } finally {
      setAddingEndpoint(false);
    }
  };

  const handleOpenEditEndpointModal = (endpoint: ApiEndpoint) => {
    setCurrentEndpoint(endpoint);
    setEditEndpointData({
      method: endpoint.method,
      path: endpoint.path,
      description: endpoint.description || '',
      request_body: endpoint.request_body || '',
      response_body: endpoint.response_body || '',
      status: endpoint.status
    });
    setEditEndpointModalOpen(true);
  };

  const handleCloseEditEndpointModal = () => {
    setEditEndpointModalOpen(false);
    setCurrentEndpoint(null);
    setEditEndpointData({
      method: 'GET',
      path: '',
      description: '',
      request_body: '',
      response_body: '',
      status: 'planned'
    });
  };

  const handleEditEndpointChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditEndpointData(prev => ({ ...prev, [name]: value }));
  };

  const handleUpdateEndpoint = async () => {
    if (!currentEndpoint || !editEndpointData.method || !editEndpointData.path.trim()) {
      toast.error('HTTP 메소드와 경로는 필수입니다.');
      return;
    }

    try {
      setEditingEndpoint(true);
      
      const updateData = {
        method: editEndpointData.method,
        path: editEndpointData.path.trim(),
        description: editEndpointData.description.trim() || undefined,
        request_body: editEndpointData.request_body.trim() || undefined,
        response_body: editEndpointData.response_body.trim() || undefined,
        status: editEndpointData.status
      };

      await endpointsApi.update(currentEndpoint.id, updateData);
      
      // 목록에서 업데이트
      setEndpoints(prev => prev.map(endpoint => 
        endpoint.id === currentEndpoint.id 
          ? { ...endpoint, ...updateData }
          : endpoint
      ));
      
      toast.success('엔드포인트가 수정되었습니다!');
      handleCloseEditEndpointModal();
      
    } catch (error) {
      console.error('Update endpoint error:', error);
      toast.error('엔드포인트 수정에 실패했습니다.');
    } finally {
      setEditingEndpoint(false);
    }
  };

  const handleDeleteEndpoint = async (endpoint: ApiEndpoint) => {
    if (!window.confirm(`${endpoint.method} ${endpoint.path} 엔드포인트를 삭제하시겠습니까?`)) {
      return;
    }

    try {
      await endpointsApi.delete(endpoint.id);
      
      // 목록에서 제거
      setEndpoints(prev => prev.filter(ep => ep.id !== endpoint.id));
      
      toast.success('엔드포인트가 삭제되었습니다!');
      
    } catch (error) {
      console.error('Delete endpoint error:', error);
      toast.error('엔드포인트 삭제에 실패했습니다.');
    }
  };

  const handleOpenTestModal = async (endpoint: ApiEndpoint) => {
    setCurrentTestEndpoint(endpoint);
    setTestData({
      baseUrl: 'http://localhost:3001',
      headers: '{}',
      body: endpoint.request_body || '{}',
      params: '{}'
    });
    setTestResult(null);
    
    // 테스트 히스토리 로드
    if (project) {
      try {
        const response = await testApi.getTestHistory(project.id, endpoint.id);
        setTestHistory(response.data);
      } catch (error) {
        console.error('Load test history error:', error);
        setTestHistory([]);
      }
    }
    
    setTestModalOpen(true);
  };

  const handleCloseTestModal = () => {
    setTestModalOpen(false);
    setCurrentTestEndpoint(null);
    setTestResult(null);
    setTestHistory([]);
    setTestData({
      baseUrl: 'http://localhost:3001',
      headers: '{}',
      body: '{}',
      params: '{}'
    });
  };

  const handleTestDataChange = (field: string, value: string) => {
    setTestData(prev => ({ ...prev, [field]: value }));
  };

  const handleRunTest = async () => {
    if (!currentTestEndpoint) {
      toast.error('테스트할 엔드포인트가 선택되지 않았습니다.');
      return;
    }

    try {
      setTesting(true);
      
      let headers = {};
      let body = null;
      let params = {};
      
      // JSON 파싱
      try {
        headers = JSON.parse(testData.headers);
      } catch (e) {
        toast.error('헤더 JSON 형식이 올바르지 않습니다.');
        return;
      }
      
      if (currentTestEndpoint.method !== 'GET' && testData.body.trim()) {
        try {
          body = JSON.parse(testData.body);
        } catch (e) {
          toast.error('요청 바디 JSON 형식이 올바르지 않습니다.');
          return;
        }
      }
      
      if (currentTestEndpoint.method === 'GET' && testData.params.trim()) {
        try {
          params = JSON.parse(testData.params);
        } catch (e) {
          toast.error('파라미터 JSON 형식이 올바르지 않습니다.');
          return;
        }
      }
      
      const fullUrl = `${testData.baseUrl}${currentTestEndpoint.path}`;
      
      const testRequest = {
        method: currentTestEndpoint.method,
        url: fullUrl,
        headers,
        body,
        params
      };
      
      const response = await testApi.testEndpoint(testRequest);
      setTestResult(response.data);
      
      // 테스트 히스토리 저장
      if (project) {
        try {
          await testApi.saveTestHistory(project.id, currentTestEndpoint.id, response.data);
          // 히스토리 다시 로드
          const historyResponse = await testApi.getTestHistory(project.id, currentTestEndpoint.id);
          setTestHistory(historyResponse.data);
        } catch (error) {
          console.error('Save test history error:', error);
        }
      }
      
      if (response.data.success) {
        toast.success('테스트가 성공적으로 실행되었습니다!');
      } else {
        toast.warn('테스트 실행 완료 (오류 발생)');
      }
      
    } catch (error) {
      console.error('Test execution error:', error);
      toast.error('테스트 실행에 실패했습니다.');
    } finally {
      setTesting(false);
    }
  };

  const handleExportPostman = async () => {
    if (!project) {
      toast.error('프로젝트 정보가 필요합니다.');
      return;
    }

    try {
      const response = await testApi.exportPostmanCollection(project.id);
      
      // JSON 파일로 다운로드
      const blob = new Blob([JSON.stringify(response.data, null, 2)], { 
        type: 'application/json' 
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${project.title}_postman_collection.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success('API 테스트 모음이 다운로드되었습니다!');
      
    } catch (error) {
      console.error('Export Postman error:', error);
      toast.error('API 테스트 모음 내보내기에 실패했습니다.');
    }
  };

  // Git 설정 핸들러
  const handleGitSettingsChange = (field: keyof GitSettings, value: string | boolean) => {
    setGitSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleTestGitConnection = async (repoUrl: string, type: 'company' | 'personal') => {
    if (!repoUrl.trim()) {
      toast.error('Repository URL을 입력해주세요.');
      return;
    }

    try {
      setTestingConnection(true);
      
      // Git URL 유효성 검사
      const gitUrlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
      const githubPattern = /github\.com/;
      const gitlabPattern = /gitlab\.com/;
      
      if (!gitUrlPattern.test(repoUrl)) {
        throw new Error('유효하지 않은 URL 형식입니다.');
      }
      
      if (!githubPattern.test(repoUrl) && !gitlabPattern.test(repoUrl)) {
        toast.warn('GitHub 또는 GitLab URL을 권장합니다.');
      }
      
      // 실제 연결 테스트 (간단한 HEAD 요청)
      const testUrl = repoUrl.replace(/\.git$/, '');
      const response = await fetch(testUrl, { method: 'HEAD', mode: 'no-cors' });
      
      toast.success(`${type === 'company' ? '회사' : '개인'} Repository 연결 테스트 성공!`);
      
    } catch (error) {
      let errorMessage = '연결 테스트에 실패했습니다.';
      
      if (error && typeof error === 'object' && 'message' in error) {
        errorMessage = error.message as string;
      }
      
      toast.error(`${type === 'company' ? '회사' : '개인'} Repository ${errorMessage}`);
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSaveGitSettings = async () => {
    if (!project) return;

    try {
      // Git 설정을 프로젝트에 저장
      await projectsApi.update(project.id, {
        git_settings: JSON.stringify(gitSettings)
      });
      
      toast.success('Git 설정이 저장되었습니다.');
    } catch (error) {
      toast.error('Git 설정 저장에 실패했습니다.');
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full mx-auto mb-4"></div>
        <p className="text-gray-600">프로젝트 정보를 불러오는 중...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 mb-4">프로젝트를 찾을 수 없습니다.</p>
        <button onClick={() => navigate('/')} className="btn-primary">
          대시보드로 돌아가기
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/')}
            className="btn-secondary flex items-center space-x-2"
          >
            <FiArrowLeft />
            <span>대시보드로</span>
          </button>
          
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <h1 className="text-3xl font-bold text-gray-900">{project.title}</h1>
              <span className={`px-3 py-1 text-sm font-medium rounded-full ${getStatusColor(project.status)}`}>
                {getStatusText(project.status)}
              </span>
            </div>
            <p className="text-gray-600">
              {project.type === 'company' ? '회사 프로젝트' : '개인 프로젝트'} • 
              생성일: {new Date(project.created_at).toLocaleDateString('ko-KR')}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          {isEditing ? (
            <>
              <button
                onClick={handleSaveEdit}
                disabled={saving}
                className="btn-primary flex items-center space-x-2"
              >
                {saving ? (
                  <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <FiSave />
                )}
                <span>{saving ? '저장 중...' : '저장'}</span>
              </button>
              
              <button
                onClick={handleCancelEdit}
                disabled={saving}
                className="btn-secondary flex items-center space-x-2"
              >
                <FiX />
                <span>취소</span>
              </button>
            </>
          ) : (
            <>
              <button 
                onClick={handleEditClick}
                className="btn-secondary flex items-center space-x-2"
              >
                <FiEdit />
                <span>편집</span>
              </button>
              
              <button
                onClick={handleDeleteProject}
                className="btn-secondary text-red-600 hover:bg-red-50 flex items-center space-x-2"
              >
                <FiTrash2 />
                <span>삭제</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center space-x-3">
            <FiBarChart className="text-2xl text-primary-600" />
            <div>
              <p className="text-sm text-gray-600">프로젝트 전체 진행률</p>
              <p className="text-2xl font-bold text-gray-900">{overallProgress}%</p>
              <p className="text-xs text-gray-500 mt-1">
                API {apiProgressPercentage}% • 작업 {taskProgressPercentage}%
              </p>
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="flex items-center space-x-3">
            <FiCode className="text-2xl text-blue-600" />
            <div>
              <p className="text-sm text-gray-600">API 엔드포인트</p>
              <p className="text-2xl font-bold text-gray-900">{endpoints.length}</p>
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="flex items-center space-x-3">
            <FiList className="text-2xl text-green-600" />
            <div>
              <p className="text-sm text-gray-600">전체 작업</p>
              <p className="text-2xl font-bold text-gray-900">{tasks.length}</p>
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="flex items-center space-x-3">
            <FiCheck className="text-2xl text-purple-600" />
            <div>
              <p className="text-sm text-gray-600">완료된 작업</p>
              <p className="text-2xl font-bold text-gray-900">{completedTasks}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-6 w-fit">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'overview'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          개요
        </button>
        <button
          onClick={() => setActiveTab('api')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'api'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          API 설계 ({endpoints.length})
        </button>
        <button
          onClick={() => setActiveTab('tasks')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'tasks'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          작업 관리 ({tasks.length})
        </button>
        <button
          onClick={() => setActiveTab('git')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center space-x-2 ${
            activeTab === 'git'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <FiGitBranch className="w-4 h-4" />
          <span>Git 설정</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {activeTab === 'overview' && (
          <>
            <div className="lg:col-span-2">
              {isEditing ? (
                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-900 mb-6">프로젝트 편집</h3>
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        프로젝트 제목 *
                      </label>
                      <input
                        type="text"
                        name="title"
                        value={editFormData.title}
                        onChange={handleEditInputChange}
                        className="input-field"
                        placeholder="프로젝트 제목을 입력하세요"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        프로젝트 상태
                      </label>
                      <select
                        name="status"
                        value={editFormData.status}
                        onChange={handleEditInputChange}
                        className="input-field"
                      >
                        <option value="planning">계획중</option>
                        <option value="in_progress">진행중</option>
                        <option value="completed">완료</option>
                        <option value="on_hold">보류</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        프로젝트 설명
                      </label>
                      <textarea
                        name="description"
                        value={editFormData.description}
                        onChange={handleEditInputChange}
                        rows={4}
                        className="input-field"
                        placeholder="프로젝트에 대한 설명을 입력하세요"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        상세 요구사항
                      </label>
                      <textarea
                        name="requirements"
                        value={editFormData.requirements}
                        onChange={handleEditInputChange}
                        rows={6}
                        className="input-field"
                        placeholder="프로젝트의 구체적인 요구사항을 입력하세요"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <FiImage className="inline mr-2" />
                        참고 이미지
                      </label>
                      <ImageUpload 
                        images={editImages}
                        onImagesChange={setEditImages}
                        maxImages={5}
                        maxSizePerImage={10}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">프로젝트 설명</h3>
                    {project.description ? (
                      <p className="text-gray-700">{project.description}</p>
                    ) : (
                      <p className="text-gray-500 italic">설명이 없습니다.</p>
                    )}
                  </div>
                  
                  {project.requirements && (
                    <div className="card mt-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">요구사항</h3>
                      <div className="prose prose-sm max-w-none">
                        <pre className="whitespace-pre-wrap text-gray-700">{project.requirements}</pre>
                      </div>
                    </div>
                  )}

                  {editImages.length > 0 && (
                    <div className="card mt-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">참고 이미지</h3>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {editImages.map((image) => (
                          <div key={image.id} className="aspect-square rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                            <img
                              src={image.base64}
                              alt={image.name}
                              className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                              onClick={() => window.open(image.base64, '_blank')}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
            
            <div>
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">진행 현황</h3>
                <div className="space-y-4">
                  {/* 전체 프로젝트 진행률 */}
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">프로젝트 전체 진행률</span>
                      <span className="font-bold text-primary-600">{overallProgress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                      <div 
                        className="bg-primary-600 h-3 rounded-full transition-all"
                        style={{ width: `${overallProgress}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-500">
                      API 개발과 작업 완료도를 종합한 진행률
                    </p>
                  </div>
                  
                  {/* API 엔드포인트 진행률 */}
                  <div className="border-t pt-4">
                    <div className="flex justify-between text-sm mb-1">
                      <span>API 엔드포인트</span>
                      <span>{apiProgressPercentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2 mb-1">
                      <div 
                        className="bg-blue-500 h-2 rounded-full transition-all"
                        style={{ width: `${apiProgressPercentage}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-600">
                      {endpoints.length}개 엔드포인트 중 {completedEndpoints}개 완료
                    </p>
                  </div>
                  
                  {/* 작업 진행률 */}
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>기타 작업</span>
                      <span>{taskProgressPercentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2 mb-1">
                      <div 
                        className="bg-green-500 h-2 rounded-full transition-all"
                        style={{ width: `${taskProgressPercentage}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-gray-600">
                      {tasks.length}개 작업 중 {completedTasks}개 완료
                    </p>
                  </div>
                  
                  <div className="border-t pt-4 text-sm text-gray-600">
                    <p className="font-medium mb-2">상태 설명:</p>
                    <ul className="space-y-1 text-xs">
                      <li><span className="text-blue-600">•</span> <strong>API 엔드포인트:</strong> REST API의 각 경로별 개발 완료도</li>
                      <li><span className="text-green-600">•</span> <strong>기타 작업:</strong> 데이터베이스, UI, 배포 등 추가 작업</li>
                      <li><span className="text-primary-600">•</span> <strong>전체 진행률:</strong> API 70% + 작업 30% 가중평균</li>
                    </ul>
                    <p className="mt-2 text-xs text-gray-500">
                      마지막 업데이트: {new Date(project.updated_at).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'api' && (
          <div className="lg:col-span-3">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">API 엔드포인트</h3>
                <p className="text-sm text-gray-600 mt-1">
                  총 {endpoints.length}개 엔드포인트 
                  {endpoints.filter(ep => ep.isFromAI).length > 0 && (
                    <span className="ml-2 text-purple-600">
                      (AI 분석: {endpoints.filter(ep => ep.isFromAI).length}개)
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <button 
                  onClick={handleExportPostman}
                  className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 text-sm transition-colors"
                >
                  <FiDownload className="w-4 h-4" />
                  <span>API 테스트 모음 내보내기</span>
                </button>
                <button 
                  onClick={handleOpenAddEndpointModal}
                  className="btn-primary flex items-center space-x-2"
                >
                  <FiPlus />
                  <span>엔드포인트 추가</span>
                </button>
              </div>
            </div>
            
            {endpoints.length === 0 ? (
              <div className="card text-center py-12">
                <FiCode className="text-4xl text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">아직 API 엔드포인트가 없습니다.</p>
                <div className="space-y-2">
                  <button 
                    onClick={handleOpenAddEndpointModal}
                    className="btn-primary block mx-auto"
                  >
                    첫 번째 엔드포인트 추가하기
                  </button>
                  <p className="text-xs text-gray-500">
                    💡 프로젝트 생성 시 AI 분석을 통해 엔드포인트를 자동 생성할 수 있습니다
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* 상태별 필터 */}
                <div className="flex space-x-2 mb-6 overflow-x-auto">
                  {['all', 'planned', 'developing', 'testing', 'completed'].map((statusFilter) => {
                    const count = statusFilter === 'all' 
                      ? endpoints.length 
                      : endpoints.filter(ep => ep.status === statusFilter).length;
                    
                    return (
                      <button
                        key={statusFilter}
                        className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${
                          statusFilter === 'all' 
                            ? 'bg-gray-200 text-gray-800' 
                            : `${getEndpointStatusColor(statusFilter)} border`
                        }`}
                      >
                        {statusFilter === 'all' ? '전체' : getEndpointStatusText(statusFilter)} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="grid gap-4">
                  {endpoints.map((endpoint) => (
                    <div key={endpoint.id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                      {/* 헤더 */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <span className={`px-3 py-1 text-sm font-bold rounded-lg ${getMethodColor(endpoint.method)}`}>
                            {endpoint.method}
                          </span>
                          <code className="text-lg font-mono text-gray-800 bg-gray-100 px-3 py-1 rounded">
                            {endpoint.path}
                          </code>
                          {endpoint.isFromAI && (
                            <span className="px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded-full">
                              🤖 AI 분석
                            </span>
                          )}
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <select
                            value={endpoint.status}
                            onChange={(e) => handleEndpointStatusChange(endpoint.id, e.target.value as 'planned' | 'developing' | 'testing' | 'completed')}
                            className={`px-3 py-1 text-sm rounded-full border-0 ${getEndpointStatusColor(endpoint.status)}`}
                          >
                            <option value="planned">대기중</option>
                            <option value="developing">개발중</option>
                            <option value="testing">테스트중</option>
                            <option value="completed">완료</option>
                          </select>
                        </div>
                      </div>
                      
                      {/* 설명 */}
                      {endpoint.description && (
                        <p className="text-gray-700 mb-4 leading-relaxed">{endpoint.description}</p>
                      )}
                      
                      {/* 액션 버튼들 */}
                      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                        <div className="flex items-center space-x-3">
                          <button
                            onClick={() => handleOpenTestModal(endpoint)}
                            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 text-sm transition-colors"
                          >
                            <FiPlay className="w-4 h-4" />
                            <span>테스트 실행</span>
                          </button>
                          
                          <button
                            onClick={() => handleGenerateCode(endpoint)}
                            disabled={generatingCode}
                            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg flex items-center space-x-2 text-sm transition-all"
                          >
                            {generatingCode ? (
                              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                            ) : (
                              <FiCode className="w-4 h-4" />
                            )}
                            <span>{generatingCode ? '생성 중...' : '코드 생성'}</span>
                          </button>
                          
                          <button 
                            onClick={() => handleOpenEditEndpointModal(endpoint)}
                            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg flex items-center space-x-2 text-sm transition-colors"
                          >
                            <FiEdit className="w-4 h-4" />
                            <span>편집</span>
                          </button>
                          
                          <button 
                            onClick={() => handleDeleteEndpoint(endpoint)}
                            className="bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2 rounded-lg flex items-center space-x-2 text-sm transition-colors"
                          >
                            <FiTrash2 className="w-4 h-4" />
                            <span>삭제</span>
                          </button>
                        </div>
                        
                        <div className="text-xs text-gray-500">
                          {new Date(endpoint.created_at).toLocaleDateString('ko-KR')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="lg:col-span-3">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">작업 목록</h3>
              <button className="btn-primary flex items-center space-x-2">
                <FiPlus />
                <span>작업 추가</span>
              </button>
            </div>
            
            {tasks.length === 0 ? (
              <div className="card text-center py-8">
                <FiList className="text-4xl text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 mb-4">아직 작업이 없습니다.</p>
                <button className="btn-primary">첫 번째 작업 추가하기</button>
              </div>
            ) : (
              <div className="space-y-4">
                {tasks.map((task) => (
                  <div key={task.id} className="card">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`w-3 h-3 rounded-full ${
                          task.status === 'completed' ? 'bg-green-500' :
                          task.status === 'in_progress' ? 'bg-blue-500' :
                          'bg-gray-300'
                        }`}></div>
                        <div>
                          <h4 className={`font-medium ${
                            task.status === 'completed' ? 'text-gray-500 line-through' : 'text-gray-900'
                          }`}>
                            {task.title}
                          </h4>
                          {task.description && (
                            <p className="text-sm text-gray-600">{task.description}</p>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 text-xs rounded ${
                          task.priority === 'high' ? 'bg-red-100 text-red-800' :
                          task.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {task.priority === 'high' ? '높음' : 
                           task.priority === 'medium' ? '보통' : '낮음'}
                        </span>
                        
                        <span className="text-xs text-gray-500">
                          {new Date(task.created_at).toLocaleDateString('ko-KR')}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'git' && (
          <div className="lg:col-span-3">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Git 설정</h3>
                <p className="text-sm text-gray-600 mt-1">
                  프로젝트의 Git Repository와 자동 커밋 설정을 관리하세요
                </p>
              </div>
              <button 
                onClick={handleSaveGitSettings}
                className="btn-primary flex items-center space-x-2"
              >
                <FiSave className="w-4 h-4" />
                <span>설정 저장</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 회사 Repository 설정 */}
              <div className="card">
                <div className="flex items-center space-x-3 mb-4">
                  <FiGithub className="text-xl text-gray-700" />
                  <h4 className="text-lg font-semibold text-gray-900">회사 Repository</h4>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Repository URL
                    </label>
                    <input
                      type="url"
                      value={gitSettings.companyRepoUrl}
                      onChange={(e) => handleGitSettingsChange('companyRepoUrl', e.target.value)}
                      placeholder="https://github.com/company/project.git"
                      className="input-field"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      회사 프로젝트용 Git Repository URL을 입력하세요
                    </p>
                  </div>
                  
                  <button
                    onClick={() => handleTestGitConnection(gitSettings.companyRepoUrl, 'company')}
                    disabled={testingConnection || !gitSettings.companyRepoUrl.trim()}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg flex items-center justify-center space-x-2 text-sm transition-colors"
                  >
                    {testingConnection ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                        <span>연결 테스트 중...</span>
                      </>
                    ) : (
                      <>
                        <FiLink className="w-4 h-4" />
                        <span>연결 테스트</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 개인 Repository 설정 */}
              <div className="card">
                <div className="flex items-center space-x-3 mb-4">
                  <FiGithub className="text-xl text-gray-700" />
                  <h4 className="text-lg font-semibold text-gray-900">개인 Repository</h4>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Repository URL
                    </label>
                    <input
                      type="url"
                      value={gitSettings.personalRepoUrl}
                      onChange={(e) => handleGitSettingsChange('personalRepoUrl', e.target.value)}
                      placeholder="https://github.com/username/project.git"
                      className="input-field"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      개인 프로젝트용 Git Repository URL을 입력하세요
                    </p>
                  </div>
                  
                  <button
                    onClick={() => handleTestGitConnection(gitSettings.personalRepoUrl, 'personal')}
                    disabled={testingConnection || !gitSettings.personalRepoUrl.trim()}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg flex items-center justify-center space-x-2 text-sm transition-colors"
                  >
                    {testingConnection ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                        <span>연결 테스트 중...</span>
                      </>
                    ) : (
                      <>
                        <FiLink className="w-4 h-4" />
                        <span>연결 테스트</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Branch 및 커밋 설정 */}
              <div className="card lg:col-span-2">
                <div className="flex items-center space-x-3 mb-4">
                  <FiGitBranch className="text-xl text-gray-700" />
                  <h4 className="text-lg font-semibold text-gray-900">Branch 및 커밋 설정</h4>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      기본 Branch 이름
                    </label>
                    <input
                      type="text"
                      value={gitSettings.branchName}
                      onChange={(e) => handleGitSettingsChange('branchName', e.target.value)}
                      placeholder="main"
                      className="input-field"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      기본적으로 사용할 Branch 이름을 설정하세요
                    </p>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      id="autoCommit"
                      checked={gitSettings.autoCommit}
                      onChange={(e) => handleGitSettingsChange('autoCommit', e.target.checked)}
                      className="w-4 h-4 text-primary-600 bg-gray-100 border-gray-300 rounded focus:ring-primary-500"
                    />
                    <label htmlFor="autoCommit" className="text-sm text-gray-700">
                      <span className="font-medium">자동 커밋 활성화</span>
                      <p className="text-xs text-gray-500 mt-1">
                        코드 생성 시 자동으로 커밋을 생성합니다
                      </p>
                    </label>
                  </div>
                </div>

                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    자동 커밋 메시지 템플릿
                  </label>
                  <textarea
                    value={gitSettings.commitTemplate}
                    onChange={(e) => handleGitSettingsChange('commitTemplate', e.target.value)}
                    rows={5}
                    className="input-field font-mono text-sm"
                    placeholder="feat: {feature_name}&#10;&#10;{description}&#10;&#10;- {changes}"
                  />
                  <div className="mt-2 text-xs text-gray-500">
                    <p className="font-medium mb-1">사용 가능한 변수:</p>
                    <ul className="space-y-1 ml-4">
                      <li><code className="bg-gray-100 px-1 rounded">{'{feature_name}'}</code> - 기능 이름</li>
                      <li><code className="bg-gray-100 px-1 rounded">{'{description}'}</code> - 설명</li>
                      <li><code className="bg-gray-100 px-1 rounded">{'{changes}'}</code> - 변경 사항</li>
                      <li><code className="bg-gray-100 px-1 rounded">{'{timestamp}'}</code> - 현재 시각</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Git 설정 미리보기 */}
            <div className="card mt-6 bg-gray-50">
              <h4 className="text-md font-semibold text-gray-900 mb-3 flex items-center space-x-2">
                <FiSettings className="w-4 h-4" />
                <span>설정 미리보기</span>
              </h4>
              
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">회사 Repository:</span>
                  <span className="text-gray-900 font-mono text-xs">
                    {gitSettings.companyRepoUrl || '설정되지 않음'}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">개인 Repository:</span>
                  <span className="text-gray-900 font-mono text-xs">
                    {gitSettings.personalRepoUrl || '설정되지 않음'}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">기본 Branch:</span>
                  <span className="text-gray-900 font-mono">
                    {gitSettings.branchName}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">자동 커밋:</span>
                  <span className={`font-medium ${gitSettings.autoCommit ? 'text-green-600' : 'text-red-600'}`}>
                    {gitSettings.autoCommit ? '활성화' : '비활성화'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 코드 생성 모달 */}
      {codeModalOpen && generatedCode && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[80vh] flex flex-col">
            {/* 모달 헤더 */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-xl font-bold text-gray-900">생성된 코드</h3>
                <p className="text-sm text-gray-600 mt-1">
                  {generatedCode.endpoint.method} {generatedCode.endpoint.path} - {generatedCode.framework}
                </p>
              </div>
              <button
                onClick={handleCloseCodeModal}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <FiX className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* 모달 바디 */}
            <div className="flex-1 overflow-hidden flex flex-col p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <span className={`px-3 py-1 text-sm font-bold rounded-lg ${getMethodColor(generatedCode.endpoint.method)}`}>
                    {generatedCode.endpoint.method}
                  </span>
                  <code className="text-sm font-mono text-gray-800 bg-gray-100 px-3 py-1 rounded">
                    {generatedCode.endpoint.path}
                  </code>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleApplyCode}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 text-sm transition-colors"
                  >
                    <FiSave className="w-4 h-4" />
                    <span>프로젝트에 적용</span>
                  </button>
                  <button
                    onClick={handleCopyCode}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 text-sm transition-colors"
                  >
                    <FiCode className="w-4 h-4" />
                    <span>복사</span>
                  </button>
                </div>
              </div>

              {/* 코드 영역 */}
              <div className="flex-1 overflow-auto bg-gray-900 rounded-lg p-4">
                <pre className="text-green-400 font-mono text-sm leading-relaxed whitespace-pre-wrap">
                  <code>{generatedCode.code}</code>
                </pre>
              </div>
            </div>

            {/* 모달 푸터 */}
            <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
              <div className="text-sm text-gray-600">
                💡 이 코드는 기본 템플릿입니다. 프로젝트 요구사항에 맞게 수정해서 사용하세요.
              </div>
              <button
                onClick={handleCloseCodeModal}
                className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg transition-colors"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 엔드포인트 추가 모달 */}
      {addEndpointModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] flex flex-col">
            {/* 모달 헤더 */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-xl font-bold text-gray-900">새 엔드포인트 추가</h3>
                <p className="text-sm text-gray-600 mt-1">
                  API 엔드포인트 정보를 입력해주세요
                </p>
              </div>
              <button
                onClick={handleCloseAddEndpointModal}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <FiX className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* 모달 바디 */}
            <div className="flex-1 flex overflow-hidden">
              {/* 왼쪽: 엔드포인트 폼 */}
              <div className="w-1/2 overflow-y-auto p-6 space-y-6 border-r border-gray-200">
                <div className="grid grid-cols-1 gap-4">
                  {/* HTTP 메소드 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      HTTP 메소드 *
                    </label>
                    <select
                      name="method"
                      value={newEndpoint.method}
                      onChange={handleNewEndpointChange}
                      className="input-field"
                      required
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="DELETE">DELETE</option>
                      <option value="PATCH">PATCH</option>
                    </select>
                  </div>

                  {/* 경로 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      API 경로 *
                    </label>
                    <input
                      type="text"
                      name="path"
                      value={newEndpoint.path}
                      onChange={handleNewEndpointChange}
                      placeholder="/api/users"
                      className="input-field"
                      required
                    />
                  </div>
                </div>

                {/* 설명 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    설명
                  </label>
                  <input
                    type="text"
                    name="description"
                    value={newEndpoint.description}
                    onChange={handleNewEndpointChange}
                    placeholder="이 엔드포인트의 기능을 설명해주세요"
                    className="input-field"
                  />
                </div>

                {/* 요청 바디 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    요청 바디 (선택사항)
                  </label>
                  <textarea
                    name="request_body"
                    value={newEndpoint.request_body}
                    onChange={handleNewEndpointChange}
                    rows={4}
                    placeholder='{"name": "string", "email": "string"}'
                    className="input-field font-mono text-sm"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    JSON 형태로 입력하세요 (POST, PUT, PATCH에서 주로 사용)
                  </p>
                </div>

                {/* 응답 바디 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    응답 바디 (선택사항)
                  </label>
                  <textarea
                    name="response_body"
                    value={newEndpoint.response_body}
                    onChange={handleNewEndpointChange}
                    rows={4}
                    placeholder='{"id": "string", "name": "string", "created_at": "string"}'
                    className="input-field font-mono text-sm"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    예상되는 응답 형태를 JSON으로 입력하세요
                  </p>
                </div>
              </div>

              {/* 오른쪽: AI 어시스턴트 */}
              <div className="w-1/2 p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">AI 어시스턴트</h4>
                <ChatInterface 
                  onSendMessage={async (message: string) => {
                    try {
                      const projectContext = {
                        projectId: project?.id,
                        projectTitle: project?.title,
                        projectDescription: project?.description,
                        projectType: project?.type,
                        existingEndpoints: endpoints,
                        currentEndpoint: newEndpoint
                      };
                      
                      const response = await chatApi.sendMessage(message, projectContext);
                      return response.data.response;
                    } catch (error) {
                      console.error('Chat error:', error);
                      throw new Error('AI 어시스턴트와의 연결에 문제가 발생했습니다. 다시 시도해주세요.');
                    }
                  }}
                  initialMessages={[
                    {
                      id: 'welcome',
                      type: 'assistant',
                      content: `안녕하세요! "${project?.title}" 프로젝트의 새 API 엔드포인트 추가를 도와드리겠습니다. 
                      
어떤 기능의 API를 만들고 싶으신가요? 예를 들어:
• "사용자 목록을 조회하는 API를 만들고 싶어"
• "상품 정보를 등록하는 엔드포인트가 필요해"
• "파일 업로드 API를 추가하려고 해"

구체적으로 말씀해 주시면, 적절한 HTTP 메소드, 경로, 요청/응답 형태를 제안해드릴게요!`,
                      timestamp: new Date()
                    }
                  ]}
                />
              </div>
            </div>

            {/* 모달 푸터 */}
            <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                onClick={handleCloseAddEndpointModal}
                disabled={addingEndpoint}
                className="btn-secondary"
              >
                취소
              </button>
              <button
                onClick={handleAddEndpoint}
                disabled={addingEndpoint || !newEndpoint.method || !newEndpoint.path.trim()}
                className="btn-primary flex items-center space-x-2"
              >
                {addingEndpoint ? (
                  <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <FiPlus className="w-4 h-4" />
                )}
                <span>{addingEndpoint ? '추가 중...' : '엔드포인트 추가'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 엔드포인트 편집 모달 */}
      {editEndpointModalOpen && currentEndpoint && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] flex flex-col">
            {/* 모달 헤더 */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-xl font-bold text-gray-900">엔드포인트 편집</h3>
                <p className="text-sm text-gray-600 mt-1">
                  {currentEndpoint.method} {currentEndpoint.path} 수정
                </p>
              </div>
              <button
                onClick={handleCloseEditEndpointModal}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <FiX className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* 모달 바디 */}
            <div className="flex-1 flex overflow-hidden">
              {/* 왼쪽: 엔드포인트 편집 폼 */}
              <div className="w-1/2 overflow-y-auto p-6 space-y-6 border-r border-gray-200">
              <div className="grid grid-cols-1 gap-4">
                {/* HTTP 메소드 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    HTTP 메소드 *
                  </label>
                  <select
                    name="method"
                    value={editEndpointData.method}
                    onChange={handleEditEndpointChange}
                    className="input-field"
                    required
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                    <option value="PATCH">PATCH</option>
                  </select>
                </div>

                {/* 경로 */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    API 경로 *
                  </label>
                  <input
                    type="text"
                    name="path"
                    value={editEndpointData.path}
                    onChange={handleEditEndpointChange}
                    placeholder="/api/users"
                    className="input-field"
                    required
                  />
                </div>
              </div>

              {/* 상태 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  개발 상태
                </label>
                <select
                  name="status"
                  value={editEndpointData.status}
                  onChange={handleEditEndpointChange}
                  className="input-field"
                >
                  <option value="planned">대기중</option>
                  <option value="developing">개발중</option>
                  <option value="testing">테스트중</option>
                  <option value="completed">완료</option>
                </select>
              </div>

              {/* 설명 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  설명
                </label>
                <input
                  type="text"
                  name="description"
                  value={editEndpointData.description}
                  onChange={handleEditEndpointChange}
                  placeholder="이 엔드포인트의 기능을 설명해주세요"
                  className="input-field"
                />
              </div>

              {/* 요청 바디 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  요청 바디 (선택사항)
                </label>
                <textarea
                  name="request_body"
                  value={editEndpointData.request_body}
                  onChange={handleEditEndpointChange}
                  rows={3}
                  placeholder='{"name": "string", "email": "string"}'
                  className="input-field font-mono text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  JSON 형태로 입력하세요 (POST, PUT, PATCH에서 주로 사용)
                </p>
              </div>

              {/* 응답 바디 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  응답 바디 (선택사항)
                </label>
                <textarea
                  name="response_body"
                  value={editEndpointData.response_body}
                  onChange={handleEditEndpointChange}
                  rows={3}
                  placeholder='{"id": "string", "name": "string", "created_at": "string"}'
                  className="input-field font-mono text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  예상되는 응답 형태를 JSON으로 입력하세요
                </p>
              </div>
              </div>

              {/* 오른쪽: AI 어시스턴트 */}
              <div className="w-1/2 p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">AI 어시스턴트</h4>
                <ChatInterface 
                  onSendMessage={async (message: string) => {
                    try {
                      const projectContext = {
                        projectId: project?.id,
                        projectTitle: project?.title,
                        projectDescription: project?.description,
                        projectType: project?.type,
                        existingEndpoints: endpoints,
                        currentEndpoint: {
                          ...currentEndpoint,
                          ...editEndpointData
                        },
                        editingMode: true
                      };
                      
                      const response = await chatApi.sendMessage(message, projectContext);
                      return response.data.response;
                    } catch (error) {
                      console.error('Chat error:', error);
                      throw new Error('AI 어시스턴트와의 연결에 문제가 발생했습니다. 다시 시도해주세요.');
                    }
                  }}
                  initialMessages={[
                    {
                      id: 'edit-welcome',
                      type: 'assistant',
                      content: `"${project?.title}" 프로젝트의 **${currentEndpoint?.method} ${currentEndpoint?.path}** 엔드포인트를 편집하고 있습니다.

어떤 부분을 개선하고 싶으신가요? 예를 들어:
• "이 엔드포인트의 응답 구조를 개선해줘"
• "보안을 강화하려면 어떻게 해야 해?"
• "에러 처리를 추가하고 싶어"
• "더 나은 설명으로 바꿔줘"

현재 설정을 분석해서 더 나은 API 설계를 제안해드릴게요!`,
                      timestamp: new Date()
                    }
                  ]}
                />
              </div>
            </div>

            {/* 모달 푸터 */}
            <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 bg-gray-50">
              <button
                onClick={handleCloseEditEndpointModal}
                disabled={editingEndpoint}
                className="btn-secondary"
              >
                취소
              </button>
              <button
                onClick={handleUpdateEndpoint}
                disabled={editingEndpoint || !editEndpointData.method || !editEndpointData.path.trim()}
                className="btn-primary flex items-center space-x-2"
              >
                {editingEndpoint ? (
                  <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <FiEdit className="w-4 h-4" />
                )}
                <span>{editingEndpoint ? '수정 중...' : '엔드포인트 수정'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* API 테스트 모달 */}
      {testModalOpen && currentTestEndpoint && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col">
            {/* 모달 헤더 */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-xl font-bold text-gray-900">API 테스트</h3>
                <div className="flex items-center space-x-2 mt-2">
                  <span className={`px-2 py-1 text-xs font-medium rounded ${
                    currentTestEndpoint.method === 'GET' ? 'bg-blue-100 text-blue-800' :
                    currentTestEndpoint.method === 'POST' ? 'bg-green-100 text-green-800' :
                    currentTestEndpoint.method === 'PUT' ? 'bg-yellow-100 text-yellow-800' :
                    currentTestEndpoint.method === 'DELETE' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {currentTestEndpoint.method}
                  </span>
                  <code className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                    {currentTestEndpoint.path}
                  </code>
                </div>
              </div>
              <button
                onClick={() => setTestModalOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <FiX className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* 모달 내용 */}
            <div className="flex-1 flex overflow-hidden">
              {/* 왼쪽: 테스트 설정 */}
              <div className="w-1/2 p-6 border-r border-gray-200 overflow-y-auto">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">테스트 설정</h4>
                
                {/* 기본 URL */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    기본 URL
                  </label>
                  <input
                    type="text"
                    value={testData.baseUrl}
                    onChange={(e) => setTestData(prev => ({ ...prev, baseUrl: e.target.value }))}
                    className="input-field font-mono text-sm"
                    placeholder="http://localhost:3001"
                  />
                </div>

                {/* 헤더 */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    헤더 (JSON)
                  </label>
                  <textarea
                    value={testData.headers}
                    onChange={(e) => setTestData(prev => ({ ...prev, headers: e.target.value }))}
                    rows={4}
                    className="input-field font-mono text-sm"
                    placeholder='{"Content-Type": "application/json", "Authorization": "Bearer token"}'
                  />
                </div>

                {/* 요청 바디 (POST, PUT, PATCH인 경우) */}
                {['POST', 'PUT', 'PATCH'].includes(currentTestEndpoint.method) && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      요청 바디 (JSON)
                    </label>
                    <textarea
                      value={testData.body}
                      onChange={(e) => setTestData(prev => ({ ...prev, body: e.target.value }))}
                      rows={6}
                      className="input-field font-mono text-sm"
                      placeholder={currentTestEndpoint.request_body || '{"key": "value"}'}
                    />
                  </div>
                )}

                {/* URL 파라미터 (GET인 경우) */}
                {currentTestEndpoint.method === 'GET' && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      URL 파라미터 (JSON)
                    </label>
                    <textarea
                      value={testData.params}
                      onChange={(e) => setTestData(prev => ({ ...prev, params: e.target.value }))}
                      rows={3}
                      className="input-field font-mono text-sm"
                      placeholder='{"limit": 10, "offset": 0}'
                    />
                  </div>
                )}

                {/* 테스트 실행 버튼 */}
                <button
                  onClick={handleRunTest}
                  disabled={testing}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg flex items-center justify-center space-x-2 text-sm font-medium transition-colors"
                >
                  {testing ? (
                    <>
                      <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                      <span>테스트 실행 중...</span>
                    </>
                  ) : (
                    <>
                      <FiPlay className="w-4 h-4" />
                      <span>테스트 실행</span>
                    </>
                  )}
                </button>
              </div>

              {/* 오른쪽: 결과 표시 */}
              <div className="w-1/2 p-6 overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-semibold text-gray-900">테스트 결과</h4>
                  {testResult && (
                    <span className={`px-2 py-1 text-xs font-medium rounded ${
                      testResult.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {testResult.success ? 'SUCCESS' : 'FAILED'}
                    </span>
                  )}
                </div>

                {testResult ? (
                  <div className="space-y-4">
                    {/* 응답 상태 */}
                    {testResult.response && (
                      <div>
                        <h5 className="text-sm font-semibold text-gray-700 mb-2">응답 상태</h5>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-600">상태 코드:</span>
                            <span className={`font-medium ${
                              testResult.response.status >= 200 && testResult.response.status < 300 
                                ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {testResult.response.status} {testResult.response.statusText}
                            </span>
                          </div>
                          {testResult.responseTime && (
                            <div className="flex items-center justify-between text-sm mt-1">
                              <span className="text-gray-600">응답 시간:</span>
                              <span className="font-medium text-blue-600">{testResult.responseTime}ms</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 응답 헤더 */}
                    {testResult.response?.headers && (
                      <div>
                        <h5 className="text-sm font-semibold text-gray-700 mb-2">응답 헤더</h5>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <pre className="text-xs text-gray-600 whitespace-pre-wrap font-mono">
                            {JSON.stringify(testResult.response.headers, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}

                    {/* 응답 바디 */}
                    {testResult.response?.data && (
                      <div>
                        <h5 className="text-sm font-semibold text-gray-700 mb-2">응답 바디</h5>
                        <div className="bg-gray-900 rounded-lg p-4">
                          <pre className="text-green-400 text-xs whitespace-pre-wrap font-mono">
                            {typeof testResult.response.data === 'string' 
                              ? testResult.response.data 
                              : JSON.stringify(testResult.response.data, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}

                    {/* 에러 정보 */}
                    {testResult.error && (
                      <div>
                        <h5 className="text-sm font-semibold text-gray-700 mb-2">오류 정보</h5>
                        <div className="bg-red-50 rounded-lg p-3">
                          <pre className="text-red-600 text-xs whitespace-pre-wrap font-mono">
                            {JSON.stringify(testResult.error, null, 2)}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FiClock className="text-4xl text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">테스트를 실행하면 결과가 여기에 표시됩니다</p>
                  </div>
                )}

                {/* 테스트 히스토리 */}
                {testHistory.length > 0 && (
                  <div className="mt-8">
                    <h5 className="text-sm font-semibold text-gray-700 mb-3">최근 테스트 히스토리</h5>
                    <div className="space-y-2">
                      {testHistory.slice(0, 5).map((history, index) => {
                        const result = history?.result || history; // 데이터 구조 유연성 확보
                        const isSuccess = result?.success === true;
                        
                        return (
                          <div
                            key={index}
                            className="bg-gray-50 rounded-lg p-3 cursor-pointer hover:bg-gray-100 transition-colors"
                            onClick={() => setTestResult(result)}
                          >
                            <div className="flex items-center justify-between text-sm">
                              <span className={`px-2 py-1 text-xs font-medium rounded ${
                                isSuccess ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                              }`}>
                                {isSuccess ? 'SUCCESS' : 'FAILED'}
                              </span>
                              <span className="text-gray-500">
                                {history.timestamp ? new Date(history.timestamp).toLocaleTimeString('ko-KR') : '시간 정보 없음'}
                              </span>
                            </div>
                            {result?.response && (
                              <div className="text-xs text-gray-600 mt-1">
                                {result.response.status} • {result.responseTime || '?'}ms
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetail;