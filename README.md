## vox∴ink

Voice-to-structure desktop app: capture a thought via hotkey, transcribe locally, enrich with AI (highlights + summary), and search the archive by keyword or semantics.

### Architecture

- **Desktop shell**: Tauri 2.x (Rust) wraps the app as a lightweight Windows desktop application.
- **Frontend**: Next.js (App Router, React, TypeScript) for the UI, served inside Tauri.
- **Backend**: Python (FastAPI) spawned by Tauri:
  - `voice.py` — capture microphone audio (16kHz mono WAV) via `sounddevice`
  - `transcribe.py` — transcription via `faster-whisper` (local model)
  - `enrich.py` — enrichment via configurable LLM:
    - default: cloud HTTP endpoint (OpenAI-compatible, e.g. OpenRouter, OpenAI, Groq)
    - optional: local Ollama instance if installed
  - `db.py` — storage in SQLite (metadata) + LanceDB (vector semantic search)
  - `hotkeys.py` — system-wide hotkey listener (Ctrl+Space)
- **Schemas**: Both python and typescript import model/type definitions from `schemas/models.schema.json` via `scripts/generate_models.py` and `scripts/generate-types.mjs` respectively (DRY principle)

Data flow: **Hotkey → Voice capture → Transcription → Enrichment → Storage → UI render → Search (keyword/semantic)**.

### Repository layout

- `src-tauri/` — Tauri Rust shell (`main.rs`, `tauri.conf.json`, `Cargo.toml`)
- `app/` — Next.js App Router UI (`page.tsx`, `search/page.tsx`, API routes under `api/`)
- `backend/` — Python FastAPI backend and voice/LLM/search pipeline
- `scripts/` — setup/bootstrap helpers
- `data/` — runtime SQLite DB + LanceDB tables (ignored from git)

### Major Issues
- Pyinstaller errors not fixed in time -> python sidecar not runnable
- Workaround: Frontend and backend server need to be started separately (see below)
- LanceDB uses all-MiniLM-L6-v2 which only supports English (=> semantic search doesn't work for German etc.)

### Todos
- Switch to whisper-large-v3 especially for non-English (transcription quality)
- User shall be able to choose language (if not detected correctly)
- Display throbber during transcribing
- Give audio hint "recording started / stopped" when activated by hotkey
- Ready / Non-ready indicator in signal colors
- highlight text in search results
- delete voice recordings after transcription (privacy)

### Setup (Windows, dev)

1. Install prerequisites (for development):
   - Python 3.13
   - Node.js 20+
   - Rust toolchain (`rustup`)
   - (Optional) [Ollama for Windows](https://ollama.com/download/windows) if you want local LLM enrichment
2. Clone repo and create a virtualenv (optional but recommended).
3. From the project root, run either:
   - `powershell -ExecutionPolicy Bypass -File scripts/setup.ps1`, or
   - install python `backend/requirements.txt` manually in your env and also do `npm install`

### Running

```bash
# in project root (run Next.js dev server)
npm run dev
```
```bash
# in project root (spawn the Python FastAPI backend)
python backend/main.py
```

Use **Ctrl+Space** globally to start/stop recording. On stop:

- audio is transcribed with `faster-whisper`
- text is enriched via LLM (highlights + summary)
- message is stored and returned to the UI

Use the `/search` view for keyword or semantic search over your archive.
