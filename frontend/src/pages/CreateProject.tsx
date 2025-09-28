import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiSave, FiLoader, FiZap, FiArrowLeft, FiImage } from 'react-icons/fi';

import { projectsApi, llmApi, chatApi } from '../services/api';
import { LLMAnalysis } from '../types';
import ImageUpload from '../components/ImageUpload';
import ChatInterface from '../components/ChatInterface';

const CreateProject: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<LLMAnalysis | null>(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'personal' as 'company' | 'personal',
    requirements: '',
  });

  const [images, setImages] = useState<Array<{
    id: string;
    name: string;
    base64: string;
    size: number;
  }>>([]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAnalyzeRequirements = async () => {
    if (!formData.requirements.trim() && !formData.description.trim() && images.length === 0) {
      toast.error('프로젝트 설명, 요구사항 또는 이미지 중 하나 이상을 입력해주세요.');
      return;
    }

    try {
      setAnalyzing(true);
      const analysisData = {
        requirements: formData.requirements,
        projectTitle: formData.title,
        projectDescription: formData.description,
        images: images.length > 0 ? images : undefined
      };
      
      const response = await llmApi.analyzeRequirements(analysisData);
      setAnalysis(response.data);
      toast.success('요구사항 분석이 완료되었습니다!');
    } catch (error) {
      toast.error('요구사항 분석에 실패했습니다.');
      console.error('Analysis error:', error);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplyAnalysis = () => {
    if (!analysis) {
      toast.error('분석 결과가 없습니다.');
      return;
    }
    
    const confirmed = window.confirm('AI 분석 결과로 프로젝트 정보를 자동 채우시겠습니까? 기존에 입력한 내용이 변경될 수 있습니다.');
    if (!confirmed) return;

    console.log('Applying analysis:', analysis); // 디버깅용

    // AI 분석 결과로 폼 데이터 업데이트
    setFormData(prev => {
      const newFormData = {
        ...prev,
        description: analysis.projectDescription || analysis.summary || prev.description,
        requirements: analysis.detailedRequirements || prev.requirements
      };
      console.log('Updated form data:', newFormData); // 디버깅용
      return newFormData;
    });

    toast.success('AI 분석 결과가 적용되었습니다!');
  };

  const handleChatMessage = async (message: string): Promise<string> => {
    try {
      const context = {
        projectTitle: formData.title,
        projectDescription: formData.description,
        requirements: formData.requirements,
        projectType: formData.type,
        analysis: analysis,
        imageCount: images.length
      };

      console.log('Sending message:', message, 'with context:', context); // 디버깅용
      const response = await chatApi.sendMessage(message, context);
      console.log('Received response:', response); // 디버깅용
      return response.data.response;
    } catch (error) {
      console.error('Chat error:', error);
      // 더 구체적인 오류 메시지 제공
      if (error instanceof Error) {
        throw new Error(`채팅 오류: ${error.message}`);
      } else {
        throw new Error('메시지 전송에 실패했습니다. 네트워크 연결을 확인해주세요.');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast.error('프로젝트 제목을 입력해주세요.');
      return;
    }

    try {
      setLoading(true);
      const projectData = {
        ...formData,
        images: images.length > 0 ? JSON.stringify(images) : undefined
      };
      const response = await projectsApi.create(projectData);
      toast.success('프로젝트가 생성되었습니다!');
      navigate(`/project/${response.data.id}`);
    } catch (error) {
      toast.error('프로젝트 생성에 실패했습니다.');
      console.error('Create project error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center space-x-4 mb-8">
        <button
          onClick={() => navigate('/')}
          className="btn-secondary flex items-center space-x-2"
        >
          <FiArrowLeft />
          <span>대시보드로</span>
        </button>
        
        <div>
          <h1 className="text-3xl font-bold text-gray-900">새 프로젝트 만들기</h1>
          <p className="text-gray-600 mt-1">프로젝트 정보를 입력하고 AI 분석을 받아보세요</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Project Form */}
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                프로젝트 제목 *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                className="input-field"
                placeholder="프로젝트 제목을 입력하세요"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                프로젝트 타입 *
              </label>
              <select
                name="type"
                value={formData.type}
                onChange={handleInputChange}
                className="input-field"
                required
              >
                <option value="personal">개인 프로젝트</option>
                <option value="company">회사 프로젝트</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                프로젝트 설명
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows={3}
                className="input-field"
                placeholder="프로젝트에 대한 간단한 설명을 입력하세요"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                상세 요구사항
              </label>
              <textarea
                name="requirements"
                value={formData.requirements}
                onChange={handleInputChange}
                rows={6}
                className="input-field"
                placeholder="프로젝트의 구체적인 요구사항을 입력하세요. AI가 이를 분석하여 API 설계와 작업 계획을 제안해드립니다."
              />
              
              <div className="mt-3">
                <button
                  type="button"
                  onClick={handleAnalyzeRequirements}
                  disabled={analyzing || (!formData.requirements.trim() && !formData.description.trim() && images.length === 0)}
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                >
                  {analyzing ? (
                    <>
                      <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                      <span>분석 중...</span>
                    </>
                  ) : (
                    <>
                      <FiZap className="w-4 h-4" />
                      <span>🤖 AI 요구사항 분석</span>
                    </>
                  )}
                </button>
                <p className="text-xs text-gray-500 mt-2">
                  설명, 요구사항, 이미지 중 하나 이상 입력 후 분석 가능
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FiImage className="inline mr-2" />
                참고 이미지 (선택사항)
              </label>
              <p className="text-sm text-gray-600 mb-3">
                와이어프레임, 디자인 시안, 참고 자료 등을 업로드하여 프로젝트 요구사항을 더 명확하게 전달할 수 있습니다.
              </p>
              <ImageUpload 
                images={images}
                onImagesChange={setImages}
                maxImages={5}
                maxSizePerImage={10}
              />
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex items-center space-x-2"
              >
                {loading ? (
                  <FiLoader className="animate-spin" />
                ) : (
                  <FiSave />
                )}
                <span>{loading ? '생성 중...' : '프로젝트 생성'}</span>
              </button>
              
              <button
                type="button"
                onClick={() => navigate('/')}
                className="btn-secondary"
              >
                취소
              </button>
            </div>
          </form>
        </div>

        {/* AI Analysis Results */}
        <div className="card lg:col-span-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">AI 분석 결과</h3>
          
          {!analysis ? (
            <div className="text-center py-8 text-gray-500">
              <FiZap className="text-4xl mx-auto mb-3 text-gray-300" />
              <p>요구사항을 입력하고 AI 분석을 실행해보세요.</p>
              <p className="text-sm mt-1">프로젝트 구조와 API 설계를 자동으로 제안해드립니다.</p>
              {images.length > 0 && (
                <div className="mt-4 p-3 bg-blue-50 rounded-lg text-sm text-blue-700">
                  <FiImage className="inline mr-1" />
                  {images.length}개의 이미지가 업로드되었습니다. AI 분석 시 함께 고려됩니다.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-emerald-500 to-blue-500 text-white p-4 rounded-lg mb-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                      <FiZap className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">🤖 AI 분석 완료!</h4>
                      <p className="text-sm opacity-90">프로젝트 요구사항이 성공적으로 분석되었습니다</p>
                    </div>
                  </div>
                  <button
                    onClick={handleApplyAnalysis}
                    className="bg-white text-emerald-600 hover:text-emerald-700 font-medium px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors shadow-md hover:shadow-lg"
                  >
                    <FiZap className="w-4 h-4" />
                    <span>폼에 자동 적용</span>
                  </button>
                </div>
              </div>
              
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg mb-4">
                <p className="text-sm text-yellow-800">
                  ⚡ <strong>자동 적용 기능:</strong> 위 버튼을 클릭하면 AI가 분석한 내용으로 프로젝트 설명과 요구사항이 자동으로 채워집니다.
                </p>
              </div>

              {/* 핵심 분석 결과 - 4개 카드 */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg border border-blue-200">
                  <h4 className="font-medium text-blue-900 mb-2 flex items-center">
                    📋 프로젝트 요약
                  </h4>
                  <p className="text-blue-800 text-sm leading-relaxed">{analysis.summary}</p>
                </div>
                
                <div className="p-4 bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg border border-purple-200">
                  <h4 className="font-medium text-purple-900 mb-2 flex items-center">
                    ⏱️ 예상 개발 기간
                  </h4>
                  <p className="text-purple-800 text-lg font-bold">{analysis.estimatedTime}</p>
                  <span className={`inline-block mt-1 px-2 py-1 rounded-full text-xs font-medium ${
                    analysis.complexity === 'high' ? 'bg-red-100 text-red-800' :
                    analysis.complexity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    복잡도: {analysis.complexity === 'high' ? '높음' : 
                             analysis.complexity === 'medium' ? '보통' : '낮음'}
                  </span>
                </div>
              </div>

              {analysis.mainFeatures && analysis.mainFeatures.length > 0 && (
                <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200 mb-6">
                  <h4 className="font-medium text-green-900 mb-3 flex items-center">
                    🚀 주요 기능 리스트
                    <span className="ml-2 text-xs bg-green-200 text-green-800 px-2 py-1 rounded-full">
                      {analysis.mainFeatures.length}개 기능
                    </span>
                  </h4>
                  <div className="grid grid-cols-1 gap-2">
                    {analysis.mainFeatures.map((feature, index) => (
                      <div key={index} className="flex items-center space-x-3 text-sm p-3 bg-white rounded-lg shadow-sm border border-green-100">
                        <div className="flex-shrink-0 w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                          {index + 1}
                        </div>
                        <span className="text-green-800 font-medium">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-medium text-gray-900 mb-3">🛠️ 추천 기술 스택</h4>
                <div className="flex flex-wrap gap-2">
                  {analysis.techStack.map((tech, index) => (
                    <span key={index} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-gradient-to-r from-indigo-50 to-blue-50 rounded-lg border border-indigo-200 mb-6">
                <h4 className="font-medium text-indigo-900 mb-3 flex items-center">
                  🔌 필요한 API 엔드포인트 목록
                  <span className="ml-2 text-xs bg-indigo-200 text-indigo-800 px-2 py-1 rounded-full">
                    {analysis.suggestedApis.length}개 API
                  </span>
                </h4>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {analysis.suggestedApis.map((api, index) => (
                    <div key={index} className="bg-white rounded-lg p-3 shadow-sm border border-indigo-100">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          api.method === 'GET' ? 'bg-green-500 text-white' :
                          api.method === 'POST' ? 'bg-blue-500 text-white' :
                          api.method === 'PUT' ? 'bg-yellow-500 text-white' :
                          api.method === 'DELETE' ? 'bg-red-500 text-white' :
                          'bg-gray-500 text-white'
                        }`}>
                          {api.method}
                        </span>
                        <code className="text-indigo-800 font-mono font-bold text-sm">{api.path}</code>
                      </div>
                      <p className="text-indigo-700 text-sm ml-6">{api.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-3">📝 제안된 작업 목록</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {analysis.suggestedTasks.map((task, index) => (
                    <div key={index} className="flex items-center space-x-3 text-sm p-2 bg-gray-50 rounded">
                      <span className={`w-3 h-3 rounded-full ${
                        task.priority === 'high' ? 'bg-red-500' :
                        task.priority === 'medium' ? 'bg-yellow-500' :
                        'bg-green-500'
                      }`}></span>
                      <span className="text-gray-700 flex-1">{task.title}</span>
                      <span className={`px-2 py-1 text-xs rounded ${
                        task.priority === 'high' ? 'bg-red-100 text-red-700' :
                        task.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {task.priority === 'high' ? '높음' : task.priority === 'medium' ? '보통' : '낮음'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-gray-200">
                <div className="flex items-center justify-center space-x-4">
                  <div className="text-center">
                    <p className="text-xs text-gray-500">
                      💡 분석 결과를 폼에 적용하거나 우측 채팅창에서 추가 질문을 해보세요
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* AI Chat Interface */}
        <div className="lg:col-span-1">
          <ChatInterface 
            onSendMessage={handleChatMessage}
            loading={analyzing}
          />
          
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">💬 AI 어시스턴트 활용법</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• 프로젝트 아이디어 구체화</li>
              <li>• 기술 스택 선택 조언</li>
              <li>• 개발 계획 수립 도움</li>
              <li>• 구체적인 구현 방법 질문</li>
              <li>• 문제 해결 방안 모색</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateProject;