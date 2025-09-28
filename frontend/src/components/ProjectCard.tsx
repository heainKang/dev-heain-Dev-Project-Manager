import React from 'react';
import { Link } from 'react-router-dom';
import { FiBriefcase, FiUser, FiClock, FiBarChart } from 'react-icons/fi';
import { Project } from '../types';

interface ProjectCardProps {
  project: Project;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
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

  return (
    <Link to={`/project/${project.id}`} className="block">
      <div className="card hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-2">
            {project.type === 'company' ? (
              <FiBriefcase className="text-blue-600" />
            ) : (
              <FiUser className="text-green-600" />
            )}
            <span className="text-sm text-gray-600">
              {project.type === 'company' ? '회사 프로젝트' : '개인 프로젝트'}
            </span>
          </div>
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(project.status)}`}>
            {getStatusText(project.status)}
          </span>
        </div>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{project.title}</h3>
        
        {project.description && (
          <p className="text-gray-600 text-sm mb-3 line-clamp-2">
            {project.description}
          </p>
        )}
        
        <div className="flex items-center justify-between text-sm text-gray-500">
          <div className="flex items-center space-x-1">
            <FiClock className="w-4 h-4" />
            <span>{new Date(project.updated_at).toLocaleDateString('ko-KR')}</span>
          </div>
          
          <div className="flex items-center space-x-1">
            <FiBarChart className="w-4 h-4" />
            <span>{project.progress || 0}%</span>
          </div>
        </div>
        
        {project.progress !== undefined && (
          <div className="mt-3">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-primary-600 h-2 rounded-full transition-all"
                style={{ width: `${project.progress || 0}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>
    </Link>
  );
};

export default ProjectCard;