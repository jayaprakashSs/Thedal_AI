# 🚀 Thedal AI — Full-Stack AI Workspace & Intelligence Console

Welcome to **Thedal AI**, a modern, production-grade full-stack AI development workspace and intelligence console. Thedal AI combines a high-performance **Next.js 15 (React 19)** frontend with a robust **FastAPI (Python)** backend, persistent **Prisma ORM** database management, integrated code editing, prompt engineering templates, real-time token tracking, and interactive analytics.

---

## 📐 Table of Contents

- [✨ Features](#-features)
- [🏗️ System Architecture & Workflow](#️-system-architecture--workflow)
- [📁 Project Directory Structure](#-project-directory-structure)
- [⚡ Full End-to-End Data & Execution Logic](#-full-end-to-end-data--execution-logic)
- [🗄️ Database Models (Prisma Schema)](#️-database-models-prisma-schema)
- [🔌 API Endpoints Reference](#-api-endpoints-reference)
  - [Next.js API Proxy Routes](#nextjs-api-proxy-routes)
  - [FastAPI Backend Endpoints](#fastapi-backend-endpoints)
- [🛠️ Local Installation & Development Setup](#️-local-installation--development-setup)
  - [Prerequisites](#prerequisites)
  - [1. Clone Repository & Setup Frontend](#1-clone-repository--setup-frontend)
  - [2. Setup Backend Engine](#2-setup-backend-engine)
  - [3. Environment Variables Configuration](#3-environment-variables-configuration)
  - [4. Database Migration & Seeding](#4-database-migration--seeding)
  - [5. Running the Application](#5-running-the-application)
- [🐳 Docker Deployment](#-docker-deployment)
- [🤝 Contributing & License](#-contributing--license)

---

## ✨ Features

### 💻 Frontend (Next.js 15 + React 19 + Tailwind CSS v4)
* **Glassmorphism Dark Theme UI**: Built with dynamic color palettes, sleek backdrop blurs, customizable themes via `next-themes`, and smooth CSS micro-animations.
* **3D Canvas & Visual Elements**: Integrated `@react-three/fiber` and `@react-three/drei` authentication background scenes and interactive graphics.
* **Multi-Thread AI Chat**: Chat history management, thread creation/renaming/deletion, Markdown rendering with `react-markdown` and `remark-gfm`.
* **Integrated Code Editor**: Code view and snippet runner with syntax highlighting via `shiki`, instant snippet saving, copy-to-clipboard, and quick preset actions (Debug, Explain, Refactor, SQL, Architecture).
* **Analytics Dashboard**: Real-time charting powered by `recharts` for combined metrics, revenue tracking, and signups overview.
* **Prompt Engineering Studio**: Customizable prompt templates, system prompt configuration, and AI model parameter adjustments.

### 🐍 Backend Engine (FastAPI + Python 3.11+)
* **FastAPI Microservice**: Asynchronous web service handling AI orchestration, file management, settings, usage logging, and authentication.
* **Google Gemini AI Integration**: Multi-model integration for code generation, workspace assistance, multi-turn chat, and context-aware responses.
* **Token Usage & Latency Tracking**: Tracks `promptTokens`, `completionTokens`, and request `latencyMs` for every AI prompt execution.
* **Secure JWT Authentication**: HTTP-only secure cookie support, JSON Web Token issuance and verification, password hashing via `bcrypt`.
* **CORS & Exception Handling**: Enterprise exception handling, centralized logging, and strict origin validation.

---

## 🏗️ System Architecture & Workflow

```mermaid
flowchart TD
    subgraph Client ["Client Layer (Browser)"]
        UI["Next.js 15 Frontend UI"]
        Chat["AI Chat Panel"]
        Editor["Code Editor & Snippets"]
        Dashboard["Analytics Dashboard"]
    end

    subgraph NextServer ["Next.js App Server (Port 3000)"]
        MW["Next.js Route Middleware (JWT Guard)"]
        Proxy["App API Proxy Routes (/api/*)"]
    end

    subgraph Backend ["FastAPI Engine (Port 8000)"]
        API["FastAPI App (main.py)"]
        AIRouter["AI Router (/api/v1/ai)"]
        AuthRouter["Auth Router (/api/v1/auth)"]
        AIService["AI Service / Gemini Integration"]
        UsageTracker["Usage & Metrics Logging"]
    end

    subgraph Data ["Database Layer"]
        Prisma["Prisma ORM"]
        DB[(SQLite / PostgreSQL dev.db)]
    end

    subgraph External ["External Services"]
        Gemini["Google Gemini AI API"]
    end

    UI -->|Requests| MW
    MW -->|Authenticated| Proxy
    Proxy -->|REST API Calls| API
    API --> AIRouter
    API --> AuthRouter
    AIRouter --> AIService
    AIService -->|Prompts| Gemini
    Gemini -->|AI Response| AIService
    AIService --> UsageTracker
    UsageTracker --> Prisma
    AuthRouter --> Prisma
    Prisma --> DB
```

---

## 📁 Project Directory Structure

```
Thedal_AI/
├── backend/                         # FastAPI Python Backend Service
│   ├── app/
│   │   ├── config.py                # Environment configuration & validations
│   │   ├── database.py              # SQLite/PostgreSQL connection setup
│   │   ├── main.py                  # FastAPI main application entrypoint
│   │   ├── models.py                # Database models and ORM abstractions
│   │   ├── repositories/            # Data access object (DAO) repositories
│   │   ├── routers/                 # FastAPI HTTP Route handlers
│   │   │   ├── ai.py                # AI generation & workspace chat endpoints
│   │   │   ├── auth.py              # User authentication endpoints
│   │   │   ├── files.py             # File management & snippet endpoints
│   │   │   ├── health.py            # System health check endpoint
│   │   │   ├── prompts.py           # Prompt template CRUD operations
│   │   │   ├── settings.py          # User settings persistence
│   │   │   └── usage.py             # Usage analytics & token tracking
│   │   ├── schemas/                 # Pydantic data schemas
│   │   ├── services/                # Business logic & AI orchestration
│   │   │   ├── ai_service.py        # Gemini API integration service
│   │   │   ├── auth_service.py      # JWT & password security service
│   │   │   ├── chat_service.py      # Chat thread orchestration
│   │   │   ├── metrics_service.py   # Metrics data aggregation service
│   │   │   ├── project_service.py   # Project & workspace state management
│   │   │   └── settings_service.py  # User settings management
│   │   └── utils/                   # Shared backend utilities & loggers
│   ├── Dockerfile                   # Docker container definition for backend
│   ├── requirements.txt             # Python dependencies
│   └── venv/                        # Python virtual environment
├── prisma/
│   ├── dev.db                       # Local SQLite Database file
│   ├── schema.prisma                # Prisma ORM Data Schema definition
│   └── seed.ts                      # Seeding script for metrics & initial data
├── src/                             # Next.js Frontend Application
│   ├── app/
│   │   ├── api/                     # Next.js API Serverless Proxy Routes
│   │   │   ├── ai/                  # Proxy calls to FastAPI AI router
│   │   │   ├── analytics/           # Dashboard metrics proxy
│   │   │   ├── auth/                # JWT cookie login, logout, me, register
│   │   │   ├── health/              # Frontend health checks
│   │   │   ├── project/             # Project workspace proxy
│   │   │   ├── settings/            # Settings proxy
│   │   │   └── workspace/           # Workspace proxy
│   │   ├── auth/                    # Login & Registration Page (3D Scene UI)
│   │   ├── dashboard/               # Main Dashboard page (Recharts + KPIs)
│   │   ├── settings/                # Settings & System Configuration Page
│   │   ├── workspace/               # Interactive Workspace (Chat + Editor)
│   │   ├── globals.css              # Tailwind CSS v4 & custom glassmorphism styles
│   │   ├── layout.tsx               # Root Layout with ThemeProvider
│   │   └── page.tsx                 # Root landing & route redirect
│   ├── components/                  # React UI Components
│   │   ├── AIChatPanel.tsx          # Main AI Chat interface
│   │   ├── CodeEditor.tsx           # Multi-language editor component
│   │   ├── MetricsChart.tsx         # Recharts visualizer component
│   │   ├── ThemeProvider.tsx        # Light/Dark mode provider
│   │   ├── auth/                    # Auth forms and 3D Canvas visualizer
│   │   ├── chat/                    # Sidebar, message list, chat inputs
│   │   ├── dashboard/               # KPI cards, Top Days visualizers
│   │   ├── ui/                      # Buttons, spinners, modal dialogs
│   │   └── workspace/               # Skills list, snippet cards, file tree
│   ├── lib/
│   │   ├── auth.ts                  # Client JWT token helper functions
│   │   └── prisma.ts                # Prisma Client singleton
│   └── middleware.ts                # Next.js Route Guard Middleware
├── .env                             # Database connection URL
├── .env.example                     # Environment template file
├── .env.local                       # Next.js local environment variables
├── docker-compose.yml               # PostgreSQL & service container setup
├── next.config.ts                   # Next.js 15 configuration
├── package.json                     # Frontend dependencies & npm scripts
└── README.md                        # Project Documentation
```

---

## ⚡ Full End-to-End Data & Execution Logic

### 1. User Authentication Workflow
1. User submits credentials on `/auth` (Login or Register).
2. Request hits Next.js API route `/api/auth/login` or `/api/auth/register`.
3. Backend validates password hash using `bcrypt` and generates a signed JWT token.
4. JWT token is attached as an `HTTP-Only` secure cookie (`token`).
5. Next.js `middleware.ts` intercepts all incoming requests to protected routes (`/workspace`, `/dashboard`, `/settings`), verifying token validity before rendering pages.

### 2. AI Chat & Code Execution Workflow
1. User enters a query or attaches code context in the `ChatInput` component (`src/components/chat/ChatInput.tsx`).
2. Request is dispatched to `/api/ai/chat` proxy route, forwarding payload (message, thread ID, code snippet) to FastAPI backend `/api/v1/ai/generate`.
3. The `ai_service.py` construct formats system instructions, prompt templates, and context.
4. Call is executed against Google Gemini AI.
5. Response is returned, usage metrics (`promptTokens`, `completionTokens`, `latencyMs`) are calculated and logged into the `UsageLog` database model.
6. Markdown response with syntactically formatted code blocks is rendered dynamically on screen. User can execute, copy, or save code blocks directly to `SavedSnippet`.

---

## 🗄️ Database Models (Prisma Schema)

The database structure is managed via Prisma ORM (`prisma/schema.prisma`):

```prisma
datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id           String   @id @default(uuid())
  email        String   @unique
  name         String?
  passwordHash String
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

model Metric {
  id        String   @id @default(uuid())
  category  String   // e.g., "revenue", "signups", "conversions"
  value     Float
  timestamp DateTime
  createdAt DateTime @default(now())
}

model PromptTemplate {
  id          String   @id @default(uuid())
  name        String
  description String
  content     String
  mode        String   // "code" | "debug" | "explain" | "refactor" | "sql" | "architecture"
  createdAt   DateTime @default(now())
}

model SavedSnippet {
  id        String   @id @default(uuid())
  title     String
  code      String
  language  String
  threadId  String?
  createdAt DateTime @default(now())
}

model UsageLog {
  id               String   @id @default(uuid())
  userId           String
  model            String
  promptTokens     Int
  completionTokens Int
  latencyMs        Int
  status           String   // "success" | "error"
  errorMessage     String?
  createdAt        DateTime @default(now())
}
```

---

## 🔌 API Endpoints Reference

### Next.js API Proxy Routes

| Route | Method | Description |
|---|---|---|
| `/api/auth/register` | `POST` | Register a new user |
| `/api/auth/login` | `POST` | Authenticate user & issue HTTP-only JWT cookie |
| `/api/auth/logout` | `POST` | Clear authentication cookie |
| `/api/auth/me` | `GET` | Get authenticated user info |
| `/api/ai/chat` | `POST` | Proxy message payload to FastAPI AI service |
| `/api/analytics/metrics` | `GET` | Fetch aggregated metric chart data |
| `/api/workspace/snippets` | `GET / POST` | Manage saved code snippets |
| `/api/settings` | `GET / PUT` | Fetch or update user settings |

### FastAPI Backend Endpoints (`http://localhost:8000`)

| Route | Method | Description |
|---|---|---|
| `/health` | `GET` | Backend health & configuration status check |
| `/api/v1/auth/login` | `POST` | Token generation & validation endpoint |
| `/api/v1/ai/generate` | `POST` | Execute AI generation via Gemini model |
| `/api/v1/ai/workspace-chat` | `POST` | Multi-turn contextual chat generation |
| `/api/v1/prompts` | `GET / POST` | Retrieve or add custom prompt templates |
| `/api/v1/usage` | `GET` | Retrieve token consumption & request latency logs |
| `/api/v1/files/upload` | `POST` | Upload and process context files |

---

## 🛠️ Local Installation & Development Setup

### Prerequisites
- **Node.js**: `v18.x` or later
- **Python**: `v3.11` or later
- **Git** installed

### 1. Clone Repository & Setup Frontend
```bash
# Clone the repository
git clone https://github.com/jayaprakashSs/Thedal_AI.git
cd Thedal_AI

# Install Node dependencies
npm install
```

### 2. Setup Backend Engine
```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Mac/Linux:
source venv/bin/activate

# Install Python requirements
pip install -r requirements.txt
cd ..
```

### 3. Environment Variables Configuration

Create a `.env` and `.env.local` file in the root directory:

```env
# Database configuration
DATABASE_URL="file:./dev.db"

# JWT Secret for Session Security
JWT_SECRET="your_super_secret_jwt_key_here"

# Backend FastAPI URL
NEXT_PUBLIC_API_URL="http://localhost:8000"

# Google Gemini API Key
GEMINI_API_KEY="your_gemini_api_key_here"
```

### 4. Database Migration & Seeding
```bash
# Generate Prisma Client & Sync SQLite database
npx prisma db push

# Seed initial metrics & test templates
npx prisma db seed
```

### 5. Running the Application

Start the **FastAPI Backend** (Terminal 1):
```bash
cd backend
.\venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

Start the **Next.js Frontend** (Terminal 2):
```bash
npm run dev
```

Open your browser at **`http://localhost:3000`**.

---

## 🐳 Docker & Docker Compose Deployment

The project includes pre-configured Dockerfiles and Docker Compose files for both development and production environments. Both services (`backend` and `frontend`) are configured with `restart: always` to ensure auto-restart on system reboots or unhandled container failures.

### Development Mode (with hot-reloading)

```bash
# Build and run containers for development (Frontend on http://localhost:3000, Backend on http://localhost:8000)
docker compose up --build

# Or run in detached mode
docker compose up -d --build

# View container logs
docker compose logs -f

# Stop environment
docker compose down
```

### Production Mode (Optimized Standalone Build)

```bash
# Build and start optimized production containers
docker compose -f docker-compose.prod.yml up --build -d

# Check running containers
docker compose -f docker-compose.prod.yml ps

# Stop production containers
docker compose -f docker-compose.prod.yml down
```

---

## 🤝 Contributing & License

Contributions, issues, and feature requests are welcome!  
Feel free to check the [Issues page](https://github.com/jayaprakashSs/Thedal_AI/issues).

Developed with ❤️ for Next-Generation AI Workspaces.
