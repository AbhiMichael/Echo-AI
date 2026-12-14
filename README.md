# ECHO — Local AI Personal Assistant (V1 Baseline)

ECHO is a local-first, privacy-focused desktop AI assistant inspired by cinematic AI systems (such as J.A.R.V.I.S. in Marvel). Built with Python FastAPI, SQLite, Electron, React, Vite, Tailwind CSS, and Zustand.

---

## 🌟 Key Architecture & Capabilities

1. **Futuristic HUD UI**:
   - Central animated HTML5 Canvas **ECHO Orb** responding to state changes (`IDLE`, `LISTENING`, `THINKING`, `EXECUTING`, `SPEAKING`).
   - Dark sci-fi glassmorphism design system.
2. **Safe Tool Execution Sandbox**:
   - Zero unrestricted LLM shell commands allowed.
   - Built-in controlled tools:
     - `get_system_info`: CPU, RAM, OS, Battery, Disk metrics
     - `open_application`: Launch approved apps from `config/apps.json`
     - `open_website`: Open target URLs in browser
     - `browser_search`: Perform web search queries
     - `create_folder`: Create directories in safe locations
     - `search_files`: Search local files by name
     - `take_screenshot`: Desktop screen capture
     - `clipboard`: Read/write system clipboard
     - `set_reminder`: Save tasks to SQLite database
3. **Dual Reasoning Engine**:
   - Connects to local **Ollama** (`http://localhost:11434`) if running.
   - Automatic fallback to an intelligent local rule-intent parser if Ollama is offline, so the assistant works 100% out of the box immediately.
4. **SQLite Long-Term Memory**:
   - Persists conversation transcripts, reminders, and facts in `backend/memory/assistant.db`.

---

## 🛠️ Project Structure

```
X/
├── backend/                  # Python FastAPI Backend
│   ├── main.py               # REST API & WebSocket server
│   ├── requirements.txt      # Python dependencies
│   ├── core/                 # Assistant core loop, memory, brain, tools & event managers
│   ├── tools/                # Safe computer tools implementations
│   └── memory/               # SQLite database storage (assistant.db)
├── desktop/                  # Electron + React Desktop App
│   ├── electron/             # Main process & preload bridge
│   ├── src/                  # React components, EchoOrb, stores, WebSocket service
│   ├── package.json          # Node dependencies
│   └── vite.config.js        # Vite configuration
├── config/                   # System settings, apps, tools permissions
│   ├── settings.json
│   ├── apps.json
│   └── tools.json
└── README.md
```

---

## 🚀 Quick Start Guide

### Step 1: Launch the Backend (Python FastAPI)

In `backend/`:
```powershell
cd backend
.\start.ps1
```
*(Or manually create `.venv` and run: `.\.venv\Scripts\python.exe main.py`)*

---

### Step 2: Launch the Desktop UI (Electron + React)

In `desktop/`:
```bash
cd desktop
npm run dev
```
*(And run Electron in a second terminal window)*:
```bash
npx electron .
```

---

## 🤖 (Optional) Local Ollama Integration

To connect ECHO to a local neural model:
1. Download and install [Ollama](https://ollama.com).
2. Pull a model in terminal:
   ```bash
   ollama pull llama3
   ```
3. ECHO will automatically detect Ollama running on `http://localhost:11434`!

---

## 🔒 Security Guarantee
- No unvalidated terminal/shell commands are executed.
- All computer interactions pass through explicitly registered tools in `backend/tools/`.
- All data stays strictly on your local machine.
