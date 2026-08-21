# AI Code Review Assistant

A full-stack web application that performs automated two-stage reviews on source code:
1. **Static Analysis**: Linting for syntax errors, variables, formatting, and style warnings using programmatic ESLint (for JavaScript/TypeScript) and a subprocess wrapper for Pylint (for Python).
2. **AI-Powered Review**: Deep logic analysis (bugs, code smells, complexity, performance, naming, and refactoring tips) powered by Claude 3.5 (Anthropic API).

---

## Key Features
- **User Session Security**: Sign up, log in, and log out with secure password hashing (`bcryptjs`) and JWT authentication.
- **Code Submission Hub**: Paste code directly into a Monaco Code Editor, or drag-and-drop/pick a code file (automatically parses content and maps language syntax).
- **Interactive Review Dashboard**: Highlighted lines inside a read-only Monaco Editor displaying warnings/errors inline via model markers, alongside overall quality scores, complexity reports, and ready-to-copy documentation blocks.
- **Review History Logs**: Track and reopen historical reviews, with searchable logs and language filters.

---

## Tech Stack
- **Frontend**: React (Vite) + Tailwind CSS v4 + Monaco Editor (`@monaco-editor/react`) + Lucide Icons
- **Backend**: Node.js + Express (REST API)
- **Database**: SQLite (file-based database initialized on startup)
- **Linters**: Programmatic ESLint, Command-line Pylint (optional, system-dependent)
- **AI Engine**: Anthropic `@anthropic-ai/sdk` (Claude 3.5 Sonnet)

---

## Prerequisites
- **Node.js**: v18.x or higher (v22.x recommended)
- **Python** (Optional, to run Python static review): Python 3.x with `pylint` installed on the system PATH.
  ```bash
  pip install pylint
  ```
  *Note: If Python/Pylint is missing, the application will automatically bypass the Python lint step and run AI-only review with a warning, rather than crashing.*

---

## Quick Start Setup

### 1. Setup Backend
1. Open a terminal and navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure Environment variables. A `.env` template file has been created at `backend/.env`. Open it and set your keys:
   ```env
   PORT=5000
   JWT_SECRET=ai-code-review-fallback-secret-2026
   ANTHROPIC_API_KEY=your_actual_anthropic_key_here
   FRONTEND_URL=http://localhost:5173
   NODE_ENV=development
   ANTHROPIC_MODEL=claude-3-5-sonnet-20241022
   ```
   *Note: If `ANTHROPIC_API_KEY` is not provided or remains default, the application will operate in **Demo Mode**, displaying mock AI review results to let you test the UI functionality immediately.*
4. Start the backend server:
   ```bash
   npm start
   ```
   The backend will boot up at `http://localhost:5000`.

### 2. Setup Frontend
1. Open a new terminal and navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Start the Vite React development server:
   ```bash
   npm run dev
   ```
   The frontend will boot up at `http://localhost:5173`. Open this URL in your web browser.

---

## How to Test the Flow
1. Open `http://localhost:5173` in your browser.
2. Sign up with a new account (e.g. `test@example.com` / `password123`).
3. Under **New Review**:
   - Select your language (e.g. JavaScript).
   - Write/paste some code with unused variables or empty blocks.
   - Alternatively, drag-and-drop a `.py` file to test python reviews.
4. Click **Run Pipeline** and watch the animated progress states as the server performs the linter and AI analysis.
5. In the **Dashboard**:
   - Hover over red/yellow squiggly lines inside the Monaco Editor to view linter/AI messages.
   - Click issues in the right-hand panel to auto-scroll the editor to that line and show the suggested refactored code.
   - Toggle to **AI Summary** and **Generated Docs** tabs to inspect and copy high-level metrics.
6. Click **History** in the top navigation to see your persistent review archive, search by filename, or filter by language.

---

## 🚀 Cloud Deployment Guide

### Deploy Backend on Render
1. Connect your GitHub repository to [Render](https://render.com/).
2. Create a new **Web Service** or use the included [`render.yaml`](file:///c:/Users/Aayush/OneDrive/Desktop/AI%20Code%20Review/render.yaml) blueprint.
3. Configure the following environment variables on Render:
   - `NODE_ENV`: `production`
   - `PORT`: `5000` (or leave default assigned by Render)
   - `JWT_SECRET`: Your secure secret string
   - `FRONTEND_URL`: Your deployed Vercel URL (e.g. `https://your-app.vercel.app`) or `*`
   - `ANTHROPIC_API_KEY`: Your Anthropic API key (optional, mock mode will run if empty)

### Deploy Frontend on Vercel
1. Connect your GitHub repository to [Vercel](https://vercel.com/).
2. Set the **Root Directory** to `frontend`.
3. Set the **Build Command** to `npm run build` and **Output Directory** to `dist`.
4. Configure environment variable:
   - `VITE_API_URL`: Your deployed Render backend API URL (e.g. `https://ai-code-review-backend.onrender.com/api`).
5. Deploy! Single-page app routing is pre-configured via [`frontend/vercel.json`](file:///c:/Users/Aayush/OneDrive/Desktop/AI%20Code%20Review/frontend/vercel.json).

