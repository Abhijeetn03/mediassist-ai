# 🤖 AGENTS.md — Developer & AI Agent Playbook for MediAssist AI

> **Purpose:** This file gives AI agents (Antigravity, Cursor, Claude Code, Windsurf, Copilot) and human developers complete, unambiguous instructions to build, run, test, and maintain MediAssist AI on any machine.

---

## ⚡ Quick Start: Running the Project

### One-Command Full Stack (Recommended)
To start both the Backend API server (Port 3001) and Frontend Vite client (Port 5173) in a single command:
```bash
npm run dev:all
```
*(Runs `dev.js`, which concurrently spawns both processes, forwards logs, and cleans them up on Ctrl+C across macOS, Linux, and Windows).*

### Dual-Terminal Execution
If you prefer running services in separate terminals or background daemons:

**Terminal 1 — Backend Express Server (Port 3001):**
```bash
npm run server
```

**Terminal 2 — Frontend React + Vite Client (Port 5173):**
```bash
npm run dev
```

### Verification & Health Check
Verify both services are running:
```bash
# Verify backend API and database fallback
curl -s http://localhost:3001/api/health

# Verify production build passes
npm run build
```
Frontend URL: **`http://localhost:5173`**  
Backend API: **`http://localhost:3001`**

---

## 🔧 Environment Configuration (`.env`)

Copy the template:
```bash
cp .env.example .env
```

| Key | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3001` | Express backend port |
| `GEMINI_API_KEY` | *(Optional)* | Google Gemini API key. **If empty or omitted, MediAssist AI automatically operates in Smart Local ICMR Rule Engine Mode with 0 crashes and zero external dependencies.** |
| `DB_HOST` | `localhost` | MySQL host (Optional: defaults seamlessly to local SQLite fallback if MySQL is offline) |
| `DB_USER` | `root` | MySQL user |
| `DB_PASSWORD` | `""` | MySQL password |
| `DB_NAME` | `mediassist` | MySQL database name |
| `JWT_SECRET` | `mediassist_jwt_secret_dev_key` | Secret key for JWT auth |

---

## 🏗️ Architecture & Key Code Paths

MediAssist AI follows a **Dual-Engine Architecture** engineered for resilience in low-connectivity rural India:

```
┌────────────────────────────────────────────────────────┐
│               React 19 Frontend (Port 5173)            │
│  src/components/ChatTriage.jsx      (Voice & Audio)    │
│  src/components/ClinicLocator.jsx   (GPS Nearby Radar) │
│  src/components/OutbreakFeed.jsx    (IDSP Alerts)      │
│  src/components/VaccineTracker.jsx  (UIP 18-Dose Calc) │
│  src/utils/speechEngine.js          (Phonetic TTS)     │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP JSON API
┌───────────────────────────▼────────────────────────────┐
│              Express.js Backend (Port 3001)            │
│  server/index.js           (Fast Red-Flag Override)    │
│  server/db.js              (MySQL + SQLite Dual Mode)  │
│  server/routes/clinics.js  (/api/clinics/nearby)       │
│  server/routes/outbreaks.js (Dynamic Epi-Week Alerts)  │
│  server/routes/vaccinations.js (ICMR Schedule)         │
└────────────────────────────────────────────────────────┘
```

### Critical Files to Know:
1. **`server/index.js`**: Express entry point. Contains the **Sub-2.1ms Deterministic Emergency Red-Flag Interceptor** that bypasses the LLM for life-threatening queries (chest pain, dyspnea, convulsions, snakebite).
2. **`server/db.js`**: Unified database pool. Attempts MySQL connection; if unavailable, transparently activates embedded SQLite with 17+ Delhi hospitals, 16+ Bangalore hospitals, and UP/Maharashtra healthcare centers.
3. **`server/routes/clinics.js`**: Contains the Haversine distance calculator for `/api/clinics/nearby?lat=...&lon=...` with a 65 km radius.
4. **`server/routes/outbreaks.js`**: Dynamic IDSP/NCDC disease alerts with real-time epidemiological week calculation based on current calendar date.
5. **`src/utils/speechEngine.js`**: Vernacular Web Speech API wrapper + Cloud TTS fallback + client-side **`devanagariToPhonetic`** Romanization transliteration engine to ensure devices without native Hindi TTS speak fluently.
6. **`dev.js`**: Cross-platform development runner for starting both frontend and backend together.

---

## 🛡️ Critical Invariants & Rules for AI Agents

When editing or extending this codebase, you **MUST** respect the following clinical and engineering guardrails:

1. **NEVER Bypass or Weaken the Red-Flag Interceptor:**  
   Life-threatening keywords must always trigger immediate emergency routing (`tel:108` and audio siren) in `< 10ms` without waiting for cloud LLM response.
2. **ICMR 2023 Non-Diagnostic Compliance:**  
   MediAssist is an educational triage companion. **NEVER** generate formal medical diagnoses or prescribe prescription medicines (Schedule H/X drugs). All guidance must focus on self-care, warning signs, oral hydration, and clinic referrals.
3. **Zero-Configuration Fallback:**  
   The application must always boot and function even without a MySQL server or external API keys. Always maintain the embedded SQLite fallback in `server/db.js`.
4. **Accessible Typography & Contrast:**  
   Headings use `Plus Jakarta Sans`, body uses `Inter`. In light mode, maintain WCAG AAA contrast (use `#78350f` / `text-amber-950` for warning alerts, never low-contrast light yellows).
5. **Port Standardization:**  
   Backend runs on **3001**, Frontend runs on **5173**. Keep CORS and API proxy paths synchronized.
