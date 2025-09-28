const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' })); // 이미지 업로드를 위해 크기 제한 증가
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

// Database setup
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Initialize database tables
db.serialize(() => {
  // Projects table
  db.run(`CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    type TEXT CHECK(type IN ('company', 'personal')) NOT NULL,
    status TEXT DEFAULT 'planning',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    requirements TEXT,
    api_design TEXT,
    progress INTEGER DEFAULT 0,
    images TEXT,
    git_settings TEXT
  )`);

  // Add git_settings column if it doesn't exist
  db.run(`ALTER TABLE projects ADD COLUMN git_settings TEXT`, (err) => {
    // Ignore error if column already exists
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Error adding git_settings column:', err);
    }
  });

  // API endpoints table
  db.run(`CREATE TABLE IF NOT EXISTS api_endpoints (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    method TEXT NOT NULL,
    path TEXT NOT NULL,
    description TEXT,
    request_body TEXT,
    response_body TEXT,
    status TEXT DEFAULT 'planned',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects (id)
  )`);

  // Tasks table
  db.run(`CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'todo',
    priority TEXT DEFAULT 'medium',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    FOREIGN KEY (project_id) REFERENCES projects (id)
  )`);
});

// Routes

// Get all projects
app.get('/api/projects', (req, res) => {
  const { type } = req.query;
  let query = 'SELECT * FROM projects';
  const params = [];
  
  if (type && (type === 'company' || type === 'personal')) {
    query += ' WHERE type = ?';
    params.push(type);
  }
  
  query += ' ORDER BY updated_at DESC';
  
  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Get single project
app.get('/api/projects/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM projects WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json(row);
  });
});

// Create new project
app.post('/api/projects', (req, res) => {
  const { title, description, type, requirements, images } = req.body;
  const id = uuidv4();
  
  if (!title || !type) {
    res.status(400).json({ error: 'Title and type are required' });
    return;
  }
  
  if (!['company', 'personal'].includes(type)) {
    res.status(400).json({ error: 'Type must be either "company" or "personal"' });
    return;
  }
  
  // Convert images array to JSON string for storage
  const imagesJson = images ? JSON.stringify(images) : null;
  
  db.run(
    'INSERT INTO projects (id, title, description, type, requirements, images) VALUES (?, ?, ?, ?, ?, ?)',
    [id, title, description, type, requirements, imagesJson],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.status(201).json({ id, title, description, type, requirements, images: imagesJson, status: 'planning', progress: 0 });
    }
  );
});

// Update project
app.put('/api/projects/:id', (req, res) => {
  const { id } = req.params;
  const { title, description, status, api_design, progress, requirements, images } = req.body;
  
  // Convert images array to JSON string for storage
  const imagesJson = images ? (typeof images === 'string' ? images : JSON.stringify(images)) : null;
  
  db.run(
    'UPDATE projects SET title = ?, description = ?, status = ?, api_design = ?, progress = ?, requirements = ?, images = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [title, description, status, api_design, progress, requirements, imagesJson, id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      if (this.changes === 0) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }
      res.json({ message: 'Project updated successfully' });
    }
  );
});

// Delete project
app.delete('/api/projects/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM projects WHERE id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json({ message: 'Project deleted successfully' });
  });
});

// API Endpoints routes
app.get('/api/projects/:id/endpoints', (req, res) => {
  const { id } = req.params;
  
  db.all('SELECT * FROM api_endpoints WHERE project_id = ? ORDER BY created_at ASC', [id], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/projects/:id/endpoints', (req, res) => {
  const { id } = req.params;
  const { method, path, description, request_body, response_body } = req.body;
  const endpointId = uuidv4();
  
  db.run(
    'INSERT INTO api_endpoints (id, project_id, method, path, description, request_body, response_body) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [endpointId, id, method, path, description, request_body, response_body],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.status(201).json({ id: endpointId, project_id: id, method, path, description, request_body, response_body, status: 'planned' });
    }
  );
});

// Update endpoint
app.put('/api/endpoints/:id', (req, res) => {
  const { id } = req.params;
  const updateData = req.body;
  
  // 먼저 기존 엔드포인트 데이터를 가져온다
  db.get('SELECT * FROM api_endpoints WHERE id = ?', [id], (err, existingEndpoint) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!existingEndpoint) {
      res.status(404).json({ error: 'Endpoint not found' });
      return;
    }
    
    // 기존 데이터와 새 데이터를 병합
    const updatedEndpoint = {
      method: updateData.method || existingEndpoint.method,
      path: updateData.path || existingEndpoint.path,
      description: updateData.description !== undefined ? updateData.description : existingEndpoint.description,
      request_body: updateData.request_body !== undefined ? updateData.request_body : existingEndpoint.request_body,
      response_body: updateData.response_body !== undefined ? updateData.response_body : existingEndpoint.response_body,
      status: updateData.status || existingEndpoint.status
    };
    
    db.run(
      'UPDATE api_endpoints SET method = ?, path = ?, description = ?, request_body = ?, response_body = ?, status = ? WHERE id = ?',
      [updatedEndpoint.method, updatedEndpoint.path, updatedEndpoint.description, updatedEndpoint.request_body, updatedEndpoint.response_body, updatedEndpoint.status, id],
      function(updateErr) {
        if (updateErr) {
          res.status(500).json({ error: updateErr.message });
          return;
        }
        res.json({ id, ...updatedEndpoint });
      }
    );
  });
});

// Delete endpoint
app.delete('/api/endpoints/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM api_endpoints WHERE id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (this.changes === 0) {
      res.status(404).json({ error: 'Endpoint not found' });
      return;
    }
    res.json({ message: 'Endpoint deleted successfully' });
  });
});

// Tasks routes
app.get('/api/projects/:id/tasks', (req, res) => {
  const { id } = req.params;
  
  db.all('SELECT * FROM tasks WHERE project_id = ? ORDER BY created_at ASC', [id], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/projects/:id/tasks', (req, res) => {
  const { id } = req.params;
  const { title, description, priority } = req.body;
  const taskId = uuidv4();
  
  db.run(
    'INSERT INTO tasks (id, project_id, title, description, priority) VALUES (?, ?, ?, ?, ?)',
    [taskId, id, title, description, priority || 'medium'],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.status(201).json({ id: taskId, project_id: id, title, description, priority, status: 'todo' });
    }
  );
});

// LLM Analysis endpoint
app.post('/api/analyze-requirements', async (req, res) => {
  const { requirements, images, projectTitle, projectDescription } = req.body;
  
  if (!requirements && !images) {
    res.status(400).json({ error: 'Requirements text or images are required' });
    return;
  }
  
  try {
    // Check if Claude API key is configured
    if (!process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY === 'your_claude_api_key_here') {
      // Enhanced mock analysis with more detailed information
      const mockAnalysis = {
        summary: `프로젝트 요구사항 분석 완료 (Mock 데이터)${images && images.length > 0 ? ` - ${images.length}개 이미지 분석 포함` : ''}`,
        complexity: "medium",
        estimatedTime: "2-3주",
        projectDescription: projectDescription || "사용자 친화적인 웹 애플리케이션으로, 직관적인 인터페이스와 효율적인 데이터 관리 기능을 제공합니다. 현대적인 기술 스택을 활용하여 확장 가능하고 유지보수가 용이한 구조로 설계됩니다.",
        detailedRequirements: requirements + (images && images.length > 0 ? `\n\n[이미지 분석 결과]\n- ${images.length}개의 참고 이미지가 업로드되었습니다.\n- 업로드된 이미지를 통해 UI/UX 요구사항을 파악했습니다.\n- 시각적 디자인 가이드라인이 제공되었습니다.` : ''),
        mainFeatures: [
          "사용자 인증 및 권한 관리",
          "실시간 데이터 동기화",
          "반응형 웹 디자인",
          "데이터 검색 및 필터링",
          "파일 업로드 및 관리",
          "알림 시스템",
          "대시보드 및 분석 기능"
        ],
        suggestedApis: [
          { method: "POST", path: "/api/auth/login", description: "사용자 로그인" },
          { method: "POST", path: "/api/auth/register", description: "사용자 회원가입" },
          { method: "GET", path: "/api/users", description: "사용자 목록 조회" },
          { method: "GET", path: "/api/users/:id", description: "사용자 상세 정보" },
          { method: "PUT", path: "/api/users/:id", description: "사용자 정보 수정" },
          { method: "GET", path: "/api/dashboard", description: "대시보드 데이터" },
          { method: "POST", path: "/api/upload", description: "파일 업로드" },
          { method: "GET", path: "/api/notifications", description: "알림 목록" }
        ],
        suggestedTasks: [
          { title: "프로젝트 환경 설정 및 초기화", priority: "high" },
          { title: "데이터베이스 스키마 설계", priority: "high" },
          { title: "사용자 인증 시스템 구현", priority: "high" },
          { title: "핵심 API 엔드포인트 개발", priority: "high" },
          { title: "프론트엔드 컴포넌트 라이브러리 구축", priority: "medium" },
          { title: "UI/UX 디자인 시스템 구현", priority: "medium" },
          { title: "데이터 검색 및 필터링 기능", priority: "medium" },
          { title: "파일 업로드 시스템 구현", priority: "medium" },
          { title: "알림 시스템 개발", priority: "low" },
          { title: "성능 최적화", priority: "low" },
          { title: "테스트 코드 작성", priority: "low" },
          { title: "배포 환경 구축", priority: "low" }
        ],
        techStack: ["Node.js", "Express", "SQLite", "React", "TypeScript", "Tailwind CSS"]
      };
      
      // Simulate API delay
      setTimeout(() => {
        res.json(mockAnalysis);
      }, 1500);
      return;
    }

    // Real Claude API integration
    const Anthropic = require('@anthropic-ai/sdk');
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    let prompt = `당신은 프로젝트 분석 전문가입니다. 다음 정보를 분석하여 구조화된 JSON 형태로 응답해주세요.

프로젝트 제목: ${projectTitle || '미정'}
프로젝트 설명: ${projectDescription || '없음'}
요구사항: ${requirements || '없음'}
${images && images.length > 0 ? `업로드된 이미지: ${images.length}개 (이미지 내용을 UI/UX 요구사항으로 해석해주세요)` : ''}

다음 JSON 형식으로 분석 결과를 제공해주세요:
{
  "summary": "프로젝트 한줄 요약 (한국어)",
  "complexity": "low|medium|high",
  "estimatedTime": "예상 개발 기간",
  "projectDescription": "AI가 생성한 상세한 프로젝트 설명 (2-3문장)",
  "detailedRequirements": "AI가 분석한 구체적인 요구사항 (상세하게)",
  "mainFeatures": ["주요 기능1", "주요 기능2", "..."],
  "suggestedApis": [
    {
      "method": "HTTP 메소드",
      "path": "API 경로",
      "description": "기능 설명"
    }
  ],
  "suggestedTasks": [
    {
      "title": "작업 제목",
      "priority": "low|medium|high"
    }
  ],
  "techStack": ["추천 기술스택"]
}

JSON만 반환하고 다른 텍스트는 포함하지 마세요.`;

    // Prepare content for Claude API (including images if provided)
    const content = [];
    content.push({ type: "text", text: prompt });
    
    // Add images to the content if they exist
    if (images && Array.isArray(images) && images.length > 0) {
      images.forEach((image, index) => {
        if (image.base64) {
          // Extract mime type from base64 string
          const mimeMatch = image.base64.match(/^data:([^;]+);base64,(.+)$/);
          if (mimeMatch) {
            const mimeType = mimeMatch[1];
            const base64Data = mimeMatch[2];
            
            content.push({
              type: "image",
              source: {
                type: "base64",
                media_type: mimeType,
                data: base64Data
              }
            });
          }
        }
      });
    }

    const message = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 3000,
      messages: [
        {
          role: "user",
          content: content
        }
      ]
    });

    const responseText = message.content[0].text;
    
    try {
      const analysis = JSON.parse(responseText);
      res.json(analysis);
    } catch (parseError) {
      console.error('Failed to parse Claude response:', parseError);
      // Fallback to mock data if parsing fails
      const fallbackAnalysis = {
        summary: "Claude API 응답 파싱 실패, 기본 분석 결과를 제공합니다.",
        complexity: "medium",
        estimatedTime: "2-4 weeks",
        suggestedApis: [
          { method: "GET", path: "/api/data", description: "데이터 조회" },
          { method: "POST", path: "/api/data", description: "데이터 생성" }
        ],
        suggestedTasks: [
          { title: "요구사항 정의", priority: "high" },
          { title: "시스템 설계", priority: "high" },
          { title: "개발 구현", priority: "medium" }
        ],
        techStack: ["Node.js", "React", "Database"]
      };
      res.json(fallbackAnalysis);
    }
    
  } catch (error) {
    console.error('Claude API error:', error);
    res.status(500).json({ error: 'Failed to analyze requirements with Claude API' });
  }
});

// Code Generation endpoint
app.post('/api/generate-code', async (req, res) => {
  const { endpoint, projectContext } = req.body;
  
  if (!endpoint || !endpoint.method || !endpoint.path) {
    res.status(400).json({ error: 'Endpoint information is required' });
    return;
  }
  
  try {
    // Check if Claude API key is configured
    if (!process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY === 'your_claude_api_key_here') {
      // Mock code generation response
      const mockCode = generateMockCode(endpoint);
      
      // Simulate API delay
      setTimeout(() => {
        res.json({ 
          code: mockCode,
          language: 'javascript',
          framework: 'express'
        });
      }, 1000);
      return;
    }

    // Real Claude API integration
    const Anthropic = require('@anthropic-ai/sdk');
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    const prompt = `당신은 백엔드 개발 전문가입니다. 다음 API 엔드포인트에 대한 Express.js 보일러플레이트 코드를 생성해주세요.

엔드포인트 정보:
- 메소드: ${endpoint.method}
- 경로: ${endpoint.path}
- 설명: ${endpoint.description || '설명 없음'}

${projectContext ? `프로젝트 컨텍스트:\n${JSON.stringify(projectContext, null, 2)}\n` : ''}

생성할 코드 요구사항:
1. Express.js 라우터 함수 형태
2. 적절한 오류 처리 포함
3. 기본적인 유효성 검사 포함
4. RESTful 원칙 준수
5. 실무에서 바로 사용할 수 있는 수준
6. 주석으로 설명 추가

코드만 반환하고 다른 설명은 포함하지 마세요.`;

    const message = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 2000,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    });

    const generatedCode = message.content[0].text;
    
    res.json({
      code: generatedCode,
      language: 'javascript',
      framework: 'express'
    });
    
  } catch (error) {
    console.error('Code generation API error:', error);
    res.status(500).json({ error: 'Failed to generate code' });
  }
});

// Helper function for mock code generation
function generateMockCode(endpoint) {
  const { method, path, description } = endpoint;
  
  const routePath = path.replace(/\{([^}]+)\}/g, ':$1'); // Convert {id} to :id
  const handlerName = `${method.toLowerCase()}${path.split('/').filter(p => p && !p.startsWith(':')).join('').replace(/[^a-zA-Z0-9]/g, '')}`;
  
  let code = `// ${description || `${method} ${path} 엔드포인트`}\n`;
  code += `app.${method.toLowerCase()}('${routePath}', async (req, res) => {\n`;
  
  if (method === 'GET') {
    if (path.includes('{id}') || path.includes(':id')) {
      code += `  try {\n`;
      code += `    const { id } = req.params;\n`;
      code += `    \n`;
      code += `    // ID 유효성 검사\n`;
      code += `    if (!id) {\n`;
      code += `      return res.status(400).json({ error: 'ID is required' });\n`;
      code += `    }\n`;
      code += `    \n`;
      code += `    // 데이터 조회 로직\n`;
      code += `    // const result = await findById(id);\n`;
      code += `    \n`;
      code += `    const result = { id, message: 'Data retrieved successfully' };\n`;
      code += `    res.json(result);\n`;
      code += `  } catch (error) {\n`;
      code += `    console.error('Error:', error);\n`;
      code += `    res.status(500).json({ error: 'Internal server error' });\n`;
      code += `  }\n`;
    } else {
      code += `  try {\n`;
      code += `    const { page = 1, limit = 10 } = req.query;\n`;
      code += `    \n`;
      code += `    // 쿼리 파라미터 유효성 검사\n`;
      code += `    const pageNum = parseInt(page);\n`;
      code += `    const limitNum = parseInt(limit);\n`;
      code += `    \n`;
      code += `    // 데이터 목록 조회 로직\n`;
      code += `    // const results = await findAll({ page: pageNum, limit: limitNum });\n`;
      code += `    \n`;
      code += `    const results = {\n`;
      code += `      data: [],\n`;
      code += `      pagination: { page: pageNum, limit: limitNum, total: 0 }\n`;
      code += `    };\n`;
      code += `    \n`;
      code += `    res.json(results);\n`;
      code += `  } catch (error) {\n`;
      code += `    console.error('Error:', error);\n`;
      code += `    res.status(500).json({ error: 'Internal server error' });\n`;
      code += `  }\n`;
    }
  } else if (method === 'POST') {
    code += `  try {\n`;
    code += `    const data = req.body;\n`;
    code += `    \n`;
    code += `    // 입력 데이터 유효성 검사\n`;
    code += `    if (!data || Object.keys(data).length === 0) {\n`;
    code += `      return res.status(400).json({ error: 'Request body is required' });\n`;
    code += `    }\n`;
    code += `    \n`;
    code += `    // 데이터 생성 로직\n`;
    code += `    // const result = await create(data);\n`;
    code += `    \n`;
    code += `    const result = {\n`;
    code += `      id: Date.now().toString(),\n`;
    code += `      ...data,\n`;
    code += `      created_at: new Date().toISOString()\n`;
    code += `    };\n`;
    code += `    \n`;
    code += `    res.status(201).json(result);\n`;
    code += `  } catch (error) {\n`;
    code += `    console.error('Error:', error);\n`;
    code += `    res.status(500).json({ error: 'Internal server error' });\n`;
    code += `  }\n`;
  } else if (method === 'PUT') {
    code += `  try {\n`;
    code += `    const { id } = req.params;\n`;
    code += `    const data = req.body;\n`;
    code += `    \n`;
    code += `    // 유효성 검사\n`;
    code += `    if (!id) {\n`;
    code += `      return res.status(400).json({ error: 'ID is required' });\n`;
    code += `    }\n`;
    code += `    \n`;
    code += `    if (!data || Object.keys(data).length === 0) {\n`;
    code += `      return res.status(400).json({ error: 'Request body is required' });\n`;
    code += `    }\n`;
    code += `    \n`;
    code += `    // 데이터 수정 로직\n`;
    code += `    // const result = await updateById(id, data);\n`;
    code += `    \n`;
    code += `    const result = {\n`;
    code += `      id,\n`;
    code += `      ...data,\n`;
    code += `      updated_at: new Date().toISOString()\n`;
    code += `    };\n`;
    code += `    \n`;
    code += `    res.json(result);\n`;
    code += `  } catch (error) {\n`;
    code += `    console.error('Error:', error);\n`;
    code += `    res.status(500).json({ error: 'Internal server error' });\n`;
    code += `  }\n`;
  } else if (method === 'DELETE') {
    code += `  try {\n`;
    code += `    const { id } = req.params;\n`;
    code += `    \n`;
    code += `    // ID 유효성 검사\n`;
    code += `    if (!id) {\n`;
    code += `      return res.status(400).json({ error: 'ID is required' });\n`;
    code += `    }\n`;
    code += `    \n`;
    code += `    // 데이터 삭제 로직\n`;
    code += `    // await deleteById(id);\n`;
    code += `    \n`;
    code += `    res.json({ message: 'Successfully deleted', id });\n`;
    code += `  } catch (error) {\n`;
    code += `    console.error('Error:', error);\n`;
    code += `    res.status(500).json({ error: 'Internal server error' });\n`;
    code += `  }\n`;
  }
  
  code += `});`;
  
  return code;
}

// Chat with AI endpoint
app.post('/api/chat', async (req, res) => {
  const { message, context } = req.body;
  
  if (!message) {
    res.status(400).json({ error: 'Message is required' });
    return;
  }
  
  try {
    // Check if Claude API key is configured
    if (!process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY === 'your_claude_api_key_here') {
      // Mock chat response
      const mockResponses = [
        "좋은 질문이네요! 해당 사항에 대해서는 다음과 같이 접근하는 것을 권장합니다:",
        "프로젝트 관점에서 보면 이런 방식으로 해결할 수 있습니다:",
        "기술적으로 고려해야 할 점들을 말씀드리겠습니다:",
        "실무 경험상 이런 상황에서는 다음 방법이 효과적입니다:",
        "보안과 성능을 모두 고려한다면 이런 방향으로 진행하시면 됩니다:"
      ];
      
      const randomResponse = mockResponses[Math.floor(Math.random() * mockResponses.length)];
      let mockAnswer = `${randomResponse}\n\n`;
      
      // Add context-aware response based on message content
      if (message.includes('데이터베이스') || message.includes('DB')) {
        mockAnswer += "데이터베이스 설계 시에는 정규화, 인덱싱, 그리고 확장성을 고려해야 합니다.";
      } else if (message.includes('보안')) {
        mockAnswer += "보안 측면에서는 인증, 권한 관리, 데이터 암호화, SQL 인젝션 방지 등을 고려해야 합니다.";
      } else if (message.includes('성능') || message.includes('최적화')) {
        mockAnswer += "성능 최적화를 위해서는 캐싱, 데이터베이스 쿼리 최적화, CDN 활용 등을 고려해보세요.";
      } else {
        mockAnswer += "구체적인 구현 방법이나 더 자세한 질문이 있으시면 언제든 말씀해 주세요!";
      }
      
      mockAnswer += `\n\n💡 (Mock 응답) 실제 Claude API를 사용하려면 환경변수에 API 키를 설정해주세요.`;
      
      // Simulate API delay
      res.json({ response: mockAnswer });
      return;
    }

    // Real Claude API integration
    const Anthropic = require('@anthropic-ai/sdk');
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    let prompt = `당신은 프로젝트 개발 전문가입니다. 사용자의 질문에 대해 실용적이고 구체적인 답변을 제공해주세요.

${context ? `프로젝트 컨텍스트:\n${JSON.stringify(context, null, 2)}\n\n` : ''}

사용자 질문: ${message}

답변 시 고려사항:
- 실무에서 바로 적용할 수 있는 구체적인 조언 제공
- 기술적 설명은 간결하면서도 명확하게
- 필요시 예시 코드나 구체적인 단계 제시
- 한국어로 친근하고 전문적인 톤으로 답변

답변:`;

    const message_response = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 1000,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    });

    const responseText = message_response.content[0].text;
    res.json({ response: responseText });
    
  } catch (error) {
    console.error('Chat API error:', error);
    
    // API 키 관련 에러인 경우 Mock 모드로 fallback
    if (error.status === 401 || error.message?.includes('api_key') || error.message?.includes('authentication')) {
      console.log('API key error detected, falling back to mock mode');
      const mockAnswer = "죄송합니다. Claude API 인증에 문제가 있어 Mock 모드로 전환되었습니다. API 키를 확인해주세요.\n\n구체적인 질문이 있으시면 다시 시도해보세요!";
      res.json({ response: mockAnswer });
      return;
    }
    
    // 기타 에러 처리
    const fallbackResponse = "죄송합니다. 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
    res.json({ response: fallbackResponse });
  }
});

// Apply generated code to project with MVC structure
app.post('/api/apply-code', async (req, res) => {
  const { projectId, endpoint, code, targetPath } = req.body;
  
  if (!projectId || !endpoint || !code) {
    res.status(400).json({ error: 'Project ID, endpoint, and code are required' });
    return;
  }
  
  try {
    const fs = require('fs');
    const path = require('path');
    
    // 프로젝트별 코드 디렉토리 생성 (MVC 구조)
    const projectDir = path.join(__dirname, 'generated-code', projectId);
    const routersDir = path.join(projectDir, 'routers');
    const controllersDir = path.join(projectDir, 'controllers'); 
    const repositoriesDir = path.join(projectDir, 'repositories');
    
    // 디렉토리 생성
    [projectDir, routersDir, controllersDir, repositoriesDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
    
    // 엔드포인트 기반으로 파일명 생성
    const resourceName = endpoint.path.split('/')[1] || 'api'; // /users/123 -> users
    const methodName = endpoint.method.toLowerCase();
    
    // 라우터, 컨트롤러, 레포지토리 코드 분리 및 생성
    const generatedFiles = await createMVCStructure(code, resourceName, endpoint, {
      routersDir,
      controllersDir, 
      repositoriesDir,
      projectDir
    });
    
    // server.js에 라우터 등록 코드 추가
    await updateServerRoutes(projectDir, resourceName, endpoint);
    
    // 프로젝트 정보 업데이트
    db.get('SELECT * FROM projects WHERE id = ?', [projectId], (err, project) => {
      if (err) {
        console.error('Database error:', err);
        return;
      }
      
      if (project) {
        let existingFiles = [];
        try {
          existingFiles = project.generated_files ? JSON.parse(project.generated_files) : [];
        } catch (e) {
          existingFiles = [];
        }
        
        // 새 파일 정보들 추가
        const fileInfos = generatedFiles.map(file => ({
          id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
          endpoint: endpoint,
          fileName: file.fileName,
          filePath: file.filePath,
          fileType: file.fileType, // router, controller, repository
          createdAt: new Date().toISOString()
        }));
        
        existingFiles.push(...fileInfos);
        
        // DB 업데이트
        db.run(
          'UPDATE projects SET generated_files = ? WHERE id = ?',
          [JSON.stringify(existingFiles), projectId],
          (updateErr) => {
            if (updateErr) {
              console.error('Failed to update project:', updateErr);
            }
          }
        );
      }
    });
    
    res.json({
      success: true,
      files: generatedFiles,
      message: `MVC 구조로 코드가 생성되었습니다: ${generatedFiles.length}개 파일`
    });
    
  } catch (error) {
    console.error('Apply code error:', error);
    res.status(500).json({ error: 'Failed to apply code to project: ' + error.message });
  }
});

// MVC 구조 생성 함수
async function createMVCStructure(code, resourceName, endpoint, dirs) {
  const fs = require('fs');
  const path = require('path');
  const generatedFiles = [];
  
  // 코드 분석 및 분리
  const routerCode = generateRouterCode(resourceName, endpoint);
  const controllerCode = generateControllerCode(code, resourceName, endpoint);
  const repositoryCode = generateRepositoryCode(resourceName, endpoint);
  
  // 라우터 파일 생성
  const routerFileName = `${resourceName}Router.js`;
  const routerFilePath = path.join(dirs.routersDir, routerFileName);
  fs.writeFileSync(routerFilePath, routerCode, 'utf8');
  generatedFiles.push({
    fileName: routerFileName,
    filePath: routerFilePath,
    fileType: 'router'
  });
  
  // 컨트롤러 파일 생성  
  const controllerFileName = `${resourceName}Controller.js`;
  const controllerFilePath = path.join(dirs.controllersDir, controllerFileName);
  fs.writeFileSync(controllerFilePath, controllerCode, 'utf8');
  generatedFiles.push({
    fileName: controllerFileName,
    filePath: controllerFilePath,
    fileType: 'controller'
  });
  
  // 레포지토리 파일 생성
  const repositoryFileName = `${resourceName}Repository.js`;
  const repositoryFilePath = path.join(dirs.repositoriesDir, repositoryFileName);
  fs.writeFileSync(repositoryFilePath, repositoryCode, 'utf8');
  generatedFiles.push({
    fileName: repositoryFileName,
    filePath: repositoryFilePath,
    fileType: 'repository'
  });
  
  return generatedFiles;
}

// 라우터 코드 생성
function generateRouterCode(resourceName, endpoint) {
  return `const express = require('express');
const router = express.Router();
const ${resourceName}Controller = require('../controllers/${resourceName}Controller');

// ${endpoint.method} ${endpoint.path}
router.${endpoint.method.toLowerCase()}('${endpoint.path.replace(`/${resourceName}`, '')}', ${resourceName}Controller.${getControllerMethodName(endpoint)});

module.exports = router;
`;
}

// 컨트롤러 코드 생성
function generateControllerCode(originalCode, resourceName, endpoint) {
  const methodName = getControllerMethodName(endpoint);
  
  return `const ${resourceName}Repository = require('../repositories/${resourceName}Repository');

class ${capitalize(resourceName)}Controller {
  // ${endpoint.method} ${endpoint.path}
  static async ${methodName}(req, res) {
    try {
${originalCode.split('\n').map(line => '      ' + line).join('\n')}
    } catch (error) {
      console.error('${capitalize(resourceName)} ${methodName} error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}

module.exports = ${capitalize(resourceName)}Controller;
`;
}

// 레포지토리 코드 생성
function generateRepositoryCode(resourceName, endpoint) {
  return `const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Database connection
const dbPath = path.join(__dirname, '../../../database.sqlite');
const db = new sqlite3.Database(dbPath);

class ${capitalize(resourceName)}Repository {
  // Database operations for ${resourceName}
  static async findAll() {
    return new Promise((resolve, reject) => {
      db.all('SELECT * FROM ${resourceName}', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }
  
  static async findById(id) {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM ${resourceName} WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }
  
  static async create(data) {
    return new Promise((resolve, reject) => {
      const keys = Object.keys(data);
      const values = Object.values(data);
      const placeholders = keys.map(() => '?').join(', ');
      const sql = \`INSERT INTO ${resourceName} (\${keys.join(', ')}) VALUES (\${placeholders})\`;
      
      db.run(sql, values, function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, ...data });
      });
    });
  }
  
  static async update(id, data) {
    return new Promise((resolve, reject) => {
      const keys = Object.keys(data);
      const values = Object.values(data);
      const setClause = keys.map(key => \`\${key} = ?\`).join(', ');
      const sql = \`UPDATE ${resourceName} SET \${setClause} WHERE id = ?\`;
      
      db.run(sql, [...values, id], function(err) {
        if (err) reject(err);
        else resolve({ id, ...data });
      });
    });
  }
  
  static async delete(id) {
    return new Promise((resolve, reject) => {
      db.run('DELETE FROM ${resourceName} WHERE id = ?', [id], function(err) {
        if (err) reject(err);
        else resolve({ deletedId: id, changes: this.changes });
      });
    });
  }
}

module.exports = ${capitalize(resourceName)}Repository;
`;
}

// server.js에 라우터 등록 코드 추가
async function updateServerRoutes(projectDir, resourceName, endpoint) {
  const fs = require('fs');
  const path = require('path');
  
  const serverFilePath = path.join(projectDir, 'server.js');
  
  // server.js 템플릿 생성 (없는 경우)
  if (!fs.existsSync(serverFilePath)) {
    const serverTemplate = `const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Routes
// Auto-generated routes will be added below

app.listen(PORT, () => {
  console.log(\`Server running on port \${PORT}\`);
});
`;
    fs.writeFileSync(serverFilePath, serverTemplate, 'utf8');
  }
  
  // 라우터 등록 코드 추가
  let serverContent = fs.readFileSync(serverFilePath, 'utf8');
  const routerImport = `const ${resourceName}Router = require('./routers/${resourceName}Router');`;
  const routerUse = `app.use('/api/${resourceName}', ${resourceName}Router);`;
  
  // Import 추가 (중복 확인)
  if (!serverContent.includes(routerImport)) {
    serverContent = serverContent.replace(
      '// Routes',
      `// Routes\n${routerImport}`
    );
  }
  
  // app.use 추가 (중복 확인)
  if (!serverContent.includes(routerUse)) {
    serverContent = serverContent.replace(
      '// Auto-generated routes will be added below',
      `// Auto-generated routes will be added below\n${routerUse}`
    );
  }
  
  fs.writeFileSync(serverFilePath, serverContent, 'utf8');
}

// Helper functions
function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function getControllerMethodName(endpoint) {
  const method = endpoint.method.toLowerCase();
  const pathParts = endpoint.path.split('/').filter(part => part && !part.startsWith(':'));
  
  if (method === 'get' && endpoint.path.includes(':id')) return 'getById';
  if (method === 'get') return 'getAll';
  if (method === 'post') return 'create';
  if (method === 'put') return 'update';
  if (method === 'delete') return 'delete';
  if (method === 'patch') return 'patch';
  
  return `${method}${capitalize(pathParts[pathParts.length - 1] || 'Resource')}`;
}

// Get generated files for project
app.get('/api/projects/:id/generated-files', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT generated_files FROM projects WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!row) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    
    let generatedFiles = [];
    try {
      generatedFiles = row.generated_files ? JSON.parse(row.generated_files) : [];
    } catch (e) {
      generatedFiles = [];
    }
    
    res.json(generatedFiles);
  });
});

// Test API endpoint
app.post('/api/test-endpoint', async (req, res) => {
  const { method, url, headers = {}, body, params = {} } = req.body;
  
  if (!method || !url) {
    res.status(400).json({ error: 'Method and URL are required' });
    return;
  }
  
  try {
    const axios = require('axios');
    const testStartTime = Date.now();
    
    // 기본 헤더 설정
    const defaultHeaders = {
      'Content-Type': 'application/json',
      'User-Agent': 'DevProjectManager-ApiTester/1.0',
      ...headers
    };
    
    // Axios 요청 설정
    const axiosConfig = {
      method: method.toLowerCase(),
      url: url,
      headers: defaultHeaders,
      timeout: 10000, // 10초 타임아웃
      validateStatus: () => true, // 모든 상태 코드 허용
    };
    
    // GET이 아닌 경우 body 추가
    if (method.toUpperCase() !== 'GET' && body) {
      axiosConfig.data = body;
    }
    
    // GET인 경우 params 추가
    if (method.toUpperCase() === 'GET' && Object.keys(params).length > 0) {
      axiosConfig.params = params;
    }
    
    const response = await axios(axiosConfig);
    const testEndTime = Date.now();
    const responseTime = testEndTime - testStartTime;
    
    const testResult = {
      success: true,
      request: {
        method,
        url,
        headers: defaultHeaders,
        body: method.toUpperCase() !== 'GET' ? body : undefined,
        params: method.toUpperCase() === 'GET' ? params : undefined
      },
      response: {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        data: response.data,
        responseTime: `${responseTime}ms`,
        size: JSON.stringify(response.data).length + ' bytes'
      },
      timestamp: new Date().toISOString()
    };
    
    res.json(testResult);
    
  } catch (error) {
    const testEndTime = Date.now();
    const responseTime = testEndTime - testStartTime;
    
    const errorResult = {
      success: false,
      request: {
        method,
        url,
        headers: {
          'Content-Type': 'application/json',
          ...headers
        },
        body: method.toUpperCase() !== 'GET' ? body : undefined,
        params: method.toUpperCase() === 'GET' ? params : undefined
      },
      error: {
        message: error.message,
        code: error.code,
        status: error.response?.status || 'NETWORK_ERROR',
        responseTime: `${responseTime}ms`,
        details: error.response?.data || 'Connection failed'
      },
      timestamp: new Date().toISOString()
    };
    
    res.json(errorResult);
  }
});

// Save test history
app.post('/api/projects/:id/test-history', (req, res) => {
  const { id } = req.params;
  const { endpointId, testResult } = req.body;
  
  if (!endpointId || !testResult) {
    res.status(400).json({ error: 'Endpoint ID and test result are required' });
    return;
  }
  
  // 프로젝트의 테스트 히스토리 가져오기
  db.get('SELECT test_history FROM projects WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    let testHistory = {};
    try {
      testHistory = row?.test_history ? JSON.parse(row.test_history) : {};
    } catch (e) {
      testHistory = {};
    }
    
    // 엔드포인트별 히스토리 초기화
    if (!testHistory[endpointId]) {
      testHistory[endpointId] = [];
    }
    
    // 새 테스트 결과 추가 (최근 5개만 유지)
    testHistory[endpointId].unshift({
      id: Date.now().toString(),
      ...testResult,
      savedAt: new Date().toISOString()
    });
    
    if (testHistory[endpointId].length > 5) {
      testHistory[endpointId] = testHistory[endpointId].slice(0, 5);
    }
    
    // DB 업데이트
    db.run(
      'UPDATE projects SET test_history = ? WHERE id = ?',
      [JSON.stringify(testHistory), id],
      function(updateErr) {
        if (updateErr) {
          res.status(500).json({ error: updateErr.message });
          return;
        }
        res.json({ success: true, history: testHistory[endpointId] });
      }
    );
  });
});

// Get test history
app.get('/api/projects/:id/test-history/:endpointId', (req, res) => {
  const { id, endpointId } = req.params;
  
  db.get('SELECT test_history FROM projects WHERE id = ?', [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    let testHistory = {};
    try {
      testHistory = row?.test_history ? JSON.parse(row.test_history) : {};
    } catch (e) {
      testHistory = {};
    }
    
    res.json(testHistory[endpointId] || []);
  });
});

// Generate Postman Collection
app.post('/api/projects/:id/export-postman', (req, res) => {
  const { id } = req.params;
  
  // 프로젝트 정보와 엔드포인트 가져오기
  db.get('SELECT * FROM projects WHERE id = ?', [id], (err, project) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    
    // 프로젝트의 모든 엔드포인트 가져오기
    db.all('SELECT * FROM api_endpoints WHERE project_id = ?', [id], (endpointErr, endpoints) => {
      if (endpointErr) {
        res.status(500).json({ error: endpointErr.message });
        return;
      }
      
      // Postman Collection 생성
      const collection = {
        info: {
          name: project.title,
          description: project.description || 'Generated from Dev Project Manager',
          schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
        },
        item: endpoints.map(endpoint => ({
          name: `${endpoint.method} ${endpoint.path}`,
          request: {
            method: endpoint.method,
            header: [
              {
                key: 'Content-Type',
                value: 'application/json'
              }
            ],
            url: {
              raw: `{{baseUrl}}${endpoint.path}`,
              host: ['{{baseUrl}}'],
              path: endpoint.path.split('/').filter(p => p)
            },
            body: endpoint.request_body ? {
              mode: 'raw',
              raw: endpoint.request_body,
              options: {
                raw: {
                  language: 'json'
                }
              }
            } : undefined,
            description: endpoint.description || `${endpoint.method} ${endpoint.path}`
          },
          response: endpoint.response_body ? [{
            name: 'Success Response',
            originalRequest: {
              method: endpoint.method,
              header: [
                {
                  key: 'Content-Type',
                  value: 'application/json'
                }
              ],
              url: {
                raw: `{{baseUrl}}${endpoint.path}`,
                host: ['{{baseUrl}}'],
                path: endpoint.path.split('/').filter(p => p)
              }
            },
            status: 'OK',
            code: 200,
            header: [],
            body: endpoint.response_body
          }] : []
        })),
        variable: [
          {
            key: 'baseUrl',
            value: 'http://localhost:3001',
            type: 'string'
          }
        ]
      };
      
      res.json(collection);
    });
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Temporary auth endpoints to prevent errors
app.post('/api/auth/login', (req, res) => {
  console.log('POST Login attempt received:', req.body);
  res.json({ 
    success: true, 
    message: 'Login successful (mock)',
    user: { id: 'mock-user', name: 'Mock User' },
    token: 'mock-token'
  });
});

app.get('/api/auth/login', (req, res) => {
  console.log('GET Login endpoint accessed');
  res.json({ 
    message: 'Login endpoint (GET)',
    note: 'Use POST method with username/password for actual login',
    mock_response: {
      success: true,
      user: { id: 'mock-user', name: 'Mock User' },
      token: 'mock-token'
    }
  });
});

app.post('/api/auth/logout', (req, res) => {
  res.json({ success: true, message: 'Logout successful' });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ 
    user: { id: 'mock-user', name: 'Mock User' }
  });
});

// Create uploads directory if it doesn't exist
const fs = require('fs');
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

app.listen(PORT, () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
  console.log(`📁 Database: ${dbPath}`);
});