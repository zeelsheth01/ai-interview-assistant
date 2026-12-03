# Interview Assistant — System Architecture & End-to-End Workflow (`flow.md`)

This document provides a comprehensive technical overview and architectural blueprint of the **Interview Assistant** application, mapping out user journeys, data pipelines, AI models, APIs, and state transitions.

---

## 1. High-Level System Architecture

The application is built on a decoupled, asynchronous client-server architecture:

```mermaid
flowchart TD
    subgraph Client["Frontend Client (React 19 + TypeScript + Vite)"]
        UI["Obsidian UI (Figtree & JetBrains Mono)"]
        Speech["Web Speech Recognition & Synthesis API"]
        Router["React Router v7 (Protected Routes)"]
        APIClient["Axios HTTP Client + JWT Interceptors"]
    end

    subgraph Gateway["API & Application Layer (FastAPI)"]
        CORS["CORS Middleware"]
        AuthMid["JWT Auth & Password Security (bcrypt)"]
        RedisCache["FastAPI-Cache (Redis Backend)"]
        Routers["FastAPI APIRouter Endpoints"]
    end

    subgraph Services["Core Intelligence & Business Services"]
        LLM["LLM Provider (Google Gemini 2.5 Flash)"]
        MockService["Mock Interview Service (18 Categories + Turn Loop)"]
        AIService["AI Service (STAR Telemetry & Answer Critique)"]
        PDFParser["Resume Parser (PyMuPDF & Entity OCR)"]
        PayService["Payment Service (Razorpay & HMAC-SHA256)"]
    end

    subgraph DataTier["Persistence & Cache Tier"]
        DB[(Database: SQLite / PostgreSQL)]
        Redis[(Redis Key-Value Cache)]
    end

    UI --> Router
    Router --> Speech
    Router --> APIClient
    APIClient -->|HTTP / JSON + Bearer Token| CORS
    CORS --> AuthMid
    AuthMid --> Routers
    Routers <--> RedisCache
    RedisCache <--> Redis
    Routers --> Services
    Services --> LLM
    Services --> DB
```

### Technology Stack Overview

| Layer | Technologies | Responsibilities |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons | Responsive modern Obsidian interface, live chamber timers, audio speech capture. |
| **Design & Typography** | Figtree (Typeform-inspired clean sans), JetBrains Mono, Obsidian Dark (`#09090B`) | Clean aesthetic, high contrast readability, precision 1px borders, emerald status accents. |
| **Backend API** | FastAPI, Python 3.12, Uvicorn, Pydantic v2 | High-throughput async REST endpoints, validation, CORS, token verification. |
| **AI / LLM Engine** | Google Gemini 2.5 Flash (`gemini-2.5-flash`), Google GenAI SDK | Question generation, real-time response critique, context-aware adaptive follow-ups, report synthesis. |
| **Document Processing**| PyMuPDF (`fitz`), Regex Entity Matchers | Extraction of text, technical skills, projects, and work experience from PDF resumes. |
| **Database & Cache** | SQLAlchemy 2.0, SQLite / Neon PostgreSQL, Redis | Persistent storage of user credentials, resumes, syllabi, mock turns, reports, and minute balances. |
| **Payments & Billing** | Razorpay Python SDK, HMAC-SHA256 signature verification | Prepaid minute credit packs (₹10/min), instant webhook/verification, minute wallet debiting. |

---

## 2. Core Workflow 1: Authentication & User Session Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Candidate
    participant UI as Browser (React App)
    participant API as FastAPI Backend
    participant DB as Database (SQLAlchemy)

    alt Registration Flow
        Candidate->>UI: Enters Name, Email, Password
        UI->>API: POST /register {name, email, password}
        API->>API: Hash password via bcrypt
        API->>DB: INSERT into users
        DB-->>API: User Record Created
        API-->>UI: 201 Created {message, token}
        UI->>UI: Store token, redirect to /dashboard
    else Standard Login Flow
        Candidate->>UI: Enters Email & Password
        UI->>API: POST /login {email, password}
        API->>DB: SELECT * FROM users WHERE email = :email
        API->>API: Verify bcrypt hash
        API->>API: Issue signed JWT (HS256)
        API-->>UI: 200 OK {token, user_id, email, name}
        UI->>UI: Persist in localStorage, redirect to /dashboard
    else Google OAuth Flow
        Candidate->>UI: Clicks "Continue with Google"
        UI->>UI: Google Login Popup
        UI->>API: POST /auth/google {credential_token}
        API->>API: Verify Google ID token
        API->>DB: Upsert user record
        API-->>UI: 200 OK {token, user}
    end
```

---

## 3. Core Workflow 2: Resume Intelligence & Question Generation Pipeline

The resume ingestion engine turns static PDF documents into a personalized, project-grounded interview syllabus.

```mermaid
flowchart TD
    A["Candidate Uploads Resume (.pdf)"] --> B["FastAPI Endpoint: POST /upload"]
    B --> C["PyMuPDF (fitz) Stream Processing"]
    C --> D["Raw Text Extraction & Cleanup"]
    D --> E["Skill Taxonomy & Entity Matching"]
    E --> F["Extract Tech Stack, Experience, & Projects"]
    F --> G["Construct System Prompt for Gemini 2.5 Flash"]
    G --> H["LLM Generates Grounded Question Syllabus"]
    H --> I["Parse JSON: Category, Difficulty, Expected Keywords"]
    I --> J[("Persist to DB: Resumes, Skills, InterviewQuestions")]
    J --> K["Return Formatted Syllabus to Frontend Dashboard"]
```

### Detailed Pipeline Stages:
1. **Upload**: User submits PDF document through the drag-and-drop chamber in `/upload`.
2. **Text Parsing**: PyMuPDF extracts raw text blocks, sanitizes multi-column structures, and handles non-standard PDF fonts.
3. **Skill Taxonomy Extraction**: Extracted tokens are mapped against 15+ engineering domains (Frontend, Backend, Distributed Systems, Cloud, Database, AI/ML, DevOps).
4. **Grounded Prompting**: Google Gemini 2.5 Flash is instructed to synthesize questions strictly referencing the candidate's declared architecture, preventing generic textbook flashcards.
5. **Persistence**: Questions are stored with tags, difficulties, and expected STAR keywords, populating the candidate's personalized Dashboard syllabus.

---

## 4. Core Workflow 3: Targeted Practice Workspace & Verbal Chamber

Candidates practice answering questions verbally or in writing with instant AI evaluation.

```mermaid
sequenceDiagram
    autonumber
    actor Candidate
    participant Workspace as Practice Workspace / Verbal Modal
    participant WebSpeech as Web Speech Recognition API
    participant SpeechSynth as SpeechSynthesis (TTS)
    participant API as FastAPI (/ai/evaluate-answer)
    participant Gemini as Gemini 2.5 Flash

    Workspace->>SpeechSynth: Play Question Audio aloud (TTS)
    Candidate->>Workspace: Clicks "Start Speaking"
    Workspace->>WebSpeech: Initialize SpeechRecognition (continuous: true)
    Candidate->>Workspace: Speaks verbal answer
    WebSpeech-->>Workspace: Emits live transcript stream
    Workspace->>Workspace: Calculate telemetry (WPM, Fillers: um, uh, like, etc.)
    Candidate->>Workspace: Clicks "Submit Answer"
    Workspace->>API: POST /ai/evaluate-answer {question, answer, mode, telemetry}
    API->>Gemini: Critique answer (STAR: Situation, Task, Action, Result)
    Gemini-->>API: JSON {score/10, strengths, improvements, ideal_answer}
    API-->>Workspace: 200 OK Critique Payload
    Workspace->>Candidate: Display score dial, strengths, gaps, & model response
```

---

## 5. Core Workflow 4: Adaptive AI Mock Interview Practice System

This is the flagship interactive interview chamber. Unlike static chatbots, it behaves like a Senior Lead / Technical Interviewer, adapting every subsequent question to the candidate's live responses across 18 specialized categories.

### State Transition Diagram

```mermaid
stateDiagram-v2
    [*] --> Setup: Configure Role, Tech Stack, Difficulty, Duration
    Setup --> ActiveChamber: POST /api/v1/mock-interview/sessions
    
    state ActiveChamber {
        [*] --> Turn1_Intro: Mandatory Self-Introduction Q1
        Turn1_Intro --> CandidateResponse: Candidate Speaks / Types Intro
        CandidateResponse --> AIEvaluation: POST .../respond
        AIEvaluation --> TurnN_Adaptive: Generate Follow-Up (Categories 2-18)
        TurnN_Adaptive --> CandidateResponse: Next Turn Loop
    }

    ActiveChamber --> Concluded: Complete Session / Timer Expires
    Concluded --> GeneratingReport: POST .../complete
    GeneratingReport --> FinalReport: Synthesize Overall Score & Category Radar
    FinalReport --> [*]
```

### Turn-by-Turn Adaptive Loop Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Candidate
    participant ChatUI as Mock Interview Chamber (/mock-interview/:id)
    participant Service as MockInterviewService
    participant LLM as Google Gemini 2.5 Flash
    participant DB as SQLite / PostgreSQL

    Note over ChatUI,Service: Step 1: Session Initialization
    ChatUI->>Service: Create Session (Job Role, Tech Stack, Format, Duration)
    Service->>DB: INSERT into mock_interview_sessions (status: 'active')
    Service->>DB: INSERT Turn 1 with MANDATORY_FIRST_QUESTION (Self-Intro)
    Service-->>ChatUI: Session Initialized with Question 1

    Note over ChatUI,Service: Step 2: Adaptive Turn Iteration (Turns 2 .. N)
    loop Interview Turns Loop
        Candidate->>ChatUI: Provides Verbal/Written Answer
        ChatUI->>Service: POST /sessions/:id/respond {answer_text, duration_seconds}
        Service->>LLM: Evaluate Answer (Context: previous turns + candidate stack)
        LLM-->>Service: JSON {score/10, strengths, gaps, model_answer}
        Service->>LLM: Generate Next Question (Select from 18 Categories based on response)
        LLM-->>Service: JSON {next_question, category, difficulty, expected_focus}
        Service->>DB: UPDATE Turn N (Answer + Evaluation)
        Service->>DB: INSERT Turn N+1 (Next Question)
        Service-->>ChatUI: Return Evaluation Critique + Next Question
        ChatUI->>Candidate: Render inline drawer + Display next question
    end

    Note over ChatUI,Service: Step 3: Concluding Session & Final Report
    Candidate->>ChatUI: Clicks "Conclude Interview" (or countdown expires)
    ChatUI->>Service: POST /sessions/:id/complete
    Service->>DB: Fetch all turns & evaluations for session
    Service->>LLM: Synthesize Comprehensive Performance Report
    LLM-->>Service: JSON {overall_score/100, category_scores, summary, roadmap}
    Service->>DB: INSERT into mock_interview_reports
    Service->>DB: UPDATE session (status: 'completed')
    Service-->>ChatUI: 200 OK Report Ready
    ChatUI->>Candidate: Navigate to /mock-interview/:id/report
```

### The 18 Adaptive Interview Categories
1. **Introduction & Academic Background** (Always Question 1)
2. **Project-Based Questions** (Architecture, data flow, tradeoffs)
3. **Technology Selection & Decision-Making** (Why PostgreSQL vs MongoDB? Why React?)
4. **Real-World Industry Scenario Questions** (Outages, bad inputs, concurrency spikes)
5. **Security-Based Questions** (JWT, SQLi, XSS, CSRF, RBAC, secret management)
6. **Debugging & Troubleshooting Questions** (500 errors, memory leaks, high CPU)
7. **Database & DBMS Questions** (Indexes, normalization, transactions, ACID, migrations)
8. **Backend & API Development Questions** (REST, middleware, error handling, rate limits)
9. **Frontend Development Questions** (Hooks, state, re-renders, performance, a11y)
10. **Performance & Scalability Questions** (10k-100k users, caching, CDNs, horizontal scaling)
11. **System Design & Architecture Questions** (Microservices, message queues, storage)
12. **Deployment & DevOps Questions** (CI/CD, Docker, rollbacks, monitoring)
13. **Data Structures & Algorithms** (Arrays, trees, graphs, space/time complexity)
14. **Programming Fundamentals & OOP** (SOLID principles, polymorphism, async)
15. **Testing & Quality Assurance** (Unit, integration, E2E, mocking)
16. **Practical Coding & Implementation Scenarios** (Logic puzzles, edge case handling)
17. **Critical Thinking & Problem-Solving** (Ambiguous requirements, engineering tradeoffs)
18. **HR & Behavioral Questions** (Conflicts, leadership, timelines, ownership)

---

## 6. Core Workflow 5: Prepaid Minutes & Billing Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Candidate
    participant UI as Pricing Page (/pricing)
    participant RazorpayModal as Razorpay Checkout SDK
    participant API as FastAPI Backend
    participant RazorpayAPI as Razorpay Payment Gateway
    participant DB as Database (SQLAlchemy)

    Candidate->>UI: Selects Minute Pack (e.g., 30 Mins @ ₹10/min = ₹300)
    UI->>API: POST /api/v1/payments/create-order {minutes: 30}
    API->>RazorpayAPI: orders.create {amount: 30000, currency: "INR"}
    RazorpayAPI-->>API: {id: "order_xyz123", amount: 30000}
    API->>DB: INSERT into payment_orders (status: 'created')
    API-->>UI: {order_id: "order_xyz123", key_id, amount}
    UI->>RazorpayModal: Open checkout dialog with options
    Candidate->>RazorpayModal: Completes payment (UPI / Card / NetBanking)
    RazorpayModal-->>UI: {razorpay_payment_id, razorpay_order_id, razorpay_signature}
    UI->>API: POST /api/v1/payments/verify {payment_id, order_id, signature}
    API->>API: Compute HMAC-SHA256 signature with Key Secret
    alt Signature Valid
        API->>DB: UPDATE payment_orders SET status = 'paid'
        API->>DB: Credit User Wallet Minutes (+30 mins)
        API-->>UI: 200 OK {success: true, new_balance}
        UI->>Candidate: Display Success Toast & Updated Balance
    else Signature Invalid
        API-->>UI: 400 Bad Request {error: "Signature Verification Failed"}
    end
```

---

## 7. Entity Relationship Model (Database Schema)

```mermaid
erDiagram
    User ||--o{ Resume : uploads
    User ||--o{ InterviewQuestion : owns
    User ||--o{ MockInterviewSession : conducts
    User ||--o{ PaymentOrder : purchases
    User ||--o{ MinuteUsage : consumes

    Resume ||--o{ Skill : contains
    Resume ||--o{ InterviewQuestion : generates

    MockInterviewSession ||--o{ MockInterviewTurn : contains
    MockInterviewSession ||--o| MockInterviewReport : produces

    User {
        int id PK
        string email UK
        string hashed_password
        string name
        int available_minutes
        datetime created_at
    }

    Resume {
        int id PK
        int user_id FK
        string filename
        text raw_text
        datetime uploaded_at
    }

    Skill {
        int id PK
        int resume_id FK
        string name
        string category
    }

    InterviewQuestion {
        int id PK
        int user_id FK
        int resume_id FK
        text question_text
        string category
        string difficulty
        text answer_critique
    }

    MockInterviewSession {
        string id PK
        int user_id FK
        string job_role
        string experience_level
        string interview_format
        int target_duration_minutes
        string status
        datetime started_at
        datetime completed_at
    }

    MockInterviewTurn {
        string id PK
        string session_id FK
        int turn_number
        text question_text
        string category
        text answer_text
        float score
        text strengths
        text improvements
        text model_answer
        int response_duration_seconds
    }

    MockInterviewReport {
        string id PK
        string session_id FK
        float overall_score
        string performance_rating
        text strengths_summary
        text improvement_roadmap
        json category_breakdown
        datetime created_at
    }

    PaymentOrder {
        string id PK
        int user_id FK
        string razorpay_order_id
        string razorpay_payment_id
        int amount
        int minutes_purchased
        string status
        datetime created_at
    }

    MinuteUsage {
        string id PK
        int user_id FK
        string session_id
        int minutes_deducted
        string reason
        datetime created_at
    }
```

---

## 8. Complete API Endpoint Reference

| Method | Endpoint | Router | Description | Auth Required |
| :--- | :--- | :--- | :--- | :---: |
| `GET` | `/` | Root | Health check & system banner | No |
| `POST` | `/register` | Auth | Register candidate profile (bcrypt hashed) | No |
| `POST` | `/login` | Auth | Authenticate candidate & return signed JWT | No |
| `POST` | `/auth/google` | Auth | Google OAuth 2.0 token verification | No |
| `POST` | `/auth/forgot-password` | Auth | Request password reset token | No |
| `POST` | `/auth/reset-password` | Auth | Reset password with token | No |
| `GET` | `/me` | Auth | Retrieve authenticated candidate profile | Yes |
| `POST` | `/upload` | Resume | Upload & parse PDF resume, generate syllabus | Yes |
| `GET` | `/get-skills` | Resume | Fetch extracted skills for candidate | Yes |
| `GET` | `/get-questions` | Resume | Fetch personalized syllabus questions | Yes |
| `POST` | `/ai/evaluate-answer` | AI | Evaluate candidate's STAR answer | Yes |
| `POST` | `/api/v1/mock-interview/sessions` | Mock Interview | Create a new adaptive mock interview session | Yes |
| `GET` | `/api/v1/mock-interview/sessions` | Mock Interview | List candidate's past mock interview sessions | Yes |
| `GET` | `/api/v1/mock-interview/sessions/{id}` | Mock Interview | Fetch live session details and full turn history | Yes |
| `POST` | `/api/v1/mock-interview/sessions/{id}/respond` | Mock Interview | Submit candidate answer & generate adaptive Q | Yes |
| `POST` | `/api/v1/mock-interview/sessions/{id}/complete` | Mock Interview | Conclude session & synthesize final report | Yes |
| `GET` | `/api/v1/mock-interview/sessions/{id}/report` | Mock Interview | Retrieve synthesized performance report | Yes |
| `POST` | `/api/v1/payments/create-order` | Payments | Create Razorpay order for prepaid minutes | Yes |
| `POST` | `/api/v1/payments/verify` | Payments | Verify HMAC-SHA256 signature & credit minutes | Yes |
| `GET` | `/api/v1/payments/balance` | Payments | Fetch current candidate minute wallet balance | Yes |

---

## 9. Directory Structure & Key Files

```
ai-interview-assistant/
├── app/                              # FastAPI Backend Application
│   ├── main.py                       # App entry point, CORS, and Lifespan Redis cache
│   ├── api/v1/                       # Versioned REST API Routers
│   │   ├── endpoints/
│   │   │   ├── auth.py               # Authentication (JWT, bcrypt, Google OAuth)
│   │   │   ├── resume.py             # PDF Resume upload & question extraction
│   │   │   ├── ai.py                 # STAR answer evaluation & guidance stream
│   │   │   ├── mock_interview.py     # 6 Endpoints for Mock Interview practice
│   │   │   └── payments.py           # Razorpay checkout & balance verification
│   ├── core/                         # Global application settings & config
│   │   └── config.py                 # Environment variables (GEMINI_API_KEY, DB URLs)
│   ├── db/                           # SQLAlchemy base & session factories
│   │   ├── base.py                   # Model DeclarativeBase
│   │   └── session.py                # Database connection engine
│   ├── models/                       # SQLAlchemy Database Entity Models
│   │   ├── user.py                   # User entity
│   │   ├── resume.py                 # Resume entity
│   │   ├── skill.py                  # Extracted skill taxonomy
│   │   ├── interview_question.py     # Grounded question bank
│   │   ├── mock_interview.py         # Sessions, Turns, and Performance Reports
│   │   └── payment.py                # Payment orders & minute ledger
│   └── services/                     # Business Logic & Third-Party Adapters
│       ├── llm_provider.py           # Multi-model Google Gemini 2.5 Flash caller
│       ├── resume_parser.py          # PyMuPDF PDF parsing & OCR extraction
│       ├── mock_interview_service.py # 18 Categories engine & adaptive turn logic
│       ├── ai_service.py             # STAR methodology answer evaluation
│       └── payment_service.py        # Razorpay SDK & signature cryptography
│
├── frontend/                         # React 19 Frontend Application
│   ├── index.html                    # Root HTML (Figtree & JetBrains Mono fonts)
│   ├── tailwind.config.js            # Tailwind config (Obsidian Dark palette)
│   ├── src/
│   │   ├── App.tsx                   # Central router & protected route guards
│   │   ├── main.tsx                  # React DOM root entry
│   │   ├── index.css                 # Obsidian dark base & component layer styles
│   │   ├── styles/tokens.css         # Master design tokens & button systems
│   │   ├── components/               # Shared UI Components
│   │   │   ├── layout/AppHeader.tsx  # Sticky header with session metrics
│   │   │   ├── Sidebar.tsx           # Collapsible workspace navigation
│   │   │   ├── VoiceInterviewModal.tsx # Speech-to-Text verbal practice modal
│   │   │   └── landing/              # Landing page components (Hero, Navbar, etc.)
│   │   ├── pages/                    # Route Page Components
│   │   │   ├── LandingPage.tsx       # Public marketing page
│   │   │   ├── login.tsx             # Candidate login & Google OAuth
│   │   │   ├── Register.tsx          # Candidate registration
│   │   │   ├── ForgotPassword.tsx    # Password reset flow
│   │   │   ├── Dashboard.tsx         # Personalized interview syllabus
│   │   │   ├── Upload.tsx            # Resume PDF intelligence uploader
│   │   │   ├── InterviewWorkspace.tsx# Written & verbal practice chamber
│   │   │   ├── MockInterviewSetup.tsx# Config screen for mock sessions
│   │   │   ├── MockInterviewChat.tsx # Live mock interview chamber
│   │   │   ├── MockInterviewReportPage.tsx # Final performance intelligence report
│   │   │   └── PricingPage.tsx       # Razorpay prepaid minute packages
│   │   └── services/
│   │       ├── mockInterviewApi.ts   # Typed API client for mock sessions
│   │       └── paymentApi.ts         # Payment client & Razorpay checkout
│   └── scripts/
│       ├── test-live-chrome.mjs      # Puppeteer automated suite for main routes
│       └── test-mock-interview-chrome.mjs # Puppeteer automated mock interview test
│
├── flow.md                           # This system architecture & workflow document
└── requirements.txt                  # Python dependencies
```

---

## 10. Verification & Operational Guidelines

- **Start Backend**: `venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000`
- **Start Frontend**: `cd frontend; npm run dev -- --host 127.0.0.1 --port 5173`
- **Run Unit Tests**: `cd frontend; npm run test`
- **Run Production Build**: `cd frontend; npm run build`
- **Run Automated Chrome Test**: `node frontend/scripts/test-mock-interview-chrome.mjs`
