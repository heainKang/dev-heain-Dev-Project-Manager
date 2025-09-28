"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
exports.setupApp = setupApp;
require("reflect-metadata");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const body_parser_1 = __importDefault(require("body-parser"));
const multer_1 = __importDefault(require("multer"));
const axios_1 = __importDefault(require("axios"));
const database_1 = require("./config/database");
const projectRoutes_1 = require("./routes/projectRoutes");
const apiEndpointRoutes_1 = require("./routes/apiEndpointRoutes");
const taskRoutes_1 = require("./routes/taskRoutes");
const ApiResponse_1 = require("./utils/ApiResponse");
const app = (0, express_1.default)();
exports.app = app;
const PORT = process.env.PORT || 3001;
app.use((0, cors_1.default)());
app.use(body_parser_1.default.json({ limit: '50mb' }));
app.use(body_parser_1.default.urlencoded({ limit: '50mb', extended: true }));
const storage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = (0, multer_1.default)({ storage });
app.use('/uploads', express_1.default.static('uploads'));
async function setupApp() {
    try {
        await (0, database_1.initializeDatabase)();
        app.use('/api/projects', (0, projectRoutes_1.createProjectRoutes)(database_1.AppDataSource));
        app.use('/api/endpoints', (0, apiEndpointRoutes_1.createApiEndpointRoutes)(database_1.AppDataSource));
        app.use('/api/tasks', (0, taskRoutes_1.createTaskRoutes)(database_1.AppDataSource));
        app.post('/api/upload', upload.single('image'), (req, res) => {
            if (!req.file) {
                return res.status(400).json(ApiResponse_1.ResponseHelper.error('No file uploaded'));
            }
            res.json(ApiResponse_1.ResponseHelper.success({
                filename: req.file.filename,
                url: `/uploads/${req.file.filename}`
            }));
        });
        app.post('/api/test-endpoint', async (req, res) => {
            try {
                const { method, url, headers, body, params } = req.body;
                const startTime = Date.now();
                const axiosConfig = {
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
                    const response = await (0, axios_1.default)(axiosConfig);
                    const endTime = Date.now();
                    res.json(ApiResponse_1.ResponseHelper.success({
                        status: response.status,
                        statusText: response.statusText,
                        headers: response.headers,
                        data: response.data,
                        responseTime: endTime - startTime
                    }));
                }
                catch (axiosError) {
                    const endTime = Date.now();
                    res.json(ApiResponse_1.ResponseHelper.success({
                        status: axiosError.response?.status || 0,
                        statusText: axiosError.response?.statusText || 'Network Error',
                        headers: axiosError.response?.headers || {},
                        data: axiosError.response?.data || axiosError.message,
                        responseTime: endTime - startTime,
                        error: true
                    }));
                }
            }
            catch (error) {
                console.error('Test endpoint error:', error);
                res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
            }
        });
        app.post('/api/projects/:projectId/test-history', (req, res) => {
            try {
                const { projectId } = req.params;
                const { endpointId, testResult } = req.body;
                res.json(ApiResponse_1.ResponseHelper.success({
                    success: true,
                    history: []
                }));
            }
            catch (error) {
                console.error('Test history error:', error);
                res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
            }
        });
        app.post('/api/projects/:projectId/export-postman', async (req, res) => {
            try {
                const { projectId } = req.params;
                const collection = {
                    info: {
                        name: `Project ${projectId} API Collection`,
                        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
                    },
                    item: []
                };
                res.json(ApiResponse_1.ResponseHelper.success(collection));
            }
            catch (error) {
                console.error('Postman export error:', error);
                res.status(500).json(ApiResponse_1.ResponseHelper.serverError(error));
            }
        });
        app.post('/api/chat', async (req, res) => {
            try {
                const { message, projectContext } = req.body;
                if (!process.env.ANTHROPIC_API_KEY) {
                    return res.status(500).json(ApiResponse_1.ResponseHelper.error('AI service not configured'));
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
                res.json(ApiResponse_1.ResponseHelper.success({
                    message: response.content[0].text
                }));
            }
            catch (error) {
                console.error('Chat error:', error);
                res.status(500).json(ApiResponse_1.ResponseHelper.serverError('AI 서비스에 문제가 발생했습니다.'));
            }
        });
        app.get('/api/health', (req, res) => {
            res.json(ApiResponse_1.ResponseHelper.success({ status: 'OK', timestamp: new Date().toISOString() }));
        });
        console.log('🚀 MVC structure initialized successfully');
    }
    catch (error) {
        console.error('Failed to initialize app:', error);
        process.exit(1);
    }
}
