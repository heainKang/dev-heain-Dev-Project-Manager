# Dev Project Manager

개발 프로젝트를 체계적으로 관리하는 풀스택 웹 애플리케이션입니다.

## 🚀 기능

- **프로젝트 관리**: 회사/개인 프로젝트 분리 관리
- **AI 요구사항 분석**: Claude API를 활용한 자동 프로젝트 분석
- **API 설계 도구**: RESTful API 엔드포인트 설계 및 관리
- **진행상황 추적**: 실시간 프로젝트 진행률 모니터링
- **작업 관리**: 우선순위별 작업 목록 관리

## 🛠 기술 스택

### Backend
- Node.js + Express
- SQLite 데이터베이스
- Anthropic Claude API

### Frontend
- React 18 + TypeScript
- Tailwind CSS
- React Router v6
- Axios

## 📦 설치 및 실행

### 1. 프로젝트 클론
```bash
git clone <repository-url>
cd dev-project-manager
```

### 2. 백엔드 설정
```bash
cd backend
npm install

# 환경 변수 설정
cp .env.example .env
# .env 파일에서 ANTHROPIC_API_KEY 설정

# 백엔드 서버 실행 (포트 3001)
npm run dev
```

### 3. 프론트엔드 설정
```bash
cd frontend
npm install

# 프론트엔드 서버 실행 (포트 3000)
npm start
```

### 4. 접속
- 프론트엔드: http://localhost:3000
- 백엔드 API: http://localhost:3001

## 📁 프로젝트 구조

```
dev-project-manager/
├── backend/
│   ├── server.js           # Express 서버
│   ├── package.json        # 백엔드 의존성
│   ├── database.sqlite     # SQLite 데이터베이스 (자동 생성)
│   └── uploads/           # 파일 업로드 폴더
├── frontend/
│   ├── src/
│   │   ├── components/    # React 컴포넌트
│   │   ├── pages/         # 페이지 컴포넌트
│   │   ├── services/      # API 서비스
│   │   ├── types/         # TypeScript 타입 정의
│   │   └── App.tsx        # 메인 앱 컴포넌트
│   └── package.json       # 프론트엔드 의존성
└── README.md
```

## 🔧 API 엔드포인트

### 프로젝트 관리
- `GET /api/projects` - 프로젝트 목록 조회
- `POST /api/projects` - 새 프로젝트 생성
- `GET /api/projects/:id` - 프로젝트 상세 조회
- `PUT /api/projects/:id` - 프로젝트 수정
- `DELETE /api/projects/:id` - 프로젝트 삭제

### API 엔드포인트 관리
- `GET /api/projects/:id/endpoints` - 프로젝트의 API 엔드포인트 목록
- `POST /api/projects/:id/endpoints` - 새 API 엔드포인트 생성

### 작업 관리
- `GET /api/projects/:id/tasks` - 프로젝트의 작업 목록
- `POST /api/projects/:id/tasks` - 새 작업 생성

### LLM 분석
- `POST /api/analyze-requirements` - 요구사항 AI 분석

## 🎯 사용 방법

1. **프로젝트 생성**: 새 프로젝트를 생성하고 요구사항을 입력
2. **AI 분석**: Claude API를 통해 요구사항을 자동 분석하여 API 설계 제안 받기
3. **API 설계**: 제안된 API 엔드포인트를 검토하고 수정
4. **작업 관리**: 프로젝트를 세부 작업으로 나누어 진행상황 관리
5. **진행 추적**: 실시간으로 프로젝트 진행률 모니터링

## 🔑 환경 변수

```bash
# backend/.env
PORT=3001
ANTHROPIC_API_KEY=your_claude_api_key_here
NODE_ENV=development
```

## 📝 라이선스

MIT License