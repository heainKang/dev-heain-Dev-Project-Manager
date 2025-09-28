import 'reflect-metadata';
import express, { Request, Response } from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import multer from 'multer';
import path from 'path';
import axios from 'axios';
import { AppDataSource, initializeDatabase } from './config/database';
import { createProjectRoutes } from './routes/projectRoutes';
import { createApiEndpointRoutes } from './routes/apiEndpointRoutes';
import { createTaskRoutes } from './routes/taskRoutes';
import { ResponseHelper } from './utils/ApiResponse';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Static file serving
app.use('/uploads', express.static('uploads'));

// Initialize database and setup routes
async function setupApp() {
  try {
    await initializeDatabase();
    
    // Setup MVC routes
    app.use('/api/projects', createProjectRoutes(AppDataSource));
    app.use('/api/endpoints', createApiEndpointRoutes(AppDataSource));
    app.use('/api/tasks', createTaskRoutes(AppDataSource));

    // Legacy routes that are not yet migrated
    // File upload endpoint
    app.post('/api/upload', upload.single('image'), (req: Request, res: Response) => {
      if (!req.file) {
        return res.status(400).json(ResponseHelper.error('No file uploaded'));
      }
      
      res.json(ResponseHelper.success({
        filename: req.file.filename,
        url: `/uploads/${req.file.filename}`
      }));
    });

    // Test endpoint for API testing
    app.post('/api/test-endpoint', async (req, res) => {
      try {
        const { method, url, headers, body, params } = req.body;
        
        const startTime = Date.now();
        const axiosConfig: any = {
          method: method.toLowerCase(),
          url,
          headers: headers || {},
          timeout: 10000
        };

        if (method.toUpperCase() !== 'GET' && body) {
          axiosConfig.data = body;
        }

        if (params) {
          axiosConfig.params = params;
        }

        try {
          const response = await axios(axiosConfig);
          const endTime = Date.now();
          
          res.json(ResponseHelper.success({
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
            data: response.data,
            responseTime: endTime - startTime
          }));
        } catch (axiosError: any) {
          const endTime = Date.now();
          
          res.json(ResponseHelper.success({
            status: axiosError.response?.status || 0,
            statusText: axiosError.response?.statusText || 'Network Error',
            headers: axiosError.response?.headers || {},
            data: axiosError.response?.data || axiosError.message,
            responseTime: endTime - startTime,
            error: true
          }));
        }
      } catch (error) {
        console.error('Test endpoint error:', error);
        res.status(500).json(ResponseHelper.serverError(error));
      }
    });

    // Test history endpoint
    app.post('/api/projects/:projectId/test-history', (req, res) => {
      try {
        const { projectId } = req.params;
        const { endpointId, testResult } = req.body;
        
        // This would need to be implemented with proper storage
        // For now, return a mock response
        res.json(ResponseHelper.success({
          success: true,
          history: []
        }));
      } catch (error) {
        console.error('Test history error:', error);
        res.status(500).json(ResponseHelper.serverError(error));
      }
    });

    // Postman export endpoint
    app.post('/api/projects/:projectId/export-postman', async (req, res) => {
      try {
        const { projectId } = req.params;
        
        // This would need to be implemented with proper project/endpoint fetching
        // For now, return a mock response
        const collection = {
          info: {
            name: `Project ${projectId} API Collection`,
            schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
          },
          item: []
        };
        
        res.json(ResponseHelper.success(collection));
      } catch (error) {
        console.error('Postman export error:', error);
        res.status(500).json(ResponseHelper.serverError(error));
      }
    });

    // Chat endpoint (AI Assistant)
    app.post('/api/chat', async (req, res) => {
      try {
        const { message, projectContext } = req.body;
        
        if (!process.env.ANTHROPIC_API_KEY) {
          return res.status(500).json(ResponseHelper.error('AI service not configured'));
        }

        const Anthropic = require('@anthropic-ai/sdk');
        const anthropic = new Anthropic({
          apiKey: process.env.ANTHROPIC_API_KEY,
        });

        let systemPrompt = `당신은 개발 프로젝트 관리를 도와주는 AI 어시스턴트입니다.`;
        
        if (projectContext) {
          systemPrompt += `\n\n현재 프로젝트 컨텍스트:\n${JSON.stringify(projectContext, null, 2)}`;
        }

        const response = await anthropic.messages.create({
          model: 'claude-3-haiku-20240307',
          max_tokens: 1024,
          system: systemPrompt,
          messages: [
            { role: 'user', content: message }
          ]
        });

        res.json(ResponseHelper.success({
          message: response.content[0].text
        }));
      } catch (error) {
        console.error('Chat error:', error);
        res.status(500).json(ResponseHelper.serverError('AI 서비스에 문제가 발생했습니다.'));
      }
    });

    // Health check endpoint
    app.get('/api/health', (req, res) => {
      res.json(ResponseHelper.success({ status: 'OK', timestamp: new Date().toISOString() }));
    });

    console.log('🚀 MVC structure initialized successfully');
    
  } catch (error) {
    console.error('Failed to initialize app:', error);
    process.exit(1);
  }
}

export { app, setupApp };