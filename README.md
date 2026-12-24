<div align="center">
  <img src="./assets/codecombat-arena-banner.jpg" alt="CodeCombat Arena Banner" width="100%" />

  <h1>⚔️ CodeCombat Arena</h1>

  <p>
    <strong>Full-stack competitive DSA platform featuring a sandboxed multi-language code execution engine, AI Referee, live 1v1 coding battles, tournaments, solo Practice Arena, and virtual coin economy.</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-18.2-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
    <img src="https://img.shields.io/badge/Vite-7.0-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js & Express" />
    <img src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Socket.IO-4.7-010101?style=for-the-badge&logo=socket.io&logoColor=white" alt="Socket.IO" />
    <img src="https://img.shields.io/badge/Firebase-Auth-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" alt="Firebase Auth" />
  </p>
</div>

---

## 🚀 Overview

**CodeCombat Arena** combines competitive programming, gamified progression, real-time multiplayer infrastructure, and AI-assisted evaluation into a unified full-stack web application:

- **1v1 Coding Battles** — Compete in ranked matches with live matchmaking queues, Socket.IO status updates, and automated winner determination.
- **Sandboxed Multi-Language Judge Engine** — Compile and run code locally across **C, C++, Java, Python, and JavaScript** with an async job queue, worker pipeline, strict timeouts, sanitized environment variables, and real-time stage streaming (`QUEUED → COMPILING → RUNNING → JUDGING → COMPLETED`).
- **Solo Practice Arena** — Filter problems by topic and difficulty or launch **AI Smart Practice** tailored to detected weak topics, complete with Monaco Editor, bookmarks, notes, and result breakdowns.
- **300+ Seeded DSA Problems** — Structured problem bank spanning 42 DSA categories (Arrays, Strings, Trees, Graphs, DP, Heaps, Tries, DSU, Segment Trees, and more) with automated audit and consistency validation scripts.
- **Tournaments & AI Problem Generator** — Join Easy/Medium/Hard contests with countdown timers and leaderboards, or generate custom DSA tournament sets using **OpenAI** or **Gemini**.
- **AI Referee** — Evaluates submissions on logic, readability, naming conventions, and maintainability to provide scoring, explanations, and actionable feedback.
- **Virtual Economy & Rank System** — Coin wallet, transaction ledger, signup/match rewards, and automatic rank progression (**Bronze / Silver / Gold**), plus Razorpay payment dependency support.

---

## 🛠️ Tech Stack (What Is Used in This Project)

### Frontend (Root App)
| Technology | Purpose |
| :--- | :--- |
| **React 18** | Component-based UI and state management |
| **Vite 7** | Fast dev server, HMR, API proxy, and production builds |
| **Tailwind CSS 3** | Utility-first styling, custom dark theme, and animations |
| **React Router v6** | Client-side routing and protected routes |
| **Monaco Editor (`@monaco-editor/react`)** | Full VS Code-style in-browser code editor |
| **Axios** | HTTP client for REST API communication |
| **Socket.IO Client** | Real-time online/queue telemetry and judge stage events |
| **Firebase Web SDK** | Google / Firebase authentication client integration |
| **Lucide React** | Crisp iconography across the interface |
| **ESLint** | Code quality and React hooks linting |

### Backend (`server/`)
| Technology | Purpose |
| :--- | :--- |
| **Node.js & Express.js** | REST API server and middleware pipeline |
| **MongoDB & Mongoose 8** | Database storage for users, problems, matches, tournaments, submissions, sessions, notes, bookmarks, payments, and transactions |
| **Socket.IO 4.7** | Bidirectional real-time events for matchmaking, live status, and judge stages |
| **JWT (`jsonwebtoken`) & `cookie-parser`** | Stateless authentication with HTTP-only cookie support |
| **bcryptjs** | Password hashing and verification |
| **Firebase Admin SDK** | Server-side Firebase ID token verification (with Google OAuth2 `tokeninfo` fallback) |
| **Nodemailer** | Email delivery for OTP-based password resets |
| **Razorpay** | Payment gateway dependency included in root `package.json` |

### Security & Validation
| Package | Purpose |
| :--- | :--- |
| **Helmet** | Secure HTTP response headers |
| **CORS** | Controlled cross-origin access (env-driven in production) |
| **express-rate-limit** | Rate limiting (including `/forgot-password` protection) |
| **express-mongo-sanitize** | MongoDB operator injection prevention |
| **Custom `sanitizeInput` & `xss-clean`** | Request input sanitization against XSS payloads |
| **Joi** | Strict request body schema validation |

### AI & Code Execution Engine
| Component | Purpose |
| :--- | :--- |
| **OpenAI API (`gpt-3.5-turbo`)** | AI Referee evaluation and AI Tournament problem generation |
| **Google Gemini API (`gemini-1.5-flash`)** | Alternate/fallback AI provider for referee & problem generation |
| **Custom Sandboxed Execution Engine** | Isolated temporary workspace runner using `child_process.execFile`, stripped environment variables, output caps, and timeout enforcement |
| **Language Adapters** | C++, C, Java, Python, and JavaScript adapters registered via `languageRegistry.js` |
| **Async Queue & Worker** | Concurrency-limited `submissionQueue` and `judgeWorker` with real-time Socket.IO broadcasts |
| **Verdict Engine & Output Comparator** | Standardized verdicts (`ACCEPTED`, `WRONG_ANSWER`, `COMPILATION_ERROR`, `RUNTIME_ERROR`, `TIME_LIMIT_EXCEEDED`, `MEMORY_LIMIT_EXCEEDED`, `OUTPUT_LIMIT_EXCEEDED`) |

### Tooling & Deployment
- **Nodemon** — Hot-reloading backend development
- **dotenv** — Environment variable management
- **Morgan** — Development HTTP request logging
- **Vercel (`vercel.json`)** — Frontend SPA routing and deployment config

---

## ✨ Key Features

### 🔐 Authentication & Security
- Email/password registration and login with JWT sessions
- Google / Firebase authentication with Admin SDK + OAuth2 fallback verification
- **Forgot Password Flow** with 6-digit email OTP, expiry handling, and rate limiting
- Protected frontend routes and backend auth middleware

### 🏆 Rank Progression
| Rank | Wins Required |
| :--- | :---: |
| **Bronze** | 0 – 4 |
| **Silver** | 5 – 14 |
| **Gold** | 15+ |

### 💰 Virtual Coin Economy
- Signup bonus (`+400 Coins` on account creation)
- Match entry, win/loss payouts, and wallet balance tracking
- Full transaction history via the **Ledger** page

### 💻 Practice Arena & Problem Bank
- Filter by DSA topic, difficulty (`Easy`, `Medium`, `Hard`), and question count
- **AI Smart Practice** detects weak topics from user history and recommends targeted sets
- Multi-language starter code, hidden & visible test cases, bookmarks, notes, and detailed post-session results
- Built-in CLI scripts for seeding, auditing, regression testing, source integrity, and run/submit consistency

---

## 📂 Project Structure

```text
CodeCombat-Arena/
├── assets/
│   └── codecombat-arena-banner.jpg   # HD README hero banner
├── src/                              # React + Vite frontend
│   ├── components/                   # Reusable UI (Layout, Button, Input, ProtectedRoute)
│   ├── context/                      # AuthContext, SocketContext
│   ├── data/                         # Local fallback/test case data
│   ├── pages/                        # Dashboard, Match, PracticeMatch, PracticeArena,
│   │                                 # PracticeResult, Tournament*, Leaderboard, Ledger, Auth pages
│   ├── routes/                       # AppRouter
│   ├── services/                     # Axios API wrappers & Firebase client
│   └── utils/                        # Auth error helpers
├── server/                           # Express + MongoDB + Socket.IO backend
│   ├── server.js                     # App entry point & Socket.IO setup
│   ├── .env.example                  # Sample backend environment variables
│   └── src/
│       ├── config/                   # MongoDB connection
│       ├── controllers/              # Route handlers (auth, match, practice, problem, submission, etc.)
│       ├── execution/                # Sandboxed judge engine
│       │   ├── comparator/           # Output comparison logic
│       │   ├── languages/            # C, C++, Java, Python, JavaScript adapters
│       │   ├── queue/                # Concurrency-limited submission queue
│       │   ├── sandbox/              # Isolated child_process runner
│       │   ├── verdict/              # Verdict builder & lifecycle stages
│       │   └── workers/              # Async judge worker with Socket.IO broadcasts
│       ├── middleware/               # Auth, validation, error handler, input sanitization
│       ├── models/                   # Mongoose schemas
│       ├── routes/                   # Central route registry & API routers
│       ├── scripts/                  # Seed, audit, regression, & judge test scripts
│       ├── services/                 # AI Referee, AI generator, judge, matchmaking, practice, wallet
│       └── utils/                    # Email (Nodemailer), Firebase Admin, JWT, password, rank helpers
├── check-time.js                     # Utility script to check system clock drift (for Firebase tokens)
├── problem-audit-report.{csv,json}   # Generated problem audit reports
├── index.html
├── package.json
├── tailwind.config.js
├── vercel.json
└── vite.config.js
```

---

## 🔌 API Route Overview

| Prefix | Description |
| :--- | :--- |
| `/api/health` | Service health status |
| `/api/auth` | Register, login, logout, Firebase login, Google OAuth, forgot/verify OTP/reset password |
| `/api/users` | User profiles and stats |
| `/api/leaderboard` | Global rankings |
| `/api/matches` | 1v1 match creation, details, and results |
| `/api/queue` | Live matchmaking queue |
| `/api/tournaments` | Contest browsing, joining, creation, and gameplay |
| `/api/wallet` | Coin balance and transaction ledger |
| `/api/problems` | DSA problem bank, search, bookmarks, and notes |
| `/api/practice` | Practice session configuration, start, run, submit, and results |
| `/api/judge` | Direct judge execution endpoints |
| `/api/submissions` | Submission creation, history, and lookup |

---

## ⚙️ Local Setup & Installation

### 1. Clone the repository
```bash
git clone https://github.com/shivam86200/CodeCombat-Arena.git
cd CodeCombat-Arena
```

### 2. Install dependencies
```bash
# Frontend (root)
npm install

# Backend
cd server
npm install
cd ..
```

### 3. Configure environment variables

**Root `.env` (Frontend / Firebase):**
```env
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

**Backend `server/.env`:** (see `server/.env.example`)
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/codecombat
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
JWT_COOKIE_EXPIRES_DAYS=7
CLIENT_ORIGIN=http://localhost:5173

# AI Providers
OPENAI_API_KEY=your_openai_key
GEMINI_API_KEY=your_gemini_key

# Firebase Admin (optional JSON string)
FIREBASE_SERVICE_ACCOUNT={"type":"service_account",...}

# Email / OTP Password Reset (Nodemailer)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USERNAME=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
EMAIL_FROM=CodeCombat Arena <your_email@gmail.com>
```

### 4. Seed problems & run tests (optional)
```bash
npm run seed:problems       # Seed 300+ DSA problems into MongoDB
npm run audit:problems      # Audit problem schema & starter code
npm run test:judge          # Run judge engine tests
```

### 5. Start the application
```bash
# Terminal 1 — Backend
cd server && npm run dev

# Terminal 2 — Frontend
npm run dev
```

Frontend runs at `http://localhost:5173` (proxying `/api` to `http://localhost:5000`).

---

## 👨‍💻 Author

**Shivam Kumar**  
GitHub: [@shivam86200](https://github.com/shivam86200)

Built for competitive programmers and DSA enthusiasts.
