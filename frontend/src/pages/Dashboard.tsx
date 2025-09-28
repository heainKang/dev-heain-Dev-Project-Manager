import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus, FiBriefcase, FiUser, FiRefreshCw } from 'react-icons/fi';
import { toast } from 'react-toastify';

import ProjectCard from '../components/ProjectCard';
import { Project } from '../types';
import { projectsApi } from '../services/api';

const Dashboard: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'company' | 'personal'>('all');

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const response = await projectsApi.getAll();
      setProjects(response.data);
    } catch (error) {
      toast.error('프로젝트 목록을 불러오는데 실패했습니다.');
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const filteredProjects = projects.filter(project => {
    if (activeTab === 'all') return true;
    return project.type === activeTab;
  });

  const companyProjects = projects.filter(p => p.type === 'company');
  const personalProjects = projects.filter(p => p.type === 'personal');

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">프로젝트 대시보드</h1>
          <p className="text-gray-600 mt-1">개발 프로젝트를 체계적으로 관리하세요</p>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={fetchProjects}
            className="btn-secondary flex items-center space-x-2"
            disabled={loading}
          >
            <FiRefreshCw className={loading ? 'animate-spin' : ''} />
            <span>새로고침</span>
          </button>
          
          <Link to="/create" className="btn-primary flex items-center space-x-2">
            <FiPlus />
            <span>새 프로젝트</span>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-primary-100 rounded-lg">
              <FiBriefcase className="text-2xl text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">회사 프로젝트</p>
              <p className="text-2xl font-bold text-gray-900">{companyProjects.length}</p>
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-green-100 rounded-lg">
              <FiUser className="text-2xl text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">개인 프로젝트</p>
              <p className="text-2xl font-bold text-gray-900">{personalProjects.length}</p>
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <FiPlus className="text-2xl text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">전체 프로젝트</p>
              <p className="text-2xl font-bold text-gray-900">{projects.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-6 w-fit">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'all'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          전체 ({projects.length})
        </button>
        <button
          onClick={() => setActiveTab('company')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'company'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          회사 ({companyProjects.length})
        </button>
        <button
          onClick={() => setActiveTab('personal')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'personal'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          개인 ({personalProjects.length})
        </button>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="text-center py-12">
          <FiRefreshCw className="animate-spin text-4xl text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">프로젝트를 불러오는 중...</p>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-600 mb-4">
            {activeTab === 'all' 
              ? '아직 프로젝트가 없습니다.' 
              : `${activeTab === 'company' ? '회사' : '개인'} 프로젝트가 없습니다.`
            }
          </p>
          <Link to="/create" className="btn-primary">
            첫 번째 프로젝트 만들기
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;