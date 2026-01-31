import json
from typing import Any, Dict, List, Optional, Literal

import httpx
from pydantic import BaseModel, Field
from langchain_core.language_models import BaseChatModel
from langchain_openai import ChatOpenAI
from langchain_anthropic import ChatAnthropic
from langchain_google_genai import ChatGoogleGenerativeAI

from generated_models import LLMSettings, OllamaModel

Provider = Literal["anthropic", "google", "openai"]


class EnrichmentOutput(BaseModel):
    """Structured output for text enrichment."""

    highlights: List[str] = Field(description="List of key phrases or keywords from the text")
    summary: str = Field(description="Tight summary of the text content")


def _detect_provider(cloud_base_url: str) -> Provider:
    """
    Detect LLM provider from cloud_base_url.

    Args:
        cloud_base_url: The base URL of the cloud API provider

    Returns:
        Provider name: 'anthropic', 'google', or 'openai' (default)
    """
    url_lower = str(cloud_base_url).lower()

    if "anthropic" in url_lower:
        return "anthropic"

    if "googleapis.com" in url_lower:
        return "google"

    return "openai"


def _get_chat_model(settings: LLMSettings) -> BaseChatModel:
    """
    Create and return the appropriate LangChain chat model based on settings.

    Args:
        settings: LLMSettings object with backend configuration

    Returns:
        A LangChain chat model instance (ChatOpenAI, ChatAnthropic, or ChatGoogleGenerativeAI)
    """
    if settings.backend == "ollama":
        # For Ollama, use ChatOpenAI with custom base_url
        return ChatOpenAI(
            base_url=str(settings.ollama_base_url).rstrip("/") + "/v1",
            model_name=settings.ollama_model,
            temperature=0.1,
            api_key="ollama",  # Ollama doesn't require a real API key
        )

    # Cloud backend - detect provider
    provider = _detect_provider(str(settings.cloud_base_url))

    if provider == "anthropic":
        return ChatAnthropic(
            anthropic_api_key=settings.cloud_api_key,
            model_name=settings.cloud_model,
            temperature=0.1,
        )
    elif provider == "google":
        return ChatGoogleGenerativeAI(
            google_api_key=settings.cloud_api_key,
            model=settings.cloud_model,
            temperature=0.1,
        )
    else:
        # OpenAI-compatible (OpenAI, OpenRouter, Groq, etc.)
        return ChatOpenAI(
            api_key=settings.cloud_api_key,
            base_url=str(settings.cloud_base_url).rstrip("/"),
            model_name=settings.cloud_model,
            temperature=0.1,
        )


def enrich_text(text: str, language: str = "en") -> Dict[str, Any]:
    """
    Enrichment contract for the rest of the system.
    Returns at least: {"highlights": [...], "summary": "..."}.
    Dynamically loads settings from database.

    Args:
        text: The text to enrich
        language: The language of the text (e.g., "en", "de")
    """
    # Import here to avoid circular dependency
    from db import get_llm_settings

    if not text.strip():
        return {"highlights": [], "summary": ""}

    settings = get_llm_settings()
    return _enrich_with_langchain(text, settings, language)


def _base_prompt(text: str, language: str = "en") -> str:
    """
    Generate a language-specific prompt for the LLM.

    Args:
        text: The text to enrich
        language: The language of the text (e.g., "en", "de")
    """
    return (
        "# Role\n"
        "You are vox∴ink, a voice-to-structure assistant.\n\n"
        "# Task\n"
        "Given the following transcription, identify the most important aspects "
        "of the content and highlight top relevant keywords or phrases. "
        "Also, write a tight summary.\n\n"
        f"The text is given in the Context section. It is in {language} language. "
        f"You MUST respond also in {language} language. "
        "Your highlight words/phrases MUST appear verbatim in the text below, "
        f"and your summary MUST be in {language} also.\n\n"
        "# Response Format\n"
        "Return ONLY valid JSON in this exact shape:\n"
        "{\n"
        '    "highlights": ["phrase 1", "phrase 2", "phrase 3", ...],\n'
        '    "summary": "tight summary"\n'
        "}\n\n"
        "# Context\n"
        f"{text}\n"
    )


def _enrich_with_langchain(
    text: str, settings: LLMSettings, language: str = "en"
) -> Dict[str, Any]:
    """
    Use LangChain to enrich text with highlights and summary.

    Automatically detects the LLM provider (Anthropic, Google, or OpenAI-compatible)
    and uses the appropriate LangChain chat model with structured output.

    Args:
        text: The text to enrich
        settings: LLMSettings with backend configuration
        language: The language of the text (e.g., "en", "de")

    Returns:
        Dictionary with "highlights" (list of strings) and "summary" (string)
    """
    if not text.strip():
        return {"highlights": [], "summary": ""}

    try:
        # Get the appropriate chat model
        chat_model: BaseChatModel = _get_chat_model(settings)

        # Create structured output model
        structured_model = chat_model.with_structured_output(EnrichmentOutput)

        # Invoke the model with the prompt
        prompt = _base_prompt(text, language)
        result = structured_model.invoke(prompt)

        # Convert to dictionary
        return result.model_dump()
    except Exception as exc:
        print(f"[enrich] LangChain error: {exc}")
        # Graceful fallback: return truncated text as highlight and summary
        return {"highlights": [text[:280]], "summary": text[:280]}


def list_ollama_models(base_url: Optional[str] = None) -> List[OllamaModel]:
    """
    Fetch available models from Ollama instance.
    """
    from db import get_llm_settings

    if base_url is None:
        settings = get_llm_settings()
        base_url = str(settings.ollama_base_url)

    try:
        resp = httpx.get(f"{base_url.rstrip('/')}/api/tags", timeout=10)
        resp.raise_for_status()
        data = resp.json()
        models = []
        for m in data.get("models", []):
            models.append(
                OllamaModel(
                    name=m.get("name", ""),
                    size=m.get("size"),
                    modified_at=m.get("modified_at"),
                )
            )
        return models
    except Exception as exc:
        print(f"[enrich] failed to list ollama models: {exc}")
        return []


def test_llm_connection(settings: LLMSettings) -> Dict[str, Any]:
    """
    Test connection to the configured LLM backend using LangChain.
    Validates that chat completions work by sending a simple test message.
    Returns {"success": bool, "message": str, "model": str}.
    """
    # Validate required settings based on backend
    if settings.backend == "cloud" and not settings.cloud_api_key:
        return {
            "success": False,
            "message": "API key is required for cloud backend",
            "model": "",
        }

    try:
        # Get the appropriate chat model via LangChain
        chat_model: BaseChatModel = _get_chat_model(settings)

        # Send a simple test message to verify chat completions work
        test_message = "Hi"
        response = chat_model.invoke(test_message)

        # If we got a response, the connection is successful
        model_name = (
            settings.ollama_model if settings.backend == "ollama" else settings.cloud_model
        )
        return {
            "success": True,
            "message": "Chat completions working",
            "model": model_name,
        }
    except Exception as exc:
        model_name = (
            settings.ollama_model if settings.backend == "ollama" else settings.cloud_model
        )
        return {
            "success": False,
            "message": f"LLM connection failed: {exc}",
            "model": model_name,
        }
