import threading
from typing import List

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from dotenv import load_dotenv

from generated_models import Message, SearchRequest, LLMSettings, OllamaModel
from voice import VoiceRecorder
from transcribe import transcribe_audio
from enrich import enrich_text, list_ollama_models, test_llm_connection
from db import MessageStore, get_llm_settings, save_llm_settings
from hotkeys import register_global_hotkey

load_dotenv()

app = FastAPI(title="vox-ink-backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

recorder = VoiceRecorder()
store = MessageStore()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/record/start")
def start_recording():
    recorder.start()
    return {"status": "recording"}


@app.post("/record/stop")
def stop_recording() -> Message:
    audio_path = recorder.stop()

    # Get fallback language from most recent message
    fallback_language = store.get_most_recent_language()

    try:
        text, detected_language = transcribe_audio(audio_path, fallback_language)
    except ValueError as e:
        # Language detection failed and no fallback available, or unsupported language
        # Re-raise the error with the original message
        raise

    enriched = enrich_text(text, detected_language)  # JSON / dict from LLM
    msg_id, stored = store.save(text, enriched, detected_language)
    return stored


@app.post("/search")
def search(req: SearchRequest):
    return {"results": store.search(req.query, req.mode or "all")}


# ─────────────────────────────────────────────────────────────────────────────
# Settings endpoints
# ─────────────────────────────────────────────────────────────────────────────


@app.get("/settings", response_model=LLMSettings)
def get_settings():
    """Get current LLM settings."""
    return get_llm_settings()


@app.post("/settings", response_model=LLMSettings)
def update_settings(settings: LLMSettings):
    """Update LLM settings."""
    save_llm_settings(settings)
    return settings


@app.post("/settings/test")
def test_settings(settings: LLMSettings):
    """Test connection to LLM backend and update connection status in database."""
    result = test_llm_connection(settings)

    # Update the connection ready flag in the database based on test result
    settings.llm_connection_ready = result.get("success", False)
    save_llm_settings(settings)

    return result


@app.get("/ollama/models", response_model=List[OllamaModel])
def get_ollama_models():
    """List available Ollama models."""
    return list_ollama_models()


def _start_hotkey_listener():
    register_global_hotkey(
        on_start=lambda: (start_recording(), None)[1],
        on_stop=lambda: (stop_recording(), None)[1],
    )


def run():
    threading.Thread(target=_start_hotkey_listener, daemon=True).start()
    uvicorn.run(app, host="127.0.0.1", port=8000)


if __name__ == "__main__":
    run()
