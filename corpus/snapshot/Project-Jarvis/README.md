# Project JARVIS

A voice assistant for Windows that **listens, sees your screen or webcam, remembers you, and controls your computer, but only after you say yes.**

```
microphone ─► speech-to-text ─► FastAPI brain (Gemini + tools) ─► edge-tts voice
                                     │
              ┌──────────────────────┼──────────────────────────┐
         read-only tools        memory (SQLite)        tools that change the PC
     capture_screen, webcam     history, preferences    open_application, create_directory
        run immediately         pending actions          wait for /api/confirm ("yes")
```

## Features
- **Voice loop** (`voice_agent.py`): wake word "Jarvis", Google speech recognition, natural neural voice (edge-tts).
- **Vision:** "Jarvis, what's on my screen?" or "look through the camera". The image goes to Gemini to answer and is deleted right after.
- **Memory:** conversation history and lasting facts ("my name is Feros") in SQLite. Saved facts are added to every prompt.
- **Confirm before acting:** opening apps and creating folders return a `pending_action`. They run only after `POST /api/confirm` (or a spoken "yes"), and each confirmation works once.
- **Safe by design:** apps launch from an allowlist with no shell (model output can't inject commands), and folders can only be created inside your home folder.

## Run it (Windows)
```powershell
cd backend
python -m venv venv; .\venv\Scripts\Activate.ps1
pip install -r requirements.txt
echo GEMINI_API_KEY=your_key > .env
uvicorn app.main:app            # API on http://127.0.0.1:8000  (docs at /docs)
python voice_agent.py           # in a second terminal
```
Add your own apps: `JARVIS_APPS="obs=C:\Program Files\obs-studio\bin\64bit\obs64.exe"`.

## API
| Endpoint | What |
|---|---|
| `POST /api/completion` | `{"message": ...}` → `{"reply": ..., "pending_action"?: {...}}` |
| `GET /api/history` | conversation log |
| `POST /api/confirm` | `{"action_id": ..., "confirmed": true/false}` |
| `GET /health` | status |

Full details: [api_documentation.md](api_documentation.md).

## Tests
```bash
cd backend && pytest
```
8 tests with a fake LLM (no API key needed): answers and history, the confirm/reject flow and replay protection, the folder sandbox, the app allowlist against command injection, vision with image clean-up, memory, and unknown tools.

## Layout
| File | What |
|---|---|
| `backend/app/brain.py` | LLM + tool routing + confirmations |
| `backend/app/memory.py` | SQLite memory |
| `backend/app/tools/` | system and vision tools |
| `backend/app/main.py` | FastAPI app |
| `backend/app/voice.py`, `backend/voice_agent.py` | speech in/out and the voice loop |
| `docs/windows_notes.md` | PowerShell setup notes |
